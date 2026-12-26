export default defineEventHandler(async event => ({ user: publicUser(await requireUser(event)) }))
