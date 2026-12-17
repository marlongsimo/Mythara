/*
 * Riftmere – Spezialangriff (Etappe 1, shared/spezial.ts + shared/sim.ts) ohne Server:
 * Energie +10 % je 30 s, Knopf markiert den nächsten Angriff (kostet 50 %), nur Waffe mit Spezial und geladen, Schalter aus = nichts,
 * Trefferwert × 1,15, Waldgottstab 75 % Schaden + 4 s Ranken (auch Boss), Steingolembogen Verteidigung −15 % für 10 s ohne Stapeln.
 * Aufruf: node test/spezial.test.mjs   (nach node build.mjs)
 */
import { Sim, KARTEN, FEIN, setzeKarte, kampfwerte, startAusruestung, NULL_XP, DT, SPEZIAL, SPEZ_GENAU, MONSTER } from "./sim.gebaut.mjs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
setzeKarte(KARTEN.kreuzwald, FEIN);
const NULL = { ...NULL_XP };
function aufbau(spezial, an = true) {
  const s = Sim.welt(7, undefined, true); s.spezialAn = an; for (const g of s.wesen.filter((w) => !w.held)) { g.streifT = 1e9; g.pfad = []; g.x = g.heim.x = 5 + (g.id % 7) * 0.3; g.y = g.heim.y = 150; }
  const b = s.wesen.find((w) => !w.held && /bandit/.test(w.typ)), E = { x: 112, y: 6 }; b.x = b.heim.x = E.x; b.y = b.heim.y = E.y; b.wach = false; b.lp = b.max = 100000;
  const h = s.nach(s.beitreten("schildwaechter", 0, { x: E.x - 1.2, y: E.y }, kampfwerte(NULL, startAusruestung("schwert"), 0)));
  if (spezial) { h.kw.waffe.spezial = spezial; h.kw.geladen = true; }
  return { s, b, h };
}
const lauf = (s, sek) => { for (let i = 0; i < Math.round(sek / DT); i++) s.schritt(); };

/* 1. Energie */
{ const { s, b, h } = aufbau("ranken"); b.x = b.heim.x = b.x + 40; check(h.spezE === 100, "Start mit 100 % Spezialenergie");
  h.spezE = 40; h.spezT = 0; lauf(s, 29.4); const vor = h.spezE; lauf(s, 0.6); check(vor === 40 && h.spezE === 50, `+10 % nach 30 s (vorher ${vor}, danach ${h.spezE})`);
  h.spezE = 95; lauf(s, 31); check(h.spezE === 100, `nie über 100 % (${h.spezE})`);
  const ich = s.ichVon(h.id); check(Array.isArray(ich.spez) && ich.spez[0] === 100 && ich.spez[2] === 1, "Zustand meldet spez [Energie, markiert, Waffe kann Spezial]"); }
