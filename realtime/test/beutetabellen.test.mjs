/*
 * Riftmere – #226 Beutetabellen (doku/konzepte/beutetabellen.md, vom Nutzer abgesegnet 1.12.):
 *  – in keinem Gegner-Drop steht mehr ein Platzhalter „@selten“, „@episch:Bogen“ … (der allgemeine Zufallswurf entfällt)
 *  – jeder gelistete Gegenstand existiert (GEGENSTAENDE), hat die Seltenheit seiner Zeile und ist eine Waffe oder Rüstung
 *  – die Gesamtchance je Seltenheit ist erhalten und gleichmäßig verteilt (Stichproben aus der Tabelle des Konzepts)
 *  – jeder Gegner der Tabelle existiert und hat für jede seiner Seltenheiten auch einen Wurf
 * Ohne Server. Aufruf: node test/beutetabellen.test.mjs
 */
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import path from "node:path"; import fs from "node:fs";
const HIER = path.dirname(fileURLToPath(import.meta.url)), AUS = path.join(HIER, "beutetabellen.gebaut.mjs");
await build({ stdin: { contents: `export { MONSTER, BEUTE_TABELLE } from "../shared/config.ts"; export { GEGENSTAENDE } from "../shared/gegenstaende.ts";`, resolveDir: HIER, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const { MONSTER, BEUTE_TABELLE, GEGENSTAENDE } = await import(AUS + "?" + Date.now()); fs.unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; return ok; };

const platzhalter = [], unbekannt = [];
for (const [art, M] of Object.entries(MONSTER)) for (const d of M.drops || []) for (const w of d.wurf) {
  if (w.g.startsWith("@")) platzhalter.push(`${art}: ${w.g}`); else if (!GEGENSTAENDE[w.g]) unbekannt.push(`${art}: ${w.g}`); }
check(!platzhalter.length, `Kein „@“-Platzhalter in Gegner-Drops${platzhalter.length ? ": " + platzhalter.slice(0, 5).join(", ") : ""}`);
check(!unbekannt.length, `Jeder Gegenstand in Gegner-Drops existiert${unbekannt.length ? ": " + unbekannt.slice(0, 5).join(", ") : ""}`);

const tabelle = Object.entries(BEUTE_TABELLE);
check(tabelle.length >= 40, `Beutetabelle für ${tabelle.length} Gegner`);
const falsch = [];
for (const [art, T] of tabelle) {
  if (!MONSTER[art]) { falsch.push(`${art}: Gegner fehlt`); continue; }
  const imWurf = new Set((MONSTER[art].drops || []).flatMap((d) => d.wurf.map((w) => w.g)));
  for (const [sel, ids] of Object.entries(T)) {
    if (ids.length < 2 || ids.length > 4) falsch.push(`${art} ${sel}: ${ids.length} Teile (2–4 erwartet)`);
    for (const id of ids) { const G = GEGENSTAENDE[id];
      if (!G) falsch.push(`${art}: ${id} fehlt`); else { if (G.seltenheit !== sel) falsch.push(`${art}: ${id} ist ${G.seltenheit}, nicht ${sel}`);
        if (!G.platz) falsch.push(`${art}: ${id} ist keine Waffe/Rüstung`); if (!imWurf.has(id)) falsch.push(`${art}: ${id} steht in der Tabelle, aber in keinem Wurf`); } } } }
check(!falsch.length, `Tabelle stimmig (Gegner, Seltenheit, Waffe/Rüstung, im Wurf)${falsch.length ? ": " + falsch.slice(0, 6).join(" · ") : ""}`);

/* Gesamtchance bleibt, gleichmäßig verteilt – Stichproben aus dem Konzept */
const je = (art, id, stark = false) => (MONSTER[art].drops || []).flatMap((d) => d.wurf.map((w) => ({ ...w, stark: Boolean(d.stark || w.stark) }))).find((w) => w.g === id && w.stark === stark)?.chance;
const nah = (a, b) => a !== undefined && Math.abs(a - b) < 1e-9;
check(nah(je("wegelagerer_schleuder", "mondkurzbogen"), 100 / 512) && nah(je("wegelagerer_schleuder", "mondlangbogen"), 100 / 512), "Wegelagerer (Schleuder): Eiben-Kurz- und Langbogen je 1 : 512");
check(nah(je("riesenkrabbe", "eisenwacht"), 100 / 1200), "Riesenkrabbe: Schwarzeisen-Brustpanzer 1 : 1200");
check(nah(je("tundraelch", "jaegerwams_mythisch"), 100 / 4500), "Tundraelch: Urleder-Wams 1 : 4500");
check(nah(je("grauer_hauptmann", "eidschwert_mythisch", true), 100 / 1600), "Grauer Hauptmann (stark): Ureisenschwert 1 : 1600");
check(nah(je("federmutter", "mondlangbogen_legendaer", true), 100 / 450), "Federmutter Ravena (stark): Kernholz-Langbogen 1 : 450");
{ let summe = 0; for (const d of MONSTER.bergtroll.drops) for (const w of d.wurf) if (BEUTE_TABELLE.bergtroll.selten.includes(w.g)) summe += w.chance;
  check(nah(summe, 100 / 80), `Bergtroll: Gesamtchance Selten bleibt 1 : 80 (${(100 / summe).toFixed(1)})`); }

console.log(f ? `${f} Fehler` : "Beutetabellen: alles in Ordnung"); process.exit(f ? 1 : 0);
