/*
 * Mythara Fabrik – Modelle der Lichtergrotte (Konzept doku/konzepte/lichtergrotte.md, Abschnitt 7: „wie eine Kirche bei Nacht“, nie violett):
 * Seelenlichter in vier Stufen (+ gesperrt mit Schloss), Kristalle, Laterne (hell / schwach / aus), Bindestein (dunkel / glimmt / hell),
 * Lichtmarke, Irrwisch, Lichtkiste, Felsen, Moos, Pilze, Lichtschweif.
 *
 *   node fabrik/lichtergrotte/modelle.mjs <repo-wurzel>        schreibt img/objekte3d/lichtergrotte/*.glb
 *   (NODE_PATH auf einen Ordner mit @gltf-transform/core, extensions, functions, meshoptimizer)
 *
 * Alles flach schattiert und klein (unter 450 Dreiecke je Modell) – eigene .mobil-Fassungen sind nicht nötig.
 * Leuchten: weltglb.ts macht aus jedem Material ein Lambert-Material und lässt `emissive` weg. Darum tragen die leuchtenden Teile schon helle
 * Vertexfarben; setzt die Welt `emissive`/`emissiveIntensity` beim Umbau mit, leuchten sie im Dunkeln wirklich (eine Zeile in lambert()).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Netz, kugel, zylinder, kegel, spitze, quader, ikosphaere, torus, scheibe, drehkoerper, modell, schreiben, rgb, mix, grau, drehen, pendeln, atmen, schweben } from "./baukasten.mjs";

const wurzel = process.argv[2] || ".", ZIEL = join(wurzel, "img/objekte3d/lichtergrotte");
mkdirSync(ZIEL, { recursive: true });

/* ---------- Farben ---------- */
const FELS = 0x39434d, FELS_HELL = 0x56626d, FELS_DUNKEL = 0x252d35, MOOS = 0x2f5a3c, MOOS_HELL = 0x4f8a58, EISEN = 0x2a2f35, HOLZ = 0x4a3a2c, HOLZ_DUNKEL = 0x35291f;
const BERNSTEIN = 0xffb949, BERNSTEIN_HELL = 0xffe2a0, BERNSTEIN_DUNKEL = 0xa8651f;
const STUFEN = {   // Seelenlicht-Stufen aus Abschnitt 3.2: Farbe, Kern, Größe
  irrlicht:  { name: "Irrlicht",  kern: 0xf4fff0, schein: 0x9fe8b0, hoehe: 0.30, groesse: 0.5 },
  nebellicht: { name: "Nebellicht", kern: 0x7fe3d6, schein: 0x4fc4b8, hoehe: 0.36, groesse: 0.65 },
  mondlicht: { name: "Mondlicht", kern: 0xf2f7ff, schein: 0xc2d2e8, hoehe: 0.42, groesse: 0.8 },
  sternlicht: { name: "Sternlicht", kern: 0xfff8d6, schein: 0xffd77a, hoehe: 0.5, groesse: 1.0 },
};
const erzeugt = [];   // für die Bibliothek: { id, name, ... }
const speichern = async (id, m, eintrag) => { const n = await schreiben(m, join(ZIEL, id + ".glb")); erzeugt.push({ id, dreiecke: n, ...eintrag }); console.log(id.padEnd(34), n, "Dreiecke"); };
const ohneDunkel = (c) => c;   // Platzhalter für spätere Anpassungen

