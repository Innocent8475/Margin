export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const b = await readBody(event)
  await throttle(event, u.email)
  if (await hash(String(b.password || ''), u.salt) !== u.pass) return failed(event, u.email)
  const d = db(event)
  await d.batch(['notes', 'files', 'sessions', 'oauth_grants', 'oauth_codes', 'vaults'].map(t => d.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(u.id))
    .concat(d.prepare('DELETE FROM users WHERE id = ?').bind(u.id)))
  deleteCookie(event, 'margin_session', { path: '/' })
  return { ok: true }
})
