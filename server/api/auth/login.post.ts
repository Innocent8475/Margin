export default defineEventHandler(async event => {
  const b = await readBody(event)
  const email = emailNorm(b.email)
  await throttle(event, email)
  const u = await db(event).prepare('SELECT * FROM users WHERE email = ?').bind(email).first()
  const usePhrase = !!b.phrase
  const ok = usePhrase
    ? u?.phrase && await hash(phraseNorm(b.phrase), u.phrase_salt) === u.phrase
    : u && await hash(String(b.password || ''), u.salt) === u.pass
  if (!ok) return failed(event, email)
  await passed(event, email)
  await startSession(event, u.id, b.remember !== false, usePhrase)
  return { user: publicUser({ ...u, recovered: usePhrase }) }
})
