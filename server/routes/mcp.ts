import { createMcpHandler } from '@modelcontextprotocol/server'

export default defineEventHandler(async event => {
  cors(event)
  if (event.method === 'OPTIONS') return sendNoContent(event)

  const bearer = getHeader(event, 'authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1]
  const grant = bearer && await db(event).prepare('SELECT * FROM oauth_grants WHERE access_hash = ? AND access_expires > ? AND resource = ?')
    .bind(await tokenHash(bearer), Date.now(), resourceUrl(event)).first()
  if (!grant) {
    setResponseStatus(event, 401)
    setResponseHeader(event, 'WWW-Authenticate',
      `Bearer resource_metadata="${issuer(event)}/.well-known/oauth-protected-resource/mcp", scope="${SCOPES.join(' ')}"${bearer ? ', error="invalid_token"' : ''}`)
    return { error: 'unauthorized' }
  }

  const handler = createMcpHandler(() => buildServer(event, grant.user_id, grant.scope.includes('notes:write')))
  const body = event.method === 'POST' ? await readRawBody(event) : undefined
  if (body && body.length > 2_000_000) throw createError({ statusCode: 413, statusMessage: 'Request too large' })
  return handler.fetch(new Request(getRequestURL(event), { method: event.method, headers: getRequestHeaders(event) as Record<string, string>, body }))
})
