export default defineEventHandler(async event => {
  const u = await requireUser(event)
  await db(event).prepare('DELETE FROM files WHERE user_id = ? AND id = ?').bind(u.id, getRouterParam(event, 'id')).run()
  return { ok: true }
})
