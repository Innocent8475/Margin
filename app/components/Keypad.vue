<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
const props = defineProps({ check: Function })
const emit = defineEmits(['done'])
const value = ref(''), error = ref(''), busy = ref(false)
let tries = 0
async function press(k) {
  if (busy.value) return
  if (k === 'del') { value.value = value.value.slice(0, -1); return }
  if (value.value.length >= 4) return
  value.value += k; error.value = ''
  if (value.value.length < 4) return
  busy.value = true
  const pin = value.value
  if (!props.check || await props.check(pin)) { busy.value = false; value.value = ''; emit('done', pin); return }
  tries++
  error.value = tries >= 5 ? 'Too many tries. Wait 30 seconds.' : 'Wrong PIN'
  setTimeout(() => { value.value = ''; busy.value = false; if (tries >= 5) { tries = 0; error.value = '' } }, tries >= 5 ? 30000 : 400)
}
const key = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del') }
onMounted(() => addEventListener('keydown', key))
onBeforeUnmount(() => removeEventListener('keydown', key))
</script>
<template>
  <div class="keypad">
    <div class="pins" :aria-label="value.length + ' of 4 digits entered'"><i v-for="i in 4" :key="i" :class="{ on: value.length >= i }" /></div>
    <p class="err" role="alert">{{ error }}</p>
    <div class="keys">
      <button v-for="k in ['1','2','3','4','5','6','7','8','9','','0','del']" :key="k" type="button" :class="{ ghost: !k }" :disabled="!k" :aria-label="k === 'del' ? 'Delete digit' : k" @click="press(k)">{{ k === 'del' ? '⌫' : k }}</button>
    </div>
  </div>
</template>
