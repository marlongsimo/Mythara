/*
 * Riftmere – Spielerliste als Änderung (shared/spielerdelta.ts): der Browser setzt aus Grundstand + Änderungen genau dieselbe Liste zusammen wie die volle Liste,
 * auch bei neuen und verschwundenen Spielern, geänderten und weggefallenen Feldern und ausgelassenen Nachrichten. Aufruf: node test/spielerdelta.test.mjs (nach node build.mjs)
 */
import { sQuelle, spielerDeltaVon, SpielerLeser } from "./sim.gebaut.mjs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const norm = (l) => JSON.stringify([...l].sort((a, b) => a.i - b.i).map((e) => Object.fromEntries(Object.keys(e).filter((k) => e[k] !== undefined).sort().map((k) => [k, e[k]]))));
let seed = 7; const zufall = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const aussehen = { geschlecht: "mann", frisur: "kurz", bart: "ohne", haarfarbe: "braun", hautfarbe: "hell" };
/* 1. Zufallsfolge: 60 Spieler kommen, gehen, laufen, kämpfen, arbeiten, ändern Aussehen; manche Nachrichten gehen verloren */
{ const welt = new Map(); let L = new SpielerLeser(), stand = null, ok = true, voll = 0, delta = 0, n = 0;
  for (let r = 0; r < 400; r++) {
    for (let k = 0; k < 4; k++) { const id = 1 + Math.floor(zufall() * 60), e = welt.get(id);
      if (!e) welt.set(id, { i: id, n: "Spieler" + id, h: "schildwaechter", a: { ...aussehen }, s: 3, x: 0, y: 0, wx: 6200 + id, wy: 7100, b: 0, l: 0 });
      else { const w = zufall(); if (w < 0.1) welt.delete(id); else if (w < 0.7) { e.wx += Math.round(zufall() * 2 - 1); e.wy += 1; } else if (w < 0.8) e.lp = Math.round(zufall() * 10), e.max = 10; else if (w < 0.85) delete e.lp; else if (w < 0.9) e.a = { ...aussehen, frisur: "lang" }; else if (w < 0.95) e.w = { art: "holz" }; else delete e.w; } }
    const nah = [...welt.values()].filter((e) => e.i % 7 !== r % 7).map((e) => JSON.parse(JSON.stringify(e))); /* Sichtweite wechselt */
    const { d, stand: neu } = spielerDeltaVon(nah.map(sQuelle), stand); const verloren = r % 37 === 5; /* Nachricht ausgelassen */
    voll += JSON.stringify({ t: "spieler", liste: nah, online: 60 }).length; delta += JSON.stringify({ t: "spielerd", o: 60, ...d }).length; n++;
    if (verloren) { stand = null; continue; } stand = neu; const l = L.lesen(JSON.parse(JSON.stringify(d)));
    if (!l || norm(l) !== norm(nah)) { ok = false; console.log("Abweichung in Runde", r); break; } }
  check(ok, `${n} Runden mit Auslassungen: der Browser hat nach jeder Nachricht genau die volle Liste`);
  check(delta < voll / 3, `kleiner: volle Liste ${Math.round(voll / n)} Byte, Änderung ${Math.round(delta / n)} Byte je Runde roh`); }
/* 2. ohne Grundstand zeigt der Browser nichts; unveränderte Liste gibt eine leere Änderung */
{ const l = [{ i: 1, n: "A", x: 0 }]; const a = spielerDeltaVon(l.map(sQuelle), null), b = spielerDeltaVon(l.map(sQuelle), a.stand);
  check(new SpielerLeser().lesen({ l }) === null, "ohne Grundstand zeigt der Browser nichts (wartet auf v:1)");
  check(JSON.stringify(b.d) === "{}", "nichts geändert: leere Änderung"); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
