/*
 * Riftmere – Lichtergrotte: Regeln eines Durchgangs (shared/lichtergrotte.ts). Aufruf im Ordner realtime: node test/lichtergrotte.test.mjs
 * Prüft: Aktions-XP sofort, Bonus nur bei Erfolg und mit dem Level wachsend, Verlust bei allen Laternen aus, Stillstand, Lichter-Sperre nach Level.
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-grotte-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/lichtergrotte";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const G = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const karte = { eingang: [13, 18], laternen: [[6, 3], [10, 2], [13, 2], [16, 2], [20, 3]], steine: [[4, 15], [22, 8], [3, 4], [23, 15]] };
const quellen = [[10, 9], [14, 10], [8, 9], [17, 12]];
// Ein einfacher Spieler: läuft zum nächsten Licht, zum Stein, zur dunkelsten Laterne, tippt Irrwische an.
function spiele(level, seed, klug) {
  const r = rng(seed), z = G.grotteStart(level, karte, r); let sumEv = {};
  while (!z.ende) {
    const h = z.held; let ziel = null;
    if (klug) {
      if (h.kristalle.length) { const l = [...z.laternen].sort((a, b) => (a.aus ? -1 : a.hell) - (b.aus ? -1 : b.hell))[0]; ziel = [l.x, l.y]; }
      else if (h.lichter.length >= 4 || (h.lichter.length && !z.lichter.some((l) => !l.gesperrt))) { const s = z.steine[z.aktiverStein]; ziel = [s.x, s.y]; }
      else { const l = z.lichter.find((l) => !l.gesperrt); if (l) ziel = [l.x, l.y]; else if (h.lichter.length) { const s = z.steine[z.aktiverStein]; ziel = [s.x, s.y]; } }
    }
    const ein = {}; if (ziel) { const dx = Math.sign(ziel[0] - h.x), dy = Math.sign(ziel[1] - h.y); ein.x = h.x + dx; ein.y = h.y + dy; }
    if (klug && z.wische.length) ein.antippen = 0;
    for (const e of G.grotteSchritt(z, ein, quellen, r)) sumEv[e] = (sumEv[e] || 0) + 1;
  }
  return { z, lohn: G.grotteLohn(z), ev: sumEv };
}
console.log("\nLichtergrotte: Regeln");
{ const a = spiele(10, 1, true); check(a.z.ende === "erfolg" && a.lohn.bonusXp > a.z.aktionsXp && a.lohn.marken >= 5 && a.lohn.lootchance, `aufmerksamer Spieler Stufe 10: Erfolg, Aktions-XP ${a.z.aktionsXp}, Bonus ${a.lohn.bonusXp}, ${a.lohn.marken} Marken, ${a.z.punkte} Punkte, Laternen brennen ${a.z.laternen.filter((l) => !l.aus).length}`);
  check(a.z.aktionsXp > 0 && a.ev.gesammelt > 0 && a.ev.gebunden > 0, "Aktions-XP kommen schon während des Durchgangs (gesammelt/gebunden)"); }
{ const a = spiele(10, 2, false); check(a.z.ende === "verloren" || a.z.ende === "abgebrochen", `Spieler, der nichts tut: ${a.z.ende} (nicht Erfolg)`); const l = a.lohn; check(l.bonusXp === 0 && l.marken === 0 && !l.lootchance, "ohne Erfolg: kein Bonus, keine Marken, keine Lootchance"); }
{ const lo = G.bonusXp(100, 10, 3), hi = G.bonusXp(100, 80, 3); check(hi > lo * 3, `Bonus wächst mit dem Level: Stufe 10 → ${lo}, Stufe 80 → ${hi} (je 100 Punkte, 3 Laternen)`); }
{ const a = spiele(50, 4, true); const tot = a.z.aktionsXp + a.lohn.bonusXp; check(a.z.ende === "erfolg" && a.z.aktionsXp / tot > 0.2 && a.z.aktionsXp / tot < 0.4, `Aufteilung etwa 30/70: sofort ${a.z.aktionsXp}, Bonus ${a.lohn.bonusXp} (${Math.round(100 * a.z.aktionsXp / tot)} % sofort), Stufe 50 ≈ ${Math.round(tot * 6 / 1000)}k XP/h bei Dauerspiel`); }
{ const a = G.bonusXp(100, 50, 5), b = G.bonusXp(100, 50, 1); check(a > b, `mehr brennende Laternen, mehr Bonus (${b} → ${a})`); }
{ const a = spiele(10, 3, true), b = spiele(80, 3, true); check(a.z.ende === "erfolg" && b.z.ende === "erfolg" && b.lohn.bonusXp > a.lohn.bonusXp, `Stufe 80 holt mehr Bonus als Stufe 10 (${b.lohn.bonusXp} > ${a.lohn.bonusXp})`); }
{ const r = rng(5), z = G.grotteStart(1, karte, r); for (let i = 0; i < 300; i++) G.grotteSchritt(z, { x: 13, y: 18 }, quellen, r); check(z.lichter.every((l) => l.art === "irrlicht" || l.gesperrt) && z.lichter.every((l) => G.GROTTE_LICHTER.findIndex((x) => x.id === l.art) <= 1), "Stufe 1: höchstens Irrlichter, die Stufe darüber nur gesperrt sichtbar"); }
{ const r = rng(7); let nur = true; const z = G.grotteStart(1, karte, r); const h = z.held; for (let i = 0; i < 400 && !z.ende; i++) { G.grotteSchritt(z, { x: 13, y: 18 }, quellen, r); } check(z.held.lichter.length === 0, "gesperrte oder ferne Lichter lassen sich nicht aufnehmen (Held steht am Eingang)"); }
{ let w = [0, 0, 0], r = rng(11); for (let i = 0; i < 20000; i++) w[G.kistenWuerfe(r) - 1]++; check(Math.abs(w[0] / 200 - 50) < 2 && Math.abs(w[1] / 200 - 35) < 2 && Math.abs(w[2] / 200 - 15) < 2, `Kiste 1/2/3 Würfe ≈ 50/35/15 %: ${w.map((x) => (x / 200).toFixed(1)).join("/")}`); }
console.log(f ? `\nLichtergrotte: ${f} FEHLER` : "\nLichtergrotte: alles in Ordnung"); process.exit(f ? 1 : 0);