/* ---------- Seelenlichter ---------- */
function licht(stufe, gesperrt = false) {
  const S = STUFEN[stufe], y = S.hoehe, teile = [], anim = [], t = gesperrt ? 0.55 : 0, f = (h) => grau(h, t), ph = [0, y, 0];
  teile.push({ name: "kern", netz: kugel(0.1 + 0.01 * Object.keys(STUFEN).indexOf(stufe), 8, 5).xf({ t: ph }), farbe: f(S.kern), flach: false, leuchten: gesperrt ? 0.6 : 2.2 });
  if (stufe === "irrlicht") {
    teile.push({ name: "schein", netz: kugel(0.19, 8, 5).xf({ t: ph }), farbe: f(S.schein), flach: false, alpha: 0.33, leuchten: 1, pivot: ph });
    teile.push({ name: "schweif", netz: kegel(0.06, 0.2, 6).xf({ rx: 180, t: [0, y - 0.07, 0] }), farbe: f(0xc8f6d2), alpha: 0.55, leuchten: 1 });
    anim.push(atmen("schein", 2.4, 0.18));
  } else if (stufe === "nebellicht") {
    const dunst = new Netz(); for (const [x, yy, z, r] of [[0, 0, 0, 0.27], [0.15, -0.06, 0.1, 0.19], [-0.14, 0.05, -0.1, 0.2], [0.05, 0.12, -0.14, 0.15]]) dunst.add(ikosphaere(r, 1).xf({ t: [x, y + yy, z] }));
    teile.push({ name: "dunst", netz: dunst, farbe: f(S.schein), flach: false, alpha: 0.3, leuchten: 0.8, pivot: ph }); anim.push(drehen("dunst", 14));
    const fahnen = new Netz(); for (let k = 0; k < 4; k++) { const a = (k / 4) * 360 + 20; fahnen.add(kegel(0.055, 0.3, 5).xf({ rx: 180 - 28, ry: a, t: [Math.sin((a * Math.PI) / 180) * 0.08, y - 0.1, Math.cos((a * Math.PI) / 180) * 0.08] })); }
    teile.push({ name: "fahnen", netz: fahnen, farbe: f(0x8fe9de), alpha: 0.5, leuchten: 0.8, pivot: ph }); anim.push(drehen("fahnen", -9));
  } else if (stufe === "mondlicht") {
    teile.push({ name: "hof", netz: kugel(0.23, 8, 5).xf({ t: ph }), farbe: f(0xb7c8de), flach: false, alpha: 0.22, leuchten: 0.8, pivot: ph }); anim.push(atmen("hof", 3.2, 0.12));
    const ringe = new Netz().add(torus(0.3, 0.015, 14, 4).xf({ rz: 25, t: ph })).add(torus(0.3, 0.015, 14, 4).xf({ rz: -50, rx: 60, t: ph }));
    teile.push({ name: "ringe", netz: ringe, farbe: f(0xb4c8e4), leuchten: 1.2, pivot: ph }); anim.push(drehen("ringe", 9));
  } else {
    const strahlen = new Netz(); const L = 0.5, r = 0.045;
    for (const [rx, rz] of [[0, 0], [90, 0], [0, 90]]) strahlen.add(spitze(r, -L, 0, L, 4).xf({ rx, rz, t: ph }));
    for (const [rx, rz] of [[0, 45], [0, -45], [45, 0], [-45, 0]]) strahlen.add(spitze(r * 0.8, -L * 0.55, 0, L * 0.55, 4).xf({ rx, rz, t: ph }));
    teile.push({ name: "stern", netz: strahlen, farbe: f(S.schein), leuchten: 1.8, pivot: ph }); anim.push(drehen("stern", 16), );
    teile.push({ name: "hof", netz: kugel(0.27, 8, 5).xf({ t: ph }), farbe: f(0xffe9a8), flach: false, alpha: 0.2, leuchten: 1, pivot: ph }); anim.push(atmen("hof", 2.8, 0.2));
  }
  if (gesperrt) teile.push(...schloss(y + (stufe === "sternlicht" ? 0.62 : stufe === "mondlicht" ? 0.42 : 0.34)));
  return modell("seelenlicht_" + stufe + (gesperrt ? "_gesperrt" : ""), teile, { anim }); }
/** kleines Vorhängeschloss (Abschnitt 3.2: höhere Lichter tragen ein Schloss und lassen sich nicht aufnehmen) */
function schloss(y) {
  const k = new Netz().add(quader(0.15, 0.12, 0.06).xf({ t: [0, y, 0] })), b = torus(0.045, 0.014, 10, 4).xf({ rx: 90, s: [1, 1, 1], t: [0, y + 0.08, 0] });
  return [{ name: "schloss", netz: k, farbe: (p) => (p[1] > y + 0.01 ? 0xd2b25c : 0xb6944a) }, { name: "buegel", netz: b, farbe: 0xa5a8a8 }, { name: "schluessel", netz: quader(0.025, 0.04, 0.062).xf({ t: [0, y - 0.005, 0] }), farbe: 0x2a2a2a }]; }

