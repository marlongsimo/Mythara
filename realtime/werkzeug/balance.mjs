/*
 * Riftmere – Balance-Rechner (Auftrag des Nutzers 17./18.12., Leitstelle): Nah-/Fernwaffen je Seltenheit gegen das Bezugsschwert bzw. den Bezugsbogen.
 * Messung wie die Gefahrenanzeige: kampfSchaetzung (shared/gefahr.ts), Held alle Kampfskills 84, Defense 78, LP 71, Stil „Akkurat“.
 * Aufruf (im Ordner realtime): node werkzeug/balance.mjs [--suchen]   – ohne --suchen: die heutigen Verhältnisse, mit: Vorschläge je Waffe und Stufe
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-balance-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { GEGENSTAENDE } from "./shared/gegenstaende"; export { kampfwerte, xpFuer } from "./shared/kampfwerte"; export { kampfSchaetzung } from "./shared/gefahr";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
const L = (n) => M.xpFuer(n), X = { geschick: L(84), staerke: L(84), fernkampf: L(84), magie: L(84), defense: L(78), lp: L(71) - L(10) };
export const STUFEN = [["gewoehnlich", "_gewoehnlich"], ["selten", ""], ["episch", "_episch"], ["legendaer", "_legendaer"], ["mythisch", "_mythisch"]];
const dps = (id, gegner, stil = 0) => { const kw = M.kampfwerte(X, { waffe: id }, stil), S = M.kampfSchaetzung(kw, gegner); return S ? S.held.dps : NaN; };
const NAH = { bezug: "eidschwert", gegner: ["mooshocker", "splitterreiher", "turmwaechter"], waffen: { eiddolch: { takt: 3, ziel: [1.10, 1.00, 0.90], a: [0.7, 1.0] }, eidzweihaender: { takt: 5, ziel: [1.15, 1.10, 1.00], a: [0.8, 0.95] }, sterndorn: { takt: 5, ziel: [1.00, 1.10, 1.15], a: [1.05, 1.25] }, sternbrecher: { takt: 5, ziel: [1.075, 1.025, 0.95], a: [0.85, 1.0], b: 2.5, unter: "eidzweihaender" } }, a: "geschick", b: "staerke" };
const FERN = { bezug: "mondkurzbogen", gegner: ["bandit_dolch", "gruenlicht", "turmwaechter"], waffen: { mondlangbogen: { takt: 5, ziel: [1.00, 1.10, 1.15], a: [1.05, 1.25] }, sternarmbrust: { takt: 6, ziel: [1.10, 1.00, 0.90], a: [0.8, 0.95], b: 2.5 } }, a: "fernAngriff", b: "fernStaerke" };
const NEU = {}; const suchen = process.argv.includes("--suchen"), pct = (v) => (v >= 1 ? "+" : "") + Math.round((v - 1) * 100) + " %";
for (const T of [NAH, FERN]) { console.log(`\n=== ${T === NAH ? "Nahkampf" : "Fernkampf"} – Bezug ${T.bezug}, Gegner ${T.gegner.join(" / ")}`);
  for (const [st, suf] of STUFEN) { const ref = T.gegner.map((g) => dps(T.bezug + suf, g)), R = M.GEGENSTAENDE[T.bezug + suf].waffe;
    console.log(`-- ${st}: Bezug ${T.a} ${R[T.a]}, ${T.b} ${R[T.b]}, Takt ${R.ticks}, DPS ${ref.map((v) => v.toFixed(2)).join(" / ")}`);
    for (const [w, Z] of Object.entries(T.waffen)) { const id = w + suf, G = M.GEGENSTAENDE[id]; if (!G) { console.log(`   ${id}: fehlt`); continue; }
      const alt = { ...G.waffe }, v0 = T.gegner.map((g, i) => dps(id, g) / ref[i]);
      let zeile = `   ${w.padEnd(15)} alt ${T.a} ${alt[T.a]}, ${T.b} ${alt[T.b]}, Takt ${alt.ticks}: ${v0.map(pct).join(" / ")}`;
      if (suchen) { const UNTER = Z.unter ? T.gegner.map((g, i) => { const U = M.GEGENSTAENDE[Z.unter + suf], u0 = U.waffe; U.waffe = { ...u0, ...NEU[Z.unter + suf] }; const r = dps(Z.unter + suf, g) / ref[i]; U.waffe = u0; return r; }) : null;
        G.waffe = { ...alt, ticks: Z.takt }; let best = null; /* Vorgabe 18.12.: Treffwert nah am Bezug (je Rolle leicht verschoben), Stärke ½ … 2× des Bezugs, keine 0 */
        const a0 = Math.max(1, Math.round(R[T.a] * Z.a[0])), a1 = Math.max(a0, Math.round(R[T.a] * Z.a[1])), b0 = Math.max(1, Math.ceil(R[T.b] / 2)), b1 = Math.max(b0, Math.floor(R[T.b] * (Z.b || 2)));
        for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { G.waffe[T.a] = a; G.waffe[T.b] = b; let f = 0; const v = [];
          for (let i = 0; i < 3; i++) { const r = dps(id, T.gegner[i]) / ref[i]; v.push(r); f += Math.log(r / Z.ziel[i]) ** 2; }
          if (Z.unter && v.some((x, i) => x > UNTER[i] - 0.03)) continue; /* Streitkolben: unter dem Zweihänder bleiben (mind. 3 Punkte) */
          if (!best || f < best.f - 1e-12) best = { f, a, b, v }; }
        G.waffe = alt; zeile += `  →  neu ${T.a} ${best.a}, ${T.b} ${best.b}, Takt ${Z.takt}: ${best.v.map(pct).join(" / ")} (Ziel ${Z.ziel.map(pct).join(" / ")})`; }
      console.log(zeile); if (suchen) NEU[id] = { [T.a]: Number(/neu \S+ (\d+)/.exec(zeile)[1]), [T.b]: Number(/, \S+ (\d+), Takt \d+: [^→]*$/.exec(zeile)[1]), ticks: Z.takt }; } } }
/* Wüstenwind (Speer-Rolle, 4 Ticks): DPS zwischen legendärem und mythischem Speer (neu), je Gegner die Mitte (geometrisch) */
if (suchen) { const G = M.GEGENSTAENDE.wuestenwind, alt = { ...G.waffe }, sp = (id) => { const S = M.GEGENSTAENDE[id], a0 = { ...S.waffe }; S.waffe = { ...a0, ...NEU[id] }; const v = NAH.gegner.map((g) => dps(id, g)); S.waffe = a0; return v; };
  const lo = sp("sterndorn_legendaer"), hi = sp("sterndorn_mythisch"), ziel = lo.map((v, i) => Math.sqrt(v * hi[i])); let best = null; G.waffe = { ...alt, ticks: 4 };
  for (let a = 0; a <= 260; a++) for (let b = 0; b <= 260; b++) { G.waffe.geschick = a; G.waffe.staerke = b; let f = 0; const v = NAH.gegner.map((g) => dps("wuestenwind", g)); v.forEach((x, i) => (f += Math.log(x / ziel[i]) ** 2)); if (!best || f < best.f) best = { f, a, b, v }; }
  G.waffe = alt; console.log(`\nWüstenwind alt geschick ${alt.geschick}, staerke ${alt.staerke}, Takt ${alt.ticks} → neu geschick ${best.a}, staerke ${best.b}, Takt 4; DPS ${best.v.map((x) => x.toFixed(2)).join(" / ")} (Speer legendär ${lo.map((x) => x.toFixed(2)).join(" / ")}, mythisch ${hi.map((x) => x.toFixed(2)).join(" / ")})`); }
