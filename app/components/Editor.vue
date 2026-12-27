<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { store, touch, addFile, getFile } from '~/composables/useStore'
import { vault, encrypt, decrypt, isEncrypted } from '~/composables/useVault'
import { ui, unlock, ensureKey, toast } from '~/composables/useUi'
import { useNoteActions } from '~/composables/useActions'
import { renderMarkdown, toggleTask } from '~/utils/markdown'
import { copyText } from '~/composables/useCopy'

const props = defineProps({ id: String })
const router = useRouter()
const { options, folders } = useNoteActions()
const note = computed(() => { const n = store.notes[props.id]; return n && !n.purged && !n.deletedAt ? n : null })
const hidden = computed(() => note.value?.locked && (ui.unlockedNote !== props.id || note.value.sealed))

const reading = ref(ui.fresh !== props.id && !!note.value?.body)
const area = ref(), titleEl = ref(), view = ref(), picker = ref()

/* undo / redo */
const history = ref([]), at = ref(0)
let timer
const snapshot = () => ({ title: note.value.title, body: note.value.body })
function record() {
  clearTimeout(timer); timer = null
  const s = snapshot(), last = history.value[at.value]
  if (last && last.title === s.title && last.body === s.body) return
  history.value = [...history.value.slice(0, at.value + 1), s].slice(-200)
  at.value = history.value.length - 1
}
const schedule = () => { clearTimeout(timer); timer = setTimeout(record, 400) }
function step(dir) {
  if (timer) record()
  const s = history.value[at.value + dir]
  if (!s) return
  at.value += dir
  touch(note.value, { ...s })
}
watch(() => note.value && !note.value.sealed, ready => { if (ready && !history.value.length) history.value = [snapshot()] }, { immediate: true })

function input(key, e) { touch(note.value, { [key]: e.target.value }); schedule() }
function write(body, from, to = from) {
  record()
  touch(note.value, { body })
  record()
  nextTick(() => { area.value?.focus({ preventScroll: true }); area.value?.setSelectionRange(from, to) })
}
const sel = () => area.value ? [area.value.selectionStart, area.value.selectionEnd] : [note.value.body.length, note.value.body.length]
function wrap(mark, end = mark, sample = 'text') {
  const b = note.value.body, [s, e] = sel(), mid = b.slice(s, e) || sample
  write(b.slice(0, s) + mark + mid + end + b.slice(e), s + mark.length, s + mark.length + mid.length)
}
function prefix(p) {
  const b = note.value.body, [s] = sel(), start = b.lastIndexOf('\n', s - 1) + 1
  write(b.slice(0, start) + p + b.slice(start), s + p.length)
}
function insert(text) {
  const b = note.value.body, [s, e] = sel(), before = b.slice(0, s), pad = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
  write(b.slice(0, s) + pad + text + '\n' + b.slice(e), s + pad.length + text.length + 1)
}
function keydown(e) {
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase()
  if (mod && k === 'z') { e.preventDefault(); step(e.shiftKey ? 1 : -1) }
  else if (mod && k === 'y') { e.preventDefault(); step(1) }
  else if (mod && k === 'b') { e.preventDefault(); wrap('**') }
  else if (mod && k === 'i') { e.preventDefault(); wrap('*') }
  else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target === area.value) {
    // Continue lists.
    const b = note.value.body, [s, end] = sel(), start = b.lastIndexOf('\n', s - 1) + 1
    const m = b.slice(start, s).match(/^(\s*)([-*+]|(\d+)\.)\s(\[[ xX]\]\s)?/)
    if (!m || s !== end) return
    e.preventDefault()
    if (b.slice(start, s) === m[0]) return write(b.slice(0, start) + b.slice(s), start)
    const next = '\n' + m[1] + (m[3] ? Number(m[3]) + 1 + '.' : m[2]) + ' ' + (m[4] ? '[ ] ' : '')
    write(b.slice(0, s) + next + b.slice(s), s + next.length)
  }
}

/* images */
async function shrink(file) {
  const img = await createImageBitmap(file)
  let side = 1400, q = 0.84, out = ''
  do {
    const k = Math.min(1, side / Math.max(img.width, img.height))
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) })
    const g = c.getContext('2d')
    g.fillStyle = '#FEFDF9'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
    out = c.toDataURL('image/jpeg', q)
    side *= 0.8; q -= 0.08
  } while (out.length > 1300000)
  return out
}
async function embed(data, alt) {
  const id = await addFile(note.value.locked && vault.open ? await encrypt(data) : data)
  insert(`![${alt}](file:${id})`)
  reading.value = true
}
async function attach(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try { await embed(await shrink(file), file.name.replace(/[[\]()]/g, '')) } catch { toast('Could not read that image') }
}
const draw = () => { ui.pad = { save: data => embed(data, 'drawing') } }

