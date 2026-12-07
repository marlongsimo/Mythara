/*
 * Riftmere – Aggro wie in OSRS (Entscheidung des Nutzers 02.12.), ohne Server:
 *  – ein Gegner greift einen Helden in der offenen Welt nur von selbst an, wenn dessen Kampfstufe höchstens doppelt so hoch ist wie die Stufe des Gegners
 *    (Bandit mit Dolch, Stufe 2: Held 4 wird angegriffen, Held 5 nicht)
 *  – aggressiv: false bleibt friedlich; aggroBisLevel gilt zusätzlich (Waldgolem: bis 14); Bosse ausgenommen
 *  – Mooshocker nach „Der stille Rain“ (aggressivNach) greifen weiter unabhängig vom Level an
 * Aufruf: node test/aggro-osrs.test.mjs   (nach node build.mjs)
 */
import { Sim, MONSTER, KARTEN, FEIN, setzeKarte, kampfwerte, NULL_XP, xpFuer, heldenlevel, startAusruestung, aggroBisStufe, aggroGegen, TICK as T } from "./sim.gebaut.mjs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
/* Testhelden mit genau dieser Kampfstufe */
function xpMit(ziel) { for (let a = 1; a <= 99; a++) { const X = { ...NULL_XP, geschick: xpFuer(a), staerke: xpFuer(a), defense: xpFuer(a) }; if (heldenlevel(X) === ziel) return X; if (heldenlevel(X) > ziel) break; }
  for (let a = 1; a <= 99; a++) { const X = { ...NULL_XP, geschick: xpFuer(a) }; if (heldenlevel(X) === ziel) return X; } return null; }

console.log("\nRegel");
check(MONSTER.bandit_dolch.stufe === 2 && aggroBisStufe("bandit_dolch") === 4 && aggroGegen("bandit_dolch", 4) && !aggroGegen("bandit_dolch", 5), "Bandit mit Dolch (Stufe 2): bis Kampfstufe 4");
check(aggroBisStufe("waldgolem") === 14, `Waldgolem (Stufe 15, aggroBisLevel 15): die strengere Grenze gilt – bis 14 (${aggroBisStufe("waldgolem")})`);
check(aggroBisStufe("kuh") === 0 && aggroBisStufe("mooshocker") === 0, "Kuh und Mooshocker (aggressiv: false): nie von selbst");
const boss = Object.keys(MONSTER).find((k) => MONSTER[k].boss && MONSTER[k].aggressiv !== false); check(boss && aggroBisStufe(boss) === Infinity, `Bosse ausgenommen (${boss})`);

console.log("\nIn der Simulation (offene Welt)");
function probe(typ, X, schalter, karte = "welt_obstwiesen") { setzeKarte(KARTEN[karte], FEIN);
  const s = Sim.welt(7, undefined, true), w = s.wesen.find((e) => !e.held && e.typ === typ); if (!w) return null;
  for (const o of s.wesen.filter((e) => !e.held && e !== w)) { o.x = o.heim.x = 2; o.y = o.heim.y = 2; o.streifT = 1e9; } w.streifT = 1e9;
  const h = s.nach(s.beitreten("schildwaechter", 0, { x: w.x + 2.5, y: w.y }, kampfwerte(X, startAusruestung("schwert"), 1))); if (schalter) h.schalterAn = [schalter];
  s.eingabe({ t: "auto", an: false }, h.id); for (let i = 0; i < 8 * T; i++) s.schritt(); return { an: w.zielId === h.id, lv: h.kw.heldenlevel }; }
const X4 = xpMit(4), X5 = xpMit(5), X40 = xpMit(40);
check(X4 && X5 && X40, "Testhelden mit Kampfstufe 4, 5 und 40");
{ const a = probe("bandit_dolch", X4), b = probe("bandit_dolch", X5);
  check(a && a.lv === 4 && a.an, `Held Kampfstufe ${a && a.lv} (= 2 × 2) neben einem Banditen (Obstwiesen): wird angegriffen`);
  check(b && b.lv === 5 && !b.an, `Held Kampfstufe ${b && b.lv} (> 2 × 2): bleibt in Ruhe`); }
{ const T = KARTEN.welt_waldmark.lager.some((l) => l.art === "mooshocker");
  if (T) { const m = probe("mooshocker", X40, "moosrain_wach", "welt_waldmark"), o = probe("mooshocker", X40, undefined, "welt_waldmark");
    check(m && m.an, `Mooshocker nach „Der stille Rain“: greift auch Kampfstufe ${m && m.lv} an`); check(o && !o.an, "Mooshocker ohne den Schalter: friedlich"); }
  else check(false, "Mooshocker in der Waldmark gefunden"); }
console.log(f ? `\n${f} Fehler` : "\nAggro wie in OSRS: alles in Ordnung"); process.exit(f ? 1 : 0);
