import { generateMnemonic } from '@scure/bip39'
import { wordlist } from '@scure/bip39/wordlists/english.js'

export default defineEventHandler(async event => {
  const u = await requireUser(event)
  const b = await readBody(event)
  await throttle(event, u.email)
  if (await hash(String(b.password || ''), u.salt) !== u.pass) return failed(event, u.email)
  const phrase = generateMnemonic(wordlist, 128), salt = random()
  await db(event).prepare('UPDATE users SET phrase_salt = ?, phrase = ? WHERE id = ?').bind(salt, await hash(phrase, salt), u.id).run()
  return { phrase }
})
