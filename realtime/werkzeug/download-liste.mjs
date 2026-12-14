/*
 * Riftmere – Versionsliste für den Erst-Download (Service Worker echtzeit/sw.js, Auftrag 01.12.).
 * Sammelt alle Dateien, die das Spiel braucht (echtzeit/ und die benutzten Ordner unter img/), mit Größe und Prüfsumme (SHA-1, 12 Zeichen).
 * Schreibt echtzeit/download-liste.json (die ganze Liste) und echtzeit/download-stand.json (klein: Stand, Größen je Gerät).
 * Der Service Worker lädt danach nur, was sich geändert hat, und räumt Dateien auf, die nicht mehr in der Liste stehen.
 * Aufruf: node werkzeug/download-liste.mjs  (build.mjs ruft es am Ende auf; braucht echtzeit/ und img/ an der Wurzel)
 *
 * Einträge: [pfad (ab der Wurzel der Seite), Bytes, Prüfsumme, Gerät, Paket?] – Paket: Index in pakete (kleine Dateien, siehe paketeSchreiben) – Gerät: 0 alle, 1 nur Handy (.mobil.glb), 2 nur Rechner (die volle Fassung, wenn es eine .mobil.glb gibt).
 */
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname, resolve } from "node:path"; import { fileURLToPath } from "node:url";

