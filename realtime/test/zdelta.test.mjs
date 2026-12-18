/*
 * Riftmere – Zustand als Änderung (shared/zdelta.ts): der Browser setzt aus Grundstand + Änderungen genau den vollen Zustand zusammen,
 * auch mit echten Zuständen einer Weltzone (Sim.welt, sichtFuer) über viele Schritte, mit verschwindenden/neuen Wesen und ausgelassenen Zuständen.
 * Und: die Änderungen sind deutlich kleiner als der Vollzustand. Aufruf: node test/zdelta.test.mjs (nach node build.mjs)
 */
import { Sim, KARTEN, FEIN, setzeKarte, kampfwerte, startAusruestung, NULL_XP, deltaVon, DeltaLeser, zdPacken } from "./sim.gebaut.mjs";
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
  const L = new DeltaLeser(), L2 = new DeltaLeser(); let st = null, ok = true, ok2 = true, voll = 0, delta = 0, delta2 = 0, n = 0, ty = new Map();
  for (let i = 0; i < 600; i++) { s.schritt(); const z = s.sichtFuer(s.zustand(), ids[0]); if (i % 97 === 50) { st = null; continue; } /* ausgelassen: nächstes Mal Grundstand */
    const { d, stand } = deltaVon(z, st); if (!st) ty = new Map(); st = stand; const v = L.lesen(JSON.parse(JSON.stringify(d))); n++; const dp = zdPacken(d, ty); delta2 += JSON.stringify({ t: "zd", z: dp }).length; const v2 = L2.lesen(JSON.parse(JSON.stringify(dp))); if (!gleich(v2, z)) ok2 = false; voll += JSON.stringify({ t: "z", z }).length; delta += JSON.stringify({ t: "zd", z: d }).length; if (!gleich(v, z)) { ok = false; break; } }
  check(ok, `Weltzone, ${n} Zustände (mit Auslassungen): nach jedem Schritt gleich`);
  check(ok2, `Weltzone ${n} Zustände verpackt (Stufe 2): nach jedem Schritt genau gleich`);
  check(delta2 < delta, `Stufe 2 kleiner: ${Math.round(delta / n)} → ${Math.round(delta2 / n)} Byte roh je Zustand`);
  check(delta < voll / 2, `kleiner: Vollzustand ${Math.round(voll / n)} Byte, Änderung ${Math.round(delta / n)} Byte je Zustand`); }
/* 3. Stufe 2: was sich nicht verlustfrei umrechnen lässt, geht unverändert hinaus, die Typliste bleibt stimmig */
{ const Z = (w, ev = []) => ({ tick: 1, phase: "lauf", zeit: 0, splitter: 0, besiegt: 0, monster: 0, w, b: [], g: [], ev, ich: { id: 1 } });
  const r = (id, x, bl, typ) => [id, 0, typ, 1, x, 5, bl, 10, 10, 0, 0, 0, 0];
  const folge = [Z([r(1, 1.5, 1.57, "wolf"), r(2, 2, 0, "bandit")], [{ a: "schaden", id: 1, n: 3 }, { a: "hieb", id: 2 }, { a: "schaden", id: 2, n: 1, art: "feuer" }, { a: "ep", x: 1, y: 2, n: 5 }]),
    Z([r(1, 1.5, 1.234567, "wolf"), r(2, 2, 0, "bandit"), r(3, 7, 0, "ork")]), Z([r(1, 1.5, 1.57, "wolf"), r(3, 7, 0, "ork"), r(4, 9.25, -3.14, "wolf")], [{ a: "block", id: 4 }])];
  const L = new DeltaLeser(); let st = null, ty = new Map(), ok = true, verpackt = 0;
  for (const z of folge) { const { d, stand } = deltaVon(z, st); if (!st) ty = new Map(); st = stand; const dp = zdPacken(d, ty); if (dp.p) verpackt++; const v = L.lesen(JSON.parse(JSON.stringify(dp))); if (!gleich(v, z)) { ok = false; console.log(JSON.stringify(dp), JSON.stringify(v)); } }
  check(ok && verpackt === 2, "Stufe 2: ungerade Blickrichtung wird unverpackt gesendet, davor und danach stimmen Typliste und Zustand (" + verpackt + " von 3 verpackt)"); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
