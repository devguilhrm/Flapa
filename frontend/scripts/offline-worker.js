const prefix = 'flapa-shell-'
const activeCache = prefix + manifest.version
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(activeCache)
      await cache.addAll(manifest.files.map((file) => new Request('/' + file, { cache: 'reload' })))
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      // A instalação só ativa depois de todos os arquivos estarem disponíveis.
      for (const name of names)
        if (name.startsWith(prefix) && name !== activeCache) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request,
    url = new URL(request.url)
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/')
  )
    return
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match('/index.html')) || Response.error()),
    )
  } else {
    // Os assets são públicos e identificados pelo hash do build. O Vary: Origin
    // do servidor não deve impedir a leitura por módulos/CSS após reinício.
    event.respondWith(
      caches
        .open(activeCache)
        .then((cache) => cache.match(request, { ignoreVary: true }))
        .then((cached) => cached || fetch(request)),
    )
  }
})