/* ---------- Kristalle (je Stufe eingefärbt) ---------- */
function kristall(stufe) {
  const S = STUFEN[stufe], teile = [], h = 0.42 + 0.04 * Object.keys(STUFEN).indexOf(stufe), kern = S.kern, schein = S.schein;
  const haupt = new Netz().add(spitze(0.11, 0, 0.14, h, 6)).xf({ t: [0, 0.03, 0] });
  const kleine = new Netz().add(spitze(0.06, 0, 0.08, 0.22, 5).xf({ rz: 24, t: [0.12, 0.02, 0.03] })).add(spitze(0.05, 0, 0.07, 0.17, 5).xf({ rz: -30, ry: 40, t: [-0.1, 0.02, -0.05] }));
  const farbeKr = (p, n) => mix(schein, kern, Math.min(1, Math.max(0, (p[1] - 0.05) / h)) * 0.7 + (n[1] > 0.5 ? 0.25 : 0) - (n[1] < -0.3 ? 0.2 : 0));
  teile.push({ name: "kristall", netz: haupt, farbe: farbeKr, leuchten: 1.5, leuchtfarbe: schein, pivot: [0, 0.03, 0] });
  teile.push({ name: "splitter", netz: kleine, farbe: (p, n) => mix(schein, kern, 0.3), leuchten: 1.2, leuchtfarbe: schein });
  teile.push({ name: "sockel", netz: zylinder(0.1, 0.13, 0.04, 6).xf({}), farbe: FELS });
  return modell("kristall_" + stufe, teile, { anim: [drehen("kristall", 10)] }); }

/* ---------- Laterne ---------- */
function laterne(zustand) {
  const aus = zustand === "aus", schwach = zustand === "schwach", teile = [];
  const glas = aus ? 0x2e2d2c : schwach ? 0xb4702e : 0xf0861c, glut = aus ? 0 : schwach ? 0.7 : 2.4, hoehe = 1.28;
  teile.push({ name: "fuss", netz: new Netz().add(zylinder(0.2, 0.15, 0.1, 6)).add(zylinder(0.07, 0.05, 0.18, 6).xf({ t: [0, 0.1, 0] })), farbe: (p) => mix(FELS, FELS_HELL, p[1] * 3) });
  teile.push({ name: "mast", netz: zylinder(0.04, 0.03, hoehe - 0.2, 6, false).xf({ t: [0, 0.2, 0] }), farbe: EISEN });
  teile.push({ name: "gehaeuse", netz: new Netz().add(quader(0.3, 0.035, 0.3).xf({ t: [0, hoehe, 0] })).add(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => quader(0.03, 0.34, 0.03).xf({ t: [x * 0.135, hoehe + 0.18, z * 0.135] }))).add(quader(0.3, 0.03, 0.3).xf({ t: [0, hoehe + 0.36, 0] })), farbe: EISEN });
  teile.push({ name: "dach", netz: new Netz().add(kegel(0.27, 0.17, 4).xf({ ry: 45, t: [0, hoehe + 0.37, 0] })).add(kugel(0.035, 6, 3).xf({ t: [0, hoehe + 0.56, 0] })), farbe: (p) => mix(EISEN, 0x4a5058, (p[1] - hoehe) * 1.2) });
  teile.push({ name: "glas", netz: quader(0.23, 0.32, 0.23).xf({ t: [0, hoehe + 0.18, 0] }), farbe: glas, alpha: aus ? 0.45 : 0.82, leuchten: glut, flach: true });
  if (!aus) { const s = schwach ? 0.45 : 1; teile.push({ name: "flamme", netz: drehkoerper([[0, 0], [0.05, 0.05], [0.055, 0.1], [0.03, 0.2], [0, 0.27]], 6).xf({ s, t: [0, hoehe + 0.055, 0] }), farbe: schwach ? 0xffc46a : 0xffd27a, flach: false, leuchten: schwach ? 1.2 : 3, pivot: [0, hoehe + 0.055, 0] }); }
  const anim = aus ? null : [atmen("flamme", schwach ? 1.9 : 1.3, schwach ? 0.25 : 0.12)];
  return modell("laterne_" + zustand, teile, { anim }); }

