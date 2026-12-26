/* Chelleberry Cottage service worker, generated at build time. Everything is local. */
const VERSION = '__VERSION__'
const CACHE = `mhut-${VERSION}`
const PRECACHE = __PRECACHE__
const OLD = 'sanctuary-' // versions that showed the saved copy first, so an update only turned up on the second visit

// names with a hash in them never change; the rest are asked for again
const ask = (u) => new Request(u, u.includes('/assets/') ? undefined : { cache: 'no-cache' })

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map(ask))).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = (await caches.keys()).filter((k) => (k.startsWith('mhut-') || k.startsWith(OLD)) && k !== CACHE)
    await Promise.all(keys.map((k) => caches.delete(k)))
    await self.clients.claim()
    // a page the old worker opened is still the old game: bring it up to date, once
    if (keys.some((k) => k.startsWith(OLD))) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {})
  })())
})

/** The page itself comes fresh when there is a connection, and from the saved copy when there isn't one or it is slow. */
const page = async (req) => {
  const saved = await caches.match('./', { ignoreSearch: true, ignoreVary: true })
  const fresh = fetch(req.url, { cache: 'no-cache' }).then((r) => (r.ok ? r : Promise.reject(new Error(String(r.status)))))
  if (!saved) return fresh
  const late = new Promise((done) => setTimeout(() => done(saved), 2500))
  return Promise.race([fresh.catch(() => saved), late])
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return // never touch other origins
  if (req.mode === 'navigate') { event.respondWith(page(req)); return }
  event.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(req, copy))
          }
          return res
        }),
    ),
  )
})
