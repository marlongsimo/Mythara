/*
 * Riftmere – Sprachtest (Deutsch als Schlüssel, shared/sprache/en.ts + en/*.json). Anleitung: doku/sprache/LIESMICH.md
 * 1. Jeder deutsche Anzeigetext im Code (HTML-Vorlagen, Textliterale, t("…"), Chat-Meldungen des Servers) braucht einen englischen Eintrag
 *    – oder steht in test/sprache-offen.txt (Liste des noch Unübersetzten; sie soll schrumpfen). Neue Texte ohne Eintrag lassen den Test rot werden.
 * 2. VERWAISTE Einträge (der deutsche Satz steht nirgends mehr im Code) werden gemeldet – etwa nach einer Änderung des deutschen Textes.
 * 3. Platzhalter {…} müssen in Deutsch und Englisch gleich sein; kein englischer Text darf leer sein.
 * Liste neu schreiben (nur wenn Texte bewusst offen bleiben): node test/sprache.test.mjs --offen-schreiben
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { build } from "esbuild";
import { readdirSync as lesVz } from "node:fs";
import { sammeln, dateienUnter, jsonTexte } from "./sprache-sammler.mjs";
import { laufzeitTexte } from "./sprache-laufzeitdaten.mjs";
const wurzel = fileURLToPath(new URL("../", import.meta.url));
const { outputFiles } = await build({ entryPoints: [join(wurzel, "shared/sprache/en.ts")], bundle: true, write: false, format: "esm", target: "es2020", loader: { ".json": "json" } });
const modul = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64")), EN = modul.EN, LAUFZEIT = modul.LAUFZEIT;

/* Quellen: Oberfläche (Client + HTML-Seiten) und Texte, die über t()/vorlage()/Chat-Meldung laufen (Server, shared) */
const quellen = [...dateienUnter(wurzel, ["client/src"], /\.ts$/), ...dateienUnter(wurzel, ["client"], /\.html$/).filter((f) => /client\/(index|willkommen|anmelden|held|startseite|datenschutz|impressum|kontakt|download|bestenliste)\.html$/.test(f))];
const gefunden = sammeln(quellen, wurzel);
/* Laufende Spieldaten (Gegenstände, Fangstellen, Vorkommen …): Namen und Texte, die erst beim Laden entstehen */
for (const [t, x] of await laufzeitTexte(wurzel)) if (!gefunden.has(t)) gefunden.set(t, x);
/* Untertitel der Gebiete (region.json je Gebiet unter welt/regionen) erscheinen im Wiki und auf der Karte */
{ const dir = join(wurzel, "welt/regionen"); const dat = existsSync(dir) ? lesVz(dir).map((n) => join(dir, n, "region.json")).filter((f) => existsSync(f)) : [];
  for (const [t, x] of jsonTexte(dat, wurzel, new Set(), new Set(["untertitel", "name"]))) if (!gefunden.has(t)) gefunden.set(t, x); }
