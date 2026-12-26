export default defineNuxtPlugin(() => {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__install = e })
})
