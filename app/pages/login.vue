<script setup>
import { ref, reactive } from 'vue'
import { signedIn, store } from '~/composables/useStore'

const mode = ref('in') // in | up | phrase
const form = reactive({ name: '', email: '', password: '', phrase: '', wantPhrase: true, remember: true })
const error = ref(''), busy = ref(false), issued = ref(null)

async function submit() {
  busy.value = true; error.value = ''
  try {
    const { wantPhrase, ...rest } = form
    const body = mode.value === 'up' ? { name: form.name, email: form.email, password: form.password, phrase: wantPhrase, remember: form.remember }
      : mode.value === 'in' ? { email: form.email, password: form.password, remember: form.remember }
      : { email: form.email, phrase: form.phrase, remember: form.remember }
    const res = await $fetch(mode.value === 'up' ? '/api/auth/register' : '/api/auth/login', { method: 'POST', body })
    if (res.phrase) { issued.value = res; return }
    await enter(res.user, mode.value === 'up')
  } catch (e) {
    error.value = e?.data?.statusMessage || 'Could not reach the server. Check your connection.'
  } finally { busy.value = false }
}
async function enter(user, isNew) {
  store.sync = 'idle'
  await signedIn(user, isNew)
  await navigateTo('/', { replace: true })
}
const copy = () => navigator.clipboard.writeText(issued.value.phrase)
</script>

<template>
  <main class="auth">
    <div class="auth-in">
      <Logo />
      <template v-if="issued">
        <h1>Keep this<br>safe.</h1>
        <p>These 12 words sign you in if you forget your password. They are shown only once.</p>
        <p class="note-text phrase">{{ issued.phrase }}</p>
        <button class="wide" @click="copy"><Icon name="Copy" />Copy</button>
        <button class="wide teal" @click="enter(issued.user, true)">I saved it</button>
      </template>
      <template v-else>
        <h1>{{ mode === 'up' ? 'Make your' : 'Welcome' }}<br>{{ mode === 'up' ? 'account.' : 'back.' }}</h1>
        <form @submit.prevent="submit">
          <label v-if="mode === 'up'">Name<input v-model="form.name" class="field" autocomplete="name" required></label>
          <label>Email<input v-model="form.email" class="field" type="email" autocomplete="email" required></label>
          <label v-if="mode !== 'phrase'">Password<input v-model="form.password" class="field" type="password" :autocomplete="mode === 'up' ? 'new-password' : 'current-password'" :minlength="mode === 'up' ? 8 : 1" required></label>
          <label v-else>Recovery phrase<textarea v-model="form.phrase" class="field" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" required /></label>
          <label v-if="mode === 'up'" class="tick"><input v-model="form.wantPhrase" type="checkbox">Give me a recovery phrase</label>
          <label class="tick"><input v-model="form.remember" type="checkbox">Keep me signed in</label>
          <p class="err" role="alert">{{ error }}</p>
          <button class="wide teal" :disabled="busy">{{ busy ? 'Please wait…' : mode === 'up' ? 'Create account' : 'Sign in' }}</button>
        </form>
        <button class="link" @click="mode = mode === 'up' ? 'in' : 'up'; error = ''">{{ mode === 'up' ? 'I have an account' : 'Create an account' }}</button>
        <button v-if="mode !== 'up'" class="link" @click="mode = mode === 'phrase' ? 'in' : 'phrase'; error = ''">{{ mode === 'phrase' ? 'Use my password' : 'Use recovery phrase' }}</button>
      </template>
    </div>
  </main>
</template>
