/*
 * Riftmere – Stationen neu setzen und löschen (Wort des Nutzers 15.12., Werkstatt): welt/stationen_orte.json, shared/kochstellen.json, welt/kraeuter_standorte.json.
 *  – Schlüssel mit ws_ legen neue Stationen an (Amboss, Esse, Werkbank, Schneidertisch, Bindestein, Bankkiste, Bankschalter, Salon; Kochstellen und Kräuterkessel
 *    als neue Einträge der Listen), null löscht eine Station des Codes, ein fehlender Schlüssel behält sie. Kartensymbole folgen von selbst.
 *  – welt/stationen_verweise.json ist aktuell, und keine Kennung, die Quests, Tests oder Code brauchen, ist gelöscht.
 * Die Probe läuft mit veränderten Dateien (esbuild ersetzt sie beim Bündeln); die echten Dateien bleiben unberührt.
 * Aufruf (im Ordner realtime): node test/stationen-neu.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs"; import { execFileSync } from "node:child_process";
const WURZEL = new URL("..", import.meta.url).pathname;
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const lies = (p) => JSON.parse(readFileSync(join(WURZEL, p), "utf8"));
const EINSTIEG = 'export { WERKSTAETTEN } from "./shared/handwerk"; import "./shared/zunft"; export { KESSEL } from "./shared/kraeuter"; export { BANKSCHALTER, BANKKISTEN, istBankkiste, nahAnBankkiste, nahAnBank } from "./shared/bank"; export { SALONS, SALON, amSalon } from "./shared/salon"; export { SPIEL_SYMBOLE } from "./shared/kartensymbole";';
async function laden(ersatz = {}) { const datei = join(tmpdir(), `riftmere-stationen-neu-${process.pid}-${Object.keys(ersatz).length}.mjs`);
  const plugin = { name: "ersatz", setup(b) { b.onLoad({ filter: /(stationen_orte|kochstellen|kraeuter_standorte)\.json$/ }, (a) => { const k = Object.keys(ersatz).find((n) => a.path.endsWith(n)); return k ? { contents: JSON.stringify(ersatz[k]), loader: "json" } : undefined; }); } };
  await build({ stdin: { contents: EINSTIEG, resolveDir: WURZEL, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error", plugins: [plugin] });
  const M = await import(datei); unlinkSync(datei); return M; }

/* Vorher: die echten Dateien */
const A = await laden();
const SO = lies("welt/stationen_orte.json"), KO = lies("shared/kochstellen.json"), KR = lies("welt/kraeuter_standorte.json");
/* Probe: neu und gelöscht */
const so = structuredClone(SO), ko = structuredClone(KO), kr = structuredClone(KR);
so.werkstaetten.ws_amboss_probe = { station: "amboss", x: 6470, y: 6440 }; so.werkstaetten.ws_tisch_probe = { station: "schneidertisch", x: 6472, y: 6440 };
so.werkstaetten.ws_unsinn = { station: "rakete", x: 6474, y: 6440 }; so.werkstaetten.amboss = null; so.werkstaetten.schmelzofen_zunft = null;
so.bankkisten.ws_kiste_probe = { x: 6480, y: 6450 }; so.bankkisten.rabenmoor_bankkiste = null;
so.bankschalter.ws_schalter_probe = { x: 6482, y: 6452 }; so.bankschalter.bankschalter_rechts = null;
so.salons.ws_salon_probe = { x: 6490, y: 6460 };
ko.stellen.push({ id: "ws_herd_probe", station: "herd", x: 6476, y: 6444, ort: "waldmark", name: "Herd" }); const kochWeg = ko.stellen.shift().id;
kr.kessel.push({ id: "ws_kessel_probe", ort: "Probe", x: 6478, y: 6446, stehen: [6478, 6447.2], region: "waldmark" }); const kesselWeg = kr.kessel.shift().id;
const B = await laden({ "stationen_orte.json": so, "kochstellen.json": ko, "kraeuter_standorte.json": kr });
const W = (M, id) => M.WERKSTAETTEN.find((x) => x.id === id);
console.log("Neu (ws_)");
check(W(B, "ws_amboss_probe")?.station === "amboss" && W(B, "ws_amboss_probe").ort === "waldmark" && W(B, "ws_tisch_probe")?.station === "schneidertisch", "neuer Amboss und Schneidertisch, Region aus der Lage");
check(!W(B, "ws_unsinn"), "unbekannte Stationsart wird nicht angelegt");
check(B.istBankkiste("ws_kiste_probe") && B.nahAnBankkiste("waldmark", 6480.5, 6450.5), "neue Bankkiste: Interaktion und Nähe");
check(B.nahAnBank("waldmark", 6482, 6452.5), "neuer Bankschalter: Bank nutzbar");
check(B.SALONS.some((s) => s.id === "ws_salon_probe") && B.amSalon("waldmark", 6490, 6461) && B.amSalon("waldmark", B.SALON.x, B.SALON.y), "zweiter Salon: dort und bei Nia nutzbar");
check(W(B, "ws_herd_probe")?.station === "herd", "neue Kochstelle (kochstellen.json)");
check(B.KESSEL.some((k) => k.id === "ws_kessel_probe"), "neuer Kräuterkessel (kraeuter_standorte.json)");
const sym = (M, s, x, y) => M.SPIEL_SYMBOLE.some((q) => q.s === s && Math.hypot(q.x - x, q.y - y) < 6); /* dicht stehende gleiche Stationen: ein Symbol in ihrer Mitte */
check(sym(B, "amboss", 6470, 6440) && sym(B, "friseur", 6490, 6460) && sym(B, "kochstelle", 6476, 6444), "Kartensymbole für die neuen Stationen");
{ const z = (M) => M.SPIEL_SYMBOLE.filter((q) => q.s === "amboss" && Math.hypot(q.x - 6470, q.y - 6440) < 6).length; check(z(B) === 1 && B.SPIEL_SYMBOLE.some((q) => q.s === "amboss" && Math.abs(q.x - 6470) < 0.05 && Math.abs(q.y - 6440) < 0.05), "ein einzelner neuer Amboss: genau ein Symbol an seiner Stelle"); }
console.log("Gelöscht (null bzw. aus der Liste genommen)");
check(W(A, "amboss") && !W(B, "amboss") && !sym(B, "amboss", W(A, "amboss").x, W(A, "amboss").y), "Amboss der Waldmark weg, samt Kartensymbol");
check(W(A, "schmelzofen_zunft") && !W(B, "schmelzofen_zunft"), "Station der Zunft gelöscht");
check(A.istBankkiste("rabenmoor_bankkiste") && !B.istBankkiste("rabenmoor_bankkiste"), "Bankkiste gelöscht");
check(A.BANKSCHALTER.some((b) => b.id === "bankschalter_rechts") && !B.BANKSCHALTER.some((b) => b.id === "bankschalter_rechts"), "Bankschalter gelöscht");
check(W(A, kochWeg) && !W(B, kochWeg), `Kochstelle aus der Liste genommen (${kochWeg})`);
check(A.KESSEL.some((k) => k.id === kesselWeg) && !B.KESSEL.some((k) => k.id === kesselWeg), `Kräuterkessel aus der Liste genommen (${kesselWeg})`);
console.log("Fehlender Schlüssel");
{ const so2 = structuredClone(SO); delete so2.werkstaetten.esse; delete so2.bankkisten.moewenbucht_bankkiste; const C = await laden({ "stationen_orte.json": so2 });
  check(W(C, "esse") && C.istBankkiste("moewenbucht_bankkiste"), "fehlt ein Schlüssel, bleibt die Station aus dem Code"); }

console.log("Verweise (welt/stationen_verweise.json)");
let aktuell = true; try { execFileSync("node", [join(WURZEL, "werkzeug/welt/stationen_verweise.mjs"), "--pruefen"], { stdio: "pipe" }); } catch { aktuell = false; }
check(aktuell, "die Liste ist aktuell (sonst: node werkzeug/welt/stationen_verweise.mjs)");
const V = lies("welt/stationen_verweise.json").verweise, da = new Set([...A.WERKSTAETTEN, ...A.KESSEL, ...A.BANKSCHALTER, ...A.BANKKISTEN, ...A.SALONS].map((x) => x.id));
const fehlt = Object.keys(V).filter((id) => !da.has(id));
check(Object.keys(V).length > 0 && !fehlt.length, "keine gebrauchte Kennung ist gelöscht" + (fehlt.length ? " – gelöscht, aber gebraucht: " + fehlt.map((id) => `${id} (${V[id].join(", ")})`).join("; ") : ""));
console.log(f ? `\nStationen neu/löschen: ${f} FEHLER` : "\nStationen neu/löschen: alles in Ordnung"); process.exit(f ? 1 : 0);
