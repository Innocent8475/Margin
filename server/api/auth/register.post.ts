import { generateMnemonic } from '@scure/bip39'
import { wordlist } from '@scure/bip39/wordlists/english.js'

export default defineEventHandler(async event => {
  // The first account can always be created. After that, only when SIGNUPS is "open".
  if (event.context.cloudflare?.env?.SIGNUPS !== 'open' && await db(event).prepare('SELECT 1 FROM users LIMIT 1').first())
    throw createError({ statusCode: 403, statusMessage: 'Sign-ups are closed' })
  const b = await readBody(event)
  const email = emailNorm(b.email), name = String(b.name || '').trim().slice(0, 60), password = String(b.password || '')
  if (!/^\S+@\S+\.\S+$/.test(email) || !name || password.length < 8)
    throw createError({ statusCode: 400, statusMessage: 'Enter a name, a valid email and a password of 8+ characters' })
  if (await db(event).prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first())
    throw createError({ statusCode: 409, statusMessage: 'That email already has an account' })
  const id = random(), salt = random()
  const phrase = b.phrase ? generateMnemonic(wordlist, 128) : null
  const phraseSalt = phrase ? random() : null
  await db(event).prepare('INSERT INTO users (id, email, name, salt, pass, phrase_salt, phrase, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, email, name, salt, await hash(password, salt), phraseSalt, phrase ? await hash(phrase, phraseSalt!) : null, Date.now()).run()
  await startSession(event, id, b.remember !== false)
  return { user: { id, email, name, hasPhrase: !!phrase, recovered: false }, phrase }
})
