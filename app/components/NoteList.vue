<script setup>
import { ref, computed, watch, nextTick, onMounted, onUpdated, onBeforeUnmount } from 'vue'
import { store, touch, touchMeta } from '~/composables/useStore'
import { useNoteActions } from '~/composables/useActions'
import { plain } from '~/utils/markdown'

const props = defineProps({ notes: Array, trash: Boolean, active: String })
const { open, options, trashOptions } = useNoteActions()

// Hold to lift. Release without moving for options; move to reorder.
const drag = ref(null) // { id, order: [ids], x, y, w, moved }
const shown = computed(() => drag.value ? drag.value.order.map(id => store.notes[id]).filter(Boolean) : props.notes)
const listEl = ref()
let timer, press, suppress = false

function down(e, n) {
  if (e.button) return
  suppress = false
  const el = e.currentTarget, x = e.clientX, y = e.clientY
  press = { x, y, id: e.pointerId }
  timer = setTimeout(() => {
    const r = el.getBoundingClientRect()
    suppress = true
    drag.value = { id: n.id, order: props.notes.map(v => v.id), dx: x - r.left, dy: y - r.top, x, y, w: r.width, moved: false }
    navigator.vibrate?.(15)
  }, 380)
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', cancel)
}
function move(e) {
  if (e.pointerId !== press.id) return
  const far = Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8
  const d = drag.value
  if (!d) { if (far) { clearTimeout(timer); suppress = true; end() } return }
  if (far) d.moved = true
  if (!d.moved || props.trash) return
  d.x = e.clientX; d.y = e.clientY
  const scroller = listEl.value.$el.closest('.scroll'), box = scroller.getBoundingClientRect()
  if (e.clientY < box.top + 60) scroller.scrollTop -= 12
  else if (e.clientY > box.bottom - 60) scroller.scrollTop += 12
  const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-id]')?.dataset.id
  if (!over || over === d.id || store.notes[over].pin !== store.notes[d.id].pin) return
  const from = d.order.indexOf(d.id), to = d.order.indexOf(over)
  if (to < 0 || d.last === over) return
  d.order.splice(to, 0, ...d.order.splice(from, 1))
  d.last = over
  setTimeout(() => { if (drag.value) drag.value.last = null }, 220)
}
function up() {
  clearTimeout(timer)
  const d = drag.value
  end()
  if (!d) return
  drag.value = null
  const n = store.notes[d.id]
  if (!d.moved) return props.trash ? trashOptions(n) : options(n)
  if (!props.trash) commit(d.order)
}
function cancel() { clearTimeout(timer); drag.value = null; end() }
function end() {
  removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel)
}
function commit(ids) {
  // Hand the existing order values out again in the new sequence.
  const values = ids.map(id => store.notes[id].order).sort((a, b) => b - a)
  for (let i = 1; i < values.length; i++) if (values[i] >= values[i - 1]) values[i] = values[i - 1] - 1
  ids.forEach((id, i) => { if (store.notes[id].order !== values[i]) touch(store.notes[id], { order: values[i] }) })
  if (store.meta.settings.sort !== 'Manual') { store.meta.settings.sort = 'Manual'; touchMeta() }
}

// Grid view packs cards of different heights: each card spans as many 1px rows as it is tall.
let sizes
const span = el => el.style.gridRowEnd = store.meta.settings.grid ? `span ${Math.ceil(el.offsetHeight) + 12}` : ''
function measure() {
  if (!sizes) return
  sizes.disconnect()
  for (const el of listEl.value?.$el.querySelectorAll(':scope > .card') || []) { span(el); sizes.observe(el) }
}
onMounted(() => { sizes = new ResizeObserver(entries => entries.forEach(e => span(e.target))); measure() })
onUpdated(measure)
watch(() => store.meta.settings.grid, () => nextTick(measure))
onBeforeUnmount(() => sizes?.disconnect())

const block = e => { if (drag.value) e.preventDefault() }
onMounted(() => listEl.value.$el.addEventListener('touchmove', block, { passive: false }))
onBeforeUnmount(() => { cancel(); listEl.value?.$el.removeEventListener('touchmove', block) })

function click(n) {
  if (suppress) { suppress = false; return }
  props.trash ? trashOptions(n) : open(n)
}
const context = n => { if (!drag.value) props.trash ? trashOptions(n) : options(n) }
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
</script>

<template>
  <TransitionGroup ref="listEl" tag="div" name="move" class="list" :class="{ grid: store.meta.settings.grid }">
    <div v-for="n in shown" :key="n.id" :data-id="n.id" role="button" tabindex="0"
      class="card" :class="[n.page.tint && 'tint-' + n.page.tint, n.page.bg && 'bg-' + n.page.bg, { pin: n.pin, ghost: drag?.id === n.id, active: active === n.id }]"
      @pointerdown="down($event, n)" @click="click(n)" @keydown.enter="click(n)" @contextmenu.prevent="context(n)">
      <h2>{{ n.title || 'Untitled' }}</h2>
      <p v-if="n.locked" class="locked"><Icon name="Lock1" />Locked</p>
      <p v-else-if="store.meta.settings.previews">{{ plain(n.body.slice(0, 400)) }}</p>
      <div class="meta"><b>{{ n.folder }}</b><span>{{ n.pin ? 'Pinned · ' : '' }}{{ day(n.updatedAt) }}</span></div>
    </div>
  </TransitionGroup>
  <Teleport to="body">
    <div v-if="drag?.moved && !trash" class="card float" :style="{ left: drag.x - drag.dx + 'px', top: drag.y - drag.dy + 'px', width: drag.w + 'px' }">
      <h2>{{ store.notes[drag.id].title || 'Untitled' }}</h2>
      <div class="meta"><b>{{ store.notes[drag.id].folder }}</b></div>
    </div>
  </Teleport>
</template>
