/*
 * Mythara – sichtbare Effekte der Spezialangriffe (Etappe 1, Wunsch des Nutzers 08.12.): Partikel und leuchtende Ringe in der 3D-Welt.
 * Die Bewegung der Figur kommt aus dem Modell (spezial_*), hier kommt alles dazu, was man im Bild sehen soll:
 *   wirbelwind   Schwung aus Staub und Gold, der sich spiralig um den Helden dreht und aufweitet, dazu ein Windring am Boden
 *   arkansiegel  violettes Siegel (Ringe mit Runenstrichen) am Gegner, aus dem Funken aufsteigen
 *   eisenschuss  heller Streifen vom Helden zum Gegner, dann ein Funkenschauer am Einschlag
 *   ranken       grüne Ranken-Partikel, die spiralig um den Gegner wachsen und welken
 *   bruch        Steinsplitter, die auf den Gegner herabregnen, mit glühendem Riss-Ring am Boden
 * Alles ist reine Darstellung (kein Einfluss auf Kampf oder Server), endet von selbst und räumt auf (alleWeg beim Verlassen).
 */
import * as THREE from "three";

/** Einstellungen (Grafik): Partikel und Kamerawackeln lassen sich abschalten (Standard: an); am Handy weniger Partikel */
const lies = (k: string) => { try { return localStorage.getItem(k) === "1"; } catch { return false; } };
export const fxAn = (): boolean => !lies("ez_fx_aus");
export const wackelnAn = (): boolean => !lies("ez_wackeln_aus");
const HANDY_FX = typeof window !== "undefined" && (window.matchMedia("(pointer: coarse)").matches || new URLSearchParams(location.search).get("handy") === "1");
const dichte = (n: number) => Math.max(4, Math.round(n * (HANDY_FX ? 0.5 : 1)));

/** Boss-Ansagen (Einschlag-Baukasten, 09.12.): Element → Farbe der Felder und des Effekts; Form je Ansagename (unbekannte: „schlag“ = Staub und Funken).
 *  Hat das Modell den Effekt schon (Figuren: Frostnova-Zackenring, Felsring, Geisterschleier/-kreis, Blitz beim Sturzflug, Sandwelle), kommt hier nur ein dezenter Zusatz (nebel, staub, schwaden, sturz). */
export type Element = "eis" | "sand" | "geist" | "stein" | "feuer" | "wind" | "normal";
export type BossFxForm = "kristall" | "nebel" | "staub" | "krater" | "schwaden" | "welle" | "strudel" | "staubring" | "gischt" | "federn" | "spur" | "sturz" | "sand" | "schlag";
export const ELEMENT_FARBE: Record<Element, number> = { eis: 0x4aa8ff, sand: 0xe0b030, geist: 0x3adf6a, stein: 0xc48a4a, feuer: 0xff7a1a, wind: 0xe8f0ff, normal: 0xff3a2a };
export const ANSAGE_FX: Record<string, { el: Element; form: BossFxForm; wackeln: number }> = {
  "Frostnova": { el: "eis", form: "nebel", wackeln: 0.2 }, "Eisfeld": { el: "eis", form: "kristall", wackeln: 0 },
  "Stampf-Ring": { el: "stein", form: "staub", wackeln: 0.6 }, "Felsbrocken": { el: "stein", form: "krater", wackeln: 0.3 },
  "Sturzflug": { el: "wind", form: "sturz", wackeln: 0.5 }, "Sturmböe": { el: "wind", form: "staub", wackeln: 0 }, "Federsturm": { el: "wind", form: "federn", wackeln: 0 },
  "Grabessturm": { el: "geist", form: "schwaden", wackeln: 0.35 }, "Geisterflut": { el: "geist", form: "welle", wackeln: 0 }, "Säbelwirbel": { el: "geist", form: "gischt", wackeln: 0.1 },
  "Sandschlag": { el: "sand", form: "sand", wackeln: 0.1 }, "Sandsturm": { el: "sand", form: "strudel", wackeln: 0 }, "Treibsand": { el: "sand", form: "strudel", wackeln: 0 },
  "Rundumschlag": { el: "normal", form: "staubring", wackeln: 0.15 }, "Ansturm": { el: "stein", form: "spur", wackeln: 0.4 },
};
export const ansageInfo = (name: string) => ANSAGE_FX[name] || { el: "normal" as Element, form: "schlag" as BossFxForm, wackeln: 0.12 };

