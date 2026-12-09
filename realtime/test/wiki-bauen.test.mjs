/*
 * Riftmere-Wiki (#225): baut das Wiki in einen Temp-Ordner (realtime/wiki/bauen.mjs) und prüft
 *  – jede Seitenart vollständig: jeder Gegenstand, jeder sichtbare Gegner, jede Quest (ohne Einsteiger), jeder Laden, jeder Beruf hat eine Seite
 *  – jede Seite hat <title>, description und canonical auf https://riftmere.de/wiki/…
 *  – jeder interne Link (/wiki/…) zeigt auf eine erzeugte Seite
 *  – suche.json und sitemap.xml sind gültig und passen zu den Seiten
 *  – keine Geheimnisse und keine Konto-Daten in den Seiten (sb_secret, service_role, JWT, E-Mail-Adressen)
 * Ohne Browser. Aufruf (im Ordner realtime): node test/wiki-bauen.test.mjs
 */
import { execFileSync } from "node:child_process"; import { mkdtempSync, readFileSync, readdirSync, existsSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os"; import { join } from "node:path"; import { build } from "esbuild"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), REAL = new URL("..", import.meta.url).pathname, WURZEL = join(REAL, "..");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; return ok; };

const ZIEL = mkdtempSync(join(tmpdir(), "wiki-")); symlinkSync(join(WURZEL, "img"), join(ZIEL, "img"));
try {
  const aus = execFileSync(process.execPath, ["wiki/bauen.mjs", ZIEL], { cwd: REAL, encoding: "utf8" }); check(/Seiten/.test(aus), "Generator läuft: " + aus.trim());
  const code = (await build({ stdin: { contents: `export { GEGENSTAENDE } from "./shared/gegenstaende"; export { MONSTER } from "./shared/config"; export { QUESTS } from "./shared/quests"; export { BERUFE } from "./shared/berufe"; export { LAEDEN } from "./shared/laeden"; export { ETAPPE1_AN } from "./shared/etappe1";`, resolveDir: REAL, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node", logLevel: "error" })).outputFiles[0].text;
  const mod = { exports: {} }; new Function("module", "exports", "require", code)(mod, mod.exports, require); const D = mod.exports;
  const W = join(ZIEL, "wiki"), da = (art, id) => existsSync(join(W, art, `${encodeURIComponent(id)}.html`));
  const fehlt = (art, ids) => ids.filter((id) => !da(art, id));
  /* Etappe 1 erst mit ETAPPE1_AN im Wiki (bauen.mjs): Schmuck (Hals/Ring) und Gründer-Pet */
  const e1 = (id) => { const g = D.GEGENSTAENDE[id]; return !D.ETAPPE1_AN && (g.platz === "hals" || g.platz === "ring" || id === "pet_splitterfuchs" || NISCHE.includes(id)); };
  const NISCHE = ["mondsichel", "wuestenwind", "arkanum", "eisenwacht_schildbogen"], NISCHE_BOSSE = ["sandfuerst", "turmmeister"]; /* Nischenwaffen und neue Bosse: erst mit Etappe 1 im Wiki */
  { const da = Object.keys(D.GEGENSTAENDE).filter(e1).filter((id) => existsSync(join(ZIEL, "wiki", "gegenstand", id + ".html"))); check(!da.length, `Etappe 1 noch nicht im Wiki (${Object.keys(D.GEGENSTAENDE).filter(e1).length} Einträge ausgeblendet)${da.length ? ": sichtbar " + da.join(", ") : ""}`); }
  { const l = fehlt("gegenstand", Object.keys(D.GEGENSTAENDE).filter((id) => !e1(id))); check(!l.length, `Jeder Gegenstand hat eine Seite (${Object.keys(D.GEGENSTAENDE).length})${l.length ? ": fehlt " + l.slice(0, 5).join(", ") : ""}`); }
  { const ids = Object.entries(D.MONSTER).filter(([id, M]) => !M.unsichtbar && (D.ETAPPE1_AN || !NISCHE_BOSSE.includes(id))).map(([id]) => id), l = fehlt("gegner", ids); check(!l.length, `Jeder Gegner hat eine Seite (${ids.length})${l.length ? ": fehlt " + l.slice(0, 5).join(", ") : ""}`); }
  { const ids = D.QUESTS.filter((q) => !q.einsteiger).map((q) => q.id), l = fehlt("quest", ids); check(!l.length, `Jede Quest hat eine Seite (${ids.length})${l.length ? ": fehlt " + l.slice(0, 5).join(", ") : ""}`); }
  { const ids = Object.keys(D.LAEDEN), l = fehlt("laden", ids); check(!l.length, `Jeder Laden hat eine Seite (${ids.length})${l.length ? ": fehlt " + l.slice(0, 5).join(", ") : ""}`); }
  { const ids = D.BERUFE.map((b) => b.id), l = fehlt("beruf", ids); check(!l.length, `Jeder Beruf hat eine Seite (${ids.length})`); }
  check(["gegenstand", "beruf", "gegner", "quest", "laden"].every((a) => existsSync(join(W, a, "index.html"))) && existsSync(join(W, "index.html")), "Übersichten und Startseite");
  check(existsSync(join(W, "wiki.css")) && existsSync(join(W, "suche.js")), "wiki.css und suche.js liegen bei");

  /* alle Seiten einlesen */
  const seiten = []; for (const a of ["", ...readdirSync(W, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)]) for (const n of readdirSync(join(W, a))) if (n.endsWith(".html")) seiten.push({ pfad: "/wiki/" + (a ? a + "/" : "") + n, html: readFileSync(join(W, a, n), "utf8") });
  const ohneKopf = seiten.filter((s) => !/<title>[^<]+<\/title>/.test(s.html) || !/<meta name="description" content="[^"]*"/.test(s.html) || !/<link rel="canonical" href="https:\/\/riftmere\.de\/wiki\//.test(s.html));
  check(!ohneKopf.length, `Jede Seite hat Titel, Beschreibung und Canonical (${seiten.length})${ohneKopf.length ? ": " + ohneKopf.slice(0, 3).map((s) => s.pfad).join(", ") : ""}`);
  const pfade = new Set(seiten.map((s) => s.pfad)); for (const s of [...pfade]) if (s.endsWith("/index.html")) pfade.add(s.replace(/index\.html$/, ""));
  const kaputt = new Set(); for (const s of seiten) for (const m of s.html.matchAll(/href="(\/wiki\/[^"#?]*)"/g)) { const z = decodeURIComponent(m[1]); if (!pfade.has(z) && !pfade.has(encodeURI(z)) && !/\.(css|js|json|xml)$/.test(z)) kaputt.add(`${s.pfad} → ${z}`); }
  check(!kaputt.size, `Alle internen Links führen auf eine Wiki-Seite${kaputt.size ? ": " + [...kaputt].slice(0, 4).join(" · ") : ""}`);
  const geheim = seiten.filter((s) => /sb_secret|service_role|eyJ[a-zA-Z0-9_-]{20,}\.|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(s.html.replace(/https?:\/\/[^"' ]+/g, "")));
  check(!geheim.length, `Keine Geheimnisse oder E-Mail-Adressen in den Seiten${geheim.length ? ": " + geheim.slice(0, 3).map((s) => s.pfad).join(", ") : ""}`);

  /* Suche und Sitemap */
  let suche = null; try { suche = JSON.parse(readFileSync(join(W, "suche.json"), "utf8")); } catch { /* unten */ }
  check(Array.isArray(suche) && suche.length > 500 && suche.every((e) => e.n && e.a && pfade.has(e.u)), `suche.json gültig, jeder Eintrag zeigt auf eine Seite (${suche ? suche.length : 0})`);
  const sm = readFileSync(join(W, "sitemap.xml"), "utf8"), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  check(/^<\?xml version="1\.0" encoding="UTF-8"\?>/.test(sm) && locs.length === seiten.length && locs.every((u) => u.startsWith("https://riftmere.de/wiki/")), `wiki/sitemap.xml: ${locs.length} Adressen, alle unter /wiki/`);
  /* Stichproben aus echten Daten */
  { const h = readFileSync(join(W, "gegner", "bergtroll.html"), "utf8"); check(/Bergtroll/.test(h) && /1\/240 · /.test(h), "Bergtroll: Seite mit Beute (Schwarzeisen-Teile je 1/240)");
    check(/<h3>Primäre Tabelle<\/h3>/.test(h) && /<i>Nichts<\/i>/.test(h), "Bergtroll: Beute als Tabellen mit Rest „Nichts“ (06.12.)"); }
  { const zuViel = readdirSync(join(W, "gegner")).filter((n) => /Quartäre Tabelle|Tabelle \d/.test(readFileSync(join(W, "gegner", n), "utf8")));
    check(!zuViel.length, `Beute in höchstens drei Würfen (höchstens drei Tabellen) auf allen Gegnerseiten (08.12.)${zuViel.length ? ": " + zuViel.slice(0, 5).join(", ") : ""}`); }
  { const h = readFileSync(join(W, "ort", "fahlen-weiten.html"), "utf8"); check(/img\/wiki\/orte\/fahlen-weiten\.webp/.test(h) && /Gebiet/.test(h), "Gebietsseite „Die Fahlen Weiten“ mit Kartenausschnitt (06.12.)"); }
  { const h = readFileSync(join(W, "gegenstand", "messer.html"), "utf8"); check(/Messer/.test(h) && /15/.test(h) && /Amboss/.test(h), "Messer: Laden (15) und Rezept (Amboss)"); }
} finally { rmSync(ZIEL, { recursive: true, force: true }); }
console.log(f ? `${f} Fehler` : "Wiki: alles in Ordnung"); process.exit(f ? 1 : 0);