/* ---------- Bindestein ---------- */
function bindestein(zustand) {
  const teile = [], kernfarbe = { dunkel: 0x1c3a2c, glimmt: 0x58c78a, hell: 0xa6ffcc }[zustand], leuchten = { dunkel: 0, glimmt: 1.1, hell: 3 }[zustand];
  const stein = drehkoerper([[0, 0], [0.55, 0], [0.57, 0.12], [0.5, 0.42], [0.43, 0.8], [0.4, 1.1], [0.34, 1.2], [0.2, 1.16], [0, 1.1]], 8).stoeren(11, 0.07, [0, 0.6, 0]);
  teile.push({ name: "stein", netz: stein, farbe: (p, n) => { const h = p[1]; return h < 0.2 ? mix(MOOS, FELS, h / 0.2) : mix(FELS_DUNKEL, FELS_HELL, Math.min(1, (h - 0.2) / 1) * (0.5 + 0.5 * Math.abs(n[0]))); } });
  teile.push({ name: "kern", netz: new Netz().add(spitze(0.19, 1.1, 1.32, 1.78, 6)).add(spitze(0.09, 1.1, 1.2, 1.5, 5).xf({ rz: 22, t: [0.21, 0, 0.03] })).add(spitze(0.08, 1.1, 1.18, 1.42, 5).xf({ rz: -26, ry: 60, t: [-0.19, 0, -0.08] })), farbe: (p) => mix(kernfarbe, 0xffffff, zustand === "dunkel" ? 0 : Math.max(0, (p[1] - 1.1) / 0.7) * 0.3), leuchten, leuchtfarbe: kernfarbe, pivot: [0, 1.1, 0] });
  if (zustand !== "dunkel") teile.push({ name: "schein", netz: kugel(zustand === "hell" ? 0.5 : 0.36, 8, 5).xf({ t: [0, 1.45, 0] }), farbe: 0x7dffb4, flach: false, alpha: zustand === "hell" ? 0.2 : 0.12, leuchten: 1, pivot: [0, 1.45, 0] });
  const anim = zustand === "dunkel" ? null : [{ ...drehen("kern", zustand === "hell" ? 12 : 20) }, atmen("schein", zustand === "hell" ? 2 : 3.2, 0.1)];
  return modell("bindestein_" + zustand, teile, { anim }); }

/* ---------- Lichtmarke (Münze mit Lichttropfen, Aufhänger wie bei der Jagdmarke) ---------- */
function lichtmarke() {
  const teile = [], R = 0.34, y = 0.4;
  teile.push({ name: "muenze", netz: new Netz().add(scheibe(R, 0.07, 20).xf({ t: [0, y, -0.035] })), farbe: (p, n) => (Math.hypot(p[0], p[1] - y) > R * 0.82 ? 0xd9a94f : 0x9a7433) });
  teile.push({ name: "rand", netz: torus(R * 0.92, 0.025, 20, 4).xf({ rx: 90, t: [0, y, 0.035] }), farbe: 0xe6bd62 });
  teile.push({ name: "aufhaenger", netz: torus(0.045, 0.014, 10, 4).xf({ t: [0, y + R + 0.03, 0] }).xf({ rx: 0 }), farbe: 0xc79a47 });
  const tropfen = drehkoerper([[0, 0], [0.06, 0.04], [0.085, 0.12], [0.05, 0.24], [0, 0.34]], 8).xf({ s: [1.7, 1.45, 0.5], t: [0, y - 0.2, 0.045] });
  teile.push({ name: "licht", netz: tropfen, farbe: (p) => mix(0x8fe8aa, 0xe4ffe4, (p[1] - (y - 0.14)) / 0.34), flach: false, leuchten: 1.3 });
  const strahlen = new Netz(); for (let k = 0; k < 8; k++) { const a = (k / 8) * 360; strahlen.add(quader(0.045, 0.085, 0.03).xf({ rz: -a, t: [-Math.sin((a * Math.PI) / 180) * 0.255, y + Math.cos((a * Math.PI) / 180) * 0.255, 0.05] })); }
  teile.push({ name: "strahlen", netz: strahlen, farbe: 0xc6f5cc, leuchten: 1.2 });
  return modell("lichtmarke", teile, { anim: null }); }

