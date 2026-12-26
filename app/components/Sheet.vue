<script setup>
import { ref, watch, nextTick } from 'vue'
import { ui, closeSheet } from '~/composables/useUi'

const dlg = ref(), input = ref(), value = ref(''), drag = ref(0)
let startY = null, openedAt = 0
// The finger lifting from a long press must not click what just appeared.
const guard = e => { if (Date.now() - openedAt < 350) { e.preventDefault(); e.stopPropagation() } }
const route = useRoute()
watch(() => route.fullPath, closeSheet)
watch(() => ui.sheet, async s => {
  await nextTick()
  if (!s) { if (dlg.value.open) dlg.value.close(); return }
  value.value = s.value || ''; drag.value = 0
  if (!dlg.value.open) { openedAt = Date.now(); dlg.value.showModal() }
  await nextTick(); input.value?.focus()
})
const down = e => { startY = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }
const move = e => { if (startY !== null) drag.value = Math.max(0, e.clientY - startY) }
const up = () => { if (startY === null) return; startY = null; if (drag.value > 90) closeSheet(); drag.value = 0 }
const pick = item => { if (!item.keep) closeSheet(); item.run() }
const submit = () => { const s = ui.sheet; if (!value.value.trim()) return; closeSheet(); s.submit(value.value.trim()) }
const backdrop = e => { if (e.target === dlg.value) closeSheet() }
const TINTS = ['', 'sand', 'sage', 'sky', 'rose', 'lilac']
const BGS = ['', 'ruled', 'grid', 'dots', 'waves', 'leaves']
const copy = text => navigator.clipboard.writeText(text)
</script>

<template>
  <dialog ref="dlg" class="sheet" aria-labelledby="sheet-title" :style="drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : null" @close="closeSheet" @click.capture="guard" @click="backdrop">
    <template v-if="ui.sheet">
      <div class="grab" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
        <span class="handle" aria-hidden="true" />
        <span id="sheet-title" class="label">{{ ui.sheet.title }}</span>
      </div>
      <div class="sheet-body">
        <p v-if="ui.sheet.text" class="note-text" :class="{ phrase: ui.sheet.copy }">{{ ui.sheet.text }}</p>
        <button v-if="ui.sheet.copy" class="wide" @click="copy(ui.sheet.text)"><Icon name="Copy" />Copy</button>

        <form v-if="ui.sheet.submit" @submit.prevent="submit">
          <input ref="input" v-model="value" class="field" :type="ui.sheet.type || 'text'" :maxlength="ui.sheet.max || 200" :aria-label="ui.sheet.title" :placeholder="ui.sheet.placeholder" required>
          <button class="wide teal">{{ ui.sheet.action }}</button>
        </form>

        <template v-if="ui.sheet.page">
          <div class="swatches" role="group" aria-label="Page colour">
            <button v-for="t in TINTS" :key="t" class="swatch" :class="t && 'tint-' + t" :aria-pressed="(ui.sheet.page.page.tint || '') === t" :aria-label="t || 'No colour'" @click="ui.sheet.set({ tint: t })" />
          </div>
          <div class="swatches" role="group" aria-label="Page background">
            <button v-for="b in BGS" :key="b" class="swatch tall" :class="b && 'bg-' + b" :aria-pressed="(ui.sheet.page.page.bg || '') === b" @click="ui.sheet.set({ bg: b })"><span>{{ b || 'plain' }}</span></button>
          </div>
        </template>

        <div v-if="ui.sheet.items" class="panel">
          <button v-for="item in ui.sheet.items" :key="item.label" class="item" :role="item.checked === undefined ? undefined : 'radio'" :aria-checked="item.checked" @click="pick(item)">
            <span v-if="item.icon" class="tile" :class="{ t: item.tone }"><Icon :name="item.icon" /></span>
            <span class="txt"><b>{{ item.label }}</b><small v-if="item.hint">{{ item.hint }}</small></span>
          </button>
        </div>
      </div>
    </template>
  </dialog>
</template>
