// The stored key is wrapped with the user's passphrase; the server cannot open it.
export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const row = await db(event).prepare('SELECT data FROM vaults WHERE user_id = ?').bind(u.id).first()
  return { vault: row ? JSON.parse(row.data) : null }
})
