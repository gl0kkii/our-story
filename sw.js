// Install only this game's shell. Never intercept sibling GitHub Pages sites.
// Shell and encrypted data use the same release ID. A new worker waits until
// the previous game's tabs close before retiring its offline copy.
const revision = 'ceeda66274430a4a4bd3'
const prefix = 'our-story-private-'
const name = prefix + revision
const files = {"index.html":"b04f4a5ef40914d010834e58325d6b71ae6b90d3666435c02538adef4b036423","lock.css":"2a7287509b8765ea9911d12f4220869d6da975e04ae295f26973d755e7110a31","start.js":"472855b66a62aaaf6e1bbc5b092df0c45a5c0a1c0962562713ea5eb9c0f4349b","launch.js":"c92112debcff9177b79fc4919d396c21e52ad5da1f999639efed739c382f9c21","manifest.webmanifest":"c7fc12d5534319f73efb87fa4b3a15f173418ab3edc52644fad40003dd348044","icon-32.png":"81f7b4490bc64e231b462d02a0773ffeee7d5e02a07f87798dd09b37ec6ed07a","icon-180.png":"5032da76bcef1e864e9e4002cd0d68e2289763b3239edd0e16bbacb944d15a3e","icon-192.png":"7f3ee4d2412ad43dd0b33b6e04533bf4de1cf1ced5f936f00dbd3259b199aed7","icon-512.png":"b71c2fc5a01a96e5e3b0ca409152f108e0821d7a4c01ff34dc2652bbf48f9db0","shore.js":"13679af831cbba430e97283bcfb0e58a9461997686f4daa20aaaa6e2c19b3c6b","pixel.woff2":"44953058b3d676a92c8a9ede7c6e56813a297ba52ab230bb5d61db4b8bfc246f","OFL.txt":"8ed5cd9e189e30dfdb0df2d5c2771556b50e9d502d899221328c3245caf8423c"}
const scope = self.registration.scope
const link = (file) => new URL(file, scope).href
const ciphertext = link('./game.bin?v=' + revision)

async function copy(cache, url, key, digest) {
  const response = await fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error' })
  if (!response.ok) throw Error('Unavailable release file')
  const bytes = await response.arrayBuffer()
  const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  if (Array.from(sha, (b) => b.toString(16).padStart(2, '0')).join('') !== digest)
    throw Error('Mixed release')
  const headers = {
    'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
  }
  await cache.put(key, new Response(bytes, { headers }))
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name)
      await Promise.all(
        Object.entries(files).map(([file, digest]) =>
          copy(cache, link(file + '?v=' + revision), link(file), digest),
        ),
      )
      // A first visit only downloads game data after pressing Open. An update
      // must not strand an existing offline player with just a new login screen.
      for (const previous of await caches.keys()) {
        if (!previous.startsWith(prefix) || previous === name) continue
        const old = await caches.open(previous)
        if ((await old.keys()).some((request) => request.url.startsWith(link('game.bin?v=')))) {
          if (!(await cache.match(ciphertext)))
            await copy(cache, ciphertext, ciphertext, '4be76eab20b41684a8b92182287e3f44e7a35967169d8d7596073948ec1c1200')
          break
        }
      }
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key !== name && key.startsWith(prefix)) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  const url = new URL(request.url)
  const file = url.pathname.substring(new URL(scope).pathname.length) || 'index.html'
  if (!Object.hasOwn(files, file)) return
  if (url.searchParams.has('v') && url.searchParams.get('v') !== revision) return
  event.respondWith(
    (async () => {
      const stored = await (await caches.open(name)).match(link(file))
      return stored || fetch(request)
    })(),
  )
})
