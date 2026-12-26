// Reject cross-site writes.
export default defineEventHandler(event => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(event.method) || !event.path.startsWith('/api/')) return
  const origin = getHeader(event, 'origin')
  if (origin && new URL(origin).host !== getHeader(event, 'host')) throw createError({ statusCode: 403, statusMessage: 'Bad origin' })
})
