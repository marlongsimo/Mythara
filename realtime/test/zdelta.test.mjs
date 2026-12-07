/*
 * Riftmere – Zustand als Änderung (shared/zdelta.ts): der Browser setzt aus Grundstand + Änderungen genau den vollen Zustand zusammen,
 * auch mit echten Zuständen einer Weltzone (Sim.welt, sichtFuer) über viele Schritte, mit verschwindenden/neuen Wesen und ausgelassenen Zuständen.
 * Und: die Änderungen sind deutlich kleiner als der Vollzustand. Aufruf: node test/zdelta.test.mjs (nach node build.mjs)
 */
import { Sim, KARTEN, FEIN, setzeKarte, kampfwerte, startAusruestung, NULL_XP, deltaVon, DeltaLeser } from "./sim.gebaut.mjs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const norm = (x) => Array.isArray(x) ? x.map(norm) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, norm(x[k])])) : x;
const sortW = (z) => norm({ ...z, w: [...z.w].sort((a, b) => a[0] - b[0]) }), gleich = (a, b) => JSON.stringify(sortW(a)) === JSON.stringify(sortW(b));
/* 1. Kunstzustände: neu, geändert, unverändert, weg, Beute, Struktur geändert */
{ const Z = (w, b = []) => ({ tick: 1, phase: "lauf", zeit: 0, splitter: 0, besiegt: 0, monster: 0, w, b, g: [], ev: [], ich: { id: 1 } });
  const r = (id, x, lp = 10, typ = "bandit") => [id, 0, typ, 1, x, 5, 0, lp, 10, 0, 0, 0, 0];
  const L = new DeltaLeser(); let st = null; const folge = [Z([r(1, 1), r(2, 2), r(3, 3)]), Z([r(1, 1), r(2, 2.5), r(3, 3)], [[9, 1, 1, 1]]), Z([r(1, 1), r(3, 3, 4), r(4, 7)], [[9, 1, 1, 1]]), Z([r(1, 1, 10, "wolf"), r(4, 7)])];
  const groessen = []; let ok = true;
  for (const z of folge) { const { d, stand } = deltaVon(z, st); st = stand; groessen.push(d); const v = L.lesen(JSON.parse(JSON.stringify(d))); if (!gleich(v, z)) { ok = false; console.log(JSON.stringify(d), JSON.stringify(v)); } }
  check(ok, "Grundstand, Bewegung, Leben, neu, weg, Typwechsel: der Browser hat genau den Zustand des Servers");
  check(groessen[0].v === 1 && !groessen[1].v && groessen[1].w.length === 1 && groessen[1].w[0].length === 9 && groessen[1].b, "erste Nachricht Grundstand; danach nur das bewegte Wesen (kurze Zeile) und die geänderte Beute");
  check(groessen[2].wx && groessen[2].wx.join() === "2" && groessen[2].b === undefined, "verschwundenes Wesen in wx, unveränderte Beute fehlt");
  check(groessen[3].w.some((e) => e[0] === 1 && e.length === 13), "Typ geändert: ganze Zeile");
  check(new DeltaLeser().lesen({ ...groessen[1] }) === null, "ohne Grundstand zeigt der Browser nichts (wartet auf v:1)"); }
/* 2. Echte Weltzone: 30 s mit drei Helden, ausgelassene Zustände */
{ setzeKarte(KARTEN.kreuzwald, FEIN); const s = Sim.welt(3, undefined, true); const ids = [0, 1, 2].map((i) => s.beitreten("schildwaechter", 0, { x: 110 + i * 3, y: 8 }, kampfwerte({ ...NULL_XP }, startAusruestung("schwert"), 0)));
  for (const id of ids) { s.eingabe({ t: "auto", an: true }, id); s.eingabe({ t: "lauf", x: 140, y: 30 }, id); }
  const L = new DeltaLeser(); let st = null, ok = true, voll = 0, delta = 0, n = 0;
  for (let i = 0; i < 600; i++) { s.schritt(); const z = s.sichtFuer(s.zustand(), ids[0]); if (i % 97 === 50) { st = null; continue; } /* ausgelassen: nächstes Mal Grundstand */
    const { d, stand } = deltaVon(z, st); st = stand; const v = L.lesen(JSON.parse(JSON.stringify(d))); n++; voll += JSON.stringify({ t: "z", z }).length; delta += JSON.stringify({ t: "zd", z: d }).length; if (!gleich(v, z)) { ok = false; break; } }
  check(ok, `Weltzone, ${n} Zustände (mit Auslassungen): nach jedem Schritt gleich`);
  check(delta < voll / 2, `kleiner: Vollzustand ${Math.round(voll / n)} Byte, Änderung ${Math.round(delta / n)} Byte je Zustand`); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
