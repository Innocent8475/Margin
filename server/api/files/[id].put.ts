export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const id = getRouterParam(event, 'id')!
  const { data } = await readBody(event)
  if (!/^[\w-]{1,64}$/.test(id) || typeof data !== 'string' || !/^(data:image\/(png|jpeg|webp|gif);base64,|enc:v1:)/.test(data) || data.length > 1900000)
    throw createError({ statusCode: 400, statusMessage: 'Image is too large or not supported' })
  await db(event).prepare('INSERT OR REPLACE INTO files (user_id, id, data, created_at) VALUES (?, ?, ?, ?)').bind(u.id, id, data, Date.now()).run()
  return { ok: true }
})
