/*
 * Riftmere – Spieltakt (Zweig claude/spieltakt, Wunsch des Nutzers 07.12.): die Simulation rechnet einen Schritt je Spiel-Tick (0,5 s).
 * Prüft im Tick-Takt: Laufen 1 Feld je Tick (Sprint 2), Angriffe im Waffentakt, Geschosse mit fester Flugzeit (flugTicks) und sichtbar im Zustand,
 * und dass im alten Takt (20 Schritte/s) alles wie bisher bleibt. Aufruf: node test/spieltakt.test.mjs (nach node build.mjs)
 */
import * as S from "./sim.gebaut.mjs";
const { Sim, KARTEN, FEIN, setzeKarte, kampfwerte, startAusruestung, NULL_XP, taktSetzen, SPIEL_TICK, flugTicks, imTickTakt } = S;
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
setzeKarte(KARTEN.kreuzwald, FEIN);
check(flugTicks(1) === 1 && flugTicks(2) === 1 && flugTicks(6) === 2 && flugTicks(7) === 2 && flugTicks(10) === 3, "Flugzeit: 1 Tick bis 2 Felder, +1 je angefangene 5 Felder (6 → 2, 10 → 3)");
function aufbau(waffe, abstand) { const s = Sim.welt(11, undefined, true); for (const g of s.wesen.filter((w) => !w.held)) { g.streifT = 1e9; g.pfad = []; g.x = g.heim.x = 5 + (g.id % 7) * 0.3; g.y = g.heim.y = 150; }
  const b = s.wesen.find((w) => !w.held && /bandit/.test(w.typ)), E = { x: 112.5, y: 6.5 }; b.x = b.heim.x = E.x; b.y = b.heim.y = E.y; b.wach = false; b.lp = b.max = 100000;
  const h = s.nach(s.beitreten("schildwaechter", 0, { x: E.x - abstand, y: E.y }, kampfwerte({ ...NULL_XP }, startAusruestung(waffe), 0))); return { s, b, h }; }
taktSetzen(SPIEL_TICK); check(imTickTakt(), "Spieltakt an: 2 Schritte je Sekunde");
/* Laufen */
{ const { s, h } = aufbau("schwert", 30); h.x = 60.5; h.y = 6.5; h.pfad = []; s.eingabe({ t: "lauf", x: 80.5, y: 6.5 }, h.id); const xs = []; for (let i = 0; i < 6; i++) { s.schritt(); xs.push(h.x); }
  const d = xs.slice(1).map((x, i) => Math.round((x - xs[i]) * 100) / 100); check(d.every((v) => v === 1), `Gehen: genau 1 Feld je Tick (${d.join(", ")})`);
  s.eingabe({ t: "sprint", an: true, wert: 100 }, h.id); const x0 = h.x; for (let i = 0; i < 3; i++) s.schritt(); check(Math.round(h.x - x0) === 6, `Sprint: 2 Felder je Tick (${(h.x - x0).toFixed(1)} in 3 Ticks)`); }
/* Angriffe im Waffentakt (Schwert 4 Ticks) */
{ const { s, b, h } = aufbau("schwert", 1); s.eingabe({ t: "ziel", id: b.id }, h.id); const t = []; for (let i = 0; i < 40; i++) { s.ev.length = 0; s.schritt(); if (s.ev.some((e) => e.a === "hieb" && e.id === h.id)) t.push(s.tick); }
  const ab = t.slice(1).map((x, i) => x - t[i]); check(t.length >= 8 && ab.every((x) => x === 4), `Schwert: ein Hieb alle 4 Ticks (${ab.join(",")})`); }
/* Geschosse: sichtbar, feste Flugzeit, Treffer erst danach */
{ const { s, b, h } = aufbau("bogen", 6); s.eingabe({ t: "ziel", id: b.id }, h.id); let schussTick = 0, trefferTick = 0, gesehen = 0, lp0 = b.lp;
  for (let i = 0; i < 30 && !trefferTick; i++) { s.ev.length = 0; s.schritt(); const z = s.zustand(); if (!schussTick && s.ev.length === 0 && z.ev.some((e) => e.a === "hieb" && e.id === h.id)) schussTick = s.tick; else if (!schussTick && z.ev.some((e) => e.a === "hieb" && e.id === h.id)) schussTick = s.tick;
    if (z.g.length) gesehen++; if (schussTick && (b.lp < lp0 || z.ev.some((e) => (e.a === "schaden" || e.a === "block" || e.a === "null") && e.id === b.id))) trefferTick = s.tick; }
  const soll = flugTicks(Math.hypot(b.x - h.x, b.y - h.y)); check(schussTick > 0 && trefferTick - schussTick === soll, `Pfeil über ${Math.hypot(b.x - h.x, b.y - h.y).toFixed(1)} Felder: Treffer ${trefferTick - schussTick} Ticks nach dem Schuss (Regel: ${soll})`);
  check(gesehen >= 1, `der Pfeil ist im Zustand sichtbar (${gesehen} Zustände)`); }
/* Takt je Sim-Instanz: die Welt im Spieltakt, ein Kampagnenkampf daneben mit 20 Schritten/s */
{ const welt = Sim.welt(3, undefined, true), kampagne = new Sim("schildwaechter", 5, []); kampagne.taktSetzen(20);
  check(welt.dt === 0.5 && welt.tickTakt() && kampagne.dt === 0.05 && !kampagne.tickTakt(), "Takt je Instanz: Welt 0,5 s je Schritt, Kampagnenkampf 0,05 s (im selben Prozess)");
  const z0 = kampagne.zeit; for (let i = 0; i < 20; i++) kampagne.schritt(); check(Math.abs(kampagne.zeit - z0 - 1) < 1e-6 || kampagne.phase !== "lauf", `Kampagne: 20 Schritte = 1 s Spielzeit (${(kampagne.zeit - z0).toFixed(2)})`); }
/* alter Takt unverändert */
taktSetzen(20); check(!imTickTakt(), "Standard: 20 Schritte je Sekunde, Geschosse fliegen wie bisher");
{ const { s, b, h } = aufbau("bogen", 6); s.eingabe({ t: "ziel", id: b.id }, h.id); let n = 0; for (let i = 0; i < 200; i++) { s.schritt(); if (s.geschosse.some((g) => g.ticks !== undefined)) n++; } check(n === 0, "im alten Takt keine Tick-Geschosse"); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
