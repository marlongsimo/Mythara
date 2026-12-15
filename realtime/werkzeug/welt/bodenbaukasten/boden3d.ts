/*
 * Riftmere – Bodentexturen für die 3D-Welt (Bodenbaukasten, 15.12.2026).
 *
 * Ersetzt das Bodenmaterial BODEN in motor.ts (Eckfarben × graue Pinselstruktur) durch echte Bodenschichten:
 * - 16 kachelbare Schichten (Gras, trockenes Gras, Blumenwiese, Waldboden, Erde/Trampelpfad, rissiger Lehm, Schlamm, Sand,
 *   Kies, Kopfstein, Steinplatten, Fels, Schnee, Eis, Dielen, Acker) in einem Texturarray (eine Textur, ein Draw-Call wie bisher).
 * - Jede Bodenart (Zeichen aus gelaende.json) nimmt eine Schicht und wird auf ihre bisherige Farbe getönt:
 *   der Mittelwert der Schicht trifft genau die Farbe aus FARBE/gelaende.json. Das Bild der Welt bleibt also in den gewohnten
 *   Farben, bekommt aber Halme, Steine, Fugen, Risse. Neue Arten (z. B. Pflaster in Sandstein) brauchen nur Zeichen, Farbe und Schicht.
 * - Übergänge: Je Pixel werden die vier nächsten Feldmitten gemischt, nach Höhe (Steine stehen aus dem Gras, Gras wächst in die Fugen).
 *   Wege, Pflaster, Acker, Dielen, Eis haben scharfe, aber unruhige Ränder; Wiese, Wald, Sand verlaufen weich.
 * - Fels an steilen Hängen kommt automatisch (seitlich projiziert, damit er an Wänden nicht verzerrt).
 *
 * Handy: Schichten 256 × 256 (4 MB im Grafikspeicher mit Mipmaps 5,3 MB), Rechner 512 × 512 (21 MB).
 * Im Shader: auf einheitlichen Flächen 1 Texturzugriff, an Übergängen 4, am Hang 1 mehr.
 */
import * as THREE from "three";

/** Reihenfolge = Ebene im Texturarray (wie in boden_schichten.json) */
export const SCHICHTEN = ["gras", "gras_trocken", "gras_blumen", "waldboden", "erde", "lehm_rissig", "schlamm", "sand",
  "kies", "kopfstein", "steinplatten", "fels", "schnee", "eis", "dielen", "acker"] as const;
export type Schicht = (typeof SCHICHTEN)[number];

/** Kachelmaß je Schicht in Metern (so viel Boden deckt ein Bild) und mittlere Farbe des Bildes (linear) – aus boden_schichten.json */
export type SchichtInfo = { name: string; mass: number; mittel_linear: [number, number, number] };

/** Was eine Bodenart im 3D-Boden zeigt. In gelaende.json als optionales Feld „boden3d“ je Art eintragbar. */
export type Boden3DArt = {
  schicht: Schicht;
  /** „scharf“: Rand genau an der Feldkante, leicht unruhig (Wege, Pflaster, Acker); „weich“: verläuft über ein Feld */
  rand?: "scharf" | "weich";
  /** zusätzliche Tönung nach dem Angleichen an die Farbe der Art (Hex, Standard weiß) */
  toenung?: string;
  /** Kachelmaß überschreiben (Meter) */
  mass?: number;
  /** 0..1: wie sehr die Art am Steilhang liegen bleibt statt Fels zu zeigen (Schnee 0,7: Fels schaut nur an den steilsten Stellen durch) */
  hangfest?: number;
};

