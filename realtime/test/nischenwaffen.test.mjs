/*
 * Riftmere – Nischenwaffen und zwei neue Bosse (Etappe 1, Nutzer 07.12.) ohne Server:
 * Werte und Drops, Spezialangriffe (Wirbelwind, Arkan-Siegel, Eisenschuss), Mondsichel gegen Untote und Rabenkreaturen,
 * Sandfürst und Turmmeister (Regeln, Stilwechsel, Aufstellen nur durch Sim.etappeGegner).
 * Aufruf: node test/nischenwaffen.test.mjs   (nach node build.mjs)
 */
process.env.ETAPPE1_WELTEN = "admin"; /* Drops „nur: etappe1“ gibt es nur, wenn Etappe 1 irgendwo an ist */
const { angriffFuer, teilAn, etappeAn, ETAPPE1_GEGNER, Sim, KARTEN, FEIN, setzeKarte, kampfwerte, startAusruestung, NULL_XP, DT, SPEZIAL, GEGENSTAENDE, MONSTER, BOSSE } = await import("./sim.gebaut.mjs");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
setzeKarte(KARTEN.kreuzwald, FEIN);
const NULL = { ...NULL_XP };
/* 1. Gegenstände */
const W = { mondsichel: ["nah", "Sense", 40], wuestenwind: ["nah", "Speer", 50], arkanum: ["magie", "Zauberbuch", 55], eisenwacht_schildbogen: ["fern", "Schildbogen", 55] };
for (const [id, [art, typ, lv]] of Object.entries(W)) { const G = GEGENSTAENDE[id];
  check(G && G.platz === "waffe" && G.waffe.art === art && G.art === typ && G.anforderung.level === lv && G.ebenen.length === 1, `${id}: ${typ}, ${art}, Stufe ${lv}`); }
check(GEGENSTAENDE.eisenwacht && GEGENSTAENDE.eisenwacht.platz === "brust", "Eisenwacht-Brustpanzer bleibt unberührt (eigene Kennung für den Schildbogen)");
check(!GEGENSTAENDE.mondsichel.spezial && GEGENSTAENDE.mondsichel.waffe.gegen.untot === 0.25 && GEGENSTAENDE.mondsichel.waffe.gegen.rabe === 0.25, "Mondsichel: kein Spezialangriff, +25 % gegen Untote und Rabenkreaturen");
check(GEGENSTAENDE.wuestenwind.spezial === "wirbelwind" && GEGENSTAENDE.arkanum.spezial === "arkansiegel" && GEGENSTAENDE.eisenwacht_schildbogen.spezial === "eisenschuss", "Spezialangriffe den Waffen zugeordnet");
check(!GEGENSTAENDE.mondsichel.zweihand && angriffFuer(GEGENSTAENDE.mondsichel.ebenen) === "hieb1h", "Mondsichel: einhändig (Schild möglich), Hieb wie der Säbel (hieb1h)");
/* Familien */
for (const t of ["wiedergaenger", "rabenpriester_akoluth", "rabenpriester_akoluth_speer", "grabwaechter"]) check(MONSTER[t].familie === "untot", `${t}: Familie untot (wie bisher)`);
for (const t of ["knochenwaechter", "moorleiche", "knochenfuerst"]) check(MONSTER[t].familie === "gebein", `${t}: Familie gebein (neu)`);
for (const t of ["rabenpriester_novize", "moorrabe", "federmutter"]) check(MONSTER[t].familie === "rabe", `${t}: Familie rabe (neu)`);
/* 2. Drops (nur mit Etappe 1 – „nur“) */
const drop = (typ, g) => (MONSTER[typ].drops || []).find((D) => D.wurf.some((d) => d.g === g));
for (const [typ, g, n] of [["sandfuerst", "wuestenwind", 150], ["turmmeister", "arkanum", 150]]) {
  const D = drop(typ, g), w = D && D.wurf.find((d) => d.g === g); check(w && w.nur === "etappe1" && Math.abs(w.chance - 100 / n) < 1e-9, `${typ} → ${g} 1 : ${n}, nur mit Etappe 1 (im tertiären Wurf)`);
  check(MONSTER[typ].drops.length <= 3, `${typ}: höchstens drei Würfe (primär, sekundär, tertiär)`);
  check(MONSTER[typ].drops[2].wurf.some((d) => d.g.endsWith("_episch")) && MONSTER[typ].drops[1].wurf.some((d) => d.g.endsWith("_selten")), `${typ}: sekundär selten + Rohstoffe, tertiär episch + Waffe`); }
