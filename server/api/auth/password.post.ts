export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const b = await readBody(event)
  const next = String(b.next || '')
  if (next.length < 8) throw createError({ statusCode: 400, statusMessage: 'Use 8+ characters' })
  if (!u.recovered) {
    await throttle(event, u.email)
    if (await hash(String(b.current || ''), u.salt) !== u.pass) return failed(event, u.email)
  }
  const salt = random()
  await db(event).batch([
    db(event).prepare('UPDATE users SET salt = ?, pass = ? WHERE id = ?').bind(salt, await hash(next, salt), u.id),
    db(event).prepare('DELETE FROM sessions WHERE user_id = ? AND hash != ?').bind(u.id, u.session),
    db(event).prepare('DELETE FROM oauth_grants WHERE user_id = ?').bind(u.id),
    db(event).prepare('DELETE FROM oauth_codes WHERE user_id = ?').bind(u.id),
    db(event).prepare('UPDATE sessions SET recovered = 0 WHERE hash = ?').bind(u.session)
  ])
  return { ok: true }
})