/** Standard: welche Schicht jedes bisherige Zeichen bekommt. Gilt, wenn gelaende.json für die Art kein „boden3d“ hat. */
export const STANDARD: Record<string, Boden3DArt> = {
  ".": { schicht: "gras" },               // Wiese
  ",": { schicht: "gras_blumen" },        // Blumenwiese
  v: { schicht: "gras_trocken" },         // Moorwiese (welkes Gras)
  j: { schicht: "gras" },                 // Dschungelboden
  y: { schicht: "gras_trocken" },         // Steppe
  T: { schicht: "gras_trocken" },         // Tundra
  f: { schicht: "waldboden" },            // Waldboden
  t: { schicht: "waldboden" },            // Torf
  m: { schicht: "schlamm" },              // Schlamm
  e: { schicht: "erde", rand: "scharf" }, // Erdweg / Trampelpfad
  l: { schicht: "erde" },                 // Lehm
  L: { schicht: "lehm_rissig" },          // Lehm, rissig (vertrocknet)
  a: { schicht: "acker", rand: "scharf" },
  s: { schicht: "sand" }, u: { schicht: "sand" },
  g: { schicht: "kies" },                 // Geröll
  h: { schicht: "kies" },                 // Höhlenboden
  k: { schicht: "steinplatten", rand: "scharf" }, // Steinweg
  p: { schicht: "kopfstein", rand: "scharf" },    // Pflaster
  d: { schicht: "dielen", rand: "scharf" },
  F: { schicht: "fels", rand: "scharf" }, X: { schicht: "fels", rand: "scharf" },
  S: { schicht: "schnee", hangfest: 0.7 },
  i: { schicht: "eis", rand: "scharf" }, I: { schicht: "eis", rand: "scharf" },
  "~": { schicht: "sand" }, w: { schicht: "sand" }, M: { schicht: "sand" }, o: { schicht: "schlamm" }, // Grund unter dem Wasser
  " ": { schicht: "gras" }, wolke: { schicht: "schnee", hangfest: 1 },
};

const MAX_ARTEN = 64;
const lin = (c: THREE.Color): [number, number, number] => [c.r, c.g, c.b]; // THREE.Color ist schon linear (ColorManagement)

export type GelaendeArt = { zeichen: string; farbe?: string; boden3d?: Boden3DArt; rand?: { art?: string } };

export class Boden3D {
  readonly material: THREE.MeshLambertMaterial;
  private nummer = new Map<string, number>();
  private arten: Boden3DArt[] = [];
  private u = {
    bodenTex: { value: null as unknown as THREE.Texture },
    bodenArt: { value: Array.from({ length: MAX_ARTEN }, () => new THREE.Vector4(0, 1 / 4, 0, 0)) },
    bodenTon: { value: Array.from({ length: MAX_ARTEN }, () => new THREE.Vector3(1, 1, 1)) },
    /** x: Normale.y, ab der Fels beginnt; y: Normale.y für vollen Fels; z: Felsschicht (−1: aus); w: 1 / Felsmaß */
    bodenHang: { value: new THREE.Vector4(0.8, 0.62, -1, 1 / 6) },
    bodenFelsTon: { value: new THREE.Vector3(1, 1, 1) },
  };

