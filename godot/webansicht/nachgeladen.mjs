// Was NICHT im App-Paket liegt, sondern beim ersten Bedarf nachgeladen und im Gerät gecacht wird (Entscheidung 12.12.: app.zip < 100 MB).
// Muss mit src/webansicht.mm (quelleFuer:) übereinstimmen.
//   R2  = Cloudflare-Bucket der Spieldaten (https://daten.mythara-dungeon.de/), WEB = die Website (https://riftmere.de/).
// NICHT_IM_PAKET: bauen_app.mjs packt diese Pfade nicht ein, pruefen_bilder.mjs verlangt sie nicht im Paket.
// ZUSÄTZLICH_NACHLADBAR: im Paket (2D-Bilder) oder bewusst nicht (3D-Modelle, Rüstungsteile), fehlt eine Datei, holt die App sie ebenfalls.
export const NICHT_IM_PAKET = ["echtzeit/welt/", "echtzeit/welt3d/", "echtzeit/musik/", "img/figuren-fabrik/", "img/figuren/"];
export const ZUSAETZLICH_NACHLADBAR = ["img/figuren-echt3d/", "img/objekte3d/"];
export const R2 = ["echtzeit/welt/", "echtzeit/welt3d/", "echtzeit/musik/", "img/figuren-echt3d/", "img/objekte3d/"];
export const WEB = ["img/figuren-fabrik/", "img/figuren/"];
/** im Paket bleibt aus echtzeit/welt/ nur, was beim Start gebraucht wird (Index) */
const IM_PAKET_AUSNAHMEN = [/^echtzeit\/welt\/welt\.json$/];
export const nachgeladen = (p) => !IM_PAKET_AUSNAHMEN.some((r) => r.test(p)) && NICHT_IM_PAKET.some((x) => p.startsWith(x));
