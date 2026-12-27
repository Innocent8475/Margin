import type { H3Event } from 'h3'

export class Refused extends Error {}
const DEFAULTS = { dark: false, grid: false, folderGrid: false, previews: true, confirm: true, still: false, size: 'Medium', sort: 'Manual', lockApp: false, pin: null as any }
export const newId = () => Date.now().toString(36) + random(4)

/** Reads and writes one user's notes the same way the app's sync does. */
export function notebook(event: H3Event, userId: string) {
  const d = () => db(event)

  async function meta() {
    const u = await d().prepare('SELECT meta FROM users WHERE id = ?').bind(userId).first()
    const m = u?.meta ? JSON.parse(u.meta) : { folders: ['Study', 'Ideas', 'Personal'], settings: {}, at: 0 }
    return { ...m, settings: { ...DEFAULTS, ...m.settings } }
  }
  async function all(): Promise<any[]> {
    const r = await d().prepare('SELECT data FROM notes WHERE user_id = ?').bind(userId).all()
    return r.results.map((x: any) => JSON.parse(x.data)).filter((n: any) => !n.purged)
  }
  async function get(id: string, { trashed = false, locked = false } = {}) {
    const row = await d().prepare('SELECT data FROM notes WHERE user_id = ? AND id = ?').bind(userId, id).first()
    const n = row && JSON.parse(row.data)
    if (!n || n.purged) throw new Refused(`No note with id "${id}"`)
    if (!!n.deletedAt !== trashed) throw new Refused(trashed ? 'That note is not in the trash' : 'That note is in the trash. Restore it first.')
    if (n.locked && !locked) throw new Refused('That note is locked with a PIN. Only the app can open it.')
    return n
  }
  const stamp = (n: any) => ({ ...n, updatedAt: Math.max(Date.now(), (n.updatedAt || 0) + 1) })

  async function save(notes: any[], nextMeta?: any) {
    const writes: any[] = []
    if (notes.length) writes.push(d().prepare('UPDATE users SET seq = seq + 1 WHERE id = ?').bind(userId))
    for (const n of notes) {
      const data = JSON.stringify(n)
      if (data.length > 600000) throw new Refused('The note is too large')
      writes.push(d().prepare(
        `INSERT INTO notes (user_id, id, data, updated_at, seq) VALUES (?1, ?2, ?3, ?4, (SELECT seq FROM users WHERE id = ?1))
         ON CONFLICT(user_id, id) DO UPDATE SET data = ?3, updated_at = ?4, seq = excluded.seq WHERE ?4 >= notes.updated_at`
      ).bind(userId, n.id, data, n.updatedAt))
    }
    if (nextMeta) {
      nextMeta.at = Math.max(Date.now(), (nextMeta.at || 0) + 1)
      writes.push(d().prepare('UPDATE users SET meta = ?, meta_at = ? WHERE id = ?').bind(JSON.stringify(nextMeta), nextMeta.at, userId))
    }
    if (writes.length) await d().batch(writes)
  }
  const update = async (n: any, patch: object) => { const next = stamp({ ...n, ...patch }); await save([next]); return next }

  return {
    meta, all, get, save, stamp, update,
    async addImage(dataUrl: string) {
      const id = newId()
      await d().prepare('INSERT INTO files (user_id, id, data, created_at) VALUES (?, ?, ?, ?)').bind(userId, id, dataUrl, Date.now()).run()
      return id
    },
    async image(id: string): Promise<string | null> {
      const r = await d().prepare('SELECT data FROM files WHERE user_id = ? AND id = ?').bind(userId, id).first()
      return r?.data || null
    }
  }
}
