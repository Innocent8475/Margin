import type { H3Event } from 'h3'

const enc = new TextEncoder()
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map(x => x.toString(16).padStart(2, '0')).join('')
export const random = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)))

export function db(event: H3Event): any {
  const d = event.context.cloudflare?.env?.DB
  if (!d) throw createError({ statusCode: 500, statusMessage: 'Database binding "DB" is missing' })
  return d
}
// Workers cap PBKDF2 at 100,000 iterations.
export async function hash(secret: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256))
}
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
export const phraseNorm = (s: string) => String(s || '').toLowerCase().trim().split(/\s+/).join(' ')
export const emailNorm = (s: unknown) => String(s || '').trim().toLowerCase()

export async function startSession(event: H3Event, userId: string, remember: boolean, recovered = false) {
  const token = random(32)
  const age = remember ? 90 * 864e5 : 864e5
  await db(event).prepare('INSERT INTO sessions (hash, user_id, expires_at, recovered) VALUES (?, ?, ?, ?)')
    .bind(await sha(token), userId, Date.now() + age, recovered ? 1 : 0).run()
  setCookie(event, 'margin_session', token, {
    httpOnly: true, sameSite: 'lax', path: '/', secure: getRequestURL(event).protocol === 'https:',
    ...(remember ? { maxAge: age / 1000 } : {})
  })
}
export async function endSession(event: H3Event) {
  const t = getCookie(event, 'margin_session')
  if (t) await db(event).prepare('DELETE FROM sessions WHERE hash = ?').bind(await sha(t)).run()
  deleteCookie(event, 'margin_session', { path: '/' })
}
export async function requireUser(event: H3Event) {
  const t = getCookie(event, 'margin_session')
  const user = t && await db(event).prepare(
    'SELECT u.*, s.recovered, s.hash AS session FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires_at > ?'
  ).bind(await sha(t), Date.now()).first()
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Sign in again' })
  return user as any
}
export const publicUser = (u: any) => ({ id: u.id, email: u.email, name: u.name, hasPhrase: !!u.phrase, recovered: !!u.recovered })

export async function throttle(event: H3Event, email: string) {
  const row = await db(event).prepare('SELECT count, at FROM attempts WHERE email = ?').bind(email).first()
  if (row && row.count >= 8 && Date.now() - row.at < 9e5) throw createError({ statusCode: 429, statusMessage: 'Too many tries. Wait 15 minutes.' })
}
export async function failed(event: H3Event, email: string): Promise<never> {
  const now = Date.now()
  await db(event).prepare(
    'INSERT INTO attempts (email, count, at) VALUES (?1, 1, ?2) ON CONFLICT(email) DO UPDATE SET count = CASE WHEN ?2 - at > 900000 THEN 1 ELSE count + 1 END, at = ?2'
  ).bind(email, now).run()
  throw createError({ statusCode: 401, statusMessage: 'Those details do not match' })
}
export const passed = (event: H3Event, email: string) => db(event).prepare('DELETE FROM attempts WHERE email = ?').bind(email).run()
