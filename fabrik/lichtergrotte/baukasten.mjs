/*
 * Mythara Fabrik – kleiner Modell-Baukasten für die Lichtergrotte (ohne Blender): Netze aus Grundkörpern, flach oder glatt schattiert, Vertexfarben,
 * Leuchtmaterial (emissive) und Halbdurchsichtiges, einfache Schleifen-Animationen („leben“, wie weltglb.ts sie als Clip 0 abspielt).
 * Ausgabe: glb mit Quantisierung und Meshopt (wie alle Modelle unter img/). Einheit: 1 = 1 Feld (Held = 2,0), Unterkante bei y = 0, Blick/Vorderseite = +z.
 * Benutzt von modelle.mjs. Abhängigkeiten: @gltf-transform/core, extensions, functions, meshoptimizer.
 */
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsEmissiveStrength } from "@gltf-transform/extensions";
import { quantize, meshopt, prune } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

/* ---------- Farben ---------- */
export const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const linear = (c) => c.map(lin);
export const mix = (a, b, t) => rgb(a).map((x, i) => x + (rgb(b)[i] - x) * t);
export const grau = (h, t) => { const c = rgb(h), g = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return c.map((x) => x + (g - x) * t); };   // t Richtung Grau
const farbe = (c) => (typeof c === "number" ? rgb(c) : c);