/* 2. Schalter aus, Waffe ohne Spezial, ungeladen, zu wenig Energie */
{ const { s, h } = aufbau("ranken", false); s.eingabe({ t: "spezial", an: true }, h.id); check(!h.spezMark && s.ichVon(h.id).spez === undefined, "Schalter aus: kein Markieren, nichts im Zustand"); }
{ const { s, h } = aufbau(undefined); s.eingabe({ t: "spezial", an: true }, h.id); check(!h.spezMark, "Waffe ohne Spezialangriff: kein Markieren"); }
{ const { s, h } = aufbau("ranken"); h.kw.geladen = false; s.eingabe({ t: "spezial", an: true }, h.id); check(!h.spezMark, "ungeladene Waffe: kein Markieren"); }
/* Nutzer 17.12.: in der Admin-Welt auch ohne Ladung (Server: spezialOhneLadung je Zone), in allen anderen Welten nicht */
{ const { s, h } = aufbau("ranken"); h.kw.geladen = false; s.spezialOhneLadung = true; s.eingabe({ t: "spezial", an: true }, h.id);
  check(h.spezMark && s.spezialBereit(h, true), "Admin-Welt: ungeladene Waffe mit Spezial – markieren geht, „kann“ = 1"); }
{ const { s, h } = aufbau(""); h.kw.geladen = false; s.spezialOhneLadung = true; s.eingabe({ t: "spezial", an: true }, h.id); check(!h.spezMark && !s.spezialBereit(h, true), "Admin-Welt: Waffe ohne Spezial bleibt gesperrt"); }
{ const { s, h } = aufbau("ranken"); h.kw.geladen = false; check(s.spezialOhneLadung === false && !s.spezialBereit(h, true), "normale Welt (Standard): ungeladen gesperrt, „kann“ = 0"); }
{ const { s, h } = aufbau("ranken"); h.spezE = 49; s.eingabe({ t: "spezial", an: true }, h.id); check(!h.spezMark, "unter 50 % Energie: kein Markieren"); }
{ const { s, h } = aufbau("ranken"); s.eingabe({ t: "spezial", an: true }, h.id); s.eingabe({ t: "spezial", an: false }, h.id); check(!h.spezMark, "Markierung lässt sich zurücknehmen"); }
/* 3. Der nächste Angriff wird zum Spezialangriff: 50 % weg, Ereignis mit Animation, nur einmal */
{ const { s, b, h } = aufbau("ranken"); s.eingabe({ t: "spezial", an: true }, h.id); s.eingabe({ t: "ziel", id: b.id }, h.id); check(h.spezMark === true, "Knopf markiert den nächsten Angriff");
  const ev = []; for (let i = 0; i < Math.round(8 / DT); i++) { s.ev.length = 0; s.schritt(); ev.push(...s.ev); }
  const sp = ev.filter((e) => e.a === "spezial"), hiebe = ev.filter((e) => e.a === "hieb" && e.id === h.id).length;
  check(sp.length === 1 && sp[0].anim === "spezial_stab" && hiebe >= 2, `genau ein Spezialangriff mit Animation spezial_stab (${sp.length}), weitere Hiebe normal (${hiebe})`);
  check(h.spezE === 50 && !h.spezMark, `kostet 50 % (Energie jetzt ${h.spezE})`); }
/* 4. Trefferwert × 1,15: knapp unter der Schwelle verfehlt der normale Angriff, der Spezialangriff trifft */
{ const { s, b, h } = aufbau(undefined); s.zf = () => 0.5; s.weltZeit = 0;
  const trifft = (a, spez) => { h.kw.angriff.nah = a; b.lp = b.max; return s.treffen(h, b, { grund: 1, art: "nah", ...(spez ? { spezial: spez } : {}) }) > 0; };
  let lo = 0, hi = 200000; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (trifft(m)) hi = m; else lo = m; }
  const a = Math.floor(hi * 0.95); check(!trifft(a) && trifft(a, "bruch") && SPEZ_GENAU === 1.15, `Schwelle ${hi}: Angriff ${a} verfehlt normal, trifft als Spezialangriff (× 1,15)`);
  /* Verteidigung −15 %: nach dem Bruch reicht ein um 15 % kleinerer Angriff */
  b.senkT = 10; const a2 = Math.floor(hi * 0.88); check(trifft(a2) && (b.senkT = 0, !trifft(a2)), "gesenkte Verteidigung: 88 % des Schwellenwerts treffen, ohne Senkung nicht"); }
