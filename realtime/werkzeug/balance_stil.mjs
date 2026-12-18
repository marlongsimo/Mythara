/*
 * Riftmere – Stil-Balance (Auftrag des Nutzers 17./18.12., Teil C): volle Sets je Stil, Verhältnis Sieg/Tod (kampfSchaetzung) gegen fünf Gegner.
 * Held alle Kampfskills 84, Defense 78, LP 71, Stil „Akkurat“. Kleiner Wert = besser (schneller gewonnen als gestorben).
 * Aufruf (im Ordner realtime): node werkzeug/balance_stil.mjs [stufe] [--suchen]
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-balance-stil-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { GEGENSTAENDE } from "./shared/gegenstaende"; export { kampfwerte, xpFuer } from "./shared/kampfwerte"; export { kampfSchaetzung } from "./shared/gefahr";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
const L = (n) => M.xpFuer(n), X = { geschick: L(84), staerke: L(84), fernkampf: L(84), magie: L(84), defense: L(78), lp: L(71) - L(10) };
const st = process.argv.find((a) => /^(episch|legendaer|mythisch)$/.test(a)) || "mythisch", s = "_" + st;
const GEGNER = ["bergtroll", "turmwaechter", "eisgolem", "splitterreiher", "glutgeist"];
const SETS = { Platte: { waffe: "eidschwert" + s, nebenhand: "sternenschild" + s, kopf: "eisenwachthelm" + s, brust: "eisenwacht" + s, beine: "eisenbeinschienen" + s },
  Jaeger: { waffe: "mondkurzbogen" + s, kopf: "jaegerkapuze" + s, brust: "jaegerwams" + s, beine: "jaegerhose" + s },
  Magier: { waffe: "sternenszepter" + s, kopf: "magierkapuze" + s, brust: "magierrobe" + s, beine: "magierrock" + s },
  "Magier in Eisenwacht": { waffe: "sternenszepter" + s, kopf: "eisenwachthelm" + s, brust: "eisenwacht" + s, beine: "eisenbeinschienen" + s } };
const MAGIER_TEILE = ["magierkapuze", "magierrobe", "magierrock"].map((t) => t + s), JAEGER_TEILE = ["jaegerkapuze", "jaegerwams", "jaegerhose"].map((t) => t + s);
const MAGIEWAFFEN = Object.values(M.GEGENSTAENDE).filter((G) => G.waffe && G.waffe.art === "magie" && G.waffe.magieStaerke);
const ALT = new Map(Object.values(M.GEGENSTAENDE).map((G) => [G.id, { abwehr: G.abwehr && { ...G.abwehr }, waffe: G.waffe && { ...G.waffe } }]));
/** Stellschrauben: Magierkleidung Nah/Fern × m, Jägerkleidung Nah/Fern/Magie × j, alle Magiewaffen magieStaerke × w */
function setzen(m, j, w) { for (const id of MAGIER_TEILE) { const G = M.GEGENSTAENDE[id], A = ALT.get(id).abwehr; G.abwehr = { ...A, nah: Math.round(A.nah * m), fern: Math.round(A.fern * m) }; }
  for (const id of JAEGER_TEILE) { const G = M.GEGENSTAENDE[id], A = ALT.get(id).abwehr; G.abwehr = { nah: Math.round(A.nah * j), fern: Math.round(A.fern * j), magie: Math.round(A.magie * j) }; }
  for (const G of MAGIEWAFFEN) G.waffe = { ...ALT.get(G.id).waffe, magieStaerke: Math.round(ALT.get(G.id).waffe.magieStaerke * w) }; }
function messen() { const r = {}; for (const [n, S] of Object.entries(SETS)) { const kw = M.kampfwerte(X, S, 0); r[n] = GEGNER.map((g) => M.kampfSchaetzung(kw, g)); } return r; }
const geo = (a) => Math.exp(a.reduce((x, v) => x + Math.log(v), 0) / a.length);
function zeigen(r, titel) { console.log(`\n${titel} (${st}) – Verhältnis Sieg/Tod je Gegner ${GEGNER.join(" / ")}; dazu Schaden/s und Zeit bis Tod (s) im Mittel`);
  for (const [n, E] of Object.entries(r)) console.log(`  ${n.padEnd(21)} ${E.map((e) => e.verhaeltnis.toFixed(2)).join(" / ")}   Mittel ${geo(E.map((e) => e.verhaeltnis)).toFixed(2)}   DPS ${geo(E.map((e) => e.held.dps)).toFixed(2)}   hält ${geo(E.map((e) => e.tod)).toFixed(1)} s`); }
setzen(1, 1, 1); zeigen(messen(), "Heute");
if (process.argv.includes("--suchen")) { let best = null;
  for (let m = 0.5; m <= 0.901; m += 0.05) for (let j = 1.05; j <= 1.151; j += 0.05) for (let w = 0.85; w <= 0.971; w += 0.01) /* Auftrag: Magierkleidung senken, Jäger leicht erhöhen, Magiewaffen etwas weniger */ { setzen(m, j, w); const r = messen();
    const P = geo(r.Platte.map((e) => e.verhaeltnis)), J = geo(r.Jaeger.map((e) => e.verhaeltnis)), G = geo(r.Magier.map((e) => e.verhaeltnis));
    const dM = geo(r.Magier.map((e) => e.held.dps)), dP = geo(r.Platte.map((e) => e.held.dps)), dJ = geo(r.Jaeger.map((e) => e.held.dps)), tM = geo(r.Magier.map((e) => e.tod)), tP = geo(r.Platte.map((e) => e.tod)), tJ = geo(r.Jaeger.map((e) => e.tod));
    const ok = dM > dP && dM > dJ && tM < tJ && tJ < tP; /* Magie meister Schaden, hält am wenigsten; Platte am zähesten */
    const mittel = geo([P, J, G]), f = [P, J, G].reduce((x, v) => x + Math.log(v / mittel) ** 2, 0) + (ok ? 0 : 10) + 0.02 * ((1 - m) + (j - 1) + (1 - w)); /* kleine Strafe: so wenig ändern wie nötig */
    if (!best || f < best.f) best = { f, m, j, w, P, J, G }; }
  setzen(best.m, best.j, best.w); console.log(`\nVorschlag: Magierkleidung Nah/Fern × ${best.m.toFixed(2)}, Jägerkleidung × ${best.j.toFixed(2)}, magieStaerke × ${best.w.toFixed(2)}`); zeigen(messen(), "Neu");
  for (const id of [...MAGIER_TEILE, ...JAEGER_TEILE]) console.log(`  ${id}: ${JSON.stringify(ALT.get(id).abwehr)} → ${JSON.stringify(M.GEGENSTAENDE[id].abwehr)}`); }
