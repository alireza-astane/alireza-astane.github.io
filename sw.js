---
layout: null
permalink: /sw.js
---
// Kill switch for the service worker installed by the previous (Chirpy) version of this site.
// Browsers that still run it fetch this file on update: it deletes the old caches,
// unregisters itself and reloads open tabs so they get the live site.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    await self.registration.unregister();
    var clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(function (c) { c.navigate(c.url); });
  })());
});