for (const [typ, g, n] of [["tjark", "eisenwacht_schildbogen", 200], ["rabenpriester_akoluth", "mondsichel", 250], ["rabenpriester_akoluth_speer", "mondsichel", 250]]) {
  const D = drop(typ, g), w = D && D.wurf.find((d) => d.g === g); check(w && (D.nur || w.nur) === "etappe1" && Math.abs(w.chance - 100 / n) < 1e-9, `${typ} → ${g} 1 : ${n}, nur mit Etappe 1`); }
/* 3. Bosse */
for (const [t, art] of [["sandfuerst", "schlaeger"], ["turmmeister", "taktiker"]]) check(MONSTER[t].boss && BOSSE[t] && BOSSE[t].art === art && BOSSE[t].tod === "sicher" && BOSSE[t].phasen.length === 2, `${t}: Boss (${art}), Tod sicher, zwei Phasen`);
check(MONSTER.sandfuerst.v2.abwehr.magie < 0, "Sandfürst: schwach gegen Magie");
check(MONSTER.turmmeister.v2.abwehr.nah < 0 && MONSTER.turmmeister.stile.length === 3, "Turmmeister: schwach gegen Nahkampf, drei Schutz-Stile");
check(BOSSE.turmmeister.phasen[0].ansagen[0].unterbrechen > 0, "Turmmeister: geladener Zauber lässt sich unterbrechen");
check(BOSSE.sandfuerst.phasen[1].ruf.art === "karawanenraeuber_saebel", "Sandfürst: ruft Karawanenräuber");
{ const s = Sim.welt(3, undefined, true); const n0 = s.wesen.length; const id = s.etappeGegner("sandfuerst", 7209, 6730); check(id > 0 && s.wesen.length === n0 + 1 && s.nach(id).typ === "sandfuerst", "Sim.etappeGegner stellt den Boss hin"); check(s.etappeGegner("gibtsnicht", 1, 1) === 0, "unbekannte Art: nichts"); }
/* 3b. Gegenprobe: nur Etappe-1-Welten (hier: nur die Admin-Welt, ETAPPE1_WELTEN=admin) stellen die Bosse auf */
check(teilAn(1, undefined, "admin") === true && teilAn(1, undefined, "") === false && etappeAn(1, "admin") && !etappeAn(1, "beta"), "Etappe 1 gilt nur in der Admin-Welt, nicht in Riftmere 1 (Server stellt Sandfürst und Turmmeister nur dort auf)");
check(teilAn(1, "an", "") === true && teilAn(1, "aus", "admin") === false, "Übersteuerung SPEZIAL=an/aus gilt für alle Welten");
for (const g of ETAPPE1_GEGNER) { const K = KARTEN[g.karte]; check(K && K.ursprung && MONSTER[g.art] && g.x >= K.ursprung[0] && g.y >= K.ursprung[1], `${g.art}: Karte ${g.karte} vorhanden, Feld ${g.x} × ${g.y} im Gebiet`); }
/* 4. Spezialangriffe */
function aufbau(waffe) {
  const s = Sim.welt(7, undefined, true); s.spezialAn = true; for (const g of s.wesen.filter((w) => !w.held)) { g.streifT = 1e9; g.pfad = []; g.x = g.heim.x = 5 + (g.id % 7) * 0.3; g.y = g.heim.y = 150; }
  const b = s.wesen.find((w) => !w.held && /bandit/.test(w.typ)), E = { x: 112, y: 6 }; b.x = b.heim.x = E.x; b.y = b.heim.y = E.y; b.wach = false; b.lp = b.max = 100000;
  const h = s.nach(s.beitreten("schildwaechter", 0, { x: E.x - 1.2, y: E.y }, kampfwerte(NULL, startAusruestung("schwert"), 0)));
  h.kw.waffe.spezial = waffe; h.kw.geladen = true; h.kw.angriff.nah = 1e6; h.kw.angriff.magie = 1e6; h.kw.waffe.schaden = [1, 40]; s.zf = () => 0.999; s.weltZeit = 0; return { s, b, h }; }
{ const { s, b, h } = aufbau("wirbelwind"); const n0 = s.treffen(h, b, { grund: 1, art: "nah" }); const l0 = b.lp; const n1 = s.treffen(h, b, { grund: 1, art: "nah", spezial: "wirbelwind" });
  const echt = l0 - b.lp; check(n0 === 40 && echt === Math.round(40 * 0.6) * 2 && echt > n0 * 1.1, `Wirbelwind: zwei Stöße je 60 % (normal ${n0}, Spezial insgesamt ${echt})`); }
{ const { s, b, h } = aufbau("arkansiegel"); b.lp = b.max = 100000; s.treffen(h, b, { grund: 1, art: "magie", spezial: "arkansiegel" });
  check(b.mrSenkT === 8, "Arkan-Siegel: Magie-Abwehr 8 s gesenkt"); const t0 = b.mrSenkT; for (let i = 0; i < Math.round(8.1 / DT); i++) s.schritt(); check(b.mrSenkT === 0 && t0 === 8, "… und danach wieder normal"); 
  /* Schwelle: mit Senkung trifft ein 10 % kleinerer Magie-Angriff */
  s.zf = () => 0.5; const trifft = (a) => { h.kw.angriff.magie = a; b.lp = b.max; return s.treffen(h, b, { grund: 1, art: "magie" }) > 0; };
  b.mrSenkT = 0; let lo = 0, hi = 400000; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (trifft(m)) hi = m; else lo = m; }
  b.mrSenkT = 8; check(trifft(Math.ceil(hi * 0.93)) && (b.mrSenkT = 0, !trifft(Math.ceil(hi * 0.93))), `gesenkt trifft ein um 7 % kleinerer Magiewert (Schwelle ${hi})`); }
{ const { s, b, h } = aufbau("eisenschuss"); const n0 = s.treffen(h, b, { grund: 1, art: "nah" }), n1 = s.treffen(h, b, { grund: 1, art: "nah", spezial: "eisenschuss" });
  check(n1 === Math.round(40 * 0.75) && n0 === 40, `Eisenschuss: 75 % Schaden (${n1} von ${n0})`);
  check(h.abwehrPlus === n1 && h.abwehrPlusT === 15 && s.ev.some((e) => e.a === "text" && /Eisenschuss/.test(e.t)), `Abwehr +${h.abwehrPlus} (gleich dem Schaden) für 15 s`);
  const a0 = h.kw.abwehr.nah; check(a0 > 0, "Held hat Abwehr zum Vergleich"); for (let i = 0; i < Math.round(15.1 / DT); i++) s.schritt(); check(h.abwehrPlusT === 0 && h.abwehrPlus === 0, "nach 15 s vorbei"); }
