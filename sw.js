// The offline helper ("service worker"). It saves the page files when it is
// installed, and answers from the saved copies. app.js saves the 89 pictures.
importScripts("offline-files.js");

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PAGE_CACHE);
    // "reload" skips the browser's own memory, so we always save the newest files.
    await cache.addAll(PAGE_FILES.map((file) => new Request(file, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith("frog-birds-page-") && name !== PAGE_CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request));
});

async function answer(request) {
  const wanted = request.mode === "navigate" ? "index.html" : request;
  const isPicture = request.url.includes("/images/");
  const cache = await caches.open(isPicture ? IMAGE_CACHE : PAGE_CACHE);
  return (await cache.match(wanted))
    || (await caches.match(wanted)) // an older saved copy
    || fetch(request);
}