/* ---------- Netz (indiziert) ---------- */
export class Netz {
  constructor(v = [], f = []) { this.v = v; this.f = f; }
  kopie() { return new Netz(this.v.map((p) => p.slice()), this.f.map((t) => t.slice())); }
  add(n) { const o = this.v.length; this.v.push(...n.v.map((p) => p.slice())); this.f.push(...n.f.map((t) => t.map((i) => i + o))); return this; }
  /** s: Maßstab (Zahl oder [x,y,z]), rx/ry/rz in Grad (Reihenfolge x, z, y), t: Verschiebung */
  xf({ s = 1, rx = 0, ry = 0, rz = 0, t = [0, 0, 0] } = {}) {
    const S = Array.isArray(s) ? s : [s, s, s], [cx, sx] = [Math.cos((rx * Math.PI) / 180), Math.sin((rx * Math.PI) / 180)], [cy, sy] = [Math.cos((ry * Math.PI) / 180), Math.sin((ry * Math.PI) / 180)], [cz, sz] = [Math.cos((rz * Math.PI) / 180), Math.sin((rz * Math.PI) / 180)];
    this.v = this.v.map(([x, y, z]) => { x *= S[0]; y *= S[1]; z *= S[2];
      let y1 = y * cx - z * sx, z1 = y * sx + z * cx; y = y1; z = z1;
      let x2 = x * cz - y * sz, y2 = x * sz + y * cz; x = x2; y = y2;
      let x3 = x * cy + z * sy, z3 = -x * sy + z * cy; return [x3 + t[0], y + t[1], z3 + t[2]]; });
    return this; }
  /** Punkte zufällig (aber an gleichen Stellen gleich) verschieben, radial zum Mittelpunkt m */
  stoeren(seed, amp, m = [0, 0, 0]) {
    this.v = this.v.map((p) => { const h = hash(seed, p), d = [p[0] - m[0], p[1] - m[1], p[2] - m[2]], l = Math.hypot(...d) || 1, k = 1 + (h * 2 - 1) * amp; return [m[0] + d[0] * k, m[1] + d[1] * k, m[2] + d[2] * k]; }); return this; }
  /** Flächen so drehen, dass die Normalen vom Mittelpunkt wegzeigen (für geschlossene, sternförmige Körper) */
  nachAussen(m) {
    if (!m) { const b = this.grenzen(); m = [0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2); }
    this.f = this.f.map(([a, b, c]) => { const A = this.v[a], B = this.v[b], C = this.v[c], n = kreuz(sub(B, A), sub(C, A)), z = [(A[0] + B[0] + C[0]) / 3 - m[0], (A[1] + B[1] + C[1]) / 3 - m[1], (A[2] + B[2] + C[2]) / 3 - m[2]]; return n[0] * z[0] + n[1] * z[1] + n[2] * z[2] < 0 ? [a, c, b] : [a, b, c]; }); return this; }
  grenzen() { const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (const p of this.v) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], p[i]); max[i] = Math.max(max[i], p[i]); } return { min, max }; }
  dreiecke() { return this.f.length; }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (n) => { const l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
function hash(seed, p) { let h = (seed * 374761393) | 0; for (const x of p) { h = Math.imul(h ^ Math.round(x * 1000), 668265263); h = (h ^ (h >>> 13)) | 0; } h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/* ---------- Grundkörper ---------- */
/** Drehkörper: profil = [[r, y], …] von unten nach oben, seg Seiten. Außen = Normale nach außen (bei r = 0 entstehen Spitzen/Deckel). */
export function drehkoerper(profil, seg = 8) {
  const v = [], f = [];
  for (const [r, y] of profil) for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2; v.push([r * Math.cos(a), y, -r * Math.sin(a)]); }
  for (let i = 0; i < profil.length - 1; i++) for (let j = 0; j < seg; j++) {
    const A = i * seg + j, B = (i + 1) * seg + j, C = (i + 1) * seg + ((j + 1) % seg), D = i * seg + ((j + 1) % seg);
    f.push([A, C, B], [A, D, C]); }
  return new Netz(v, f).sauber(); }
Netz.prototype.sauber = function () { this.f = this.f.filter(([a, b, c]) => { const n = kreuz(sub(this.v[b], this.v[a]), sub(this.v[c], this.v[a])); return Math.hypot(...n) > 1e-9; }); return this; };
export const kugel = (r = 0.5, seg = 8, ringe = 5) => drehkoerper(Array.from({ length: ringe + 1 }, (_, i) => { const t = (i / ringe) * Math.PI - Math.PI / 2; return [Math.cos(t) * r, Math.sin(t) * r]; }).map(([x, y]) => [Math.max(x, 0), y]), seg);
export const zylinder = (r1, r2, h, seg = 8, deckel = true) => drehkoerper([...(deckel ? [[0, 0]] : []), [r1, 0], [r2, h], ...(deckel ? [[0, h]] : [])], seg);
export const kegel = (r, h, seg = 8) => drehkoerper([[0, 0], [r, 0], [0, h]], seg);
/** Doppelspitze (Kristall): von y0 über Schulter (r bei y1) bis Spitze y2 */
export const spitze = (r, y0, y1, y2, seg = 6) => drehkoerper([[0, y0], [r, y1], [0, y2]], seg);
export function quader(w, h, d) {
  const x = w / 2, y = h / 2, z = d / 2, v = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
  return new Netz(v, [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [3, 6, 2], [3, 7, 6], [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5]]); }
export function ikosphaere(r = 0.5, teilung = 0) {
  const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < teilung; s++) { const m = new Map(), mitte = (a, b) => { const k = a < b ? a + "_" + b : b + "_" + a; if (!m.has(k)) { v.push(norm([(v[a][0] + v[b][0]) / 2, (v[a][1] + v[b][1]) / 2, (v[a][2] + v[b][2]) / 2])); m.set(k, v.length - 1); } return m.get(k); };
    f = f.flatMap(([a, b, c]) => { const ab = mitte(a, b), bc = mitte(b, c), ca = mitte(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; }); }
  return new Netz(v.map((p) => p.map((x) => x * r)), f); }
export function torus(R, r, sa = 12, sb = 5) {
  const v = [], f = []; for (let i = 0; i < sa; i++) for (let j = 0; j < sb; j++) { const a = (i / sa) * Math.PI * 2, b = (j / sb) * Math.PI * 2; v.push([(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), -(R + r * Math.cos(b)) * Math.sin(a)]); }
  for (let i = 0; i < sa; i++) for (let j = 0; j < sb; j++) { const A = i * sb + j, B = ((i + 1) % sa) * sb + j, C = ((i + 1) % sa) * sb + ((j + 1) % sb), D = i * sb + ((j + 1) % sb); f.push([A, B, C], [A, C, D]); }
  return new Netz(v, f).nachAussenTorus(R); }
Netz.prototype.nachAussenTorus = function (R) { // Normale zeigt von der Kreislinie (Radius R in der xz-Ebene) weg
  this.f = this.f.map(([a, b, c]) => { const A = this.v[a], B = this.v[b], C = this.v[c], n = kreuz(sub(B, A), sub(C, A)), p = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3], l = Math.hypot(p[0], p[2]) || 1, z = [p[0] - (p[0] / l) * R, p[1], p[2] - (p[2] / l) * R]; return n[0] * z[0] + n[1] * z[1] + n[2] * z[2] < 0 ? [a, c, b] : [a, b, c]; }); return this; };