/* 5. Mondsichel: +25 % Max Hit gegen Untote (mehrMax), keine Wirkung gegen andere */
{ const { s, h } = aufbau(undefined); h.kw.waffe.gegen = { ...GEGENSTAENDE.mondsichel.waffe.gegen }; const gegner = (typ) => { const z = s.nach(s.etappeGegner(typ, 7209, 6730)); z.lp = z.max = 1e6; return z; };
  const max = (z) => { let m = 0; for (let i = 0; i < 400; i++) { s.zf = () => Math.min(0.999999, (i + 0.5) / 400); m = Math.max(m, s.treffen(h, z, { grund: 1, art: "nah" })); } return m; };
  const u = max(gegner("rabenpriester_akoluth")), g = max(gegner("knochenwaechter")), r = max(gegner("moorrabe")), n = max(gegner("karawanenraeuber_saebel"));
  check(u > n && g > n && r > n && Math.abs(u / n - 1.25) < 0.1, `Max Hit gegen Untote ${u}, Gebein ${g}, Raben ${r}, sonst ${n} (+25 %)`); }
/* 4. Beute-Regel (Nutzer 07.12.): dropsDrei (gilt nur in Welten mit dem Schalter): höchstens drei Würfe; ein Haupt-/Extra-Wurf übersteigt nie 100 %; primär ist der Immer-Wurf */
/* Gegenprobe: normale Welten behalten die alte Beute – die Drei-Wurf-Tabelle liegt daneben und gilt nur mit Sim.beuteDrei (Schalter je Welt, Etappe 1) */
{ const o = MONSTER.oberster_rabenpriester; check(o.drops.length > 3 && o.dropsDrei && o.dropsDrei.length <= 3, `Oberster Rabenpriester: alte Tabelle ${o.drops.length} Würfe bleibt, neue ${o.dropsDrei && o.dropsDrei.length}`);
  const s0 = Sim.welt(3, undefined, false); check(s0.beuteDrei === false, "Sim: Beute in drei Würfen standardmäßig aus (normale Welten)"); }
{ let zuviel = [], summe = []; for (const [k, M] of Object.entries(MONSTER)) { const D = M.dropsDrei || M.drops || []; if (D.length > 3) zuviel.push(k); for (const R of D) if (!R.alle && R.wurf.reduce((a, d) => a + d.chance, 0) > 100 + 1e-9) summe.push(k); }
  check(!zuviel.length, "alle Gegner: höchstens drei Würfe" + (zuviel.length ? ": " + zuviel.join(", ") : "")); check(!summe.length, "kein Wurf über 100 %" + (summe.length ? ": " + summe.join(", ") : "")); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
