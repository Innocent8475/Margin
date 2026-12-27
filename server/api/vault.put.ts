export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const { record, previous } = await readBody(event)
  const fields = ['id', 'salt', 'iv', 'key']
  if (record?.v !== 1 || !fields.every(f => typeof record[f] === 'string' && record[f].length < 200) || !(record.iterations >= 100000))
    throw createError({ statusCode: 400, statusMessage: 'Invalid encryption record' })
  const d = db(event)
  // Create once; replace only when the caller holds the current version.
  if (!previous) await d.prepare('INSERT OR IGNORE INTO vaults (user_id, data) VALUES (?, ?)').bind(u.id, JSON.stringify(record)).run()
  else await d.prepare("UPDATE vaults SET data = ? WHERE user_id = ? AND json_extract(data, '$.iv') = ? AND json_extract(data, '$.id') = ?")
    .bind(JSON.stringify(record), u.id, String(previous), record.id).run()
  const row = await d.prepare('SELECT data FROM vaults WHERE user_id = ?').bind(u.id).first()
  return { vault: JSON.parse(row.data) }
})