/* reading view */
const html = computed(() => renderMarkdown(note.value?.body))
watch([html, reading, view], async () => {
  await nextTick()
  for (const img of view.value?.querySelectorAll('img[data-file]:not([src])') || []) getFile(img.dataset.file).then(async d => {
    if (!d) return img.alt = 'Image not available offline'
    try { img.src = isEncrypted(d) ? await decrypt(d) : d } catch { img.alt = 'Image is locked' }
  })
}, { immediate: true, flush: 'post' })
async function tapView(e) {
  const wrapper = e.target.closest('[data-wrap]')
  if (wrapper) return wrapper.setAttribute('aria-pressed', wrapper.closest('.code').classList.toggle('wrap'))
  const button = e.target.closest('[data-copy]')
  if (button) {
    const ok = await copyText(button.closest('.code').querySelector('code').textContent)
    button.textContent = ok ? 'Copied ✓' : 'Failed'
    button.classList.toggle('done', ok)
    clearTimeout(button.timer)
    button.timer = setTimeout(() => { button.textContent = 'Copy'; button.classList.remove('done') }, 2000)
    return
  }
  const box = e.target.closest('input[data-task]')
  if (!box) return
  e.preventDefault()
  const index = [...view.value.querySelectorAll('input[data-task]')].indexOf(box)
  setTimeout(() => { record(); touch(note.value, { body: toggleTask(note.value.body, index) }); record() })
}

const words = computed(() => (note.value?.body.trim().match(/\S+/g) || []).length)
const status = computed(() => ({ syncing: 'Saving…', synced: 'Synced', offline: 'Saved offline', error: 'Saved on device', expired: 'Sign in to sync' })[store.sync] || 'Saved')
const back = () => window.history.state?.back ? router.back() : router.replace('/')
const reveal = async () => { if (await unlock() && (!vault.record && !note.value.sealed || await ensureKey())) ui.unlockedNote = props.id }
const esc = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) back() }

onMounted(() => {
  addEventListener('keydown', esc)
  if (ui.fresh === props.id) { ui.fresh = null; reading.value = false; nextTick(() => titleEl.value?.focus()) }
})
onBeforeUnmount(() => {
  removeEventListener('keydown', esc)
  clearTimeout(timer)
  const n = store.notes[props.id]
  // An untouched new note is dropped.
  if (n && !n.locked && !n.title.trim() && !n.body.replace(/^[-*]\s(\[ \])?\s*/gm, '').trim()) {
    if (n.createdAt === n.updatedAt) delete store.notes[n.id]; else touch(n, { purged: true, deletedAt: Date.now() })
  }
})
const TOOLS = [
  ['Smallcaps', 'Heading', () => prefix('## ')], ['TextBold', 'Bold', () => wrap('**')], ['TextItalic', 'Italic', () => wrap('*')],
  ['Menu', 'Bullet list', () => prefix('- ')], ['TaskSquare', 'Checklist', () => prefix('- [ ] ')], ['QuoteUp', 'Quote', () => prefix('> ')],
  ['Code1', 'Code', () => wrap('`', '`', 'code')], ['Link2', 'Link', () => wrap('[', '](https://)', 'link')]
]
</script>

<template>
  <section class="editor" :class="[note?.page.tint && 'tint-' + note.page.tint, note?.page.bg && 'bg-' + note.page.bg]" aria-label="Note">
    <header>
      <button class="btn back" aria-label="Back" @click="back"><Icon name="ArrowLeft" /></button>
      <span class="status">{{ status }}</span>
      <div v-if="note && !hidden" class="actions">
        <button class="btn" :aria-label="reading ? 'Write' : 'Read'" @click="reading = !reading"><Icon :name="reading ? 'Edit2' : 'Eye'" /></button>
        <button class="btn" :class="{ on: note.pin }" aria-label="Pin note" :aria-pressed="note.pin" @click="touch(note, { pin: !note.pin })"><Icon name="Star1" /></button>
        <button class="btn" aria-label="Note options" @click="options(note)"><Icon name="More" /></button>
      </div>
    </header>

    <div v-if="!note" class="scroll"><p class="empty">This note is no longer here.</p></div>
    <div v-else-if="hidden" class="scroll"><div class="empty"><span class="tile"><Icon name="Lock1" /></span><p>This note is locked.</p><button class="wide teal" @click="reveal">Unlock</button></div></div>
    <template v-else>
      <div class="scroll">
        <div class="page">
          <div class="grow title" :data-value="note.title"><textarea ref="titleEl" rows="1" placeholder="Untitled" aria-label="Title" :value="note.title" @input="input('title', $event)" @keydown.enter.prevent="reading = false; nextTick(() => area.focus())" /></div>
          <div class="row"><span>{{ words }} {{ words === 1 ? 'word' : 'words' }}</span><button class="drop" aria-haspopup="dialog" @click="folders(note)">{{ note.folder }}<Icon name="ArrowDown2" /></button></div>
          <div v-if="reading" ref="view" class="md" @click="tapView" v-html="html || '<p>Nothing written yet.</p>'" />
          <div v-else class="grow body" :data-value="note.body"><textarea ref="area" placeholder="Write here. Markdown works." aria-label="Note text" :value="note.body" @input="input('body', $event)" @keydown="keydown" /></div>
        </div>
      </div>
      <div class="floatbar" role="toolbar" aria-label="Editing" @pointerdown.prevent>
        <button aria-label="Attach image" @click="picker.click()"><Icon name="AttachCircle" /></button>
        <button aria-label="Draw" @click="draw"><Icon name="Brush2" /></button>
        <button aria-label="Undo" :disabled="at < 1" @click="step(-1)"><Icon name="ArrowRotateLeft" /></button>
        <button aria-label="Redo" :disabled="at >= history.length - 1" @click="step(1)"><Icon name="ArrowRotateRight" /></button>
        <template v-if="!reading">
          <span class="sep" />
          <button v-for="[icon, label, run] in TOOLS" :key="label" :aria-label="label" @click="run"><Icon :name="icon" /></button>
        </template>
      </div>
      <input ref="picker" type="file" accept="image/*" hidden @change="attach">
    </template>
  </section>
</template>
