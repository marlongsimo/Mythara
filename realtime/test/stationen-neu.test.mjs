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
const EINSTIEG = 'export { WERKSTAETTEN } from "./shared/handwerk"; import "./shared/zunft"; export { KESSEL } from "./shared/kraeuter"; export { BANKSCHALTER, BANKKISTEN, istBankkiste, nahAnBankkiste, nahAnBank } from "./shared/bank"; export { SALONS, SALON, amSalon } from "./shared/salon"; export { SPIEL_SYMBOLE } from "./shared/kartensymbole"; export { LICHTUNGEN } from "./shared/holz"; export { SENKEN } from "./shared/bergbau"; export { SEELENLICHTER } from "./shared/splitterbinden"; export { KRAUTSTELLEN } from "./shared/kraeuter"; export { FANGGRUENDE } from "./shared/fischen";';
let lauf = 0; /* je Bündel eine eigene Datei – import() merkt sich Module nach dem Pfad */
async function laden(ersatz = {}) { const datei = join(tmpdir(), `riftmere-stationen-neu-${process.pid}-${++lauf}.mjs`);
  const plugin = { name: "ersatz", setup(b) { b.onLoad({ filter: /(stationen_orte|kochstellen|kraeuter_standorte|holz_standorte|bergbau_standorte|seelenlicht_standorte|fanggruende)\.json$/ }, (a) => { const k = Object.keys(ersatz).find((n) => a.path.endsWith(n)); return k ? { contents: JSON.stringify(ersatz[k]), loader: "json" } : undefined; }); } };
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

console.log("Skilling: Bäume, Erzadern, Kräuter (Kartensymbole gebündelt)");
{ const HO = lies("shared/holz_standorte.json"), BE = lies("shared/bergbau_standorte.json"), ho = structuredClone(HO), be = structuredClone(BE), kr2 = structuredClone(KR);
  /* fünf neue Eichen dicht beieinander weit weg von allem; die erste Lichtung ganz leer; eine neue Ader allein; ein neues Kraut */
  const X = 6000, Y = 6000; ho.lichtungen.push({ name: "Probe", baeume: [0, 1, 2, 3, 4].map((i) => ({ id: "ws_eiche_" + i, art: "eiche", x: X + i * 1.5, y: Y + (i % 2), region: "waldmark" })) });
  const weg = ho.lichtungen.shift(), wegMitte = weg.baeume.reduce((s, b) => [s[0] + b.x / weg.baeume.length, s[1] + b.y / weg.baeume.length], [0, 0]);
  be.senken.push({ name: "Probe", x: X + 40, y: Y, r: 6, adern: [{ id: "ws_kupfer_0", art: "kupfer", x: X + 40, y: Y, region: "waldmark" }] });
  kr2.stellen.push({ id: "ws_wegerich_0", art: "wegerich", x: X + 80, y: Y, region: "waldmark" });
  const SL = lies("shared/seelenlicht_standorte.json"), sl = structuredClone(SL); sl.lichter.push({ id: "ws_matt_0", art: SL.lichter[0].art, x: X + 120, y: Y, region: "waldmark" });
  const FG = lies("shared/fanggruende.json"), fg = structuredClone(FG); fg.gruende.push({ ...structuredClone(FG.gruende[0]), id: "ws_fang_0", name: "Fanggrund (Werkstatt)", felder: [[X + 160, Y]] });
  const fgWeg = fg.gruende.findIndex((g) => !/^(muehlgraben|muehlgraben_unten|wehrkolk|nordklippen|glutstrom|faehrhafen|kielmund_kai|ankerholm_steg|moewenbucht_steg|rabenmoor_steg)$/.test(g.id)), fgWegG = fg.gruende.splice(fgWeg, 1)[0];
  const C = await laden({ "holz_standorte.json": ho, "bergbau_standorte.json": be, "kraeuter_standorte.json": kr2, "seelenlicht_standorte.json": sl, "fanggruende.json": fg });
  const nahS = (M, s, x, y, r = 10) => M.SPIEL_SYMBOLE.filter((q) => q.s === s && Math.hypot(q.x - x, q.y - y) < r);
  check(C.LICHTUNGEN.flatMap((l) => l.baeume).some((b) => b.id === "ws_eiche_4") && C.SENKEN.some((k) => k.adern.some((a) => a.id === "ws_kupfer_0")) && C.KRAUTSTELLEN.some((k) => k.id === "ws_wegerich_0"), "neue Bäume, Adern und Kräuter kommen ohne Code an");
  check(nahS(C, "holzfaellerei", X + 3, Y).length === 1, "fünf Eichen nebeneinander = ein Holzsymbol in ihrer Mitte");
  check(nahS(C, "mine", X + 40, Y, 1).length === 1 && nahS(C, "kraeuter", X + 80, Y, 1).length === 1, "neue Ader und neues Kraut: je ein Symbol an der Stelle");
  check(nahS(A, "holzfaellerei", wegMitte[0], wegMitte[1]).length >= 1 && nahS(C, "holzfaellerei", wegMitte[0], wegMitte[1]).length < nahS(A, "holzfaellerei", wegMitte[0], wegMitte[1]).length, `letzte Bäume einer Lichtung weg (${weg.name}): ihr Symbol ist weg`);
  check(!C.LICHTUNGEN.flatMap((l) => l.baeume).some((b) => weg.baeume.some((w) => w.id === b.id)), "gelöschte Bäume sind aus der Liste");
  check(C.SEELENLICHTER.some((l) => l.id === "ws_matt_0") && nahS(C, "seelenlicht", X + 120, Y, 1).length === 1, "neues Seelenlicht: kommt an, mit Symbol");
  check(C.FANGGRUENDE.some((g) => g.id === "ws_fang_0") && nahS(C, "fanggrund", X + 160, Y, 1).length === 1, "neuer Fanggrund: kommt an, mit Symbol");
  { const [mx, my] = [fgWegG.felder.reduce((a, f) => a + f[0], 0) / fgWegG.felder.length, fgWegG.felder.reduce((a, f) => a + f[1], 0) / fgWegG.felder.length];
    check(!C.FANGGRUENDE.some((g) => g.id === fgWegG.id) && nahS(C, "fanggrund", mx, my, 0.5).length === 0, `Fanggrund gelöscht (${fgWegG.id}): weg samt Symbol`); } }
console.log("Verweise (welt/stationen_verweise.json)");
let aktuell = true; try { execFileSync("node", [join(WURZEL, "werkzeug/welt/stationen_verweise.mjs"), "--pruefen"], { stdio: "pipe" }); } catch { aktuell = false; }
check(aktuell, "die Liste ist aktuell (sonst: node werkzeug/welt/stationen_verweise.mjs)");
const V = lies("welt/stationen_verweise.json").verweise, da = new Set([...A.WERKSTAETTEN, ...A.KESSEL, ...A.BANKSCHALTER, ...A.BANKKISTEN, ...A.SALONS, ...A.LICHTUNGEN.flatMap((l) => l.baeume), ...A.SENKEN.flatMap((k) => k.adern), ...A.SEELENLICHTER, ...A.KRAUTSTELLEN, ...A.FANGGRUENDE].map((x) => x.id));
const fehlt = Object.keys(V).filter((id) => !da.has(id));
check(Object.keys(V).length > 0 && !fehlt.length, "keine gebrauchte Kennung ist gelöscht" + (fehlt.length ? " – gelöscht, aber gebraucht: " + fehlt.map((id) => `${id} (${V[id].join(", ")})`).join("; ") : ""));
console.log(f ? `\nStationen neu/löschen: ${f} FEHLER` : "\nStationen neu/löschen: alles in Ordnung"); process.exit(f ? 1 : 0);
