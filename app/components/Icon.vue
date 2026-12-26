<script setup>
import { ICONS } from '~/utils/icons'
defineProps({ name: { type: String, required: true } })
</script>
<template><svg class="ic" viewBox="0 0 24 24" fill="none" aria-hidden="true" v-html="ICONS[name]" /></template>