/** Münze/Scheibe stehend: Radius r, Dicke d, Achse = z */
export const scheibe = (r, d, seg = 16) => zylinder(r, r, d, seg).xf({ rx: 90, t: [0, 0, d / 2] }).nachAussen([0, 0, d / 2]);

/* ---------- Teile und Modelle ---------- */
/** teil: { name, netz, farbe: Zahl | [r,g,b] | (p,n)=>Farbe, flach: true, alpha: 1, leuchten: 0 (Stärke), leuchtfarbe, beidseitig, pivot: [x,y,z] } */
export function modell(name, teile, { anim = null } = {}) { return { name, teile, anim }; }

function ausgeben(t) {
  const n = t.netz, pos = [], nrm = [], col = [], idx = []; const flach = t.flach !== false, fn = t.farbe;
  const fnorm = n.f.map(([a, b, c]) => norm(kreuz(sub(n.v[b], n.v[a]), sub(n.v[c], n.v[a]))));
  let glatt = null;
  if (!flach) { const key = (p) => p.map((x) => Math.round(x * 1e4)).join(","), acc = new Map(); n.f.forEach(([a, b, c], k) => { for (const i of [a, b, c]) { const kk = key(n.v[i]), s = acc.get(kk) || [0, 0, 0]; acc.set(kk, [s[0] + fnorm[k][0], s[1] + fnorm[k][1], s[2] + fnorm[k][2]]); } }); glatt = (p) => norm(acc.get(key(p))); }
  n.f.forEach(([a, b, c], k) => { for (const i of [a, b, c]) { const p = n.v[i], nn = flach ? fnorm[k] : glatt(p); pos.push(...p); nrm.push(...nn); const cc = typeof fn === "function" ? farbe(fn(p, nn)) : farbe(fn); col.push(...linear(cc), 1); idx.push(idx.length); } });
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), col: new Float32Array(col), idx: new Uint32Array(idx) }; }

