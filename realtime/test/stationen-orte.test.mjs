/*
 * Riftmere – Positionen der Stationen aus realtime/welt/stationen_orte.json (Leitstelle 15.12., Werkstatt).
 * Jede Werkstatt, jeder Bankschalter, jedes Bankgebäude, jede Bankkiste und der Friseur hat eine gültige Stelle; die Werte kommen im Spiel an;
 * keine Leichen in der Datei; welt/bedienstellen.json ist zur Datei passend erzeugt (nach dem Verschieben: node werkzeug/welt/bedienstellen.mjs).
 * Aufruf (im Ordner realtime): node test/stationen-orte.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-stationen-orte-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { WERKSTAETTEN, STATIONEN } from "./shared/handwerk"; import "./shared/zunft"; export { KESSEL } from "./shared/kraeuter"; export { BANKSCHALTER, BANKGEBAEUDE, BANKKISTEN } from "./shared/bank"; export { SALON } from "./shared/salon"; import K from "./shared/kochstellen.json"; export const KOCH = K; export * from "./shared/stationen_orte";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const S = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const J = JSON.parse(readFileSync(new URL("../welt/stationen_orte.json", import.meta.url), "utf8"));
const inWelt = (o) => S.stelleGueltig(o) && o.x > 0 && o.y > 0 && o.x < 100000 && o.y < 100000;
const gleich = (a, o) => o && a.x === o.x && a.y === o.y;
const teil = (name, liste, tabelle) => {
  const ohne = liste.filter((x) => !inWelt(tabelle[x.id])), abw = liste.filter((x) => tabelle[x.id] && !gleich(x, tabelle[x.id])), ids = new Set(liste.map((x) => x.id)), leichen = Object.keys(tabelle).filter((id) => !ids.has(id));
  check(liste.length > 0 && !ohne.length, `${name}: jede hat eine gültige Stelle (${liste.length}${ohne.length ? "; fehlt: " + ohne.map((x) => x.id).join(", ") : ""})`);
  check(!abw.length, `${name}: die Stellen kommen im Spiel an` + (abw.length ? ": " + abw.map((x) => x.id).join(", ") : ""));
  check(!leichen.length, `${name}: keine Einträge ohne Station` + (leichen.length ? ": " + leichen.join(", ") : "")); };

const anderswo = new Set([...S.KOCH.stellen.map((k) => k.id), ...S.KESSEL.map((k) => k.id)]); /* Kochstellen und Kräuterkessel haben ihre eigene Datei */
teil("Werkstätten", S.WERKSTAETTEN.filter((W) => !anderswo.has(W.id)), J.werkstaetten);
const abgeleitet = new Set(S.BANKGEBAEUDE.map((g) => g.id + "_bankschalter"));
teil("Bankschalter", S.BANKSCHALTER.filter((b) => !abgeleitet.has(b.id)), J.bankschalter);
teil("Bankgebäude", S.BANKGEBAEUDE, J.bankgebaeude);
{ const g = S.BANKGEBAEUDE[0], b = S.BANKSCHALTER.find((x) => x.id === g.id + "_bankschalter"); check(b && Math.abs(b.x - (g.x - 1.4)) < 1e-9 && Math.abs(b.y - (g.y - 1.9)) < 1e-9, "die Schalter der Bankgebäude folgen dem Gebäude"); }
teil("Bankkisten", S.BANKKISTEN, J.bankkisten);
check(inWelt(J.salon) && gleich(S.SALON, J.salon), "Friseur: gültige Stelle, kommt im Spiel an");
check(gleich(S.STATIONEN.esse, J.werkstaetten.esse) && gleich(S.STATIONEN.werkbank, J.werkstaetten.werkbank_osthof) && gleich(S.STATIONEN.bindestein, J.werkstaetten.bindestein_linde), "STATIONEN (Texte) folgen dem ersten Standort");
/* bedienstellen.json passt zur Datei (sonst: node werkzeug/welt/bedienstellen.mjs) */
{ const B = JSON.parse(readFileSync(new URL("../welt/bedienstellen.json", import.meta.url), "utf8")), liste = Array.isArray(B) ? B : B.stellen || B.stationen || [];
  const soll = { esse: J.werkstaetten.esse, amboss: J.werkstaetten.amboss, bindestein: J.werkstaetten.bindestein_linde, werkbank_osthof: J.werkstaetten.werkbank_osthof };
  const falsch = Object.entries(soll).filter(([id, o]) => { const e = liste.find((x) => x.id === id); return !e || e.x !== o.x || e.y !== o.y; }).map(([id]) => id);
  check(liste.length > 0 && !falsch.length, "welt/bedienstellen.json passt zu stationen_orte.json" + (falsch.length ? " – veraltet: " + falsch.join(", ") + " (node werkzeug/welt/bedienstellen.mjs)" : "")); }
/* ungültige Einträge bleiben unbeachtet */
{ const z = { x: 1, y: 2 }; S.stelleSetzen(z, { x: "a", y: 3 }); S.stelleSetzen(z, undefined); check(z.x === 1 && z.y === 2, "ungültige Einträge bleiben unbeachtet"); }
console.log(f ? `\nStationen-Orte: ${f} FEHLER` : "\nStationen-Orte: alles in Ordnung"); process.exit(f ? 1 : 0);
