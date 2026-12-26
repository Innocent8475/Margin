import { store } from '~/composables/useStore'
export default defineNuxtRouteMiddleware(to => {
  if (!store.ready) return
  if (!store.user && to.path !== '/login') return navigateTo('/login', { replace: true })
  if (store.user && to.path === '/login' && store.sync !== 'expired') return navigateTo('/', { replace: true })
})