/* ---------- Irrwisch: grau-gelber Dunst mit müden Augen (Abschnitt 3.5, 7) ---------- */
function irrwisch() {
  const teile = [], DUNST = 0xd0c98a, DICHT = 0xaaa46a, AUGE = 0x1f1f16, ph = [0, 0.55, 0];
  const koerper = drehkoerper([[0, 0.04], [0.07, 0.1], [0.2, 0.28], [0.37, 0.52], [0.4, 0.68], [0.32, 0.9], [0.14, 1.04], [0, 1.1]], 10);
  teile.push({ name: "koerper", netz: koerper, farbe: (p) => mix(0xa59f68, DUNST, Math.min(1, p[1] / 0.9)), flach: false, alpha: 0.72, beidseitig: true, pivot: ph });
  teile.push({ name: "kern", netz: kugel(0.22, 8, 5).xf({ s: [1, 1.15, 0.9], t: [0, 0.6, -0.02] }), farbe: DICHT, flach: false, alpha: 0.55 });
  teile.push({ name: "dunst", netz: kugel(0.5, 8, 5).xf({ s: [1, 1.05, 0.9], t: [0, 0.62, 0] }), farbe: 0xe2dc9c, flach: false, alpha: 0.18, beidseitig: true, pivot: ph });
  const fahnen = new Netz(); for (const [a, l] of [[-70, 0.34], [25, 0.28], [110, 0.3], [200, 0.26]]) fahnen.add(kegel(0.1, l * 0.8, 6).xf({ rx: 180 - 55, ry: a, t: [Math.sin((a * Math.PI) / 180) * 0.12, 0.28, Math.cos((a * Math.PI) / 180) * 0.12] }));
  teile.push({ name: "fahnen", netz: fahnen, farbe: 0xa7a26e, alpha: 0.6, flach: true, beidseitig: true });
  const augen = new Netz(), lider = new Netz();
  for (const s of [-1, 1]) {
    augen.add(kugel(0.095, 8, 4).xf({ s: [1, 1.1, 0.5], t: [s * 0.17, 0.66, 0.36] }));
    lider.add(kugel(0.108, 8, 3).xf({ s: [1, 0.8, 0.6], rz: s * -18, t: [s * 0.17, 0.705, 0.365] }));
  }
  teile.push({ name: "augen", netz: augen, farbe: AUGE, flach: false });
  teile.push({ name: "lider", netz: lider, farbe: 0xc2bb80, flach: false });
  teile.push({ name: "mund", netz: quader(0.1, 0.014, 0.02).xf({ rz: -6, t: [0, 0.47, 0.38] }), farbe: AUGE });
  return modell("irrwisch", teile, { anim: [pendeln("koerper", 4.2, 4, "z"), schweben("koerper", ph, 3.1, 0.06), atmen("dunst", 3.7, 0.06)] }); }

