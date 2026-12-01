// Test-Service-Worker: legt beim Installieren 20 MB in den Cache und liefert sie danach aus dem Cache (Kopfzeile x-aus-speicher: ja)
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open("probe-v1").then((c) => c.addAll(["/probe/daten.bin"]))); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.pathname !== "/probe/daten.bin") return;
  e.respondWith(caches.match("/probe/daten.bin").then((t) => {
    if (!t) return fetch(e.request);
    const k = new Headers(t.headers); k.set("x-aus-speicher", "ja");
    return t.arrayBuffer().then((b) => new Response(b, { status: 200, headers: k }));
  }));
});
