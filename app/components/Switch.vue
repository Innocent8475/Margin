<script setup>
defineProps({ label: String, hint: String, icon: String, modelValue: Boolean })
const emit = defineEmits(['toggle'])
// Show the saved value until the change is accepted (a PIN may be required first).
const change = (e, current) => { const next = e.target.checked; e.target.checked = current; emit('toggle', next) }
</script>
<template>
  <label class="item">
    <span class="tile"><Icon :name="icon" /></span>
    <span class="txt"><b>{{ label }}</b><small>{{ hint }}</small></span>
    <input class="sw" type="checkbox" role="switch" :checked="modelValue" @change="change($event, modelValue)">
  </label>
</template>