/* ---------- Lichtkiste: Lohn nach geschafftem Durchgang ---------- */
function lichtkiste() {
  const teile = [], B = 0.95, T = 0.62, H = 0.36;
  teile.push({ name: "unterbau", netz: quader(B, H, T).xf({ t: [0, H / 2, 0] }), farbe: (p) => mix(HOLZ_DUNKEL, HOLZ, (Math.sin(p[0] * 38) + 1) / 2 * 0.6 + 0.2) });
  teile.push({ name: "deckel", netz: new Netz().add(quader(B + 0.02, 0.12, T + 0.02).xf({ t: [0, H + 0.06, 0] })).add(quader(B - 0.12, 0.09, T - 0.1).xf({ t: [0, H + 0.165, 0] })).add(quader(B - 0.3, 0.05, T - 0.24).xf({ t: [0, H + 0.235, 0] })), farbe: (p) => mix(HOLZ, 0x6a5440, Math.min(1, (p[1] - H) * 3)) });
  teile.push({ name: "beschlag", netz: new Netz().add(...[-0.33, 0.33].map((x) => quader(0.07, H + 0.14, T + 0.04).xf({ t: [x, (H + 0.14) / 2, 0] }))).add(quader(B + 0.04, 0.045, T + 0.04).xf({ t: [0, 0.045, 0] })), farbe: EISEN });
  teile.push({ name: "fuge", netz: quader(B + 0.01, 0.028, T + 0.012).xf({ t: [0, H + 0.003, 0] }), farbe: 0xcaffe0, leuchten: 2.4 });
  teile.push({ name: "schloss", netz: new Netz().add(quader(0.12, 0.14, 0.04).xf({ t: [0, H + 0.02, T / 2 + 0.03] })), farbe: BERNSTEIN_HELL, leuchten: 2 });
  const funken = new Netz(); for (const [x, y, z, r] of [[-0.18, 0.95, 0.05, 0.04], [0.05, 1.12, -0.04, 0.05], [0.24, 0.9, 0.08, 0.035]]) funken.add(kugel(r, 6, 3).xf({ t: [x, y, z] }));
  teile.push({ name: "funken", netz: funken, farbe: 0xe9fff0, flach: false, leuchten: 3, pivot: [0, 1, 0] });
  return modell("lichtkiste", teile, { anim: [schweben("funken", [0, 1, 0], 3.6, 0.08), drehen("funken", 18)] }); }

/* ---------- Felsen, Moos, Pilze ---------- */
function fels(art) {
  const d = { klein: { s: [0.34, 0.26, 0.3], seed: 21 }, mittel: { s: [0.65, 0.5, 0.58], seed: 22 }, gross: { s: [1.15, 0.95, 1.0], seed: 23 } }[art];
  const n = ikosphaere(1, 1).stoeren(d.seed, 0.22).xf({ s: d.s }); n.v = n.v.map(([x, y, z]) => [x, Math.max(y, -0.05) + d.s[1] * 0.0, z]);
  const b = n.grenzen(); n.xf({ t: [0, -b.min[1], 0] }); const hh = n.grenzen().max[1];
  return modell("fels_" + art, [{ name: "fels", netz: n, farbe: (p, nn) => (nn[1] > 0.62 ? mix(MOOS, MOOS_HELL, Math.abs(nn[0])) : mix(FELS_DUNKEL, FELS_HELL, Math.min(1, p[1] / hh) * 0.8 + 0.1 * Math.abs(nn[2]))) }]); }
function moos() {
  const n = new Netz(); for (const [x, z, r, h] of [[0, 0, 0.5, 0.22], [0.5, 0.2, 0.32, 0.16], [-0.42, 0.28, 0.34, 0.18], [0.1, -0.42, 0.3, 0.14]]) n.add(ikosphaere(1, 1).stoeren(31 + Math.round(x * 10), 0.12).xf({ s: [r, h, r], t: [x, 0, z] }));
  n.v = n.v.map(([x, y, z]) => [x, Math.max(y, 0), z]);
  return modell("moos", [{ name: "moos", netz: n, farbe: (p, nn) => mix(MOOS, MOOS_HELL, Math.min(1, p[1] / 0.2) * 0.8 + 0.2 * Math.abs(nn[0])) }]); }
function pilzTeile(x, z, skal, ph = 0) {
  const stiel = zylinder(0.06 * skal, 0.045 * skal, 0.3 * skal, 6, false).xf({ rz: ph * 0.4, t: [x, 0, z] }), hut = drehkoerper([[0, 0.3], [0.22, 0.3], [0.24, 0.34], [0.17, 0.43], [0, 0.48]], 8).xf({ s: [skal, skal, skal], rz: ph * 0.4, t: [x, 0, z] });
  const lamellen = drehkoerper([[0.02, 0.3], [0.2, 0.3]], 8).xf({ s: skal, t: [x, -0.005, z] });
  return { stiel, hut, lamellen }; }
