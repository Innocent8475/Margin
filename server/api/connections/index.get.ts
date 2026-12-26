export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const r = await db(event).prepare('SELECT id, client_name AS name, scope, used_at AS usedAt FROM oauth_grants WHERE user_id = ? AND refresh_expires > ? ORDER BY used_at DESC')
    .bind(u.id, Date.now()).all()
  return { connections: r.results }
})
