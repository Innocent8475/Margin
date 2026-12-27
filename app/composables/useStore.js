import { reactive } from 'vue'
import { get, set, del, keys } from 'idb-keyval'
import { vault, loadVault, refreshVault, clearVaultCache, forgetKey, encrypt, decrypt, isEncrypted } from './useVault'

const USER = 'margin:user'
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
const defaults = () => ({ dark: false, grid: false, folderGrid: false, previews: true, confirm: true, still: false, size: 'Medium', sort: 'Manual', lockApp: false, pin: null })
const freshMeta = () => ({ folders: ['Study', 'Ideas', 'Personal'], settings: defaults(), at: 0 })

export const store = reactive({ ready: false, user: null, notes: {}, meta: freshMeta(), seq: 0, metaDirty: false, sync: 'idle' })

export const blank = (extra = {}) => {
  const now = Date.now()
  return { id: uid(), title: '', body: '', folder: store.meta.folders[0], pin: false, locked: false, page: {}, order: now,
    createdAt: now, updatedAt: now, deletedAt: null, purged: false, dirty: true, ...extra }
}
export const live = () => Object.values(store.notes).filter(n => !n.deletedAt && !n.purged)
export const trashed = () => Object.values(store.notes).filter(n => n.deletedAt && !n.purged).sort((a, b) => b.deletedAt - a.deletedAt)

const dataKey = () => `margin:data:${store.user.id}`
let saveTimer, syncTimer, syncing = false, again = false

/* Locked notes are plain text only in memory. seal() is what gets stored and sent. */
async function seal(note) {
  const { cipher, sealed, ...out } = note
  if (sealed) return { ...out, body: '', locked: true }
  if (!out.locked) { delete out.enc; return out }
  if (!vault.open) return out.enc ? { ...out, body: '' } : out // no enc yet: locked before a passphrase was set
  let c = note.cipher
  if (c?.of !== out.body) c = note.cipher = { of: out.body, enc: await encrypt(out.body) }
  return { ...out, body: '', enc: c.enc }
}
async function unseal(n) {
  n.cipher = undefined
  if (!n.locked || !n.enc) { n.sealed = false; return }
  try {
    if (!vault.open) throw new Error('sealed')
    const body = await decrypt(n.enc)
    Object.assign(n, { body, sealed: false, cipher: { of: body, enc: n.enc } })
  } catch { Object.assign(n, { body: '', sealed: true }) }
}
export const openAll = async () => { for (const n of Object.values(store.notes)) if (n.sealed || (n.locked && n.enc)) await unseal(n) }
export async function sealAll() {
  for (const n of Object.values(store.notes)) {
    if (!n.locked || n.sealed || !vault.open) continue
    const s = await seal(n)
    Object.assign(n, { enc: s.enc, body: '', sealed: true, cipher: undefined })
  }
  await persist()
  await forgetKey()
}

const imageRefs = body => [...body.matchAll(/\]\(file:([\w-]+)\)/g)].map(m => m[1])
const usedElsewhere = (id, note) => Object.values(store.notes).some(n => n.id !== note.id && !n.purged && (n.sealed || n.body.includes(`(file:${id})`)))
/** Copy each image through `convert`, then drop the old version. */
async function convertImages(note, convert, wanted) {
  let body = note.body
  const old = []
  for (const id of new Set(imageRefs(body))) {
    const data = await getFile(id)
    if (!data) throw new Error('An image in this note has not downloaded yet')
    if (!wanted(data)) continue
    body = body.replaceAll(`(file:${id})`, `(file:${await addFile(await convert(data))})`)
    old.push(id)
  }
  return { body, old: old.filter(id => !usedElsewhere(id, note)) }
}
/** Encrypt a locked note and its images. Needs the passphrase key. */
export async function protect(note) {
  const { body, old } = await convertImages(note, encrypt, d => !isEncrypted(d))
  const enc = await encrypt(body)
  touch(note, { body, locked: true, enc, cipher: { of: body, enc }, sealed: false })
  await persist()
  for (const id of old) await removeFile(id)
}
export async function unprotect(note) {
  const { body, old } = await convertImages(note, decrypt, isEncrypted)
  touch(note, { body, locked: false, enc: undefined, cipher: undefined, sealed: false })
  await persist()
  for (const id of old) await removeFile(id)
}
// Notes locked before encryption existed (or locked by an AI app) get encrypted here.
export async function protectPending() {
  if (!vault.open) return
  for (const n of Object.values(store.notes)) {
    if (!n.locked || n.enc || n.sealed || n.purged) continue
    try { await protect(n) } catch {}
  }
}

