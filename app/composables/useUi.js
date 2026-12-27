import { reactive } from 'vue'
import { store, touchMeta, pinHash, uid, openAll, protectPending } from './useStore'
import { vault, createVault, openVault } from './useVault'

export const ui = reactive({ sheet: null, alert: null, pad: null, pin: null, toast: null, unlockedApp: false, fresh: null, unlockedNote: null })

export const openSheet = sheet => { ui.sheet = sheet }
export const closeSheet = () => { const s = ui.sheet; ui.sheet = null; s?.cancel?.() }
export const ask = (title, text, yes, icon = 'Trash') => new Promise(done => { ui.alert = { title, text, yes, icon, done } })
let toastTimer
export function toast(text, undo) {
  clearTimeout(toastTimer)
  ui.toast = { text, undo }
  toastTimer = setTimeout(() => ui.toast = null, 4000)
}
const askPin = (title, check) => new Promise(done => { ui.pin = { title, check, done } })

/** Verify the PIN. Resolves true when correct. */
export async function unlock(title = 'Enter PIN') {
  const p = store.meta.settings.pin
  if (!p) return true
  return !!await askPin(title, async v => await pinHash(v, p.salt) === p.hash)
}
export async function createPin() {
  const first = await askPin('Choose a 4-digit PIN')
  if (!first) return false
  const second = await askPin('Repeat the PIN', async v => v === first)
  if (!second) return false
  const salt = uid()
  store.meta.settings.pin = { salt, hash: await pinHash(first, salt) }
  touchMeta()
  return true
}

/** Ask for one line of text in the drawer. Resolves null when dismissed. */
export const askText = (title, action, extra = {}) => new Promise(done => openSheet({ title, action, type: 'password', ...extra, submit: done, cancel: () => done(null) }))

export async function newPassphrase() {
  const first = await askText('Set an encryption passphrase', 'Continue', { text: 'This encrypts your locked notes. Use a few words, 8 characters or more. It is never sent to the server, so if you forget it, locked notes cannot be recovered.', min: 8 })
  if (!first) return null
  const second = await askText('Repeat the passphrase', 'Save passphrase')
  if (second === null) return null
  if (first !== second) { toast('Passphrases did not match'); return null }
  return first
}
/** Make sure this device can encrypt and decrypt, asking for the passphrase if needed. */
export async function ensureKey() {
  if (vault.open) return true
  try {
    if (!vault.record) {
      const pass = await newPassphrase()
      if (!pass) return false
      toast('Setting up encryption…')
      if (!await createVault(pass)) { toast('A passphrase already exists. Enter that one.'); return false }
    } else {
      const pass = await askText('Encryption passphrase', 'Unlock')
      if (!pass) return false
      if (!await openVault(pass)) { toast('Wrong passphrase'); return false }
    }
  } catch { toast('Connect to the internet to set up encryption'); return false }
  await openAll()
  await protectPending()
  return true
}