export async function schreiben(m, pfad) {
  await MeshoptEncoder.ready;
  const doc = new Document(), buf = doc.createBuffer(), ext = doc.createExtension(KHRMaterialsEmissiveStrength), szene = doc.createScene(m.name); doc.getRoot().setDefaultScene(szene);
  const knoten = new Map(); let dreiecke = 0;
  for (const t of m.teile) {
    const g = ausgeben(t), pv = t.pivot || [0, 0, 0]; for (let i = 0; i < g.pos.length; i += 3) { g.pos[i] -= pv[0]; g.pos[i + 1] -= pv[1]; g.pos[i + 2] -= pv[2]; }
    const acc = (typ, arr) => doc.createAccessor().setType(typ).setArray(arr).setBuffer(buf);
    const mat = doc.createMaterial(t.name).setBaseColorFactor([1, 1, 1, t.alpha ?? 1]).setRoughnessFactor(1).setMetallicFactor(0).setDoubleSided(Boolean(t.beidseitig || (t.alpha ?? 1) < 1));
    if ((t.alpha ?? 1) < 1) mat.setAlphaMode("BLEND");
    if (t.leuchten) { const lf = linear(farbe(t.leuchtfarbe ?? (typeof t.farbe === "function" ? [1, 1, 1] : t.farbe))); mat.setEmissiveFactor(lf); mat.setExtension("KHR_materials_emissive_strength", ext.createEmissiveStrength().setEmissiveStrength(t.leuchten)); }
    const prim = doc.createPrimitive().setAttribute("POSITION", acc("VEC3", g.pos)).setAttribute("NORMAL", acc("VEC3", g.nrm)).setAttribute("COLOR_0", acc("VEC4", g.col)).setIndices(acc("SCALAR", g.idx)).setMaterial(mat);
    const mesh = doc.createMesh(t.name).addPrimitive(prim), node = doc.createNode(t.name).setMesh(mesh).setTranslation(pv); szene.addChild(node); knoten.set(t.name, node); dreiecke += g.idx.length / 3;
  }
  if (m.anim) { const a = doc.createAnimation("leben"); for (const s of m.anim) {
    const node = knoten.get(s.knoten); if (!node) throw new Error("Animation: Teil fehlt: " + s.knoten);
    const typ = s.pfad === "rotation" ? "VEC4" : "VEC3", sm = doc.createAnimationSampler().setInput(doc.createAccessor().setType("SCALAR").setArray(new Float32Array(s.zeiten)).setBuffer(buf)).setOutput(doc.createAccessor().setType(typ).setArray(new Float32Array(s.werte.flat())).setBuffer(buf)).setInterpolation("LINEAR");
    a.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(s.pfad).setSampler(sm)); } }
  await doc.transform(prune(), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8, quantizeTexcoord: 12 }), meshopt({ encoder: MeshoptEncoder, level: "high" }));
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder }); await io.write(pfad, doc); return dreiecke; }

/* ---------- Animationen (Schleifen) ---------- */
/** dreht das Teil um y in dauer Sekunden einmal herum */
export const drehen = (knoten, dauer, achse = "y") => { const w = (a) => { const h = (a * Math.PI) / 360; return achse === "y" ? [0, Math.sin(h), 0, Math.cos(h)] : achse === "z" ? [0, 0, Math.sin(h), Math.cos(h)] : [Math.sin(h), 0, 0, Math.cos(h)]; };
  return { knoten, pfad: "rotation", zeiten: [0, 0.25, 0.5, 0.75, 1].map((x) => x * dauer), werte: [0, 90, 180, 270, 360].map(w) }; };
/** pendelt um die Achse ±grad */
export const pendeln = (knoten, dauer, grad, achse = "z") => { const w = (a) => { const h = (a * Math.PI) / 360; return achse === "z" ? [0, 0, Math.sin(h), Math.cos(h)] : achse === "x" ? [Math.sin(h), 0, 0, Math.cos(h)] : [0, Math.sin(h), 0, Math.cos(h)]; };
  return { knoten, pfad: "rotation", zeiten: [0, 0.25, 0.5, 0.75, 1].map((x) => x * dauer), werte: [0, grad, 0, -grad, 0].map(w) }; };
/** atmet: Maßstab 1 → 1+amp → 1 */
export const atmen = (knoten, dauer, amp, versatz = 0) => ({ knoten, pfad: "scale", zeiten: [0, 0.5, 1].map((x) => x * dauer), werte: versatz ? [[1 + amp, 1 + amp, 1 + amp], [1, 1, 1], [1 + amp, 1 + amp, 1 + amp]] : [[1, 1, 1], [1 + amp, 1 + amp, 1 + amp], [1, 1, 1]] });
/** hebt und senkt das Teil um hub (relativ zum Pivot) */
export const schweben = (knoten, pivot, dauer, hub) => ({ knoten, pfad: "translation", zeiten: [0, 0.5, 1].map((x) => x * dauer), werte: [pivot, [pivot[0], pivot[1] + hub, pivot[2]], pivot] });