export async function persist() {
  if (!store.user) return
  clearTimeout(saveTimer)
  const owner = dataKey()
  const sealed = await Promise.all(Object.values(store.notes).map(async n => [n.id, await seal(n)]))
  const snap = JSON.parse(JSON.stringify({ notes: Object.fromEntries(sealed), meta: store.meta, seq: store.seq, metaDirty: store.metaDirty }))
  return set(owner, snap).catch(() => { store.sync = 'error' })
}
function changed() {
  clearTimeout(saveTimer); saveTimer = setTimeout(persist, 250)
  clearTimeout(syncTimer); syncTimer = setTimeout(sync, 1500)
}
/** Every note edit goes through here. */
export function touch(note, patch = {}) {
  Object.assign(note, patch, { updatedAt: Math.max(Date.now(), note.updatedAt + 1), dirty: true })
  store.notes[note.id] = note
  changed()
}
export function touchMeta() {
  store.meta.at = Math.max(Date.now(), store.meta.at + 1)
  store.metaDirty = true
  changed()
}
export function purge(note) {
  touch(note, { purged: true, deletedAt: note.deletedAt || Date.now(), title: '', body: '', page: {}, locked: false, enc: undefined, cipher: undefined, sealed: false })
}

/* files */
const fileKey = id => `margin:file:${store.user.id}:${id}`
export async function addFile(data) {
  const id = uid()
  await set(fileKey(id), { data, uploaded: false })
  return id
}
export async function getFile(id) {
  const local = await get(fileKey(id))
  if (local) return local.data
  try {
    const { data } = await $fetch(`/api/files/${id}`)
    await set(fileKey(id), { data, uploaded: true })
    return data
  } catch { return null }
}
const dropName = () => `margin:drop:${store.user.id}`
export async function removeFile(id) {
  await del(fileKey(id))
  await set(dropName(), [...(await get(dropName()) || []), id]) // deleted on the server at next sync
}
async function dropFiles(ids) {
  for (const id of ids) await $fetch(`/api/files/${id}`, { method: 'DELETE' })
  if (ids.length) await set(dropName(), (await get(dropName()) || []).filter(id => !ids.includes(id)))
}
async function uploadFiles() {
  const prefix = `margin:file:${store.user.id}:`
  for (const k of await keys()) {
    if (typeof k !== 'string' || !k.startsWith(prefix)) continue
    const f = await get(k)
    if (f.uploaded) continue
    await $fetch(`/api/files/${k.slice(prefix.length)}`, { method: 'PUT', body: { data: f.data } })
    await set(k, { ...f, uploaded: true })
  }
}

export async function sync() {
  if (!store.user || !store.ready) return
  if (syncing) { again = true; return }
  if (!navigator.onLine) { store.sync = 'offline'; return }
  syncing = true; store.sync = 'syncing'
  const owner = store.user.id
  try {
    const drops = await get(dropName()) || [] // queued before this push, so their notes are in it
    await uploadFiles()
    const dirty = Object.values(store.notes).filter(n => n.dirty && n.updatedAt !== n.createdAt) // skips untouched new notes
    const batch = await Promise.all(dirty.slice(0, 50).map(async n => { const { dirty, ...out } = await seal(n); return JSON.parse(JSON.stringify(out)) }))
    const metaSent = store.metaDirty ? store.meta.at : 0
    const res = await $fetch('/api/sync', { method: 'POST', body: { since: store.seq, notes: batch, meta: metaSent ? store.meta : null } })
    if (store.user?.id !== owner) return
    for (const s of batch) { const n = store.notes[s.id]; if (n) { n.base = s.updatedAt; if (n.updatedAt === s.updatedAt) n.dirty = false } }
    for (const s of res.notes) {
      const n = store.notes[s.id]
      // Unsent local edits are never overwritten: the next push keeps both versions.
      if (n?.dirty) continue
      if (n) Object.assign(n, { enc: undefined }, s, { base: s.updatedAt, dirty: false })
      else store.notes[s.id] = { ...s, base: s.updatedAt, dirty: false }
      if (s.enc && !vault.record) await refreshVault()
      await unseal(store.notes[s.id])
    }
    if (metaSent && store.meta.at === metaSent) store.metaDirty = false
    if (res.meta && (!store.metaDirty || res.meta.at > store.meta.at)) {
      store.meta = { ...res.meta, settings: { ...defaults(), ...res.meta.settings } }
      store.metaDirty = false
    }
    store.seq = res.seq
    // Send the old image deletions only after the notes that replaced them are saved.
    if (dirty.length <= batch.length) await dropFiles(drops)
    store.sync = 'synced'
    if (dirty.length > batch.length) again = true
    await persist()
    await protectPending()
  } catch (e) {
    store.sync = e?.statusCode === 401 ? 'expired' : navigator.onLine ? 'error' : 'offline'
  } finally {
    syncing = false
    if (again) { again = false; sync() }
  }
}