/* 5. Waldgottstab: 75 % Schaden, Ranken 4 s, auch beim Boss */
{ const { s, b, h } = aufbau("ranken"); s.zf = () => 0.999; s.weltZeit = 0; h.kw.angriff.nah = 1e6; h.kw.waffe.schaden = [1, 40];
  const n0 = s.treffen(h, b, { grund: 1, art: "nah" }); const n1 = s.treffen(h, b, { grund: 1, art: "nah", spezial: "ranken" });
  check(n0 > 0 && Math.abs(n1 - n0 * 0.75) <= 1, `Schaden 75 % (normal ${n0}, Ranken ${n1})`);
  check(b.langsamF === 1 && Math.abs(b.langsamT - SPEZIAL.ranken.fest) < 1e-9 && s.ev.some((e) => e.a === "ranken" && e.id === b.id && e.t === 4), "Ranken: 4 s festgehalten, Ereignis „ranken“");
  const x0 = b.x, y0 = b.y; b.wach = true; b.zielId = h.id; h.x += 4; lauf(s, 2); check(Math.hypot(b.x - x0, b.y - y0) < 0.01, "festgehalten: läuft nicht hinterher");
  lauf(s, 2.5); check(b.langsamT === 0, "nach 4 s wieder frei");
  const bossTyp = Object.keys(MONSTER).find((k) => MONSTER[k].boss); const boss = { ...b, typ: bossTyp, langsamT: 0, langsamF: 0 };
  s.spezialWirkung(h, boss, "ranken", 1, 1); check(boss.langsamF === 1 && boss.langsamT === 4, `Ranken wirken auch auf Bosse (${bossTyp})`); }
/* 6. Steingolembogen: voller Schaden, 10 s, ohne Stapeln */
{ const { s, b, h } = aufbau("bruch"); s.zf = () => 0.999; s.weltZeit = 0; h.kw.angriff.nah = 1e6; h.kw.waffe.schaden = [1, 40];
  const n0 = s.treffen(h, b, { grund: 1, art: "nah" }), n1 = s.treffen(h, b, { grund: 1, art: "nah", spezial: "bruch" });
  check(n1 === n0 && b.senkT === 10, `Steinbruch: voller Schaden (${n0}/${n1}), Verteidigung 10 s gesenkt`);
  lauf(s, 5); s.treffen(h, b, { grund: 1, art: "nah", spezial: "bruch" }); check(b.senkT === 10, "neuer Treffer frischt nur auf (wieder 10 s, keine zweite Senkung)");
  lauf(s, 10.1); check(b.senkT === 0, "nach 10 s vorbei"); }
/* 5. Filmmodus (Admin-Welt, film_spezial): Spezialangriff ohne passende Waffe, kostenlos, Leiste bleibt voll */
{ const { s, b, h } = aufbau(undefined); s.eingabe({ t: "spezial", an: true }, h.id); check(!h.spezMark, "ohne filmSpezial: Waffe ohne Spezialangriff, kein Markieren");
  h.filmSpezial = "wirbelwind"; h.spezE = 100; s.eingabe({ t: "spezial", an: true }, h.id); s.eingabe({ t: "ziel", id: b.id }, h.id); check(h.spezMark === true, "Film: Markieren geht ohne Waffe mit Spezialangriff");
  const ev = []; for (let i = 0; i < Math.round(8 / DT); i++) { s.ev.length = 0; s.schritt(); ev.push(...s.ev); } const sp = ev.filter((e) => e.a === "spezial");
  check(sp.length === 1 && sp[0].s === "wirbelwind" && h.spezE === 100, `Film: genau ein Wirbelwind (${sp.length}), Energie bleibt ${h.spezE}`); }
/* 6. Filmmodus: filmGott (unverwundbar) und filmAngriff (nächsten Gegner selbst angreifen) */
{ const { s, b, h } = aufbau(undefined); h.lp = 10; h.max = 10; s.abziehen(h, 500, b); check(h.tot || h.lp < 10, "ohne Film: Schaden wirkt (Gegenprobe)"); }
{ const { s, b, h } = aufbau(undefined); h.lp = 10; h.max = 10; h.filmGott = true; s.abziehen(h, 500, b); for (let i = 0; i < 4; i++) { s.treffen(b, h, { grund: 500, art: "nah" }); s.schritt(); } check(!h.tot && h.lp === 10, `Film: unverwundbar – kein Verlust trotz großer Treffer (LP ${h.lp}, tot ${h.tot})`); }
{ const { s, b, h } = aufbau(undefined); h.filmAngriff = true; h.zielId = 0; for (let i = 0; i < Math.round(2 / DT); i++) s.schritt(); check(h.zielId === b.id, `Film: Angriff wählt den nächsten Gegner selbst (Ziel ${h.zielId}, Gegner ${b.id})`); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
