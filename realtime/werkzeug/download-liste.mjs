/*
 * Riftmere – Versionsliste für den Erst-Download (Service Worker echtzeit/sw.js, Auftrag 01.12.).
 * Sammelt alle Dateien, die das Spiel braucht (echtzeit/ und die benutzten Ordner unter img/), mit Größe und Prüfsumme (SHA-1, 12 Zeichen).
 * Schreibt echtzeit/download-liste.json (die ganze Liste) und echtzeit/download-stand.json (klein: Stand, Größen je Gerät).
 * Der Service Worker lädt danach nur, was sich geändert hat, und räumt Dateien auf, die nicht mehr in der Liste stehen.
 * Aufruf: node werkzeug/download-liste.mjs  (build.mjs ruft es am Ende auf; braucht echtzeit/ und img/ an der Wurzel)
 *
 * Einträge: [pfad (ab der Wurzel der Seite), Bytes, Prüfsumme, Gerät] – Gerät: 0 alle, 1 nur Handy (.mobil.glb), 2 nur Rechner (die volle Fassung, wenn es eine .mobil.glb gibt).
 */
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";

const WURZEL = new URL("../../", import.meta.url).pathname.replace(/\/$/, "");
/** was das Spiel lädt (Ordner und Dateien ab der Wurzel) */
export const MIT = ["echtzeit", "img/figuren-echt3d", "img/objekte3d", "img/echtzeit", "img/welt", "img/gegner", "img/karte", "img/symbole", "img/fx", "img/mythara", "img/figuren", "img/figuren3d", "img/app", "img/favicon.svg", "img/favicon.png", "vendor/supabase-js-2.45.4.js", "verbindung.js"];
/** was nicht dazugehört: Test- und Werkzeugseiten, Prototypen, alte Teile von Helden v3 (basemann3d/basefrau3d.teile), die Liste selbst */
export const OHNE = [/^echtzeit\/(figurentest|welt3d|figurenvorschau|animationen|wache-|figur3d)[^/]*$/, /^echtzeit\/_/, /^echtzeit\/download-(liste|stand)\.json$/, /^img\/figuren-echt3d\/base(mann|frau)3d\.teile\//, /\.(md|txt|py|blend|psd)$/, /(^|\/)\./];

/** Prüfsummen merken (Pfad, Größe, Änderungszeit) – sonst dauert jeder Bau eine halbe Minute; in einem frischen Checkout (Pipeline) wird alles neu gerechnet */
const ZWISCHEN = new URL("../node_modules/.cache/download-liste.json", import.meta.url).pathname;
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
export function listeSchreiben(wurzel = WURZEL, an = ERST_DOWNLOAD_AN || process.env.ERST_DOWNLOAD === "1") {
  const dateien = dateienSammeln(wurzel), stand = createHash("sha1").update(dateien.map((d) => d.join(" ")).join("\n")).digest("hex").slice(0, 12);
  const summe = (g) => dateien.filter((d) => d[3] === 0 || d[3] === g).reduce((s, d) => s + d[1], 0);
  const kopf = { stand, handy: summe(1), rechner: summe(2), dateien: dateien.length, ...(an ? {} : { aus: true }) };
  writeFileSync(join(wurzel, "echtzeit/download-liste.json"), JSON.stringify({ ...kopf, liste: dateien }));
  writeFileSync(join(wurzel, "echtzeit/download-stand.json"), JSON.stringify(kopf) + "\n");
  return kopf;
}

if (import.meta.url === `file://${process.argv[1]}`) { const t0 = Date.now(), k = listeSchreiben();
  console.log(`download-liste: ${k.dateien} Dateien · Handy ${(k.handy / 1e6).toFixed(0)} MB · Rechner ${(k.rechner / 1e6).toFixed(0)} MB · Stand ${k.stand} (${Date.now() - t0} ms)`); }
