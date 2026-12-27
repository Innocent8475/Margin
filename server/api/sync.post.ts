export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const b = await readBody(event)
  const d = db(event)
  const incoming = (Array.isArray(b.notes) ? b.notes : []).slice(0, 50)
  const writes: any[] = []
  if (incoming.length) {
    writes.push(d.prepare('UPDATE users SET seq = seq + 1 WHERE id = ?').bind(u.id))
    const olds = await d.batch(incoming.map((n: any) => d.prepare('SELECT data FROM notes WHERE user_id = ? AND id = ?').bind(u.id, String(n?.id))))
    const upsert = (n: any) => d.prepare(
      `INSERT INTO notes (user_id, id, data, updated_at, seq) VALUES (?1, ?2, ?3, ?4, (SELECT seq FROM users WHERE id = ?1))
       ON CONFLICT(user_id, id) DO UPDATE SET data = ?3, updated_at = ?4, seq = excluded.seq WHERE ?4 >= notes.updated_at`
    ).bind(u.id, n.id, JSON.stringify(n), n.updatedAt)
    for (const [i, n] of incoming.entries()) {
      // "base" is the server version the device edited. If the server moved on since
      // (another device or an AI app), keep that version as a copy instead of losing it.
      const base = n?.base
      if (n) delete n.base
      const old = olds[i].results[0] ? JSON.parse(olds[i].results[0].data) : null
      if (old && base && old.updatedAt !== base && old.updatedAt !== n.updatedAt && !old.purged && !n.purged && (old.body !== n.body || old.title !== n.title || old.enc !== n.enc)) {
        writes.push(upsert({ ...old, id: `${old.id}-c${old.updatedAt.toString(36)}`, title: (old.title || 'Untitled') + ' (other version)', order: old.order - 1, pin: false }))
        n.updatedAt = Math.max(n.updatedAt, old.updatedAt + 1)
      }
      const data = JSON.stringify(n)
      if (typeof n?.id !== 'string' || !Number.isFinite(n.updatedAt) || data.length > 900000)
        throw createError({ statusCode: 400, statusMessage: 'A note is too large or malformed' })
      writes.push(upsert(n))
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
