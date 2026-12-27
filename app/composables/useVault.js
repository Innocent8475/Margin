// End-to-end encryption for locked notes. The passphrase and the key never leave the device.
import { reactive } from 'vue'
import { get, set, del } from 'idb-keyval'

export const vault = reactive({ record: null, open: false })
let key = null
const ITERATIONS = 600000
const keyName = id => `margin:key:${id}`
const cacheName = id => `margin:vault:${id}`
let owner = null

function b64(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const rand = n => crypto.getRandomValues(new Uint8Array(n))

async function wrapper(passphrase, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
async function wrap(raw, passphrase, id) {
  const salt = rand(16), iv = rand(12)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await wrapper(passphrase, salt, ITERATIONS), raw)
  return { v: 1, id, salt: b64(salt), iterations: ITERATIONS, iv: b64(iv), key: b64(new Uint8Array(data)) }
}
async function unwrap(record, passphrase) {
  try {
    const k = await wrapper(passphrase, unb64(record.salt), record.iterations)
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(record.iv) }, k, unb64(record.key)))
  } catch { return null }
}

export const isEncrypted = s => typeof s === 'string' && s.startsWith('enc:v1:')
export async function encrypt(text) {
  if (!key) throw new Error('Encryption key is not available')
  const iv = rand(12)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text))
  return `enc:v1:${b64(iv)}:${b64(new Uint8Array(data))}`
}
export async function decrypt(value) {
  if (!key) throw new Error('Encryption key is not available')
  const [, , iv, data] = value.split(':')
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(data)))
}

// Stored as a non-extractable CryptoKey: it can be used here but not read out.
async function keep(raw) {
  key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
  raw.fill(0)
  await set(keyName(owner), { id: vault.record.id, key })
  vault.open = true
}
function remember(record) {
  vault.record = record
  if (record) localStorage.setItem(cacheName(owner), JSON.stringify(record))
  else localStorage.removeItem(cacheName(owner))
}
export async function refreshVault() {
  try {
    const { vault: record } = await $fetch('/api/vault', { timeout: 6000 })
    remember(record)
  } catch {
    try { vault.record = JSON.parse(localStorage.getItem(cacheName(owner))) } catch { vault.record = null }
  }
  const saved = await get(keyName(owner))
  key = saved && vault.record && saved.id === vault.record.id ? saved.key : null
  vault.open = !!key
}
export async function loadVault(userId) {
  owner = userId
  await refreshVault()
}
export async function createVault(passphrase) {
  const raw = rand(32)
  const record = await wrap(raw, passphrase, b64(rand(12)))
  const res = await $fetch('/api/vault', { method: 'PUT', body: { record, previous: null } })
  remember(res.vault)
  if (res.vault.id !== record.id) return false // another device set it up first
  await keep(raw)
  return true
}
export async function openVault(passphrase) {
  if (!vault.record) return false
  const raw = await unwrap(vault.record, passphrase)
  if (!raw) return false
  await keep(raw)
  return true
}
export async function changePassphrase(current, next) {
  const raw = await unwrap(vault.record, current)
  if (!raw) return false
  const record = await wrap(raw, next, vault.record.id)
  raw.fill(0)
  const res = await $fetch('/api/vault', { method: 'PUT', body: { record, previous: vault.record.iv } })
  remember(res.vault)
  return res.vault.iv === record.iv
}
export async function forgetKey() {
  key = null; vault.open = false
  if (owner) await del(keyName(owner))
}
export async function removeVault(password) {
  await $fetch('/api/vault', { method: 'DELETE', body: { password } })
  await forgetKey()
  remember(null)
}
export function clearVaultCache() {
  remember(null)
  key = null; vault.open = false
}
