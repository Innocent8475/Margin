<script setup>
import { ref, watch, nextTick } from 'vue'
import { ui } from '~/composables/useUi'
const dlg = ref(), canvas = ref(), color = ref('#111B2D'), size = ref(3), erasing = ref(false), strokes = ref([])
const COLORS = ['#111B2D', '#12756A', '#D65B34', '#F2B832']
let ctx, current = null
watch(() => ui.pad, async p => {
  await nextTick()
  if (!p) return
  dlg.value.showModal(); strokes.value = []; erasing.value = false
  await new Promise(requestAnimationFrame)
  const c = canvas.value, r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1)
  c.width = r.width * k; c.height = r.height * k
  ctx = c.getContext('2d'); ctx.scale(k, k); paint()
})
function paint() {
  const c = canvas.value
  ctx.fillStyle = '#FEFDF9'; ctx.fillRect(0, 0, c.width, c.height)
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const s of strokes.value) {
    ctx.strokeStyle = s.color; ctx.lineWidth = s.size; ctx.beginPath()
    s.points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : (ctx.moveTo(x, y), ctx.lineTo(x + 0.1, y)))
    ctx.stroke()
  }
}
const point = e => { const r = canvas.value.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
function down(e) {
  canvas.value.setPointerCapture(e.pointerId)
  current = { id: e.pointerId, color: erasing.value ? '#FEFDF9' : color.value, size: erasing.value ? 24 : size.value, points: [point(e)] }
  strokes.value.push(current); paint()
}
function move(e) { if (current?.id === e.pointerId) { current.points.push(point(e)); paint() } }
const up = () => current = null
const close = () => { dlg.value.close(); ui.pad = null }
function save() {
  const p = ui.pad
  if (!strokes.value.length) return close()
  const data = canvas.value.toDataURL('image/png')
  close(); p.save(data.length < 1300000 ? data : canvas.value.toDataURL('image/jpeg', 0.8))
}
</script>
<template>
  <dialog ref="dlg" class="pad" aria-label="Drawing" @cancel.prevent="close">
    <header>
      <button class="btn" aria-label="Cancel drawing" @click="close"><Icon name="CloseSquare" /></button>
      <div class="actions">
        <button class="btn" aria-label="Undo stroke" @click="strokes.pop(); paint()"><Icon name="ArrowRotateLeft" /></button>
        <button class="btn" aria-label="Clear" @click="strokes = []; paint()"><Icon name="Trash" /></button>
        <button class="btn teal" aria-label="Add drawing" @click="save"><Icon name="TickSquare" /></button>
      </div>
    </header>
    <canvas ref="canvas" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" />
    <div class="inks">
      <button v-for="c in COLORS" :key="c" class="ink" :style="{ background: c }" :aria-pressed="!erasing && color === c" :aria-label="'Ink ' + c" @click="color = c; erasing = false" />
      <button v-for="s in [3, 7]" :key="s" class="btn" :class="{ on: size === s }" :aria-label="s === 3 ? 'Thin' : 'Thick'" @click="size = s"><i :style="{ width: s * 2 + 'px', height: s * 2 + 'px' }" /></button>
      <button class="btn" :class="{ on: erasing }" aria-label="Eraser" @click="erasing = !erasing"><Icon name="Eraser" /></button>
    </div>
  </dialog>
</template>
