self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).pathname.startsWith("/assets/")
  )
    e.respondWith(
      caches.open("assets-v1").then(
        async (c) =>
          (await c.match(e.request)) ||
          fetch(e.request).then((r) => {
            if (r.ok) c.put(e.request, r.clone());
            return r;
          }),
      ),
    );
});
