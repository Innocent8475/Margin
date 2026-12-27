<script setup>
import { useCopy } from '~/composables/useCopy'
defineProps({ text: String })
const { state, copy } = useCopy()
</script>
<template>
  <button type="button" class="wide" :class="{ teal: state === 'done' }" aria-live="polite" @click="copy(text)">
    <Icon :name="state === 'done' ? 'TickSquare' : 'Copy'" />{{ state === 'done' ? 'Copied' : state === 'failed' ? 'Press and hold the text to copy' : 'Copy' }}
  </button>
</template>