  /**
   * @param zeichen alle Bodenzeichen, die vorkommen können (z. B. Object.keys(FARBE) und die Zeichen aus gelaende.json)
   * @param farbe   Farbe einer Art wie bisher im Boden (motor.ts: farbe(z)) – darauf wird die Schicht getönt
   * @param info    boden_schichten.json → schichten
   * @param gelaende gelaende.json → arten (für „boden3d“ und Randart), optional
   * @param helligkeit Materialfarbe wie bisher (1,1)
   * @param angleich  mittlere Helligkeit der alten Pinselstruktur (linear ≈ 0,75): so bleibt der Boden im Mittel so hell wie vorher
   */
  constructor(zeichen: string[], farbe: (z: string) => THREE.Color, info: SchichtInfo[], gelaende: GelaendeArt[] = [], helligkeit = 1.1, angleich = 0.75) {
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(helligkeit, helligkeit, helligkeit) });
    this.u.bodenTex.value = Boden3D.platzhalter(info);
    const proArt = new Map(gelaende.map((a) => [a.zeichen, a]));
    const alle = [...new Set([...zeichen, ...gelaende.map((a) => a.zeichen), " ", "wolke"])];
    if (alle.length > MAX_ARTEN) console.warn(`boden3d: ${alle.length} Bodenarten, nur ${MAX_ARTEN} vorgesehen`);
    alle.slice(0, MAX_ARTEN).forEach((z, i) => {
      const g = proArt.get(z);
      const art: Boden3DArt = { ...(STANDARD[z] || STANDARD["."]), ...(g?.boden3d || {}) };
      if (!g?.boden3d?.rand && !STANDARD[z]?.rand && (g?.rand?.art === "hart" || g?.rand?.art === "steine")) art.rand = "scharf";
      const s = Math.max(0, SCHICHTEN.indexOf(art.schicht)), inf = info[s];
      const ziel = lin(farbe(z)), t = art.toenung ? lin(new THREE.Color(art.toenung)) : [1, 1, 1];
      this.u.bodenTon.value[i].fromArray(ziel.map((c, k) => (c / Math.max(1e-4, inf.mittel_linear[k])) * t[k] * angleich));
      this.u.bodenArt.value[i].set(s, 1 / (art.mass || inf.mass), art.rand === "scharf" ? 1 : 0, Math.max(0, Math.min(1, art.hangfest ?? 0)));
      this.nummer.set(z, i); this.arten[i] = art;
      if (z === "F") { this.u.bodenFelsTon.value.copy(this.u.bodenTon.value[i]); this.u.bodenHang.value.z = s; this.u.bodenHang.value.w = 1 / (art.mass || inf.mass); }
    });
    if (this.u.bodenHang.value.z < 0) { const s = SCHICHTEN.indexOf("fels"); this.u.bodenHang.value.z = s; this.u.bodenHang.value.w = 1 / info[s].mass; }
    this.material.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.u); sh.vertexShader = VERT + sh.vertexShader.replace("#include <begin_vertex>", VERT_MAIN); sh.fragmentShader = FRAG + sh.fragmentShader.replace("#include <map_fragment>", FRAG_MAIN); };
    this.material.customProgramCacheKey = () => "riftmere-boden3d-1";
  }

  /** Nur für Tests: unbeleuchtetes Material, das die Nummer der Bodenart an einer der vier Feldmitten zeigt */
  pruefMaterial(): { material: THREE.MeshBasicMaterial; ecke: { value: number } } {
    const ecke = { value: 0 }, m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); m.toneMapped = false;
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.u, { bodenPruefEcke: ecke });
      sh.vertexShader = VERT + sh.vertexShader.replace("#include <begin_vertex>", VERT_MAIN.replace("objectNormal", "normal"));
      sh.fragmentShader = "uniform int bodenPruefEcke;\n" + FRAG + sh.fragmentShader.replace("#include <map_fragment>", FRAG_PRUEF); };
    m.customProgramCacheKey = () => "riftmere-boden3d-pruef"; return { material: m, ecke };
  }

  /** Nummer einer Bodenart für die Eckattribute (unbekannte Zeichen: Wiese) */
  index(z: string): number { return this.nummer.get(z) ?? this.nummer.get(".") ?? 0; }

  /** Fels am Hang: ab welcher Steilheit (Normale.y) er beginnt und wo er voll ist; aus: hangFels(false) */
  hangFels(an = true, beginn = 0.8, voll = 0.62) { const v = this.u.bodenHang.value; v.x = beginn; v.y = voll; if (!an) v.z = -1; else if (v.z < 0) v.z = SCHICHTEN.indexOf("fels"); }

  /** Texturen laden: basis + boden_farbe_<g>.webp und boden_hoehe_<g>.webp (4 × 4 Raster mit Rand). g = 256 fürs Handy, 512 für Rechner. */
  async laden(basis: string, g: 256 | 512): Promise<void> {
    const [farbe, hoehe] = await Promise.all([bild(basis + `boden_farbe_${g}.webp`), bild(basis + `boden_hoehe_${g}.webp`)]);
    /* Raster 4 × 4, jede Zelle g + 2·rd breit (rd = 3/64 · g Rand aus der eigenen Fortsetzung, gegen Kompressionsränder; nicht auf 16er-Blockgrenzen) */
    const rd = (g * 3) / 64, zg = g + 2 * rd, B = 4 * zg;
    const fp = pixel(farbe, B), hp = pixel(hoehe, B), n = SCHICHTEN.length, daten = new Uint8Array(g * g * 4 * n);
    for (let s = 0; s < n; s++) { const bx = (s % 4) * zg + rd, by = Math.floor(s / 4) * zg + rd;
      for (let y = 0; y < g; y++) { let q = ((by + y) * B + bx) * 4, z = (s * g * g + y * g) * 4;
        for (let x = 0; x < g; x++, q += 4, z += 4) { daten[z] = fp[q]; daten[z + 1] = fp[q + 1]; daten[z + 2] = fp[q + 2]; daten[z + 3] = hp[q]; } } }
    const t = new THREE.DataArrayTexture(daten, g, g, n);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    const alt = this.u.bodenTex.value; this.u.bodenTex.value = t; alt.dispose();
  }

  /**
   * Eckattribute für ein Bodennetz aus Feldern (je Feld eigene Dreiecke, wie in motor.ts gelaende()).
   * art(dx, dy) liefert das Zeichen des Nachbarfelds (−1..1), feld = Weltkoordinate der Feldecke links oben.
   * Je Feld einmal aufrufen und die Zahl der Ecken des Felds angeben (motor.ts: 6).
   */
  feld(puffer: BodenPuffer, art: (dx: number, dy: number) => string, fx: number, fy: number, ecken = 6): void {
    const n = [0, 0, 0, 0, 0, 0, 0, 0, 0]; let k = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n[k++] = this.index(art(dx, dy));
    for (let e = 0; e < ecken; e++) { puffer.z0.push(n[0], n[1], n[2]); puffer.z1.push(n[3], n[4], n[5]); puffer.z2.push(n[6], n[7], n[8]); puffer.t.push(fx, fy); }
  }

  /** Attribute an die Geometrie hängen */
  anhaengen(g: THREE.BufferGeometry, p: BodenPuffer): void {
    g.setAttribute("bz0", new THREE.Uint8BufferAttribute(p.z0, 3)); g.setAttribute("bz1", new THREE.Uint8BufferAttribute(p.z1, 3));
    g.setAttribute("bz2", new THREE.Uint8BufferAttribute(p.z2, 3)); g.setAttribute("bzt", new THREE.Float32BufferAttribute(p.t, 2));
  }

  /** bis die Bilder geladen sind (oder wenn sie fehlen): je Schicht ihre Mittelfarbe, Höhe 0,5 – der Boden sieht dann aus wie bisher */
  private static platzhalter(info: SchichtInfo[]): THREE.DataArrayTexture {
    const n = SCHICHTEN.length, d = new Uint8Array(4 * n), c = new THREE.Color();
    for (let s = 0; s < n; s++) { const m = info[s]?.mittel_linear || [0.5, 0.5, 0.5]; c.setRGB(m[0], m[1], m[2], THREE.LinearSRGBColorSpace);
      const srgb = c.getStyle(THREE.SRGBColorSpace).match(/\d+/g)!.map(Number); d.set([srgb[0], srgb[1], srgb[2], 128], s * 4); }
    const t = new THREE.DataArrayTexture(d, 1, 1, n); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  }
}

