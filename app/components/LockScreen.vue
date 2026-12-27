<script setup>
import { store, pinHash, signOut, touchMeta, sealAll } from '~/composables/useStore'
import { ui, openSheet, toast } from '~/composables/useUi'
const check = async v => await pinHash(v, store.meta.settings.pin.salt) === store.meta.settings.pin.hash
function forgot() {
  openSheet({ title: 'Account password', type: 'password', action: 'Remove PIN', submit: async password => {
    try {
      await $fetch('/api/auth/verify', { method: 'POST', body: { password } })
      await sealAll() // encrypted notes ask for the passphrase again
      store.meta.settings.pin = null; store.meta.settings.lockApp = false; touchMeta()
    } catch (e) { toast(e?.data?.statusMessage || 'Connect to the internet to reset') }
  } })
}
</script>
<template>
  <main class="lock">
    <Logo />
    <h1>Enter your<br>PIN.</h1>
    <Keypad v-if="!ui.pin && !ui.sheet" :check="check" @done="ui.unlockedApp = true" />
    <button class="link" @click="forgot">Forgot PIN?</button>
  </main>
</template>
