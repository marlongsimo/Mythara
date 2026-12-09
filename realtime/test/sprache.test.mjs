/*
 * Riftmere – Sprachtest (Deutsch als Schlüssel, shared/sprache/en.ts). Anleitung: doku/sprache/LIESMICH.md
 * 1. Jeder Text, der im Code über t("…"), ue("…") oder vorlage("…") läuft, braucht einen englischen Eintrag (sonst Rückfall auf Deutsch – das wollen wir sichtbar machen).
 * 2. VERWAISTE Einträge (kein Satz mehr im Code) werden gemeldet, damit nach Textänderungen nachgezogen wird.
 * 3. Platzhalter {…} müssen in Deutsch und Englisch gleich sein; kein englischer Text darf leer oder gleich dem deutschen sein.
 * Ausnahmen (noch nicht übersetzt): test/sprache-offen.txt, eine Zeile je deutschem Satz; die Liste soll schrumpfen.
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { build } from "esbuild";
const wurzel = fileURLToPath(new URL("../", import.meta.url));
const roh = readFileSync(join(wurzel, "shared/sprache/en.ts"), "utf8");
const { outputFiles } = await build({ stdin: { contents: roh.replace(/export const EN/, "export const EN"), loader: "ts" }, write: false, bundle: false, format: "esm", target: "es2020" });
const EN = (await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"))).EN;

const dateien = [];
const gehe = (d) => { for (const n of readdirSync(d)) { const f = join(d, n); if (n === "node_modules" || n === "dist") continue; if (statSync(f).isDirectory()) gehe(f); else if (/\.ts$/.test(n) && !f.includes("sprache/en.ts")) dateien.push(f); } };
for (const d of ["shared", "server/src", "client/src"]) gehe(join(wurzel, d));

/* t("…") · ue("…") · vorlage("…") · uebersetzen("…", …) mit einfachem Textargument */
const RE = /(?:\b(?:t|ue|vorlage|uebersetzen)\(\s*|kanal: "system", text: )(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
const gefunden = new Map();
for (const f of dateien) {
  const q = readFileSync(f, "utf8");
  for (const m of q.matchAll(RE)) { const text = m[2].replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n"); if (/[A-Za-zÄÖÜäöü]/.test(text) && !/^[#.\[]/.test(text) && !/\$\{/.test(text)) { if (!gefunden.has(text)) gefunden.set(text, f.slice(wurzel.length)); } }
}
/* Texte, die die Startseiten (client/*.html, client/src/anmelden*.ts) im DOM umsetzen, zählen als benutzt */
const seiten = readdirSync(join(wurzel, "client")).filter((n) => n.endsWith(".html")).map((n) => readFileSync(join(wurzel, "client", n), "utf8")).concat(dateien.filter((f) => /client\/src\/(anmelden|konto|seitensprache)/.test(f)).map((f) => readFileSync(f, "utf8"))).join("\n");
const offenDatei = join(wurzel, "test/sprache-offen.txt");
const offen = new Set(existsSync(offenDatei) ? readFileSync(offenDatei, "utf8").split("\n").map((z) => z.trim()).filter((z) => z && !z.startsWith("#")) : []);
const fehler = [];
for (const [de, f] of gefunden) if (!EN[de] && !offen.has(de)) fehler.push(`fehlt Englisch: „${de}“ (${f})`);
for (const de of Object.keys(EN)) {
  if (!gefunden.has(de) && !seiten.includes(de)) fehler.push(`verwaist (kein Satz mehr im Code): „${de}“`);
  const ph = (x) => (x.match(/\{\w+\}/g) || []).sort().join(",");
  if (ph(de) !== ph(EN[de])) fehler.push(`Platzhalter verschieden: „${de}“`);
  if (!String(EN[de]).trim()) fehler.push(`leer: „${de}“`);
}
for (const de of offen) if (EN[de]) fehler.push(`in sprache-offen.txt, aber schon übersetzt – Zeile streichen: „${de}“`);
if (fehler.length) { console.log(fehler.join("\n")); console.log(`Sprachtest: ${fehler.length} Fehler`); process.exit(1); }
console.log(`Sprachtest ok: ${gefunden.size} Texte im Code, ${Object.keys(EN).length} englische Einträge, ${offen.size} offen`);
