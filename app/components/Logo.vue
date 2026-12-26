<script setup>
defineProps({ big: Boolean })
</script>
<template>
  <span class="brand" :class="{ big }">
    <svg class="logo" viewBox="0 0 100 100" fill="none" stroke-width="9" stroke-linecap="round" aria-hidden="true"><path stroke="#F2B832" d="M30 16V84" /><path stroke="currentColor" d="M48 30H82M48 50H82M48 70H68" /></svg>
    Margin
  </span>
</template>