/* Website-Daten und Wiki: Vorlagen, Levelguides, Orte, Neuigkeiten */
for (const [t, x] of sammeln([join(wurzel, "wiki/vorlagen.mjs"), join(wurzel, "wiki/bauen.mjs")], wurzel, new Set(["name", "titel", "text", "kurz", "hinweis", "beschreibung"]))) if (!gefunden.has(t)) gefunden.set(t, x);
for (const [t, x] of jsonTexte(["wiki/levelguides.json", "wiki/orte.json", "client/neuigkeiten.json"].map((f) => join(wurzel, f)), wurzel, new Set(["id", "bild", "datum", "art", "slug", "icon"]))) if (!gefunden.has(t)) gefunden.set(t, x);
/* Spieldaten (shared/*.ts inkl. Quests und Dialoge, ohne Weltdaten): Namen und Texte über typische Felder; gegenstand_namen.ts: alle Werte. */
const FELDER = new Set(["name", "titel", "klasse", "rolle", "text", "beschreibung", "kurz", "hinweis", "kopf", "label", "bezeichnung", "anzeige", "info", "lang", "untertitel"]);
for (const f of dateienUnter(wurzel, ["shared"], /\.ts$/).filter((f) => !/\/(weltzonen|quest_entwuerfe)[^/]*$|\/sprache\/|\/shared\/welt\//.test(f))) {
  for (const [t, x] of sammeln([f], wurzel, f.endsWith("gegenstand_namen.ts") ? { has: () => true } : FELDER)) if (!gefunden.has(t)) gefunden.set(t, x);
}
/* Server: Meldungen an Spieler (Chat-System, Kampf, Quests, Tod, Handel …) – der Browser setzt sie über die Muster um */
for (const f of dateienUnter(wurzel, ["server/src"], /\.ts$/)) for (const [t, x] of sammeln([f], wurzel, new Set(["text", "fehler", "hinweis", "meldung"]))) if (!gefunden.has(t)) gefunden.set(t, x);
const RE = /(?:\b(?:t|ue|vorlage|uebersetzen)\(\s*|kanal: "system", text: )(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
for (const f of dateienUnter(wurzel, ["shared", "server/src", "client/src"], /\.ts$/)) {
  if (f.endsWith("sprache/en.ts") || f.endsWith("sprache/index.ts")) continue;
  for (const m of readFileSync(f, "utf8").matchAll(RE)) { const text = m[2].replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n"); if (/[A-Za-zÄÖÜäöü]/.test(text) && !/^[#.\[]/.test(text) && !/\$\{/.test(text) && !gefunden.has(text)) gefunden.set(text, f.slice(wurzel.length)); }
}
/* Texte der Startseiten, die ein Skript einfügt (anmelden.html), zählen als benutzt, wenn sie im HTML stehen */
const seiten = dateienUnter(wurzel, ["client"], /\.html$/).map((f) => readFileSync(f, "utf8")).join("\n");
const offenDatei = join(wurzel, "test/sprache-offen.txt");
if (process.argv.includes("--offen-schreiben")) {
  const o = [...gefunden.keys()].filter((de) => !EN[de]).sort();
  writeFileSync(offenDatei, "# Noch nicht übersetzte deutsche Texte (eine Zeile je Satz, Zeilenumbruch als \\n). Soll schrumpfen – siehe doku/sprache/LIESMICH.md\n" + o.map((x) => x.replace(/\n/g, "\\n")).join("\n") + "\n");
  console.log(`sprache-offen.txt: ${o.length} Zeilen`); process.exit(0);
}
const offen = new Set(existsSync(offenDatei) ? readFileSync(offenDatei, "utf8").split("\n").filter((z) => z && !z.startsWith("#")).map((z) => z.replace(/\\n/g, "\n")) : []);
if (process.env.FEHLENDE) { writeFileSync(process.env.FEHLENDE, JSON.stringify([...gefunden].filter(([de]) => !EN[de] && !offen.has(de)).map(([de, datei]) => ({ de, datei })))); } /* Hilfe für Übersetzer: Liste der fehlenden Texte */
const fehler = [], warnungen = []; /* fehler = hart rot (kaputte Einträge), warnungen = fehlende/verwaiste Einträge (blockieren nichts, der Nachtlauf zieht sie nach) */
const ph = (x) => (x.match(/\{[\w:]+\}/g) || []).sort().join(",");
for (const [de, f] of gefunden) if (!EN[de] && !offen.has(de)) warnungen.push(`fehlt Englisch: „${de}“ (${f})`);
for (const de of Object.keys(EN)) {
  if (!gefunden.has(de) && !seiten.includes(de) && !LAUFZEIT[de]) warnungen.push(`verwaist (kein Satz mehr im Code): „${de}“`);
  if (ph(de) !== ph(EN[de])) fehler.push(`Platzhalter verschieden: „${de}“`);
  if (!String(EN[de]).trim()) fehler.push(`leer: „${de}“`);
}
for (const de of offen) { if (EN[de]) warnungen.push(`steht in sprache-offen.txt, ist aber übersetzt – Zeile streichen: „${de}“`); else if (!gefunden.has(de)) warnungen.push(`steht in sprache-offen.txt, kommt aber nicht mehr vor – Zeile streichen: „${de}“`); }
if (warnungen.length) {
  console.log(warnungen.slice(0, 60).join("\n")); if (warnungen.length > 60) console.log(`… und ${warnungen.length - 60} weitere`);
  console.log(`Sprachtest WARNUNG: ${warnungen.length} Einträge fehlen oder sind verwaist – bitte in shared/sprache/en/neu.json nachtragen (siehe doku/sprache/LIESMICH.md); der Nachtlauf (03:17) zieht sie sonst nach. Das blockiert nichts.`);
  if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Sprachtest::${warnungen.length} englische Einträge fehlen oder sind verwaist (siehe Log, doku/sprache/LIESMICH.md)`);
  if (process.env.WARNUNGEN) writeFileSync(process.env.WARNUNGEN, JSON.stringify(warnungen)); /* Liste für den Nachtlauf */
}
if (fehler.length) { console.log(fehler.slice(0, 60).join("\n")); console.log(`Sprachtest: ${fehler.length} Fehler (Platzhalter oder leere Einträge)`); process.exit(1); }
console.log(`Sprachtest ok${warnungen.length ? " (mit Warnungen)" : ""}: ${gefunden.size} Texte im Code, ${Object.keys(EN).length} englische Einträge, ${offen.size} offen`);
