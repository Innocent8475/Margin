import { reactive } from 'vue'
import { store, touchMeta, pinHash, uid } from './useStore'

export const ui = reactive({ sheet: null, alert: null, pad: null, pin: null, toast: null, unlockedApp: false, fresh: null, unlockedNote: null })

export const openSheet = sheet => { ui.sheet = sheet }
export const closeSheet = () => { ui.sheet = null }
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
