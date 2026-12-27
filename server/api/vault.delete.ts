export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const b = await readBody(event)
  await throttle(event, u.email)
  if (await hash(String(b?.password || ''), u.salt) !== u.pass) return failed(event, u.email)
  await db(event).prepare('DELETE FROM vaults WHERE user_id = ?').bind(u.id).run()
  return { ok: true }
})
