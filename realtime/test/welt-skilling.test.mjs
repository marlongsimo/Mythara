/*
 * Welt-Test „Skilling-Orte ausdünnen“ (KANON, Freigabe des Nutzers 28.11., A5): Die Arbeitsstellen im Spiel entsprechen der festen Auswahl welt/skilling_auswahl.json.
 *  – keine Gruppe aus „weg“ ist noch da (Holz-Lichtungen, Erz-Senken: Name; Fanggründe, Kräuter: Kennung),
 *  – jede Quest-Stelle („quest“) ist da,
 *  – jedes Land hat von jeder Art, die es vorher hatte, noch mindestens eine Stelle (land_arten),
 *  – insgesamt etwa die Hälfte (höchstens 60 % des Vorher-Stands).
 * Quellen: shared/holz_standorte.json, shared/bergbau_standorte.json, shared/fanggruende.json (Integration), welt/kraeuter_standorte.json, welt/sammelstellen.json (Welt).
 * Aufruf (im Ordner realtime): node test/welt-skilling.test.mjs
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { WELT } from "../werkzeug/welt/laden.mjs";

let ok = true; const check = (b, t, e = []) => { console.log(`  ${b ? "✓" : "✗"} ${t}`); if (!b) { ok = false; for (const z of e.slice(0, 20)) console.log("      " + z); } };
const lies = (...p) => JSON.parse(readFileSync(join(...p), "utf8")), SH = join(WELT, "..", "shared"), C = 32;
const A = lies(WELT, "skilling_auswahl.json");
const holz = lies(SH, "holz_standorte.json").lichtungen, erz = lies(SH, "bergbau_standorte.json").senken, fisch = lies(SH, "fanggruende.json").gruende, kraut = lies(WELT, "kraeuter_standorte.json").stellen;
const sm = lies(WELT, "sammelstellen.json");
const da = { holz: new Set(holz.map((l) => l.name)), erz: new Set(erz.map((s) => s.name)), fisch: new Set(fisch.map((g) => g.id)), kraut: new Set(kraut.map((k) => k.id)) };
console.log(`\nSkilling-Orte: heute ${holz.length + erz.length + fisch.length + kraut.length} Gruppen (Auswahl: ${A.vorher} → ${A.nachher})`);

const noch = Object.entries(A.weg).flatMap(([k, l]) => l.filter((n) => da[k].has(n)).map((n) => `${k}: ${n}`));
const smNoch = [...sm.lichtungen.filter((l) => A.weg.holz.includes(l.name)).map((l) => "sammelstellen holz: " + l.name), ...sm.senken.filter((s) => A.weg.erz.includes(s.name)).map((s) => "sammelstellen erz: " + s.name)];
check(!noch.length && !smNoch.length, "keine weggefallene Stelle ist noch da", [...noch, ...smNoch]);
const fehlt = Object.entries(A.quest).flatMap(([k, l]) => l.filter((n) => !da[k].has(n)).map((n) => `${k}: ${n}`));
check(!fehlt.length, `alle Quest-Stellen sind da (${Object.values(A.quest).flat().length})`, fehlt);

/* Land je Stelle: wie skilling_plan.py (Region → Land) */
const REG = []; for (const n of readdirSync(join(WELT, "regionen"))) { const p = join(WELT, "regionen", n, "region.json"); if (!existsSync(p)) continue; const r = JSON.parse(readFileSync(p, "utf8")); if (r.ebene || r.entwurf) continue; REG.push([n, r.ursprung[0] * C, r.ursprung[1] * C, r.chunks[0] * C, r.chunks[1] * C]); }
const LAND = { "Grenzland": ["fl_186_198", "westried", "nordwald", "nordsaum", "osthof", "obstwiesen", "osthang", "weidenhain", "waldweg", "waldmark", "westmark"], "Moor & Ostufer": ["rabenmoor", "aschenwerth", "ostufer", "graufurt"],
  "Fahle Weiten": ["fl_186_169", "fl_186_183", "fl_201_183", "fl_201_169"], "Glutsande": ["fl_201_211", "fl_216_198", "fl_216_211", "fl_231_198", "fl_201_225"], "Küste": ["fl_186_211", "fl_186_225", "fl_212_198"],
  "Hochlande": ["fl_216_169", "fl_216_183", "fl_231_169", "fl_231_183", "fl_231_155", "fl_216_155", "fl_246_169", "fl_246_183", "fl_186_155", "fl_201_155"],
  "Ockerlande": ["fl_216_225", "fl_231_225", "fl_231_211", "fl_201_239", "fl_216_239", "fl_231_239", "fl_246_225", "fl_246_239", "fl_246_211", "fl_246_198", "fl_186_239"] };
const LV = {}; for (const [l, rs] of Object.entries(LAND)) for (const r of rs) LV[r] = l;
const landVon = (x, y) => { const r = REG.find(([, ux, uy, b, h]) => x >= ux && x < ux + b && y >= uy && y < uy + h); return r ? LV[r[0]] || r[0] : "Instanz"; };
const mitte = (pts) => [pts.reduce((s, p) => s + p.x, 0) / pts.length, pts.reduce((s, p) => s + p.y, 0) / pts.length];
const STUFE = (k, arten) => arten;   /* die Art der Gruppe: wie im Plan die höchste – hier genügt „irgendeine der Arten“ */
const jetzt = new Set();
for (const l of holz) { const [x, y] = mitte(l.baeume); for (const b of l.baeume) jetzt.add(`${landVon(x, y)}|holz/${b.art}`); }
for (const s of erz) { const [x, y] = mitte(s.adern); for (const a of s.adern) jetzt.add(`${landVon(x, y)}|erz/${a.art}`); }
for (const g of fisch) { const [x, y] = mitte(g.felder.map(([x, y]) => ({ x, y }))); jetzt.add(`${landVon(x, y)}|fisch/${g.art}`); }
for (const k of kraut) jetzt.add(`${landVon(k.x, k.y)}|kraut/${k.art}`);
const leer = Object.entries(A.land_arten).flatMap(([l, arten]) => arten.filter((a) => !jetzt.has(`${l}|${a}`)).map((a) => `${l}: ${a}`));
check(!leer.length, "jedes Land hat von jeder Art, die es vorher hatte, noch mindestens eine Stelle", leer);
const LA = A.land_arten_ausnahmen || []; if (LA.length) console.log(`  (bewusst weggefallen: ${LA.map((x) => x.land + " " + x.art).join(", ")})`);
check(LA.every((x) => x.grund && x.grund.length > 10 && !(A.land_arten[x.land] || []).includes(x.art)), "jede weggefallene Art hat einen Grund und steht nicht mehr in land_arten");
const n = holz.length + erz.length + fisch.length + kraut.length;
check(n <= A.vorher * 0.6, `ausgedünnt: ${n} von ${A.vorher} (höchstens 60 %)`);
console.log(ok ? "\nSkilling-Orte: alles in Ordnung" : "\nSkilling-Orte: FEHLER"); process.exit(ok ? 0 : 1);
