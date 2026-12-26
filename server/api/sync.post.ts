export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const b = await readBody(event)
  const d = db(event)
  const incoming = (Array.isArray(b.notes) ? b.notes : []).slice(0, 50)
  const writes: any[] = []
  if (incoming.length) {
    writes.push(d.prepare('UPDATE users SET seq = seq + 1 WHERE id = ?').bind(u.id))
    for (const n of incoming) {
      const data = JSON.stringify(n)
      if (typeof n?.id !== 'string' || !Number.isFinite(n.updatedAt) || data.length > 600000)
        throw createError({ statusCode: 400, statusMessage: 'A note is too large or malformed' })
      writes.push(d.prepare(
        `INSERT INTO notes (user_id, id, data, updated_at, seq) VALUES (?1, ?2, ?3, ?4, (SELECT seq FROM users WHERE id = ?1))
         ON CONFLICT(user_id, id) DO UPDATE SET data = ?3, updated_at = ?4, seq = excluded.seq WHERE ?4 >= notes.updated_at`
      ).bind(u.id, n.id, data, n.updatedAt))
    }
  }
  if (b.meta && Number.isFinite(b.meta.at) && JSON.stringify(b.meta).length < 50000)
    writes.push(d.prepare('UPDATE users SET meta = ?1, meta_at = ?2 WHERE id = ?3 AND meta_at <= ?2').bind(JSON.stringify(b.meta), b.meta.at, u.id))
  if (writes.length) await d.batch(writes)
  const since = Number(b.since) || 0
  const [user, rows] = await d.batch([
    d.prepare('SELECT seq, meta FROM users WHERE id = ?').bind(u.id),
    d.prepare('SELECT data FROM notes WHERE user_id = ? AND seq > ?').bind(u.id, since)
  ])
  return {
    seq: user.results[0].seq,
    meta: user.results[0].meta ? JSON.parse(user.results[0].meta) : null,
    notes: rows.results.map((r: any) => JSON.parse(r.data))
  }
})
