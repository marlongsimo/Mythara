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
// Dauertest: eine Aufgabe, die 8 Minuten läuft (wie ein langer Download in EINEM Ereignis). Meldet alle 15 s, wie weit sie ist.
self.addEventListener("message", (e) => {
  const d = e.data || {}; if (d.t !== "lang") return;
  e.waitUntil((async () => {
    for (let s = 0; s <= 480; s += 15) {
      await fetch("/bericht?" + new URLSearchParams({ h: d.h, schritt: "lang", s: String(s) }), { cache: "no-store" }).catch(() => {});
      await new Promise((ok) => setTimeout(ok, 15000));
    }
  })());
});
// R2-Probe: Abruf zu einer fremden Domain aus dem Service Worker (no-cors), Ergebnis an die Seite zurück
self.addEventListener("message", (e) => {
  const d = e.data || {}; if (d.t !== "r2") return;
  e.waitUntil(fetch(d.ziel, { mode: "no-cors", cache: "no-store" }).then((r) => "erreicht(" + r.type + ")", (x) => "blockiert:" + x.name + ":" + x.message)
    .then((s) => e.ports[0] && e.ports[0].postMessage(s)));
});