async function load(user) {
  store.user = user
  const d = await get(dataKey())
  store.notes = d?.notes || {}
  for (const n of Object.values(store.notes)) if (!n.dirty) n.base ??= n.updatedAt
  store.meta = d ? { ...d.meta, settings: { ...defaults(), ...d.meta.settings } } : freshMeta()
  store.seq = d?.seq || 0
  store.metaDirty = d?.metaDirty || false
  await loadVault(user.id)
  await openAll()
  localStorage.setItem(USER, JSON.stringify(user))
}
export async function boot() {
  let cached = null
  try { cached = JSON.parse(localStorage.getItem(USER)) } catch {}
  try {
    const { user } = await $fetch('/api/auth/me', { timeout: 6000 })
    await load(user)
  } catch (e) {
    // Offline: carry on with the saved copy. Signed out: go to sign-in.
    if (cached && e?.statusCode !== 401) await load(cached)
  }
  store.ready = true
  if (store.user) await sync()
}
export async function signedIn(user, isNew = false) {
  await load(user)
  store.ready = true
  if (isNew) seed()
  await sync()
}
function seed() {
  const H = 36e5, now = Date.now()
  const add = (title, body, folder, pin, ago) => touch(blank({ title, body, folder, pin, order: now - ago * H, createdAt: now - ago * H }))
  add('Welcome to Margin', '## Markdown works here\n\n**Bold**, *italic*, ~~struck~~ and [links](https://example.com).\n\n- [x] Make an account\n- [ ] Long press a note for options\n- [ ] Hold and drag to reorder\n\n> Tap the eye to read, the pen to write.', 'Ideas', true, 1)
  add('Thermodynamics revision', 'First law: ΔU = Q − W\n\n| Process | Constant |\n|---|---|\n| Isothermal | T |\n| Isobaric | p |', 'Study', false, 2)
  add('This week', '- [x] Call home\n- [ ] Return library book\n- [ ] Buy a new notebook', 'Personal', false, 3)
  touchMeta()
}
export async function signOut(remote = true) {
  if (remote) await $fetch('/api/auth/logout', { method: 'POST' })
  clearTimeout(saveTimer); clearTimeout(syncTimer)
  const id = store.user.id
  for (const k of await keys()) if (typeof k === 'string' && (k === `margin:data:${id}` || k === `margin:key:${id}` || k === `margin:drop:${id}` || k.startsWith(`margin:file:${id}:`))) await del(k)
  localStorage.removeItem(USER)
  clearVaultCache()
  Object.assign(store, { user: null, notes: {}, meta: freshMeta(), seq: 0, metaDirty: false, sync: 'idle' })
}

/* backup */
export async function exportBackup() {
  const attachments = {}
  const notes = []
  for (const n of [...live(), ...trashed()]) {
    for (const [, id] of n.body.matchAll(/\]\(file:([\w-]+)\)/g)) {
      const data = await getFile(id)
      attachments[id] ??= isEncrypted(data) ? await decrypt(data) : data
    }
    notes.push({ id: n.id, title: n.title, folder: n.folder, markdown: n.body, pinned: n.pin, locked: n.locked, page: n.page, order: n.order,
      createdAt: new Date(n.createdAt).toISOString(), updatedAt: new Date(n.updatedAt).toISOString(),
      deletedAt: n.deletedAt ? new Date(n.deletedAt).toISOString() : null })
  }
  const { pin, lockApp, ...settings } = store.meta.settings
  return { format: 'margin-backup', version: 2, exportedAt: new Date().toISOString(), account: { name: store.user.name, email: store.user.email },
    counts: { notes: notes.length, folders: store.meta.folders.length, attachments: Object.keys(attachments).length },
    folders: store.meta.folders, settings, notes, attachments }
}
export async function importBackup(data) {
  if (data?.format !== 'margin-backup' || !Array.isArray(data.notes) || !Array.isArray(data.folders)) throw new Error('Not a Margin backup')
  const ids = {}
  for (const [id, url] of Object.entries(data.attachments || {})) if (typeof url === 'string' && url.startsWith('data:image/')) ids[id] = await addFile(url)
  for (const f of data.folders) if (typeof f === 'string' && !store.meta.folders.includes(f)) store.meta.folders.push(f.slice(0, 24))
  let count = 0
  for (const n of data.notes) {
    if (typeof n?.id !== 'string' || typeof n.markdown !== 'string') continue
    const updatedAt = Date.parse(n.updatedAt) || Date.now()
    const old = store.notes[n.id]
    if (old && !old.purged && old.updatedAt >= updatedAt) continue
    store.notes[n.id] = blank({ id: n.id, title: String(n.title || ''), body: n.markdown.replace(/\]\(file:([\w-]+)\)/g, (m, id) => ids[id] ? `](file:${ids[id]})` : m),
      folder: store.meta.folders.includes(n.folder) ? n.folder : store.meta.folders[0], pin: !!n.pinned, locked: !!n.locked, page: n.page || {},
      order: Number(n.order) || updatedAt, createdAt: Date.parse(n.createdAt) || updatedAt, updatedAt: Math.max(updatedAt, old?.updatedAt || 0),
      deletedAt: n.deletedAt ? Date.parse(n.deletedAt) : null })
    count++
  }
  touchMeta()
  return count
}

/* PIN: hides notes on this app; it does not encrypt them */
export async function pinHash(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256)
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
