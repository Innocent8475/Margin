<script setup>
import { ref, watch, nextTick } from 'vue'
import { ui } from '~/composables/useUi'
const dlg = ref(), no = ref()
watch(() => ui.alert, async a => { await nextTick(); if (a) { dlg.value.showModal(); no.value.focus() } })
function answer(v) {
  const a = ui.alert
  if (!a) return
  dlg.value.close(); ui.alert = null; a.done(v)
}
</script>
<template>
  <dialog ref="dlg" class="alert" role="alertdialog" aria-labelledby="a-title" aria-describedby="a-text" @cancel.prevent="answer(false)">
    <template v-if="ui.alert">
      <div class="tile"><Icon :name="ui.alert.icon" /></div>
      <h2 id="a-title">{{ ui.alert.title }}</h2>
      <p id="a-text">{{ ui.alert.text }}</p>
      <div class="two"><button ref="no" class="wide" @click="answer(false)">Cancel</button><button class="wide ember" @click="answer(true)">{{ ui.alert.yes }}</button></div>
    </template>
  </dialog>
</template>
