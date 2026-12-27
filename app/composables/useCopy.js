import { ref } from 'vue'

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch {}
  // Fallback for browsers without clipboard permission (or plain http).
  const t = document.createElement('textarea')
  t.value = text; t.style.cssText = 'position:fixed;opacity:0'
  ;(document.querySelector('dialog[open]') || document.body).appendChild(t)
  t.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch {}
  t.remove()
  return ok
}
/** state: '' | 'done' | 'failed', reset after two seconds. */
export function useCopy() {
  const state = ref('')
  let timer
  async function copy(text) {
    state.value = await copyText(text) ? 'done' : 'failed'
    clearTimeout(timer); timer = setTimeout(() => state.value = '', 2000)
  }
  return { state, copy }
}