export type BodenPuffer = { z0: number[]; z1: number[]; z2: number[]; t: number[] };
export const bodenPuffer = (): BodenPuffer => ({ z0: [], z1: [], z2: [], t: [] });

async function bild(url: string): Promise<CanvasImageSource & { width: number; height: number }> {
  const b = await (await fetch(url)).blob();
  if ("createImageBitmap" in window) return createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  return new Promise((ok, fehler) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fehler; i.src = URL.createObjectURL(b); });
}
function pixel(b: CanvasImageSource & { width: number; height: number }, breite: number): Uint8ClampedArray {
  const c = document.createElement("canvas"); c.width = breite; c.height = breite; const x = c.getContext("2d", { willReadFrequently: true })!;
  x.imageSmoothingEnabled = false; x.drawImage(b, 0, 0, breite, breite); return x.getImageData(0, 0, breite, breite).data;
}

/* ───────── Shader (Zusätze zum MeshLambertMaterial) ───────── */
const VERT = /* glsl */ `
attribute vec3 bz0; attribute vec3 bz1; attribute vec3 bz2; attribute vec2 bzt;
flat varying vec3 vBz0; flat varying vec3 vBz1; flat varying vec3 vBz2; flat varying vec2 vBt;
varying vec3 vBW; varying vec3 vBN;
`;
const VERT_MAIN = /* glsl */ `#include <begin_vertex>
vBz0 = bz0; vBz1 = bz1; vBz2 = bz2; vBt = bzt;
vBW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vBN = normalize(mat3(modelMatrix) * objectNormal);
`;
const FRAG = /* glsl */ `
uniform highp sampler2DArray bodenTex;
uniform vec4 bodenArt[${MAX_ARTEN}]; /* x Schicht, y 1/Kachelmaß, z Schärfe (1 scharf), w hangfest */
uniform vec3 bodenTon[${MAX_ARTEN}];
uniform vec4 bodenHang;
uniform vec3 bodenFelsTon;
flat varying vec3 vBz0; flat varying vec3 vBz1; flat varying vec3 vBz2; flat varying vec2 vBt;
varying vec3 vBW; varying vec3 vBN;
ivec4 bodenEcken;
vec4 bodenProbe(int a, vec2 p, vec2 gx, vec2 gy) {
  vec4 A = bodenArt[a];
  return textureGrad(bodenTex, vec3(p * A.y, A.x), gx * A.y, gy * A.y);
}
vec3 bodenFarbe() {
  vec3 gxw = dFdx(vBW), gyw = dFdy(vBW);
  vec2 xz = vBW.xz, gx = gxw.xz, gy = gyw.xz;
  /* die vier nächsten Feldmitten; vBt = Ecke des eigenen Felds (stabil an Feldkanten) */
  vec2 q = xz - 0.5, ip = floor(q), f = clamp(q - ip, 0.0, 1.0);
  vec2 o = clamp(ip - vBt, -1.0, 0.0);
  vec3 rA = o.y < -0.5 ? vBz0 : vBz1, rB = o.y < -0.5 ? vBz1 : vBz2;
  vec2 a = o.x < -0.5 ? rA.xy : rA.yz, b = o.x < -0.5 ? rB.xy : rB.yz;
  int i0 = int(a.x + 0.5), i1 = int(a.y + 0.5), i2 = int(b.x + 0.5), i3 = int(b.y + 0.5);
  bodenEcken = ivec4(i0, i1, i2, i3);
  float w0 = (1.0 - f.x) * (1.0 - f.y), w1 = f.x * (1.0 - f.y), w2 = (1.0 - f.x) * f.y, w3 = f.x * f.y;
  if (i1 == i0) { w0 += w1; w1 = 0.0; }
  if (i2 == i0) { w0 += w2; w2 = 0.0; } else if (i2 == i1) { w1 += w2; w2 = 0.0; }
  if (i3 == i0) { w0 += w3; w3 = 0.0; } else if (i3 == i1) { w1 += w3; w3 = 0.0; } else if (i3 == i2) { w2 += w3; w3 = 0.0; }
  vec3 farbe; float fest;
  if (w0 > 0.999) {
    farbe = bodenProbe(i0, xz, gx, gy).rgb * bodenTon[i0]; fest = bodenArt[i0].w;
  } else {
    vec4 t0 = bodenProbe(i0, xz, gx, gy), t1 = bodenProbe(i1, xz, gx, gy), t2 = bodenProbe(i2, xz, gx, gy), t3 = bodenProbe(i3, xz, gx, gy);
    vec4 w = vec4(w0, w1, w2, w3);
    vec4 sch = vec4(bodenArt[i0].z, bodenArt[i1].z, bodenArt[i2].z, bodenArt[i3].z) * smoothstep(0.0, 0.3, w);
    float S = max(max(sch.x, sch.y), max(sch.z, sch.w));
    float amp = mix(0.5, 0.24, S), tiefe = mix(0.28, 0.035, S);
    vec4 s = w + amp * (vec4(t0.a, t1.a, t2.a, t3.a) - 0.5);
    s = mix(vec4(-9.0), s, step(0.0001, w));
    float m = max(max(s.x, s.y), max(s.z, s.w));
    vec4 g = max(s - m + tiefe, 0.0); g /= max(1e-4, g.x + g.y + g.z + g.w);
    farbe = g.x * t0.rgb * bodenTon[i0] + g.y * t1.rgb * bodenTon[i1] + g.z * t2.rgb * bodenTon[i2] + g.w * t3.rgb * bodenTon[i3];
    fest = dot(g, vec4(bodenArt[i0].w, bodenArt[i1].w, bodenArt[i2].w, bodenArt[i3].w));
  }
  /* Fels an steilen Hängen, seitlich projiziert */
  vec3 n = normalize(vBN);
  float steil = (1.0 - smoothstep(bodenHang.y, bodenHang.x, n.y)) * (1.0 - fest);
  if (steil > 0.001 && bodenHang.z >= 0.0) {
    vec3 an = abs(n);
    vec2 p = an.x > an.z ? vBW.zy : vBW.xy, px = an.x > an.z ? gxw.zy : gxw.xy, py = an.x > an.z ? gyw.zy : gyw.xy;
    vec4 r = textureGrad(bodenTex, vec3(p * bodenHang.w, bodenHang.z), px * bodenHang.w, py * bodenHang.w);
    float k = smoothstep(0.3, 0.7, steil + (r.a - 0.5) * 0.7);
    farbe = mix(farbe, r.rgb * bodenFelsTon, k);
  }
  return farbe;
}
`;
const FRAG_MAIN = /* glsl */ `
diffuseColor.rgb *= bodenFarbe();
`;
/* Prüfmaterial (nur für Tests): zeigt die Nummer der gewählten Feldmitte (0: links oben … 3: rechts unten) als Farbe, r = n % 8, g = n / 8 */
const FRAG_PRUEF = /* glsl */ `
bodenFarbe();
int bodenN = bodenPruefEcke == 0 ? bodenEcken.x : bodenPruefEcke == 1 ? bodenEcken.y : bodenPruefEcke == 2 ? bodenEcken.z : bodenEcken.w;
diffuseColor.rgb = vec3(float(bodenN % 8) / 7.0, float(bodenN / 8) / 7.0, 0.0);
`;
