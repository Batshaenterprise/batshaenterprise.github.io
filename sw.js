/* Retire only Batshas' previous cache-first service worker. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await caches.delete('batshas-static-v1');
    await self.clients.claim();
    await self.registration.unregister();
  })());
});
