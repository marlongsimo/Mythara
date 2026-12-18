/*
 * Riftmere – Balance (Freigabe des Nutzers 18.12.): Rollen der Waffen und Stil-Sets in der RICHTUNG, großzügige Toleranz.
 * Messung wie die Gefahrenanzeige (kampfSchaetzung), Held alle Kampfskills 84, Defense 78, LP 71, Stil „Akkurat“.
 *  · Nah (Bezug Einhandschwert): Dolch stärker gegen schwache als gegen starke Gegner, Zweihänder gegen schwache mindestens so gut wie gegen starke,
 *    Speer gegen starke besser als gegen schwache; alles innerhalb 75–130 % des Bezugs. Takte 3/4/5/5.
 *    Streitkolben (Nachtrag 18.12.): schwerer Einhänder, Takt 5, gegen schwache mindestens so gut wie gegen starke, unter dem Zweihänder.
 *  · Fern (Bezug Kurzbogen): Langbogen wie der Speer, Armbrust wie der Dolch. Takte 4/5/6.
 *  · Wüstenwind zwischen legendärem und mythischem Speer; keine Waffe mit 0 Geschick/Stärke bzw. Fernangriff/Fernstärke.
 *  · Stil-Sets (mythisch): Magie macht den meisten Schaden und hält am wenigsten aus, Platte hält am meisten aus, Sieg/Tod höchstens 1,5× auseinander.
 * Aufruf (im Ordner realtime): node test/balance.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-balance-test-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { GEGENSTAENDE } from "./shared/gegenstaende"; export { kampfwerte, xpFuer } from "./shared/kampfwerte"; export { kampfSchaetzung } from "./shared/gefahr";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const L = (n) => M.xpFuer(n), X = { geschick: L(84), staerke: L(84), fernkampf: L(84), magie: L(84), defense: L(78), lp: L(71) - L(10) };
const STUFEN = [["gewoehnlich", "_gewoehnlich"], ["selten", ""], ["episch", "_episch"], ["legendaer", "_legendaer"], ["mythisch", "_mythisch"]];
const dps = (id, g) => M.kampfSchaetzung(M.kampfwerte(X, { waffe: id }, 0), g).held.dps, pct = (v) => Math.round((v - 1) * 100);
const geo = (a) => Math.exp(a.reduce((x, v) => x + Math.log(v), 0) / a.length);
const ROLLEN = [
  { bezug: "eidschwert", gegner: ["mooshocker", "splitterreiher", "turmwaechter"], takt: { eidschwert: 4, eiddolch: 3, eidzweihaender: 5, sterndorn: 5, sternbrecher: 5 },
    rolle: { eiddolch: (v) => v[0] > v[2], eidzweihaender: (v) => v[0] >= v[2] - 0.01, sterndorn: (v) => v[2] > v[0], sternbrecher: (v) => v[0] >= v[2] - 0.01 }, a: "geschick", b: "staerke" },
  { bezug: "mondkurzbogen", gegner: ["bandit_dolch", "gruenlicht", "turmwaechter"], takt: { mondkurzbogen: 4, mondlangbogen: 5, sternarmbrust: 6 },
    rolle: { mondlangbogen: (v) => v[2] > v[0], sternarmbrust: (v) => v[0] > v[2] }, a: "fernAngriff", b: "fernStaerke" }];
for (const R of ROLLEN) { console.log(`\n${R.bezug === "eidschwert" ? "Nahkampf" : "Fernkampf"} (Bezug ${R.bezug}, Gegner ${R.gegner.join(" / ")})`);
  for (const [st, suf] of STUFEN) { const ref = R.gegner.map((g) => dps(R.bezug + suf, g));
    for (const [w, ok] of Object.entries(R.rolle)) { const id = w + suf, W = M.GEGENSTAENDE[id].waffe, v = R.gegner.map((g, i) => dps(id, g) / ref[i]);
      check(ok(v) && v.every((x) => x >= 0.75 && x <= 1.3) && W[R.a] > 0 && W[R.b] > 0, `${id}: ${v.map(pct).join(" / ")} % (Rolle in der Richtung, 75–130 %, keine 0)`); } }
  if (R.bezug === "eidschwert") for (const [, suf] of STUFEN) { const v = (id) => R.gegner.map((g) => dps(id + suf, g)), k = v("sternbrecher"), z = v("eidzweihaender");
    check(k.every((x, i) => x < z[i]), `sternbrecher${suf}: unter dem Zweihänder (Nachtrag 18.12., schwerer Einhänder)`); }
  for (const [w, t] of Object.entries(R.takt)) check(STUFEN.every(([, suf]) => M.GEGENSTAENDE[w + suf].waffe.ticks === t), `${w}: Takt ${t} in allen Stufen`); }
console.log("\nWüstenwind");
{ const G = ["mooshocker", "splitterreiher", "turmwaechter"], d = (id) => geo(G.map((g) => dps(id, g))), w = d("wuestenwind"), lo = d("sterndorn_legendaer"), hi = d("sterndorn_mythisch");
  check(M.GEGENSTAENDE.wuestenwind.waffe.ticks === 4 && w > lo && w < hi, `4 Ticks, DPS ${w.toFixed(2)} zwischen legendärem (${lo.toFixed(2)}) und mythischem Speer (${hi.toFixed(2)})`); }
console.log("\nNischenwaffen (Nutzer 18.12.)");
{ const N = (id, ref, g) => geo(g.map((x) => dps(id, x))) / geo(g.map((x) => dps(ref, x))), NAH = ["mooshocker", "splitterreiher", "turmwaechter"], FERN = ["bandit_dolch", "gruenlicht", "turmwaechter"];
  for (const [id, ref, g, lo, hi, t] of [["klinge_hauptmann", "eidschwert", NAH, 1.05, 1.2, 4], ["echoschneide", "eidschwert_mythisch", NAH, 1.1, 1.25, 3], ["rabenschwinge", "eidschwert_episch", NAH, 0.85, 0.98, 4],
    ["eisenwacht_schildbogen", "sternarmbrust_episch", FERN, 0.9, 1.0, 6], ["seelenbogen", "mondkurzbogen_mythisch", FERN, 1.1, 1.25, 4], ["steingolembogen", "mondlangbogen_legendaer", FERN, 0.98, 1.1, 6], ["waldsaebel", "eidschwert", NAH, 0.97, 1.12, 3]]) {
    const v = N(id, ref, g), T = M.GEGENSTAENDE[id].waffe.ticks; check(v >= lo && v <= hi && T === t, `${id}: Takt ${T}, ${pct(v)} % ggü. ${ref} (${pct(lo)} … ${pct(hi)} %)`); } }
console.log("\nStil-Sets (mythisch)");
{ const s = "_mythisch", GEG = ["bergtroll", "turmwaechter", "eisgolem", "splitterreiher", "glutgeist"];
  const SETS = { Platte: { waffe: "eidschwert" + s, nebenhand: "sternenschild" + s, kopf: "eisenwachthelm" + s, brust: "eisenwacht" + s, beine: "eisenbeinschienen" + s },
    Jaeger: { waffe: "mondkurzbogen" + s, kopf: "jaegerkapuze" + s, brust: "jaegerwams" + s, beine: "jaegerhose" + s }, Magier: { waffe: "sternenszepter" + s, kopf: "magierkapuze" + s, brust: "magierrobe" + s, beine: "magierrock" + s } };
  const r = Object.fromEntries(Object.entries(SETS).map(([n, S]) => { const kw = M.kampfwerte(X, S, 0), E = GEG.map((g) => M.kampfSchaetzung(kw, g)); return [n, { v: geo(E.map((e) => e.verhaeltnis)), dps: geo(E.map((e) => e.held.dps)), tod: geo(E.map((e) => e.tod)) }]; }));
  for (const [n, x] of Object.entries(r)) console.log(`    ${n}: Sieg/Tod ${x.v.toFixed(2)}, DPS ${x.dps.toFixed(2)}, hält ${x.tod.toFixed(0)} s`);
  check(r.Magier.dps > r.Platte.dps && r.Magier.dps > r.Jaeger.dps, "Magie macht den meisten Schaden");
  check(r.Magier.tod < r.Jaeger.tod && r.Jaeger.tod < r.Platte.tod, "Magie hält am wenigsten aus, Platte am meisten");
  const v = Object.values(r).map((x) => x.v); check(Math.max(...v) / Math.min(...v) <= 1.5, `Sieg/Tod der drei Sets höchstens 1,5× auseinander (${(Math.max(...v) / Math.min(...v)).toFixed(2)})`); }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
