// OAuth 2.1 authorization server for MCP clients.
const KEYS = ['client_id', 'redirect_uri', 'response_type', 'code_challenge', 'code_challenge_method', 'state', 'scope', 'resource']

export default defineEventHandler(async event => {
  const url = getRequestURL(event)
  const path = url.pathname
  if (!path.startsWith('/.well-known/oauth-') && !path.startsWith('/oauth/')) return
  if (path !== '/oauth/authorize') {
    cors(event)
    if (event.method === 'OPTIONS') return sendNoContent(event)
  }
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const oops = (error: string, description: string, status = 400) => { setResponseStatus(event, status); return { error, error_description: description } }

  if (path.startsWith('/.well-known/oauth-protected-resource'))
    return { resource: resourceUrl(event), authorization_servers: [issuer(event)], scopes_supported: SCOPES, bearer_methods_supported: ['header'], resource_name: 'Margin Notes' }

  if (path === '/.well-known/oauth-authorization-server')
    return {
      issuer: issuer(event),
      authorization_endpoint: issuer(event) + '/oauth/authorize',
      token_endpoint: issuer(event) + '/oauth/token',
      registration_endpoint: issuer(event) + '/oauth/register',
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      scopes_supported: SCOPES,
      client_id_metadata_document_supported: true,
      authorization_response_iss_parameter_supported: true
    }

  if (path === '/oauth/register' && event.method === 'POST') {
    const b = await readBody(event).catch(() => null)
    const uris = b?.redirect_uris
    if (!Array.isArray(uris) || !uris.length || uris.length > 10 || !uris.every((u: any) => typeof u === 'string' && u.length < 500 && redirectAllowed(u)))
      return oops('invalid_redirect_uri', 'Provide https, loopback or app-scheme redirect URIs')
    const id = 'mgc_' + random(16), name = String(b.client_name || 'MCP client').slice(0, 80)
    await db(event).batch([
      db(event).prepare('DELETE FROM oauth_clients WHERE created_at < ? AND id NOT IN (SELECT client_id FROM oauth_grants)').bind(Date.now() - 7 * 864e5),
      db(event).prepare('INSERT INTO oauth_clients (id, name, redirect_uris, created_at) VALUES (?, ?, ?, ?)').bind(id, name, JSON.stringify(uris), Date.now())
    ])
    setResponseStatus(event, 201)
    return { client_id: id, client_id_issued_at: Math.floor(Date.now() / 1000), client_name: name, redirect_uris: uris,
      grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' }
  }

  if (path === '/oauth/authorize') {
    setResponseHeaders(event, { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'", 'Referrer-Policy': 'same-origin' })
    const posting = event.method === 'POST'
    if (posting) {
      const origin = getHeader(event, 'origin')
      if (origin && origin !== issuer(event)) return oops('invalid_request', 'Bad origin', 403)
    }
    const input: any = posting ? await readBody(event) : getQuery(event)
    const q: Record<string, string> = {}
    for (const k of KEYS) if (typeof input?.[k] === 'string') q[k] = input[k]

    const client = q.client_id ? await findClient(event, q.client_id) : null
    // Never redirect to an address we have not verified.
    if (!client || !q.redirect_uri || !redirectMatches(client.redirectUris, q.redirect_uri)) {
      setResponseStatus(event, 400)
      return authorizePage({ error: 'This app is not recognised, or its return address does not match.' })
    }
    const back = (params: Record<string, string>) => {
      const to = new URL(q.redirect_uri!)
      for (const [k, v] of Object.entries({ ...params, ...(q.state ? { state: q.state } : {}), iss: issuer(event) })) to.searchParams.set(k, v)
      return sendRedirect(event, to.href, 303)
    }
    if (q.response_type !== 'code') return back({ error: 'unsupported_response_type' })
    if (!q.code_challenge || q.code_challenge_method !== 'S256') return back({ error: 'invalid_request', error_description: 'PKCE with S256 is required' })
    if (q.resource && q.resource.replace(/\/$/, '') !== resourceUrl(event)) return back({ error: 'invalid_target' })

    const write = !q.scope || q.scope.split(' ').includes('notes:write')
    const view = { params: q, client: client.name, host: new URL(q.redirect_uri).host || q.redirect_uri, write }
    if (!posting) return authorizePage(view)
    if (input.action === 'deny') return back({ error: 'access_denied' })

    const email = emailNorm(input.email)
    const again = (error: string, status = 401) => { setResponseStatus(event, status); return authorizePage({ ...view, email, error }) }
    try { await throttle(event, email) } catch { return again('Too many tries. Wait 15 minutes.', 429) }
    const u = await db(event).prepare('SELECT * FROM users WHERE email = ?').bind(email).first()
    const phrase = phraseNorm(input.phrase)
    const ok = phrase
      ? u?.phrase && await hash(phrase, u.phrase_salt) === u.phrase
      : u && await hash(String(input.password || ''), u.salt) === u.pass
    if (!ok) { await failed(event, email).catch(() => {}); return again('Those details do not match.') }
    await passed(event, email)

    const code = random(32)
    const scope = write && input.access === 'write' ? 'notes:read notes:write' : 'notes:read'
    await db(event).batch([
      db(event).prepare('DELETE FROM oauth_codes WHERE expires_at < ?').bind(Date.now()),
      db(event).prepare('INSERT INTO oauth_codes (hash, client_id, client_name, user_id, redirect_uri, challenge, scope, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(await tokenHash(code), client.id, client.name, u.id, q.redirect_uri, q.code_challenge, scope, Date.now() + 3e5)
    ])
    return back({ code })
  }

  if (path === '/oauth/token' && event.method === 'POST') {
    const b: any = await readBody(event).catch(() => null) || {}
    if (b.resource && String(b.resource).replace(/\/$/, '') !== resourceUrl(event)) return oops('invalid_target', 'Unknown resource')

    if (b.grant_type === 'authorization_code') {
      // Deleting and returning in one statement makes the code single use.
      const c = await db(event).prepare('DELETE FROM oauth_codes WHERE hash = ? RETURNING *').bind(await tokenHash(String(b.code || ''))).first()
      if (!c || c.expires_at < Date.now() || c.client_id !== b.client_id || c.redirect_uri !== b.redirect_uri ||
        b64url(await sha256(String(b.code_verifier || ''))) !== c.challenge) return oops('invalid_grant', 'Code is invalid or expired')
      const id = random(16), now = Date.now()
      await db(event).prepare(
        `INSERT INTO oauth_grants (id, user_id, client_id, client_name, scope, resource, access_hash, access_expires, refresh_hash, refresh_expires, created_at, used_at)
         VALUES (?, ?, ?, ?, ?, ?, '', 0, '', 0, ?, ?)`
      ).bind(id, c.user_id, c.client_id, c.client_name, c.scope, resourceUrl(event), now, now).run()
      return issueTokens(event, id)
    }
    if (b.grant_type === 'refresh_token') {
      const h = await tokenHash(String(b.refresh_token || ''))
      const g = await db(event).prepare('SELECT * FROM oauth_grants WHERE refresh_hash = ? OR old_refresh_hash = ?').bind(h, h).first()
      if (!g || g.client_id !== b.client_id || g.refresh_expires < Date.now()) return oops('invalid_grant', 'Refresh token is invalid')
      if (g.refresh_hash !== h) { // an old token was replayed: end the connection
        await db(event).prepare('DELETE FROM oauth_grants WHERE id = ?').bind(g.id).run()
        return oops('invalid_grant', 'Refresh token was already used')
      }
      return issueTokens(event, g.id)
    }
    return oops('unsupported_grant_type', 'Unsupported grant type')
  }
  return oops('not_found', 'Not found', 404)
})