function pilz(art) {
  const L = art === "gross" ? [[0, 0, 2.5, 0]] : art === "gruppe" ? [[0, 0, 1.1, 0], [0.26, 0.1, 0.8, 8], [-0.16, 0.2, 0.62, -10], [0.08, -0.25, 0.5, 5]] : [[0, 0, 1, 0]];
  const stiel = new Netz(), hut = new Netz(), lam = new Netz(); for (const [x, z, s, ph] of L) { const t = pilzTeile(x, z, s, ph); stiel.add(t.stiel); hut.add(t.hut); lam.add(t.lamellen); }
  const GLUT = 0x4fcfae, KAPPE = 0x24806f;
  const teile = [{ name: "stiel", netz: stiel, farbe: (p) => mix(0xaab8a8, 0xdde8dc, Math.min(1, p[1] * 2)) }, { name: "lamellen", netz: lam, farbe: 0x1d6a62, beidseitig: true },
    { name: "hut", netz: hut, farbe: (p, n) => mix(KAPPE, GLUT, Math.max(0, n[1]) * 0.9), leuchten: 1.4, leuchtfarbe: GLUT }];
  return modell("pilz_" + art, teile, { anim: null }); }

/* ---------- Lichtschweif (kosmetisch, Beute 0,2 %): Funkenspur hinter dem Helden, Blick/Spur nach −z ---------- */
function lichtschweif() {
  const teile = [], anim = [];
  for (let k = 0; k < 7; k++) { const r = 0.07 - k * 0.007, a = 1 - k * 0.12; teile.push({ name: "funke" + k, netz: kugel(r, 6, 3).xf({ t: [Math.sin(k * 1.3) * 0.12, 0.35 + Math.sin(k * 0.9) * 0.1, -0.2 - k * 0.22] }), farbe: mix(0xf4fff0, 0x4fc4b8, k / 7), flach: false, alpha: Math.max(0.35, a), leuchten: 2.2 - k * 0.2, pivot: [Math.sin(k * 1.3) * 0.12, 0.35, -0.2 - k * 0.22] }); anim.push(atmen("funke" + k, 1.6 + k * 0.15, 0.3)); }
  return modell("lichtschweif", teile, { anim }); }

/* ---------- Bauen ---------- */
for (const s of Object.keys(STUFEN)) {
  await speichern(`seelenlicht_${s}`, licht(s), { name: STUFEN[s].name, art: "licht", groesse: STUFEN[s].groesse });
  if (s !== "irrlicht") await speichern(`seelenlicht_${s}_gesperrt`, licht(s, true), { name: STUFEN[s].name + " (gesperrt)", art: "licht", groesse: STUFEN[s].groesse });
  await speichern(`kristall_${s}`, kristall(s), { name: "Kristall (" + STUFEN[s].name + ")", art: "kristall" });
}
for (const z of ["hell", "schwach", "aus"]) await speichern(`laterne_${z}`, laterne(z), { name: "Laterne " + z, art: "laterne" });
for (const z of ["dunkel", "glimmt", "hell"]) await speichern(`bindestein_${z}`, bindestein(z), { name: "Bindestein " + z, art: "bindestein" });
await speichern("lichtmarke", lichtmarke(), { name: "Lichtmarke", art: "symbol" });
await speichern("irrwisch", irrwisch(), { name: "Irrwisch", art: "irrwisch" });
await speichern("lichtkiste", lichtkiste(), { name: "Lichtkiste", art: "kiste" });
for (const a of ["klein", "mittel", "gross"]) await speichern(`fels_${a}`, fels(a), { name: "Fels (" + a + ")", art: "fels" });
await speichern("moos", moos(), { name: "Moos", art: "moos" });
for (const a of ["klein", "gruppe", "gross"]) await speichern(`pilz_${a}`, pilz(a), { name: "Leuchtpilz (" + a + ")", art: "pilz" });
await speichern("lichtschweif", lichtschweif(), { name: "Lichtschweif", art: "schweif" });
writeFileSync(join(import.meta.dirname, "liste.json"), JSON.stringify(erzeugt, null, 1) + "\n");
console.log(erzeugt.length, "Modelle,", erzeugt.reduce((s, e) => s + e.dreiecke, 0), "Dreiecke");
