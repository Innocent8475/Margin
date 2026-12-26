export default defineEventHandler(async event => {
  const u = await requireUser(event)
  await db(event).prepare('DELETE FROM oauth_grants WHERE id = ? AND user_id = ?').bind(getRouterParam(event, 'id'), u.id).run()
  return { ok: true }
})
