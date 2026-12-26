import type { H3Event } from 'h3'

export const SCOPES = ['notes:read', 'notes:write']
export const issuer = (event: H3Event) => getRequestURL(event).origin
export const resourceUrl = (event: H3Event) => issuer(event) + '/mcp'

export async function sha256(s: string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
}
export const hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, '0')).join('')
export const tokenHash = async (s: string) => hex(await sha256(s))
export const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export function cors(event: H3Event) {
  setResponseHeaders(event, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id, Last-Event-ID',
    'Access-Control-Expose-Headers': 'WWW-Authenticate'
  })
}

export function redirectAllowed(uri: string) {
  try {
    const u = new URL(uri)
    if (u.hash) return false
    if (u.protocol === 'https:') return true
    if (u.protocol === 'http:') return ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
    return !['javascript:', 'data:', 'file:', 'vbscript:', 'blob:', 'about:'].includes(u.protocol) // app schemes
  } catch { return false }
}
// Loopback redirects may use any port (RFC 8252).
export function redirectMatches(registered: string[], uri: string) {
  return registered.some(r => {
    if (r === uri) return true
    try {
      const a = new URL(r), b = new URL(uri)
      if (a.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(a.hostname)) return false
      a.port = b.port = ''
      return a.href === b.href
    } catch { return false }
  })
}

/** A registered client, or a Client ID Metadata Document URL. */
export async function findClient(event: H3Event, id: string): Promise<{ id: string, name: string, redirectUris: string[] } | null> {
  if (id.startsWith('https://')) {
    try {
      const u = new URL(id)
      if (u.pathname === '/' || u.username || u.port || /^[\d.]+$|^\[/.test(u.hostname) || !u.hostname.includes('.')) return null
      const res = await fetch(id, { redirect: 'manual', signal: AbortSignal.timeout(5000), headers: { accept: 'application/json' } })
      if (!res.ok) return null
      const text = await res.text()
      if (text.length > 20000) return null
      const m = JSON.parse(text)
      if (m.client_id !== id || !Array.isArray(m.redirect_uris)) return null
      return { id, name: String(m.client_name || u.hostname).slice(0, 80), redirectUris: m.redirect_uris.filter((r: any) => typeof r === 'string' && redirectAllowed(r)) }
    } catch { return null }
  }
  const row = await db(event).prepare('SELECT * FROM oauth_clients WHERE id = ?').bind(id).first()
  return row ? { id: row.id, name: row.name, redirectUris: JSON.parse(row.redirect_uris) } : null
}

export async function issueTokens(event: H3Event, grantId: string) {
  const access = 'mga_' + random(32), refresh = 'mgr_' + random(32), now = Date.now()
  await db(event).prepare(
    'UPDATE oauth_grants SET access_hash = ?, access_expires = ?, old_refresh_hash = refresh_hash, refresh_hash = ?, refresh_expires = ?, used_at = ? WHERE id = ?'
  ).bind(await tokenHash(access), now + 3600e3, await tokenHash(refresh), now + 60 * 864e5, now, grantId).run()
  const g = await db(event).prepare('SELECT scope FROM oauth_grants WHERE id = ?').bind(grantId).first()
  return { access_token: access, token_type: 'Bearer', expires_in: 3600, refresh_token: refresh, scope: g.scope }
}
