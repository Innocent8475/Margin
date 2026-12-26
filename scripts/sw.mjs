// Writes the service worker with a fresh cache name on every build.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, relative } from 'node:path'

const root = '.output/public'
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)])
const files = walk(root).map(f => '/' + relative(root, f).replaceAll('\\', '/'))
  .filter(f => f !== '/sw.js' && f !== '/index.html' && !f.startsWith('/_headers') && !/cyrillic|vietnamese|\.map$/.test(f)).sort()
const hash = createHash('sha1')
for (const f of files) hash.update(f).update(readFileSync(join(root, f)))

writeFileSync(join(root, 'sw.js'), `const CACHE = 'margin-${hash.digest('hex').slice(0, 10)}'
const FILES = ${JSON.stringify(['/', ...files])}
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('margin-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(() => caches.match('/')))
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)))
})
`)
console.log('sw.js written with', files.length, 'files')
