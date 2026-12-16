/*
 * Riftmere – Suchmaschinen-Angaben (#218): Startseite, Download, Datenschutz und Impressum tragen lang="de", Titel, Beschreibung,
 * Canonical und (Start/Download) Open-Graph- und Twitter-Karten sowie gültiges JSON-LD. Interne Seiten tragen noindex und kein Canonical.
 * robots.txt sperrt die Spielseiten nicht (sonst sähe Google das noindex nicht) und nennt die Sitemap; die Sitemap listet nur indexierbare Seiten.
 * Liest die Quellen in client/ und seite/ und die gebauten Seiten in echtzeit/ (nach node build.mjs). Ohne Netz, ohne Browser.
 */
import { readFileSync, existsSync } from "node:fs";

let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const lies = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
/* die CI holt seite/ nicht (sparse-checkout in tests.yml) – dann diese Prüfungen auslassen und es sagen; lokal laufen sie immer */
const SEITE = existsSync(new URL("../../seite/", import.meta.url));
const meta = (h, attr, name) => { const m = new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`).exec(h); return m ? m[1] : null; };
const titel = (h) => (/<title>([^<]*)<\/title>/.exec(h) || [])[1] || "";
const canon = (h) => (/<link rel="canonical" href="([^"]*)"/.exec(h) || [])[1] || null;

const OEFFENTLICH = { "realtime/client/startseite.html": "https://riftmere.de/", "realtime/client/download.html": "https://riftmere.de/echtzeit/download.html",
  "realtime/client/datenschutz.html": "https://riftmere.de/echtzeit/datenschutz.html", "realtime/client/impressum.html": "https://riftmere.de/echtzeit/impressum.html",
  "realtime/client/nutzungsbedingungen.html": "https://riftmere.de/echtzeit/nutzungsbedingungen.html" };
for (const [p, url] of Object.entries(OEFFENTLICH)) {
  const h = lies(p), n = p.split("/").pop(), t = titel(h), d = meta(h, "name", "description");
  check(/<html lang="de"/.test(h), `${n}: lang="de"`);
  check(t.length >= 10 && t.length <= 70, `${n}: Titel (${t.length} Zeichen): ${t}`);
  check(d && d.length >= 50 && d.length <= 170, `${n}: Beschreibung (${d ? d.length : 0} Zeichen)`);
  check(canon(h) === url, `${n}: Canonical ${canon(h)}`);
  check(!/name="robots" content="[^"]*noindex/.test(h), `${n}: kein noindex`);
}
for (const p of ["realtime/client/startseite.html", "realtime/client/download.html"]) {
  const h = lies(p), n = p.split("/").pop();
  for (const k of ["og:title", "og:description", "og:url", "og:image", "og:image:width", "og:image:height", "og:image:alt"]) check(meta(h, "property", k), `${n}: ${k}`);
  for (const k of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) check(meta(h, "name", k), `${n}: ${k}`);
  const bild = meta(h, "property", "og:image") || ""; check(bild.startsWith("https://riftmere.de/") && existsSync(new URL("../../" + bild.slice(20), import.meta.url)), `${n}: Vorschaubild liegt im Projekt (${bild})`);
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } });
  check(ld.length === 1 && ld[0], `${n}: JSON-LD vorhanden und gültig`);
  const g = (ld[0] && ld[0]["@graph"]) || [], typen = g.map((x) => x["@type"]);
  check(ld[0] && ld[0]["@context"] === "https://schema.org" && typen.includes("SoftwareApplication"), `${n}: schema.org mit SoftwareApplication (${typen.join(", ")})`);
  check(g.every((x) => !x.aggregateRating && !x.review), `${n}: keine Bewertungen im JSON-LD`);
  check(g.filter((x) => x.offers).every((x) => x.offers.price === "0" && x.offers.priceCurrency === "EUR"), `${n}: kostenlos (0 EUR)`);
  if (n === "startseite.html") { check(typen.includes("VideoGame") && typen.includes("WebSite"), `${n}: VideoGame und WebSite`);
    check(g.some((x) => x.operatingSystem === "iOS" && /apps\.apple\.com\/de\/app\/riftmere\/id\d+/.test(x.installUrl || "")), `${n}: App-Store-Link`);
    check(/<h2[^>]*>Was ist Riftmere\?<\/h2>/.test(h), `${n}: Abschnitt „Was ist Riftmere?“`); }
  if (n === "download.html") check(g.some((x) => x.operatingSystem === "Android" && /\.apk$/.test(x.downloadUrl || "")), `${n}: Android (APK)`);
}
/* interne Seiten: noindex, kein Canonical (gebaut, wie sie auf main liegen) */
const gebaut = (n) => { const u = new URL("../../echtzeit/" + n, import.meta.url); return existsSync(u) ? readFileSync(u, "utf8") : null; };
for (const n of ["index.html", "willkommen.html", "anmelden.html", "held.html", "animationen.html", "welt3d.html", "figurentest.html", "figurenvorschau.html"]) {
  const h = gebaut(n); if (!h) { check(false, `echtzeit/${n}: gebaut (vorher node build.mjs)`); continue; }
  check(/<meta name="robots" content="[^"]*noindex/.test(h), `echtzeit/${n}: noindex`); check(!canon(h), `echtzeit/${n}: kein Canonical`); }
{ const n = (lies("realtime/client/../client/wache-9gv41g35qkwx.html").match(/noindex/g) || []).length; check(n > 0, "Wache: noindex"); }
if (!SEITE) console.log("– seite/ fehlt (CI ohne seite/): spiel.html, robots.txt und Sitemap hier nicht geprüft");
else { { const h = lies("seite/spiel.html"); check(/noindex/.test(h), "spiel.html: noindex"); }
/* robots.txt und Sitemap */
const robots = lies("seite/robots.txt"), sitemap = lies("seite/sitemap.xml");
check(/^Sitemap: https:\/\/riftmere\.de\/sitemap\.xml$/m.test(robots), "robots.txt nennt die Sitemap");
check(!/^Disallow: \/echtzeit\/?$/m.test(robots) && !/^Disallow: \/$/m.test(robots), "robots.txt sperrt die Spielseiten nicht (noindex bleibt sichtbar)");
const urls = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
/* dazu die vom Wiki erzeugten und weitere öffentliche Seiten (Sitemap 04.12.) */
const WEITERE = ["https://riftmere.de/wiki/", "https://riftmere.de/echtzeit/bestenliste.html", "https://riftmere.de/wiki/ort/", "https://riftmere.de/wiki/levelguide/"];
check(Object.values(OEFFENTLICH).every((u) => urls.includes(u)) && urls.every((u) => Object.values(OEFFENTLICH).includes(u) || WEITERE.includes(u)), `Sitemap: genau die öffentlichen Seiten (${urls.length})`);
check(/^<\?xml version="1\.0" encoding="UTF-8"\?>/.test(sitemap) && /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(sitemap), "Sitemap: gültiger Kopf");
check(/seite\/robots\.txt=robots\.txt/.test(lies(".github/scripts/welt-live.sh")) && /seite\/sitemap\.xml=sitemap\.xml/.test(lies(".github/scripts/welt-live.sh")), "Pipeline legt robots.txt und sitemap.xml an die Wurzel von main");
}

console.log(f ? `${f} Fehler` : "Suchmaschinen-Angaben: alles in Ordnung"); process.exit(f ? 1 : 0);