const WURZEL = fileURLToPath(new URL("../../", import.meta.url)).replace(/[\\/]$/, ""); /* fileURLToPath: unter Windows sonst „/D:/…“ (App & Desktop 02.12.) */
/** was das Spiel lädt (Ordner und Dateien ab der Wurzel) */
export const MIT = ["echtzeit", "img/figuren-echt3d", "img/objekte3d", "img/echtzeit", "img/welt", "img/gegner", "img/karte", "img/symbole", "img/fx", "img/mythara", "img/figuren", "img/figuren3d", "img/app", "img/favicon.svg", "img/favicon.png", "vendor/supabase-js-2.45.4.js", "verbindung.js"];
/** was nicht dazugehört: Test- und Werkzeugseiten, Prototypen, alte Teile von Helden v3 (basemann3d/basefrau3d.teile), die Liste selbst */
export const OHNE = [/^img\/figuren-echt3d\/(npc5|held5)\//, /* Godot-Modelle (NPC v5, Held v5): das Web lädt sie nie, Godot holt sie aus dem Repo/den Paketen (Figuren und Godot-Lead 14.12.) */ /^echtzeit\/(figurentest|welt3d|figurenvorschau|animationen|wache-|figur3d)[^/]*$/, /^echtzeit\/_/, /^echtzeit\/download-(liste|stand)\.json$/, /^echtzeit\/pakete\//, /^img\/figuren-echt3d\/base(mann|frau)3d\.teile\//, /\.(md|txt|py|blend|psd)$/, /(^|\/)\./];

/** Prüfsummen merken (Pfad, Größe, Änderungszeit) – sonst dauert jeder Bau eine halbe Minute; in einem frischen Checkout (Pipeline) wird alles neu gerechnet */
const ZWISCHEN = fileURLToPath(new URL("../node_modules/.cache/download-liste.json", import.meta.url));
export function dateienSammeln(wurzel = WURZEL) {
  const aus = []; let alt = {}; try { alt = JSON.parse(readFileSync(ZWISCHEN, "utf8")); } catch { /* erstes Mal */ } const neu = {};
  const geh = (rel) => { const voll = join(wurzel, rel); if (!existsSync(voll)) return; const st = statSync(voll);
    if (st.isDirectory()) { for (const n of readdirSync(voll).sort()) geh(rel + "/" + n); return; }
    if (OHNE.some((r) => r.test(rel))) return; aus.push({ rel, groesse: st.size, zeit: st.mtimeMs }); };
  for (const m of MIT) geh(m);
  const pfade = new Set(aus.map((d) => d.rel));
  const liste = aus.map((d) => { const mobil = /\.mobil\.glb$/.test(d.rel), voll = !mobil && /\.glb$/.test(d.rel) && pfade.has(d.rel.replace(/\.glb$/, ".mobil.glb"));
    const k = `${d.rel}|${d.groesse}|${d.zeit}`, h = alt[k] || createHash("sha1").update(readFileSync(join(wurzel, d.rel))).digest("hex").slice(0, 12); neu[k] = h;
    return [d.rel, d.groesse, h, mobil ? 1 : voll ? 2 : 0]; });
  try { mkdirSync(dirname(ZWISCHEN), { recursive: true }); writeFileSync(ZWISCHEN, JSON.stringify(neu)); } catch { /* ohne Zwischenspeicher */ }
  return liste;
}

/** Erst-Download eingeschaltet? Nutzer 01.12.: vorerst AUS; 02.12.: AN (iOS-App 1.1 auf TestFlight) – download-stand.json trägt dann "aus": true (Notschalter):
 *  die Seiten melden keinen Service Worker an, ein schon angemeldeter meldet sich ab und leert seinen Speicher. Einschalten: hier true oder ERST_DOWNLOAD=1 beim Bauen */
export const ERST_DOWNLOAD_AN = true;
/* ───── Pakete (Leitstelle 02.12.: 18 600 Einzeldateien, meist unter 16 KB – beim Erstbesuch begrenzt die Latenz je Abruf, nicht die Leitung) ─────
 * Kleine Dateien (bis PAKET_BIS) kommen zusätzlich gebündelt in Pakete echtzeit/pakete/<name>.rpk; der Service Worker lädt beim Erstbesuch die Pakete
 * und legt die Dateien einzeln in seinen Speicher. Updates (wenige geänderte Dateien) laden weiter einzeln.
 * Stabil: welche Datei in welches Paket kommt, hängt nur vom Pfad ab (je Gerät PAKET_ANZAHL Eimer) – eine geänderte Datei ändert nur ihr Paket.
 * Der Name ist die Prüfsumme des Paketkopfs: unveränderte Pakete behalten ihren Namen (und bleiben im Speicher von Server und Gerät).
 * Format: "RPK1", Länge des Kopfs (4 Byte, little endian), Kopf als JSON [[pfad, bytes, prüfsumme], …], danach die Dateien hintereinander. */
/** Pakete an? Die Seite wird damit etwa 107 MB größer (die kleinen Dateien gibt es doppelt) – darüber entscheidet der Nutzer (Leitstelle 02.12.).
 *  Aus: der Service Worker lädt alles einzeln, dann 32 zugleich. Einschalten: hier true oder PAKETE=1 beim Bauen */
export const PAKETE_AN = false;
const paketeWeg = (wurzel) => { const ord = join(wurzel, "echtzeit/pakete"); if (existsSync(ord)) for (const f of readdirSync(ord)) unlinkSync(join(ord, f)); };
export const PAKET_BIS = 64 * 1024, PAKET_ANZAHL = { 0: 24, 1: 8, 2: 8 };
export function paketeSchreiben(wurzel, dateien) {
  const ord = join(wurzel, "echtzeit/pakete"); mkdirSync(ord, { recursive: true }); const eimer = new Map();
  for (const d of dateien) { if (d[1] > PAKET_BIS) continue; const k = PAKET_ANZAHL[d[3]], n = createHash("sha1").update(d[0]).digest().readUInt32LE(0) % k, s = `${d[3]}-${n}`;
    if (!eimer.has(s)) eimer.set(s, []); eimer.get(s).push(d); }
  const pakete = [], namen = new Set();
  for (const [s, L] of [...eimer].sort()) { L.sort((a, b) => (a[0] < b[0] ? -1 : 1)); const kopfJson = Buffer.from(JSON.stringify(L.map((d) => [d[0], d[1], d[2]]))), name = createHash("sha1").update(kopfJson).digest("hex").slice(0, 16);
    const datei = join(ord, name + ".rpk"), laenge = 8 + kopfJson.length + L.reduce((n, d) => n + d[1], 0); namen.add(name + ".rpk");
    if (!existsSync(datei) || statSync(datei).size !== laenge) { const k = Buffer.alloc(8); k.write("RPK1", 0, "latin1"); k.writeUInt32LE(kopfJson.length, 4);
      writeFileSync(datei, Buffer.concat([k, kopfJson, ...L.map((d) => readFileSync(join(wurzel, d[0])))])); }
    pakete.push([`echtzeit/pakete/${name}.rpk`, laenge, Number(s.split("-")[0]), L.length]); for (const d of L) d[4] = pakete.length - 1; }
  for (const f of readdirSync(ord)) if (!namen.has(f)) unlinkSync(join(ord, f)); /* alte Pakete weg */
  return pakete; }
/** Stufe B (client/src/daten.ts DATEN_MUSTER – gleich halten, test/daten.test.mjs prüft es): diese Dateien holt das Spiel von DATEN_BASIS (R2), wenn der Bau sie setzt */
export const DATEN_MUSTER = [/^img\/figuren-echt3d\/.+\.(glb|json|webp)$/, /^img\/objekte3d\/.+\.glb$/, /^echtzeit\/(welt|welt3d|musik)\/.+/];
/** Was der Service Worker von R2 holt (Leitstelle/Nutzer 05.12. nach „Rate limit exceeded“ bei GitHub Pages): alle Bilder und Modelle (img/), die Weltdaten
 *  (echtzeit/welt/, echtzeit/welt3d/) und die Musik – an Pages gehen dann nur noch Seiten, Skripte und die Versionsliste. Die Pipeline lädt diese Pfade nach R2
 *  (vor main, kurze Cache-Zeit wie bei B1); fehlt eine Datei auf R2, holt der Service Worker sie von der Seite. Die Seite selbst (daten.ts) schreibt weiter nur DATEN_MUSTER um. */
export const DATEN_MUSTER_SW = [...DATEN_MUSTER, /^img\//, /^echtzeit\/(welt|welt3d|musik)\//];
export function listeSchreiben(wurzel = WURZEL, an = ERST_DOWNLOAD_AN || process.env.ERST_DOWNLOAD === "1") {
  const daten = /^https:\/\/|^http:\/\/localhost(:\d+)?\//.test(process.env.DATEN_BASIS || "") /* localhost nur für Tests */ ? process.env.DATEN_BASIS.replace(/\/?$/, "/") : ""; /* Stufe B: woher die Spieldaten kommen; leer: die Seite */
  const dateien = dateienSammeln(wurzel), stand = createHash("sha1").update(dateien.map((d) => d.join(" ")).join("\n") + (daten ? "\n" + daten : "")).digest("hex").slice(0, 12); /* neue Quelle = neuer Stand */
  const summe = (g) => dateien.filter((d) => d[3] === 0 || d[3] === g).reduce((s, d) => s + d[1], 0);
  const kopf = { stand, handy: summe(1), rechner: summe(2), dateien: dateien.length, ...(an ? {} : { aus: true }) };
  const pakete = PAKETE_AN || process.env.PAKETE === "1" ? paketeSchreiben(wurzel, dateien) : (paketeWeg(wurzel), []); /* Einträge bekommen als fünften Wert ihr Paket */
  const basis = process.env.ASSET_BASIS || ""; /* woher die Pakete kommen (z. B. Cloudflare R2, https://…/); leer: die Seite selbst */
  writeFileSync(join(wurzel, "echtzeit/download-liste.json"), JSON.stringify({ ...kopf, pakete, ...(basis && pakete.length ? { paketBasis: basis } : {}),
    ...(daten ? { datenBasis: daten, datenMuster: DATEN_MUSTER_SW.map((m) => m.source) } : {}), liste: dateien }));
  writeFileSync(join(wurzel, "echtzeit/download-stand.json"), JSON.stringify(kopf) + "\n");
  return kopf;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) { const t0 = Date.now(), k = listeSchreiben();
  console.log(`download-liste: ${k.dateien} Dateien · Handy ${(k.handy / 1e6).toFixed(0)} MB · Rechner ${(k.rechner / 1e6).toFixed(0)} MB · Stand ${k.stand} (${Date.now() - t0} ms)`); }
