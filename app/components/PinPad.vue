<script setup>
import { ref, watch, nextTick } from 'vue'
import { ui } from '~/composables/useUi'
const dlg = ref()
watch(() => ui.pin, async p => { await nextTick(); if (p && !dlg.value.open) dlg.value.showModal() })
function finish(v) {
  const p = ui.pin
  if (!p) return
  dlg.value.close(); ui.pin = null
  setTimeout(() => p.done(v))
}
</script>
<template>
  <dialog ref="dlg" class="alert pin" aria-labelledby="pin-title" @cancel.prevent="finish(null)">
    <template v-if="ui.pin">
      <h2 id="pin-title">{{ ui.pin.title }}</h2>
      <Keypad :key="ui.pin.title" :check="ui.pin.check" @done="finish" />
      <button class="wide" @click="finish(null)">Cancel</button>
    </template>
  </dialog>
</template>
