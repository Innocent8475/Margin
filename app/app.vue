<script setup>
import { onMounted, watchEffect } from 'vue'
import { store, boot, sync, persist } from '~/composables/useStore'
import { ui } from '~/composables/useUi'

const route = useRoute()
watchEffect(() => {
  const s = store.meta.settings, r = document.documentElement
  r.dataset.theme = s.dark ? 'dark' : 'light'
  r.toggleAttribute('data-still', s.still)
  r.style.setProperty('--read', { Small: '15px', Medium: '17px', Large: '20px' }[s.size] || '17px')
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', s.dark ? '#111621' : '#F6F1E7')
})

onMounted(async () => {
  // Keep the app inside the visible area so headers stay put when the keyboard opens.
  const vv = window.visualViewport
  const fit = () => {
    document.documentElement.style.setProperty('--vvh', (vv?.height || innerHeight) + 'px')
    document.documentElement.style.setProperty('--vvt', (vv?.offsetTop || 0) + 'px')
  }
  fit(); vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); addEventListener('resize', fit)

  // No pinch zoom, no stray context menus or image dragging.
  const stop = e => e.preventDefault()
  document.addEventListener('gesturestart', stop)
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault() }, { passive: false })
  addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault() }, { passive: false })
  document.addEventListener('contextmenu', e => { if (!e.target.closest('input, textarea, .md')) e.preventDefault() })
  document.addEventListener('dragstart', stop)

  let hiddenAt = 0
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); persist(); return }
    if (Date.now() - hiddenAt > 30000) { ui.unlockedApp = false; ui.unlockedNote = null; if (store.meta.settings.lockApp) ui.sheet = null }
    sync()
  })
  addEventListener('pagehide', persist)
  addEventListener('online', sync)
  addEventListener('offline', () => store.sync = 'offline')
  setInterval(() => { if (!document.hidden) sync() }, 30000)

  await boot()
  if (!store.user && route.path !== '/login') await navigateTo('/login', { replace: true })
  else if (store.user && route.path === '/login') await navigateTo('/', { replace: true })
  if ('serviceWorker' in navigator && !import.meta.dev) navigator.serviceWorker.register('/sw.js').catch(() => {})
})
</script>

<template>
  <div id="frame">
    <div v-if="!store.ready" class="boot">
      <Logo big />
      <div class="boot-skel"><div v-for="i in 3" :key="i" class="skel"><i /><i /><i /></div></div>
    </div>
    <LockScreen v-else-if="store.user && store.meta.settings.lockApp && store.meta.settings.pin && !ui.unlockedApp" />
    <NuxtPage v-else />
    <Sheet />
    <AlertBox />
    <PinPad />
    <DrawPad />
    <Transition name="rise"><div v-if="ui.toast" class="toast" role="status">
      <span>{{ ui.toast.text }}</span>
      <button v-if="ui.toast.undo" @click="ui.toast.undo(); ui.toast = null">Undo</button>
    </div></Transition>
  </div>
</template>
