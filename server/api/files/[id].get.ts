export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const row = await db(event).prepare('SELECT data FROM files WHERE user_id = ? AND id = ?').bind(u.id, getRouterParam(event, 'id')).first()
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  return { data: row.data }
})