export type SpezialFxArt = "wirbelwind" | "arkansiegel" | "eisenschuss" | "ranken" | "bruch";
export interface FxStelle { x: number; z: number; h: number }
interface Teil { an: THREE.Object3D; t: number; dauer: number; pt?: { pos: THREE.BufferAttribute; start: Float32Array; daten: Float32Array; punkte: THREE.Points }; schritt: (k: number, dt: number) => void }

let punktTextur: THREE.Texture | null = null;
/** weicher runder Punkt (einmal gemalt), damit die Partikel nicht eckig aussehen */
function punkt(): THREE.Texture { if (punktTextur) return punktTextur; const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!;
  const v = g.createRadialGradient(16, 16, 0, 16, 16, 16); v.addColorStop(0, "rgba(255,255,255,1)"); v.addColorStop(0.4, "rgba(255,255,255,0.7)"); v.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = v; g.fillRect(0, 0, 32, 32);
  punktTextur = new THREE.CanvasTexture(c); return punktTextur; }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class SpezialFx3D {
  private teile: Teil[] = [];
  constructor(private szene: THREE.Scene, private hoehe: (x: number, z: number) => number) {}
  /** Wie viele Effekte laufen gerade (für Prüfungen) */
  get laufend(): number { return this.teile.length; }

  /** Ein Effekt: von = Stelle des Helden, ziel = Stelle des Gegners (falls bekannt) */
  start(art: SpezialFxArt | string, von: FxStelle, ziel?: FxStelle | null): void {
    switch (art) {
      case "wirbelwind": this.wirbelwind(von); break;
      case "arkansiegel": this.siegel(ziel || vor(von)); break;
      case "eisenschuss": this.schuss(von, ziel || vor(von)); break;
      case "ranken": this.ranken(ziel || vor(von)); break;
      case "bruch": this.bruch(ziel || vor(von)); break;
    } }

  /** Einschlag einer Boss-Ansage: cells = getroffene Felder (Weltfelder, Mitte), von = Stelle des Bosses (falls bekannt); Rückgabe: Stärke des Kamerawackelns (0 = keins) */
  boss(name: string, cells: { x: number; z: number }[], von?: FxStelle | null): number {
    if (!fxAn() || !cells.length) return 0; const I = ansageInfo(name), F = ELEMENT_FARBE[I.el];
    let sx = 0, sz = 0; for (const c of cells) { sx += c.x; sz += c.z; } const m: FxStelle = { x: sx / cells.length, z: sz / cells.length, h: 0 };
    let R = 0.8, rin = 99; for (const c of cells) { const d = Math.hypot(c.x - m.x, c.z - m.z); R = Math.max(R, d + 0.5); rin = Math.min(rin, d); } R = Math.min(R, 9);
    const o: FxStelle = von || { x: Math.min(...cells.map((c) => c.x)), z: cells.reduce((a, q) => a + q.z, 0) / cells.length, h: 0 };
    const maxd = Math.max(1, ...cells.map((c) => Math.hypot(c.x - o.x, c.z - o.z)));
    /* Staub aus der Fläche: n Teilchen, die aus zufälligen Feldern aufsteigen */
    const aufstieg = (n: number, farbe: number, gr: number, dauer: number, hoch: number, verz: (c: { x: number; z: number }) => number, additiv = false) =>
      this.wolke(m, n, farbe, gr, dauer, (i, d) => { const c = cells[i % cells.length]; d[0] = c.x - m.x + rnd(-0.4, 0.4); d[1] = c.z - m.z + rnd(-0.4, 0.4); d[2] = verz(c); d[3] = rnd(0.5, 1) * hoch; },
        (k, _i, p, d) => { const s = Math.min(1, Math.max(0, (k - d[2]) / Math.max(0.2, 1 - d[2]))); p[0] = d[0]; p[2] = d[1]; p[1] = 0.1 + d[3] * Math.sin(s * Math.PI * 0.9); }, additiv);
    const funken = (n: number, farbe = 0xffd080) => this.wolke(m, n, farbe, 0.45, 0.7, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.5, 1.2) * Math.max(R, 1.2); d[2] = rnd(1, 2.2); d[3] = 0; },
      (k, _i, p, d) => { p[0] = Math.cos(d[0]) * d[1] * k; p[2] = Math.sin(d[0]) * d[1] * k; p[1] = 0.2 + d[2] * k - k * k * 2; });
    const staubRing = (farbe: number, n: number, r1: number, hoch = 0.7) => this.wolke(m, n, farbe, 1.9, 1.2, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.6, 1) * r1; d[2] = rnd(0.2, 1) * hoch; d[3] = 0; },
      (k, _i, p, d) => { const s = Math.min(1, k * 2.6); p[0] = Math.cos(d[0]) * d[1] * s; p[2] = Math.sin(d[0]) * d[1] * s; p[1] = 0.15 + d[2] * s * (1 - k * 0.5); }, false);
    switch (I.form) {
      case "kristall": { /* Eisfeld (kein Modelleffekt): Eiskristalle wachsen aus dem Zielfeld */
        const g = new THREE.Group(), geo = new THREE.ConeGeometry(0.2, 1.3, 5); g.position.set(m.x, this.y(m.x, m.z), m.z); const Kr: { k: THREE.Mesh; s: number }[] = [];
        for (let i = 0; i < Math.max(6, Math.round(5 + R * 2)); i++) { const a = rnd(0, Math.PI * 2), r = rnd(0, 1) * Math.max(0.6, R - 0.3), k = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 3 ? 0xa9defa : 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
          k.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); k.rotation.set(rnd(-0.35, 0.35), 0, rnd(-0.35, 0.35)); g.add(k); Kr.push({ k, s: rnd(0.7, 1.5) }); }
        this.szene.add(g); this.teile.push({ an: g, t: 0, dauer: 2.2, schritt: (k) => { const w = Math.min(1, k * 6), fort = Math.max(0, (k - 0.7) / 0.3); for (const { k: c, s } of Kr) { c.scale.set(1, w * s, 1); c.position.y = 0.65 * w * s; (c.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - fort); } } });
        this.ring(m, 0xcfefff, 0.2, Math.max(R, 1) + 0.3, 0.5, 0, true, true); break; }
      case "nebel": { /* Frostnova: der Zackenring steckt im Modell – hier nur Frostnebel und Eissplitter */
        const Rf = Math.max(R, 2.4); this.wolke(m, dichte(36), 0xcfe8ff, 2.2, 1.6, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.3, 1) * Rf; d[2] = rnd(0.2, 0.7); d[3] = 0; },
          (k, _i, p, d) => { const s = Math.min(1, k * 2); p[0] = Math.cos(d[0]) * d[1] * s; p[2] = Math.sin(d[0]) * d[1] * s; p[1] = 0.1 + d[2] * (0.5 + k); }, false);
        this.wolke(m, dichte(40), 0xe8f8ff, 0.5, 1.1, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.6, 1.1) * Rf; d[2] = rnd(0.4, 1.3); d[3] = 0; },
          (k, _i, p, d) => { const s = Math.min(1, k * 2.2); p[0] = Math.cos(d[0]) * d[1] * s; p[2] = Math.sin(d[0]) * d[1] * s; p[1] = 0.1 + d[2] * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.7); }); break; }
      case "staub": { /* Stampf-Ring (Felsring im Modell), Sturmböe: Staubring und Splitter, kein zweiter Ring */
        staubRing(I.el === "wind" ? 0xe8f0ff : 0xa89878, dichte(50), Math.max(R, 1.4), 0.9);
        if (I.el === "stein") this.wolke(m, dichte(36), 0x8a7a65, 0.65, 1.3, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.5, 1) * R; d[2] = rnd(1.2, 3); d[3] = 0; },
          (k, _i, p, d) => { const s = Math.min(1, k * 2.2); p[0] = Math.cos(d[0]) * d[1] * s; p[2] = Math.sin(d[0]) * d[1] * s; p[1] = Math.max(0.05, d[2] * 4 * k * (1 - k)); }, false); break; }
      case "krater": { /* Felsbrocken-Einschlag: dunkler Krater, Splitter, Staub */
        const g = new THREE.Group(), cr = new THREE.Mesh(new THREE.CircleGeometry(Math.max(R, 0.9), 24), new THREE.MeshBasicMaterial({ color: 0x2a2018, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false })); cr.rotation.x = -Math.PI / 2; cr.renderOrder = 7;
        g.add(cr); g.position.set(m.x, this.y(m.x, m.z) + 0.07, m.z); this.szene.add(g); this.teile.push({ an: g, t: 0, dauer: 2, schritt: (k) => { const s = Math.min(1, k * 8); cr.scale.set(s, s, 1); (cr.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - Math.max(0, (k - 0.5) / 0.5)); } });
        staubRing(0x9a8468, dichte(34), Math.max(R, 1) + 0.6, 1.1); this.wolke(m, dichte(30), 0x7a6a55, 0.4, 1.2, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.4, 1.4); d[2] = rnd(2, 4); d[3] = 0; },
          (k, _i, p, d) => { p[0] = Math.cos(d[0]) * d[1] * k * 2; p[2] = Math.sin(d[0]) * d[1] * k * 2; p[1] = Math.max(0.05, d[2] * 3 * k * (1 - k)); }, false); break; }
      case "schwaden": { /* Grabessturm: Geisterschleier und -kreis stecken im Modell – hier grüne Schwaden über den Ansagefeldern */
        this.felderBlitz(cells, F, 1.6, (c) => Math.max(0, Math.min(0.5, (c.x - Math.min(...cells.map((q) => q.x))) / Math.max(1, Math.max(...cells.map((q) => q.x)) - Math.min(...cells.map((q) => q.x))) * 0.5)), 0.15);
        aufstieg(Math.min(dichte(cells.length * 1.2), 100), F, 1.1, 1.8, 1.4, (c) => Math.hypot(c.x - o.x, c.z - o.z) / maxd * 0.4, true); break; }
      case "welle": { /* Geisterflut (kein Modelleffekt): volle grüne Welle vom Boss über die Felder, hinter der Deckung bleibt eine Lücke */
        this.felderBlitz(cells, F, 1.8, (c) => Math.hypot(c.x - o.x, c.z - o.z) / maxd * 0.55, 0.5);
        aufstieg(Math.min(dichte(cells.length * 3), 160), F, 0.8, 1.8, 1.6, (c) => Math.hypot(c.x - o.x, c.z - o.z) / maxd * 0.55, true); break; }
      case "strudel": { /* Treibsand/Sandsturm: Sandstrudel am Zielfeld */
        this.wolke(m, dichte(80), 0xd9b04a, 1.0, 1.6, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.1, 1); d[2] = rnd(0.2, 1.6); d[3] = rnd(5, 9); },
          (k, _i, p, d) => { const a = d[0] + k * d[3], r = (0.3 + d[1] * Math.max(R, 1)) * (1 - k * 0.4); p[0] = Math.cos(a) * r; p[2] = Math.sin(a) * r; p[1] = 0.1 + d[2] * Math.min(1, k * 2.4) * (1 - k * 0.5); }, false);
        this.ring(m, 0xe0b030, 0.2, Math.max(R, 1) + 0.3, 0.7, 2, false, true); break; }
      case "sand": { staubRing(0xe0b030, dichte(36), Math.max(R, 1.2), 0.9); break; } /* Sandschlag (Sandwelle im Modell): dezent */
      case "staubring": { staubRing(0xb8a98a, dichte(40), Math.max(R, 1.2), 0.8); funken(dichte(12)); break; } /* Rundumschlag */
      case "gischt": { /* Säbelwirbel: Gischt und Funken im Ring */
        staubRing(0xd8f0f4, dichte(46), Math.max(R, 1.2), 1.1); funken(dichte(22), 0xfff0b0); this.ring(m, 0xc8f0e8, 0.3, Math.max(R, 1.2) + 0.3, 0.6, 0, true, true); break; }
      case "federn": { /* Federsturm: Federwirbel am Zielfeld */
        this.wolke(m, dichte(46), 0xf0e6cc, 0.85, 1.8, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.2, 1); d[2] = rnd(0.3, 2); d[3] = rnd(3, 6); },
          (k, _i, p, d) => { const a = d[0] + k * d[3], r = (0.3 + d[1] * Math.max(R, 1)) * (0.7 + k * 0.5); p[0] = Math.cos(a) * r; p[2] = Math.sin(a) * r; p[1] = 0.1 + d[2] * Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.6); }, false); break; }
      case "spur": { /* Ansturm: Staubspur über die Linie (vom Boss weg), Einschlag am Ende */
        aufstieg(Math.min(dichte(cells.length * 5), 120), 0xa89878, 0.9, 1.4, 0.8, (c) => Math.hypot(c.x - o.x, c.z - o.z) / maxd * 0.6, false);
        const e = cells.reduce((a, c) => (Math.hypot(c.x - o.x, c.z - o.z) > Math.hypot(a.x - o.x, a.z - o.z) ? c : a), cells[0]); this.wolke({ x: e.x, z: e.z, h: 0 }, dichte(30), 0x9a8468, 1.0, 1.0, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.3, 1.6); d[2] = rnd(0.2, 1); d[3] = 0.55; },
          (k, _i, p, d) => { const s = Math.max(0, Math.min(1, (k - d[3]) / (1 - d[3]))); p[0] = Math.cos(d[0]) * d[1] * s; p[2] = Math.sin(d[0]) * d[1] * s; p[1] = 0.15 + d[2] * s * (s > 0 ? 1 : 0); }, false); break; }
      case "sturz": { /* Sturzflug (Blitz im Modell): Staubwolke am Einschlag */
        staubRing(0xb8a98a, dichte(44), Math.max(R, 1.1), 1.1); funken(dichte(14)); this.ring(m, 0xd8cfb8, 0.2, Math.max(R, 1.1) + 0.5, 0.5, 0, false, true); break; }
      default: { staubRing(0xb8a98a, dichte(26), Math.max(R, 1), 0.8); funken(dichte(14)); } }
    return wackelnAn() ? I.wackeln : 0; }

  /** Alle Effekte entfernen (Kampf verlassen) */
  alleWeg(): void { for (const t of this.teile) this.weg(t); this.teile = []; }
  schritt(dt: number): void { for (let i = this.teile.length - 1; i >= 0; i--) { const t = this.teile[i]; t.t += dt; const k = Math.min(1, t.t / t.dauer); t.schritt(k, dt); if (t.t >= t.dauer) { this.weg(t); this.teile.splice(i, 1); } } }

  private weg(t: Teil): void { this.szene.remove(t.an); t.an.traverse((o) => { const m = o as THREE.Mesh & THREE.Points; if (m.geometry) m.geometry.dispose(); const mat = m.material as THREE.Material | undefined; if (mat && typeof mat.dispose === "function") mat.dispose(); }); }
  private y(x: number, z: number): number { return this.hoehe(x, z); }

  /** Partikelwolke: n Punkte, Start je Punkt aus f(i) = [x, y, z, daten…]; Bewegung je Bild aus b(k, i, aus) */
  private wolke(mitte: FxStelle, n: number, farbe: number, groesse: number, dauer: number, anf: (i: number, aus: Float32Array) => void, bewegen: (k: number, i: number, p: Float32Array, d: Float32Array) => void, additiv = true): Teil {
    const pos = new Float32Array(n * 3), daten = new Float32Array(n * 4), start = new Float32Array(n * 3); for (let i = 0; i < n; i++) { anf(i, daten.subarray(i * 4, i * 4 + 4)); }
    const geo = new THREE.BufferGeometry(); const attr = new THREE.BufferAttribute(pos, 3); geo.setAttribute("position", attr);
    const mat = new THREE.PointsMaterial({ color: farbe, size: groesse, map: punkt(), transparent: true, opacity: 1, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
    const punkte = new THREE.Points(geo, mat); punkte.frustumCulled = false; const gruppe = new THREE.Group(); gruppe.position.set(mitte.x, this.y(mitte.x, mitte.z), mitte.z); gruppe.add(punkte); this.szene.add(gruppe);
    const teil: Teil = { an: gruppe, t: 0, dauer, pt: { pos: attr, start, daten, punkte }, schritt: (k, dt) => { for (let i = 0; i < n; i++) bewegen(k, i, pos.subarray(i * 3, i * 3 + 3), daten.subarray(i * 4, i * 4 + 4)); attr.needsUpdate = true; mat.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; void dt; } };
    this.teile.push(teil); return teil; }

  /** Bodenplatten auf den getroffenen Feldern, die (je Feld verzögert, 0–1) aufleuchten und verblassen – die Welle/der Sturm „läuft“ über die Felder */
  private felderBlitz(cells: { x: number; z: number }[], farbe: number, dauer: number, verzug: (c: { x: number; z: number }) => number, stark = 0.55): void {
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(0.96, 0.96); geo.rotateX(-Math.PI / 2); const mats: { m: THREE.MeshBasicMaterial; v: number }[] = [];
    for (const c of cells) { const m = new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), q = new THREE.Mesh(geo, m); q.position.set(c.x, this.y(c.x, c.z) + 0.08, c.z); q.renderOrder = 7; g.add(q); mats.push({ m, v: verzug(c) }); }
    this.szene.add(g); this.teile.push({ an: g, t: 0, dauer, schritt: (k) => { for (const { m, v } of mats) { const s = (k - v) / 0.3; m.opacity = s < 0 ? 0 : stark * Math.max(0, 1 - s) * Math.min(1, s * 6 + 0.001); } } }); }
  /** flacher leuchtender Ring am Boden; wächst von r0 auf r1 und blendet aus */
  private ring(mitte: FxStelle, farbe: number, r0: number, r1: number, dauer: number, dreh = 0, additiv = true, ueber = false): void {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.9, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; if (ueber) { (m.material as THREE.MeshBasicMaterial).depthTest = false; m.renderOrder = 8; } const g = new THREE.Group(); g.position.set(mitte.x, this.y(mitte.x, mitte.z) + 0.06, mitte.z); g.add(m); this.szene.add(g);
    this.teile.push({ an: g, t: 0, dauer, schritt: (k) => { const r = r0 + (r1 - r0) * k; m.scale.set(r, r, 1); m.rotation.z = dreh * k; (m.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k * k); } }); }

  private wirbelwind(v: FxStelle): void {
    this.wolke(v, 90, 0xd9a441, 0.28, 1.1, (i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.2, 1.6); d[2] = rnd(0.5, 1.1); d[3] = rnd(5, 9); },
      (k, _i, p, d) => { const a = d[0] + k * d[3], r = d[2] + k * 1.5; p[0] = Math.cos(a) * r; p[1] = 0.1 + d[1] * (0.3 + k * 0.9); p[2] = Math.sin(a) * r; }, false);
    this.wolke(v, 40, 0xffffff, 0.2, 0.9, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.5, 1.8); d[2] = rnd(0.3, 0.8); d[3] = rnd(-8, -5); },
      (k, _i, p, d) => { const a = d[0] + k * d[3], r = d[2] + k * 1.1; p[0] = Math.cos(a) * r; p[1] = d[1] * (0.4 + k * 0.6); p[2] = Math.sin(a) * r; });
    this.ring(v, 0xe8b64a, 0.4, 2.1, 0.8, 2.5, false); }

  private siegel(z: FxStelle): void {
    this.ring(z, 0x8a4dff, 0.3, 1.5, 1.6, 1.2, false); this.ring(z, 0x5b2bd6, 0.2, 1.1, 1.6, -2, false);
    // Runenstriche: kleine leuchtende Stäbe im Kreis, drehen sich mit
    const g = new THREE.Group(); g.position.set(z.x, this.y(z.x, z.z) + 0.08, z.z);
    for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.34), new THREE.MeshBasicMaterial({ color: 0x6b2fe0, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })); const a = (i / 8) * Math.PI * 2; s.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95); s.rotation.x = -Math.PI / 2; s.rotation.z = a; g.add(s); }
    this.szene.add(g); this.teile.push({ an: g, t: 0, dauer: 1.6, schritt: (k) => { g.rotation.y = k * 3; const s = 0.7 + 0.5 * Math.min(1, k * 3); g.scale.set(s, s, s); g.children.forEach((c) => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - k * k)); } });
    this.wolke(z, 60, 0x9a5cff, 0.2, 1.6, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.1, 0.95); d[2] = rnd(0.5, 1.6); d[3] = rnd(0, 0.5); },
      (k, _i, p, d) => { const a = d[0] + k * 2; p[0] = Math.cos(a) * d[1]; p[1] = 0.1 + ((k * d[2] * 2.4 + d[3]) % 2.2); p[2] = Math.sin(a) * d[1]; }, false); }

  private schuss(v: FxStelle, z: FxStelle): void {
    const y0 = this.y(v.x, v.z) + 1.3, y1 = this.y(z.x, z.z) + 1.0, dx = z.x - v.x, dz = z.z - v.z, dy = y1 - y0, l = Math.max(0.5, Math.hypot(dx, dy, dz));
    const streifen = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
    const g = new THREE.Group(); g.add(streifen); this.szene.add(g);
    this.teile.push({ an: g, t: 0, dauer: 0.35, schritt: (k) => { const kopf = Math.min(1, k * 2.4), schwanz = Math.max(0, k * 2.4 - 0.7), a = schwanz, b = kopf, len = Math.max(0.01, (b - a) * l);
      const mx = v.x + dx * (a + b) / 2, my = y0 + dy * (a + b) / 2, mz = v.z + dz * (a + b) / 2; g.position.set(mx, my, mz); streifen.scale.set(1, len, 1);
      streifen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); (streifen.material as THREE.MeshBasicMaterial).opacity = 1 - Math.max(0, k - 0.6) / 0.4; } });
    // Funken am Einschlag, beginnen verzögert (die Wolke ist von Anfang an da, die Punkte sitzen erst im Zentrum)
    this.wolke(z, 50, 0xfff2c0, 0.2, 0.9, (_i, d) => { const a = rnd(0, Math.PI * 2); d[0] = Math.cos(a) * rnd(1, 3.2); d[1] = rnd(0.8, 2.6); d[2] = Math.sin(a) * rnd(1, 3.2); d[3] = rnd(0.12, 0.2); },
      (k, _i, p, d) => { const s = Math.max(0, (k - d[3]) / (1 - d[3])); p[0] = d[0] * s * 0.6; p[1] = 1 + d[1] * s * 0.6 - s * s * 1.4; p[2] = d[2] * s * 0.6; });
    this.ring(z, 0xdfeaff, 0.2, 1.0, 0.5); }

  private ranken(z: FxStelle): void {
    this.wolke(z, 110, 0x2fae3c, 0.26, 2.4, (i, d) => { d[0] = (i % 5) * (Math.PI * 2 / 5) + rnd(-0.2, 0.2); d[1] = rnd(0, 1); d[2] = rnd(0.45, 0.8); d[3] = rnd(1.2, 2.2); },
      (k, _i, p, d) => { const wachs = Math.min(1, k * 2.2), welk = Math.max(0, (k - 0.75) / 0.25), h = d[1] * d[3] * wachs, a = d[0] + h * 2.4; const r = d[2] * (1 - welk * 0.6); p[0] = Math.cos(a) * r; p[1] = h * (1 - welk * 0.7); p[2] = Math.sin(a) * r; }, false);
    this.wolke(z, 30, 0x7ddc5a, 0.18, 2.4, (_i, d) => { d[0] = rnd(0, Math.PI * 2); d[1] = rnd(0.2, 1.4); d[2] = rnd(0.3, 0.9); d[3] = rnd(0, 1); },
      (k, _i, p, d) => { const a = d[0] + k * 2; p[0] = Math.cos(a) * d[2]; p[1] = d[1] + Math.sin(k * 9 + d[3] * 6) * 0.1; p[2] = Math.sin(a) * d[2]; }, false);
    this.ring(z, 0x2fae3c, 0.3, 1.1, 0.9, 0, false); }

  private bruch(z: FxStelle): void {
    this.wolke(z, 70, 0x7a6a55, 0.3, 1.6, (_i, d) => { const a = rnd(0, Math.PI * 2); d[0] = Math.cos(a) * rnd(0, 0.9); d[1] = rnd(0, 0.5); d[2] = Math.sin(a) * rnd(0, 0.9); d[3] = rnd(0.3, 0.8); },
      (k, _i, p, d) => { const t = Math.min(1, Math.max(0, (k - d[1] * 0.4) / 0.6)); p[0] = d[0]; p[1] = 2.4 - 2.3 * t * t - (t > 0.98 ? 0 : 0); p[2] = d[2]; if (p[1] < 0.05) p[1] = 0.05; }, false);
    this.wolke(z, 40, 0xff7a1a, 0.2, 1.6, (_i, d) => { const a = rnd(0, Math.PI * 2); d[0] = a; d[1] = rnd(0.2, 1.2); d[2] = rnd(0.8, 1.6); d[3] = rnd(0, 1); },
      (k, _i, p, d) => { const s = Math.max(0, (k - 0.35) / 0.65); p[0] = Math.cos(d[0]) * d[1] * s * 1.1; p[1] = 0.1 + s * d[2] * 0.9 - s * s * 0.9; p[2] = Math.sin(d[0]) * d[1] * s * 1.1; }, false);
    this.ring(z, 0xe0620a, 0.2, 1.6, 1.1, 0, false); } }

/** keine Zielstelle bekannt: ein paar Felder vor dem Helden (Blick unbekannt: nach +x) */
const vor = (v: FxStelle): FxStelle => ({ x: v.x + 1.6, z: v.z, h: v.h });
