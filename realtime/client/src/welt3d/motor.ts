/*
 * Mythara – der 3D-Motor der offenen Welt (aus dem Prototyp welt3d/main.ts, seit 22.11.2026 die Spielwelt).
 * Zeichnet Gelände, Wasser, Bäume, Kenney-Modelle, Gebäude (Dach weg beim Betreten, Türen öffnen sich), Feuer, Nebel und Licht
 * aus den gebackenen Weltdaten (echtzeit/welt3d/, werkzeug/welt/drei.mjs) – Chunk für Chunk um den Helden.
 * Laufen, Wege, Gespräche, Ausgänge und alles Spielerische macht das Spiel (welt3d/spielwelt.ts); es setzt held.x/held.z
 * und bekommt angeklickte Bodenpunkte (beimKlick). Die Kamera folgt dem Helden und lässt sich drehen und zoomen:
 * rechte oder mittlere Maustaste ziehen, Mausrad, zwei Finger (drehen, auseinander/zusammen).
 * Alle Koordinaten sind Weltfelder wie in der 2D-Welt und auf dem Server (x Osten, z = y der Welt nach Süden, Höhe nach oben).
 */
import { reiheDrehung } from "./reihe";
import { daecherAus } from "../skills";
import { FilmKamera, filmAnbinden } from "./film"; /* #212 */
import { karteDeckt } from "../uebersicht";
import GELAENDE from "../../../welt/bibliothek/gelaende.json";
import * as THREE from "three";
import { karteVerbergen } from "./karteverbergen";
import { bauen, gebaeudeDrehen, type Bauplan, type Gebaeude } from "./bauten";
import { drehe } from "../../../shared/welt/bau";
import { modell, modellFern, istBaum, istReihe, setzeKenney, STEGE, type Typ, type KenneyModell } from "./natur";
import { glbSetzen, glbStatt, weltglbSchritt, vorwaermenMit } from "./weltglb";
import { FLECK_STATT_SCHATTEN } from "./fleck";
import { zufall, MATERIALIEN } from "./teile";
import { Npc3D, Wanderer, NPC3D, WANDERER, ReisenderFigur, TierFigur, npcNahLaden, npcGpuSchritt, npcZeichner } from "./npc3d";
import { TIERPLAETZE } from "../../../shared/tiere";
import { datenFetch } from "../daten"; /* Weltdaten von R2 mit Rückfall (Leitstelle 05.12.) */
import { dekoVorladen, dekoStatt, dekoVorlage, dekoMaterial, dekoMass } from "./deko3d";
import { huellenVorladen, huelleFuer, huelleKommt, huelleDa, objektVorlage, objektKommt, stilWarten, type ObjektVorlage } from "./stilhaus";
import { REISENDE } from "../../../shared/reisende";

type Gebiet = { id: string; name: string; untertitel: string; ebene: string; biom: string; x: number; y: number; b: number; h: number };
type Index = { stand: string; chunkFelder: number; start: [number, number]; gebiete: Gebiet[]; arten: Record<string, { id: string; farbe: string; wasser: boolean; begehbar: boolean }>;
  typen: Typ[]; bauplaene: Record<string, Bauplan>; chunks: string[] };
type ChunkDaten = { cx: number; cy: number; region: string; ebene: string; /** oberwelt, untergrund, innen – #164: draussen (eigenes Gebiet unter freiem Himmel, Horst) */ art?: string; boden: string[]; geh: string[]; hoehe: number[]; dinge: [number, number, number, number, number, string?, number?][]; /* …, Ausbau-Marke, Drehung in Grad (#148) */
  figuren: { figur: string; x: number; y: number }[]; interaktionen: unknown[] };
type Stueck = { d: ChunkDaten; obj: THREE.Object3D[]; bauten: Gebaeude[]; boden: THREE.Mesh | null; gebaut: boolean; /** Bauschritt im Spiel (1 Gelände, 2 Dinge, 3 Figuren) */ stufe?: number; feuer: THREE.Vector3[]; /** 3D-Dorfbewohner (stehend und umherlaufend) */ npcs?: Npc3D[]; wanderer?: Wanderer[]; /** begehbare Wasserbauten (Brücke, Wehr): [x0, z0, x1, z1, Höhe] */ stege: number[][];
  /** #103: Gebäude, die noch gebaut werden (eins je Bild); Bäume nah (volle Form) und fern (einfache Form) */ plaene?: [number, number, number, number][]; lod?: { nah: THREE.Object3D[]; fern: THREE.Object3D[] } };

const $ = (s: string) => document.querySelector(s) as HTMLElement;
const HANDY = matchMedia("(pointer: coarse)").matches, C = 32, BILD = "../", RADIUS = HANDY ? 2 : 3;
/** Ladezeit 01.12.: so viele Chunks werden höchstens zugleich geholt */
const HOLEN_ZUGLEICH = 6;
/** #103 Grafikstufe: „flüssig“ (Pixelverhältnis 1, ferne Bäume einfach – Standard auf dem Handy) oder „scharf“ (bis 1,5 auf dem Handy, 2 am Rechner, Bäume voll).
 *  Einstellung: localStorage „ez_grafik“ (setzt die Oberfläche über motor.grafikSetzen), Test: ?grafik=scharf */
export type Grafik = "fluessig" | "scharf";
export const GRAFIK_SCHLUESSEL = "ez_grafik";
export function grafikStufe(): Grafik { if (HANDY) { try { if (localStorage.getItem(GRAFIK_SCHLUESSEL) === "scharf") localStorage.setItem(GRAFIK_SCHLUESSEL, "fluessig"); } catch { /* privat */ } return "fluessig"; } /* #224: auf Mobilgeräten nur „flüssig“ – gespeichertes „scharf“ wird umgestellt */
  const q = new URLSearchParams(location.search).get("grafik"); if (q === "fluessig" || q === "scharf") return q;
  try { const g = localStorage.getItem(GRAFIK_SCHLUESSEL); if (g === "fluessig" || g === "scharf") return g; } catch { /* privat */ } return "scharf"; }
/** #224: Mobilgerät (grober Zeiger: Handy, Tablet, App) – dort ist die Grafik immer „flüssig“ */
export const GRAFIK_NUR_FLUESSIG = HANDY;
/** Bäume in einfacher Form ab so vielen Feldern (Mitte eines Chunk-Viertels) – „scharf“: nie */
const lodAbstand = (g: Grafik): number => (g === "fluessig" ? (HANDY ? 30 : 44) : 99);
/** Bis zu so vielen Feldern stehen 3D-Figuren (Bewohner, Questfiguren, Händler) – sonst nicht gezeichnet */
let FIGUR_WEIT = grafikStufe() === "fluessig" && HANDY ? 28 : 40;
export const figurWeit = (): number => FIGUR_WEIT;
export const pixelVerhaeltnis = (g: Grafik): number => Math.min(devicePixelRatio || 1, g === "fluessig" ? 1 : HANDY ? 1.5 : 2);
const P = new URLSearchParams(location.search);

/* Farben des Geländes (etwas kräftiger als die Legende, weil Licht und Schatten sie abdunkeln) */
const FARBE: Record<string, string> = { ".": "#4e7230", ",": "#567a33", v: "#566f34", f: "#3f4f28", m: "#5a4a32", t: "#4a3a2a", s: "#c2ad78", a: "#7f5e36", e: "#8f6b44", k: "#a1978a",
  p: "#968c7e", d: "#7a5638", h: "#5c544a", "~": "#3c7d9a", w: "#3f8296", o: "#2a3a30", F: "#6a655c", " ": "#4a5e2d" };
const AUFLAGE = new Set(["k", "p", "e", "a", "d"]);   /* Wege, Pflaster, Äcker: scharf je Feld abgesetzt */

/** Pinselstruktur für den Boden: weiche, helle und dunkle Tupfer und Striche (grau, kachelbar) – wird mit den Bodenfarben multipliziert */
function pinsel() { const n = 256, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d")!; g.fillStyle = "rgb(228,228,228)"; g.fillRect(0, 0, n, n);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) { const x = r() * n, y = r() * n, l = 6 + r() * 16, a = r() * Math.PI, v = Math.round(190 + r() * 65);
    g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = 2 + r() * 4; g.lineCap = "round";
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

const BODEN = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.1, 1.1, 1.1) });
/* Wasser: matt, mit gemalten Wellen in zwei Schichten, die gegeneinander ziehen; die Oberfläche wogt leicht, am Ufer heller Schaum,
   auf den Wellenkämmen kleine Lichtfunken. Eckpunktfarben tragen den Schaum (hell am Ufer, dunkler in der Mitte). */
const ZEIT = { value: 0 };
const WELLEN = (() => { const n = 256, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d")!; g.fillStyle = "rgb(150,150,150)"; g.fillRect(0, 0, n, n);
  let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { const x = r() * n, y = r() * n, l = 10 + r() * 26, v = r() < 0.55 ? 205 + r() * 50 : 90 + r() * 40, b = 1.5 + r() * 3;
    g.strokeStyle = `rgba(${v},${v},${v},0.7)`; g.lineWidth = b; g.lineCap = "round";
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 5 - r() * 4, x + dx + l, y + dy); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
function wasserMaterial(farbe: number, deck: number, tempo: number) {
  const m = new THREE.MeshLambertMaterial({ color: farbe, vertexColors: true, transparent: true, opacity: deck, map: WELLEN });
  m.onBeforeCompile = (sh) => { sh.uniforms.zeit = ZEIT;
    sh.vertexShader = "uniform float zeit;\nvarying vec2 vW;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vW = position.xz; transformed.y += (sin(position.x * 0.9 + zeit * 1.4) + cos(position.z * 1.2 + zeit * 1.1)) * 0.03 * ${tempo.toFixed(2)};`);
    sh.fragmentShader = "uniform float zeit;\nvarying vec2 vW;\n" + sh.fragmentShader.replace("#include <map_fragment>", `
      float zt = zeit * ${tempo.toFixed(2)};
      float w1 = texture2D(map, vW / 5.0 + vec2(zt * 0.035, zt * 0.012)).r, w2 = texture2D(map, vW / 8.0 + vec2(-zt * 0.02, zt * 0.03)).r, w = (w1 + w2) * 0.5;
      diffuseColor.rgb *= 0.62 + 0.75 * w;`).replace("#include <opaque_fragment>", `outgoingLight += vec3(smoothstep(0.74, 0.86, w) * 0.22);
      #include <opaque_fragment>`); };
  return m; }
const WASSER = wasserMaterial(0x2c6680, 0.9, 1), MOORWASSER = wasserMaterial(0x26342c, 0.94, 0.35);
FARBE.i = FARBE.i || "#c7e5f6"; FARBE.I = FARBE.I || "#8cbbe0"; FARBE.wolke = "#e4ecf3"; /* #164: Eisboden der Frostwitwe, Wolken um den Horst */
for (const A of (GELAENDE as { arten: { zeichen: string; farbe?: string }[] }).arten) if (A.farbe && !FARBE[A.zeichen]) FARBE[A.zeichen] = A.farbe; /* #164: neue Geländearten der Welt ohne Code-Änderung (eigene Farben oben gehen vor) */
const FARBEN = new Map<string, THREE.Color>(Object.entries(FARBE).map(([k, v]) => [k, new THREE.Color(v)]));
const farbe = (z: string) => FARBEN.get(z) || FARBEN.get(".")!;

/** Höchstens so viel Spielzeit je Bild (s). Nur für Tests auf langsamen Rechnern ohne Grafikkarte: ?zeitraffer=1 erlaubt bis 0,3 s je Bild */
const DT_MAX = new URLSearchParams(location.search).get("zeitraffer") === "1" ? 0.3 : 0.1;
export class Welt3D {
  /** Mühlenflügel je Spieler (Quest-Schalter): darf sich das Drehteil an dieser Weltstelle drehen? Ohne Prüfer drehen alle */
  drehtHier: ((x: number, z: number) => boolean) | null = null;
  ix!: Index; szene = new THREE.Scene(); kamera = new THREE.PerspectiveCamera(42, 1, 0.5, 600); r!: THREE.WebGLRenderer;
  licht = new THREE.DirectionalLight(0xffdcae, 2.9); himmelLicht = new THREE.HemisphereLight(0xc6dcff, 0x5a4a30, 1.1); fackel = new THREE.PointLight(0xffb060, 0, 16, 1.4);
  st = new Map<string, Stueck>(); laedt = new Set<string>(); warte: string[] = []; vorhanden = new Set<string>(); naechsterBlick = 0; private naechsterAnlegen = 0;
  held = { x: 0, z: 0, blick: 1, lauf: 0 }; /** Reisende (Südstraße #126, Erzweg Phase 11) – je Reise angelegt, sobald der Held in die Nähe ihres Weges kommt */ reisende: ReisenderFigur[] | null = null; private reiseDa = new Set<string>(); /** Tiere zur Stimmung (Phase 11), je Platz angelegt */ tiere: TierFigur[] = []; private tierDa = new Set<string>(); pfad: { x: number; z: number }[] = []; tasten: Record<string, boolean> = {};
  /** kurzes Kamerawackeln: stärke (Weltfelder, ~0,1–0,8), dauer in Sekunden; klingt linear ab */
  private wackelBis = 0; private wackelDauer = 1; private wackelStaerke = 0; schuettle(staerke: number, dauer: number): void { this.wackelBis = performance.now() + dauer * 1000; this.wackelDauer = dauer * 1000; this.wackelStaerke = staerke; }
  gieren = 0.6; neigen = 0.95; abstand = 26; ziel = new THREE.Vector3(); uhr = new THREE.Clock();
  /** #212 Filmmodus (film.ts, nur Admins): eigene Kamera, Zeitlupe nur in der Darstellung (der Server rechnet unverändert) */ film: FilmKamera | null = null; zeitMal = 1;
  ebene = ""; art = "oberwelt";
  feuerLichter: THREE.PointLight[] = [];
  bilder = new THREE.TextureLoader(); bildMat = new Map<string, THREE.SpriteMaterial>(); bildTex = new Map<string, THREE.Texture>();

  /** Hook je Bild (vor dem Zeichnen) und für angeklickte Bodenpunkte (Weltfelder) */
  beimBild: ((dt: number) => void) | null = null; /** #186: nach dem Nebel des Bildes (Wetter darf ihn verändern) */ nachNebel: ((dt: number, fog: THREE.Fog | null) => void) | null = null; beimKlick: ((x: number, z: number) => void) | null = null;
  async start(behaelter: HTMLElement, sx: number, sz: number, laden: (text: string) => void = () => {}) {
    this.r = new THREE.WebGLRenderer({ antialias: !HANDY, powerPreference: "high-performance" });
    this.r.setPixelRatio(P.get("aufloesung") ? Math.max(0.25, Math.min(2, Number(P.get("aufloesung")) || 1)) : pixelVerhaeltnis(grafikStufe())); /* #103: Handy „flüssig“ = 1 (Messung #91: +60 % Bilder/s) */ /* ?aufloesung=0.5: nur für Tests auf langsamen Rechnern */ this.r.shadowMap.enabled = !HANDY && P.get("schatten") !== "0"; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12;   /* filmisch und warm wie die Heldenbilder */
    vorwaermenMit(this.r, this.kamera, this.szene); /* Weltobjekte (glb): Shader vor dem ersten Auftauchen übersetzen */
    npcZeichner(this.r, this.kamera, this.szene);     behaelter.appendChild(this.r.domElement); behaelter.appendChild(this.schilder); this.groesse(); addEventListener("resize", () => this.groesse());
    this.szene.fog = new THREE.Fog(0xb9cfe0, 60, 150); this.szene.add(this.himmelLicht, this.licht, this.licht.target, this.fackel);
    /* feste Zahl Feuerlichter (keine Neuübersetzung der Shader): sie wandern zu den nächsten Feuern */
    for (let i = 0; i < (HANDY ? 3 : 6); i++) { const l = new THREE.PointLight(0xff9a40, 0, 13, 1.6); this.feuerLichter.push(l); this.szene.add(l); }
    const s = this.licht.shadow, sw = HANDY ? 26 : 38; s.mapSize.set(HANDY ? 1024 : 2048, HANDY ? 1024 : 2048); s.camera.left = s.camera.bottom = -sw; s.camera.right = s.camera.top = sw; /* Handy: kleinere Schattenkarte über einen engeren Bereich */ s.camera.near = 1; s.camera.far = 160; s.bias = -0.0006; s.normalBias = 0.04; this.licht.castShadow = true;
    BODEN.map = pinsel();
    laden("Lade Weltdaten …");
    this.ix = await (await datenFetch("welt3d/index.json?t=" + Math.floor(Date.now() / 60000))).json(); this.vorhanden = new Set(this.ix.chunks);
    try { setzeKenney(await (await datenFetch("welt3d/modelle.json?v=" + this.ix.stand)).json() as Record<string, KenneyModell>); } catch { /* ohne Kenney-Modelle: Bilder */ }
    await Promise.all([dekoVorladen(this.ix.typen), huellenVorladen()]); /* Bewuchs als instanzierte 3D-Modelle (deko3d.ts, Eilauftrag 05.12.): wenige kleine Dateien, höchstens 4 s */
    this.held.x = sx; this.held.z = sz;
    /* Ladezeit 01.12.: zuerst nur die 3×3 Chunks um den Helden holen und bauen; der Rest (bis RADIUS + 1) kommt danach im Hintergrund
       und wird im Spiel gebaut (bauSchritt, der nächste zuerst) – vorher wartete der Start auf alle 81 (Handy 49) */
    laden("Baue die Welt …"); this.nachladen(1); await this.alleGeladen();
    for (const k of [...this.warte]) if (this.imRadius(k, 1)) { this.warte.splice(this.warte.indexOf(k), 1); this.bauen(k); }
    /* Modelle des neuen Stils kommen erst mit dem Bau (stilhaus.ts): noch hinter dem Ladebild darauf warten und die betroffenen Chunks neu bauen (höchstens 4 s) */
    if (await stilWarten().then(() => true)) { await new Promise((r) => setTimeout(r, 0)); await this.alleGeladen(); for (const k of [...this.warte]) if (this.imRadius(k, 1)) { this.warte.splice(this.warte.indexOf(k), 1); this.bauen(k); } }
    this.nachladen();
    this.eingaben();
    /* Ein Fehler in einem Bild darf die Schleife nicht anhalten (three.js plant das nächste Bild erst nach dem Aufruf – sonst stünde das Spiel still) */
    let gemeldet = false, letztesBild = performance.now(), weg = 0;
    const schleife = () => { letztesBild = performance.now(); try { this.bild(); } catch (e) { if (!gemeldet) { gemeldet = true; console.error("Bild:", e); } } };
    this.r.setAnimationLoop(schleife);
    /* iPhone: wer die App kurz verlässt, verliert oft den Grafikspeicher (WebGL-Kontext). Dann beim Zurückkommen neu laden – sonst bleibt das Bild eingefroren */
    let verloren = false; const leinwand = this.r.domElement;
    leinwand.addEventListener("webglcontextlost", (e) => { e.preventDefault(); verloren = true; console.warn("WebGL-Kontext verloren"); });
    /* In der iOS-App (WKWebView) bleibt das Bild nach dem Zurückkommen manchmal stehen, ohne dass der Kontext als verloren gemeldet wird:
       Schleife neu anstoßen und die Zeichenfläche neu anlegen (setSize); laufen danach trotzdem keine Bilder, neu laden (Stand liegt auf dem Server). */
    const zurueck = () => { if (document.visibilityState !== "visible") return; this.uhr.getDelta(); /* keine lange Pause nachrechnen */
      const gl = this.r.getContext(); if (verloren || (gl && gl.isContextLost())) { verloren = false; location.reload(); return; }
      const lange = weg && Date.now() - weg > 1500; /* Date.now: performance.now kann im Hintergrund stehen bleiben */ weg = 0; if (!lange) return;
      this.r.setAnimationLoop(null); this.r.setAnimationLoop(schleife); this.groesse();
      const seit = performance.now(); setTimeout(() => { if (document.visibilityState === "visible" && letztesBild < seit + 200) { console.warn("Bild steht nach dem Zurückkommen – neu laden"); location.reload(); } }, 2500); };
    document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") { if (!weg) weg = Date.now(); } else zurueck(); });
    addEventListener("pagehide", () => { if (!weg) weg = Date.now(); });
    addEventListener("pageshow", (e) => { if ((e as PageTransitionEvent).persisted) zurueck(); });
  }
  groesse() { const el = this.r.domElement.parentElement, w = (el && el.clientWidth) || innerWidth, h = (el && el.clientHeight) || innerHeight; /* Größe des Behälters (fest über den ganzen Bildschirm), nicht innerHeight: iOS meldet das beim Drehen verspätet */ this.r.setSize(w, h); this.kamera.aspect = w / h; this.kamera.updateProjectionMatrix(); }
  /** Ladezeit 01.12.: sind alle Chunks bis r (Standard: der ganze Bauradius) um den Helden geholt und fertig gebaut? Vor „Welt bereit“ – sonst ploppte etwas auf und das Bauen kostete im Spiel Bilder */
  /** true, solange der Ladeschirm über der Welt liegt (die Spielwelt setzt es bei „Welt bereit“ zurück) */
  ladeschirm = true;
  /** Mittelpunkt für das Laden der Chunks: der Held – im Filmmodus mit freier Kamera oder Fahrt das Kameraziel (#212) */
  mitte(): { x: number; z: number } { return this.film && this.film.fuehrt() ? { x: this.ziel.x, z: this.ziel.z } : this.held; }
  nahGebaut(r = RADIUS): boolean { const hx = Math.floor(this.mitte().x / C), hz = Math.floor(this.mitte().z / C);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const k = hx + dx + "_" + (hz + dz); if (!this.vorhanden.has(k)) continue; const s = this.st.get(k); if (!s || !s.gebaut || this.warte.includes(k)) return false; } return true; }
  async alleGeladen() { for (let i = 0; i < 300 && this.laedt.size; i++) await new Promise((r) => setTimeout(r, 30)); }

  /* ───────── Chunks laden, bauen, freigeben ───────── */
  /** Chunks bis ring um den Helden holen – die nächsten zuerst, höchstens HOLEN_ZUGLEICH Anfragen zugleich (Ladezeit 01.12.: kein Stau vor Modellen und Verbindung) */
  nachladen(ring = RADIUS + 1) { const hx = Math.floor(this.mitte().x / C), hz = Math.floor(this.mitte().z / C);
    /* Daten einen Ring weiter holen als gebaut wird (RADIUS + 1): beim Überqueren einer Chunk-Grenze liegen sie schon bereit */
    const fehlt: [number, string][] = [];
    for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) { const k = hx + dx + "_" + (hz + dz); if (this.vorhanden.has(k) && !this.st.has(k) && !this.laedt.has(k)) fehlt.push([Math.max(Math.abs(dx), Math.abs(dz)) * 10 + Math.hypot(dx, dz), k]); }
    fehlt.sort((a, b) => a[0] - b[0]); for (const [, k] of fehlt) { if (this.laedt.size >= HOLEN_ZUGLEICH) break; this.laedt.add(k); void this.holen(k, ring); }
    for (const [k, s] of this.st) if (Math.max(Math.abs(s.d.cx - hx), Math.abs(s.d.cy - hz)) > RADIUS + 2) this.freigeben(k); }
  /** Liegt der Chunk im Bau-Radius um den Helden? */
  private imRadius(k: string, r = RADIUS): boolean { const s = this.st.get(k); return !!s && Math.max(Math.abs(s.d.cx - Math.floor(this.mitte().x / C)), Math.abs(s.d.cy - Math.floor(this.mitte().z / C))) <= r; }
  /** Im Spiel: je Bild höchstens ein Bauschritt (Gelände, dann Dinge, dann Figuren – auf drei Bilder verteilt), der nächste Chunk zuerst */
  private bauSchritt(): void { const hx = this.mitte().x / C - 0.5, hz = this.mitte().z / C - 0.5; let best = -1, bd = Infinity;
    for (let i = 0; i < this.warte.length; i++) { const s = this.st.get(this.warte[i]); if (!s) continue; const d = Math.max(Math.abs(s.d.cx - hx), Math.abs(s.d.cy - hz)); if (d <= RADIUS + 0.5 && d < bd) { bd = d; best = i; } }
    if (best < 0) return; const k = this.warte[best], s = this.st.get(k)!; s.stufe = (s.stufe || 0) + 1;
    if (s.stufe === 1) { s.gebaut = true; this.gelaende(s); } else if (s.stufe === 2) { s.plaene = []; this.dinge(s); this.lodSetzen(s); }
    else if (s.plaene && s.plaene.length) { const [t, x, y, dr] = s.plaene.shift()!; this.planBauen(s, this.ix.typen[t], x, y, dr); s.stufe--; } /* #103: ein Gebäude je Bild */
    else { s.plaene = undefined; this.figuren(s); this.warte.splice(best, 1); } }
  /* ───────── #103: Detailstufen der Bäume, Grafikstufe ───────── */
  /** Ab diesem Abstand zum Helden (Felder, Mitte eines Chunk-Viertels) stehen Bäume in einfacher Form – 99: nie */
  lodAb = lodAbstand(grafikStufe());
  private lodBei = { x: 1e9, z: 1e9 };
  private lodSetzen(s: Stueck): void { if (!s.lod) return; s.lod.nah.forEach((o, i) => { const fern = Math.hypot(o.userData.lodX - this.held.x, o.userData.lodZ - this.held.z) >= this.lodAb * (o.userData.lodMal || 1); /* Bewuchs (deko3d): eigener Faktor, fern = nichts */ o.visible = !fern; s.lod!.fern[i].visible = fern; }); }
  /** Der Held ist ein Stück gegangen: Detailstufen neu */
  private lodPruefen(): void { if (Math.hypot(this.held.x - this.lodBei.x, this.held.z - this.lodBei.z) < 3) return; this.lodBei = { x: this.held.x, z: this.held.z }; for (const s of this.st.values()) this.lodSetzen(s); }
  /** Grafikstufe ändern (Einstellung der Oberfläche): Pixelverhältnis und Detailstufen sofort */
  grafikSetzen(g: Grafik): void { if (HANDY) g = "fluessig"; /* #224 */ try { localStorage.setItem(GRAFIK_SCHLUESSEL, g); } catch { /* privat */ } this.r.setPixelRatio(pixelVerhaeltnis(g) * (HANDY ? this.skala : 1)); this.groesse();
    this.lodAb = lodAbstand(g); FIGUR_WEIT = g === "fluessig" && HANDY ? 28 : 40; for (const s of this.st.values()) this.lodSetzen(s); }
  async holen(k: string, ring = RADIUS + 1) { let ok = false; try { const d = (await (await datenFetch("welt3d/" + k + ".json?v=" + this.ix.stand)).json()) as ChunkDaten; this.st.set(k, { d, obj: [], bauten: [], boden: null, gebaut: false, feuer: [], stege: [] }); this.warte.push(k); ok = true; } catch { /* später erneut */ } finally { this.laedt.delete(k); }
    if (ok) this.nachladen(ring); /* gleich die nächste Anfrage (sonst erst beim nächsten Blick in 300 ms) */ }
  freigeben(k: string) { const s = this.st.get(k); if (!s) return; this.st.delete(k); const i = this.warte.indexOf(k); if (i >= 0) this.warte.splice(i, 1);
    for (const o of s.obj) { this.szene.remove(o); o.traverse((q) => { const im = q as THREE.InstancedMesh, m = q as THREE.Mesh; if (im.isInstancedMesh) im.dispose(); else if (m.isMesh && m.geometry && !m.geometry.userData.geteilt) m.geometry.dispose(); }); } }
  bauen(k: string) { const s = this.st.get(k); if (!s || s.gebaut) return; s.gebaut = true; this.gelaende(s); this.dinge(s); this.lodSetzen(s); this.figuren(s); }
  /** Stadtstufen (shared/stadtstufen.ts, #102): ist ein Ding mit dieser Marke für den Spieler da? (setzt die Spielwelt) */
  ausbauDa: (marke: string) => boolean = () => true;
  /** Die Stufe hat sich geändert: Chunks mit Stufen-Dingen neu bauen (freigeben – nachladen holt sie wieder) */
  ausbauNeu(): void { for (const [k, s] of [...this.st]) if (s.d.dinge.some((d) => d[5])) this.freigeben(k); this.nachladen(); }

  /* ───────── Abfragen in Weltfeldern ───────── */
  /** Höhe eines Eckpunkts (ganze Weltfelder); fehlt der Chunk, hilft der Rand eines Nachbarn */
  eck(wx: number, wy: number) { const cx = Math.floor(wx / C), cy = Math.floor(wy / C);
    for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const s = this.st.get(cx + dx + "_" + (cy + dy)); if (!s) continue; const lx = wx - (cx + dx) * C, ly = wy - (cy + dy) * C; if (lx > C + 1 || ly > C + 1) continue; return s.d.hoehe[(ly + 1) * (C + 3) + lx + 1] / 100; }
    return 0; }
  /** Bodenhöhe (Weltfelder) – auf einer Brücke die Höhe des Decks */
  hoehe(x: number, z: number) { return this.stehHoehe(x, z); }
  /** Wasserspiegel an dieser Stelle (wie die Wasserflächen: höchster Boden ringsum + 0,06) – für die Schiffe am Steg */
  wasserHoehe(x: number, z: number) { let m = -9; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m = Math.max(m, this.gelaendeHoehe(Math.floor(x) + dx, Math.floor(z) + dy)); return m + 0.06; }
  gelaendeHoehe(x: number, z: number) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
    const a = this.eck(xi, zi), b = this.eck(xi + 1, zi), c = this.eck(xi, zi + 1), e = this.eck(xi + 1, zi + 1);
    return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : e + (c - e) * (1 - fx) + (b - e) * (1 - fz); }
  gehbar(gx: number, gz: number) { const s = this.st.get(Math.floor(gx / C) + "_" + Math.floor(gz / C)); if (!s) return false; return s.d.geh[gz - s.d.cy * C]?.[gx - s.d.cx * C] === "."; }
  /** Höhe, auf der eine Figur steht: Gelände oder Brücke/Wehr darüber */
  stehHoehe(x: number, z: number) { let y = this.gelaendeHoehe(x, z); const s = this.chunkBei(x, z); if (s) for (const [a, b, c, d, h] of s.stege) if (x > a && x < c && z > b && z < d) y = Math.max(y, h); return y; }
  chunkBei(x: number, z: number) { return this.st.get(Math.floor(x / C) + "_" + Math.floor(z / C)); }

  /* ───────── Gelände eines Chunks ───────── */
  gelaende(s: Stueck) {
    const d = s.d, W = C + 3, x0 = d.cx * C, y0 = d.cy * C, unten = d.ebene !== "oberwelt" && d.art !== "draussen", wolken = d.art === "draussen";
    const z = (tx: number, ty: number) => d.boden[ty + 1]?.[tx + 1] ?? " ", h = (lx: number, ly: number) => d.hoehe[(ly + 1) * W + lx + 1] / 100;
    const unter = (q: string) => (AUFLAGE.has(q) ? "." : wolken && (q === "X" || q === " ") ? "wolke" : q); /* #164: um den Horst Wolken statt Schwarz */
    const U: number[][] = []; for (let ly = 0; ly <= C; ly++) for (let lx = 0; lx <= C; lx++) { let r = 0, g = 0, b = 0;
      for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const f = farbe(unter(z(lx + dx, ly + dy))); r += f.r; g += f.g; b += f.b; }
      const j = 1 + (zufall((lx + x0) * 0.7, (ly + y0) * 1.3) - 0.5) * 0.14 + (zufall(Math.floor((lx + x0) / 3), Math.floor((ly + y0) / 3)) - 0.5) * 0.1 + (zufall(Math.floor((lx + x0) / 9), Math.floor((ly + y0) / 9)) - 0.5) * 0.12;
      const hell = unten ? Math.max(0.45, 1 - h(lx, ly) * 0.12) : 1; U[ly * (C + 1) + lx] = [(r / 4) * j * hell, (g / 4) * j * hell, (b / 4) * j * hell]; }
    /* Wasserspiegel je Eckpunkt (gemeinsam für benachbarte Kacheln, also ohne Stufen): knapp über dem höchsten Punkt ringsum */
    const wl = (cx: number, cy: number) => { let m = -9; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m = Math.max(m, h(Math.max(-1, Math.min(C + 1, cx + dx)), Math.max(-1, Math.min(C + 1, cy + dy)))); return m + 0.06; };
    const pos: number[] = [], col: number[] = [], uv: number[] = [], nor: number[] = [], wpos: number[] = [], mpos: number[] = [], wcol: number[] = [], mcol: number[] = [];
    for (let ty = 0; ty < C; ty++) for (let tx = 0; tx < C; tx++) {
      const q = z(tx, ty), scharf = AUFLAGE.has(q), fz = farbe(q), jit = 1 + (zufall((tx + x0) * 1.7, (ty + y0) * 0.9) - 0.5) * 0.12;
      const ecken = [[tx, ty], [tx + 1, ty], [tx + 1, ty + 1], [tx, ty + 1]];
      const v = ecken.map(([lx, ly]) => ({ lx, ly, p: [lx + x0, h(lx, ly), ly + y0], c: scharf ? [fz.r * jit, fz.g * jit, fz.b * jit] : U[ly * (C + 1) + lx] }));
      const tri = (tx + ty) % 2 ? [[0, 3, 1], [1, 3, 2]] : [[0, 3, 2], [0, 2, 1]];
      for (const t of tri) for (const i of t) { const e = v[i]; pos.push(...e.p); col.push(...e.c); uv.push(e.p[0] / 7, e.p[2] / 7);
        const n = new THREE.Vector3(h(e.lx - 1, e.ly) - h(e.lx + 1, e.ly), 2, h(e.lx, e.ly - 1) - h(e.lx, e.ly + 1)).normalize(); nor.push(n.x, n.y, n.z); }
      if (this.ix.arten[q]?.wasser) { const X = tx + x0, Y = ty + y0; const moor = q === "o", nass = (a: number, b: number) => Boolean(this.ix.arten[z(a, b)]?.wasser);
        /* Schaum: Ecke liegt am Ufer, wenn eines der vier anliegenden Felder kein Wasser ist */
        const schaum = (cx: number, cy: number) => (nass(cx - 1, cy - 1) && nass(cx, cy - 1) && nass(cx - 1, cy) && nass(cx, cy) ? (moor ? 0.9 : 0.86) : moor ? 1.15 : 1.32);
        for (const [ax, ay] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { (moor ? mpos : wpos).push(X + ax, wl(tx + ax, ty + ay), Y + ay); const f = schaum(tx + ax, ty + ay); (moor ? mcol : wcol).push(f, f, f); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, BODEN); m.receiveShadow = true; this.szene.add(m); s.obj.push(m); s.boden = m;
    for (const [p, c, mat] of [[wpos, wcol, WASSER], [mpos, mcol, MOORWASSER]] as const) if (p.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); wg.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); wg.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2)); wg.computeVertexNormals(); const wm = new THREE.Mesh(wg, mat); wm.receiveShadow = true; this.szene.add(wm); s.obj.push(wm); }
  }

  /* ───────── Bäume, Kleinteile, Gebäude eines Chunks ───────── */
  /** Ein Gebäude nach seinem Bauplan (Teil eines Chunks) */
  private planBauen(s: Stueck, typ: Typ, x: number, y: number, dreh = 0): void {
    const b = bauen(this.ix.bauplaene[typ.id], x, this.gelaendeHoehe(x, y - 0.5), y, huelleFuer(typ.id, x, y)); /* Design-Overhaul: Hülle aus der eigenen Gebäudepipeline (stilhaus.ts) */ gebaeudeDrehen(b, x, y, dreh); /* #148 */ b.gruppe.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.receiveShadow = true; /* Schatten werfen nur die großen Teile (Wände, Dächer, Türme) – nicht Fenster, Möbel und Kleinkram */
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const g = m.geometry.boundingBox!, w = m.getWorldScale(new THREE.Vector3()); m.castShadow = Math.max((g.max.x - g.min.x) * w.x, (g.max.y - g.min.y) * w.y, (g.max.z - g.min.z) * w.z) >= 1.2; }); this.szene.add(b.gruppe); s.obj.push(b.gruppe); s.bauten.push(b); 
    const kommt = huelleKommt(typ.id, x, y); /* Pilot Grenzland: Hülle kam erst nach dem Bauen – dann dieses Haus einmal neu bauen (nur solange sein Chunk noch steht) */
    if (kommt) void kommt.then(() => { if (!huelleDa(typ.id, x, y) || ![...this.st.values()].includes(s) || !s.bauten.includes(b)) return; /* Laden fehlgeschlagen: bleibt wie gebaut */
      this.szene.remove(b.gruppe); s.obj = s.obj.filter((o) => o !== b.gruppe); s.bauten = s.bauten.filter((q) => q !== b);
      b.gruppe.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && m.geometry && !m.geometry.userData.geteilt) m.geometry.dispose(); });
      this.planBauen(s, typ, x, y, dreh); }); }
  dinge(s: Stueck) {
    const typen = this.ix.typen, gruppen = new Map<number, { m: THREE.Matrix4[]; f: THREE.Color[] }>(), deko = new Map<number, { m: THREE.Matrix4[]; f: THREE.Color[] }>(), ersatz = new Map<string, { m: THREE.Matrix4[]; f: THREE.Color[]; v: ObjektVorlage; q: number }>(), vorlageNr = new Map<ObjektVorlage, number>(), spaet = new Set<Promise<void>>(), reihenJe = new Map<number, typeof D>(), D = s.d.dinge.filter((d) => !d[5] || this.ausbauDa(d[5])) /* Stadtstufen je Spieler */, reihen = D.filter(([t]) => istReihe(typen[t]));
    for (const [t, x, y, sk0, , , dr0] of D) { const typ = typen[t], gy = this.gelaendeHoehe(x, y), dr = dr0 || 0; /* #148: Drehung in Grad */
      if (typ.plan && this.ix.bauplaene[typ.id]) { if (s.plaene) s.plaene.push([t, x, y, dr]); else this.planBauen(s, typ, x, y, dr); continue; } /* #103: im Spiel ein Gebäude je Bild (bauSchritt) */
      const st = STEGE[typ.id] || typ.lauf; if (st) { const a = drehe(st[0], st[1], dr), b = drehe(st[2], st[3], dr); s.stege.push([x + Math.min(a[0], b[0]), y + Math.min(a[1], b[1]), x + Math.max(a[0], b[0]), y + Math.max(a[1], b[1]), gy + st[4]]); } /* #238: vor dem Modell-Zweig (der springt mit continue weiter – Brücken mit Modell hatten keinen Steg); #148: Steg mitgedreht */
      const ov = objektVorlage(typ.id, x, y); /* Design-Overhaul: Modell aus den eigenen Pipelines (stilhaus.ts) */
      if (ov) { const q = (x - s.d.cx * C >= C / 2 ? 1 : 0) + (y - s.d.cy * C >= C / 2 ? 2 : 0), vn = vorlageNr.get(ov) ?? (vorlageNr.set(ov, vorlageNr.size), vorlageNr.size - 1), gk = t * 4 + q + ":" + vn, g = ersatz.get(gk) || { m: [], f: [], v: ov, q }; ersatz.set(gk, g); /* je Vorlage eigene Gruppe: Bäume und Zäune je Regionsstil (<art>@<stil>) können sich in einem Viertel treffen */
        let ry = ov.baum ? zufall(x, y) * Math.PI * 2 : istReihe(typ) ? reiheDrehung(x, y, dr, reihen) : -(dr * Math.PI) / 180, sx = 1; const sk = sk0 * (ov.baum ? 0.9 + zufall(y, x) * 0.2 : 1);
        if (ov.reihe) { /* Zaun, Hecke, Palisade: Stück so lang wie der Abstand zum Nachbarn derselben Art in der Reihe (Weltdaten: 1–4 Felder) – keine Lücken, kein Überlappen */
          const gleiche = reihenJe.get(t) || (reihenJe.set(t, D.filter((d) => d[0] === t)), reihenJe.get(t)!); if (!istReihe(typ)) ry = reiheDrehung(x, y, dr, gleiche);
          const waag = Math.abs(Math.sin(ry)) < 0.5; let ab = 99; for (const [, x2, y2] of gleiche) { const ax = Math.abs(x2 - x), ay = Math.abs(y2 - y); if (ax + ay < 0.1) continue; if (waag ? ay < 0.3 && ax < 4.6 : ax < 0.3 && ay < 4.6) ab = Math.min(ab, waag ? ax : ay); }
          if (ab < 99) sx = (ab * 1.02) / (ov.laenge * ov.skala[0]); }
        g.m.push(new THREE.Matrix4().compose(new THREE.Vector3(x, gy - (ov.baum ? 0.1 : 0), y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sk * ov.skala[0] * sx, sk * ov.skala[1], sk * ov.skala[2])));
        const hl = 0.9 + zufall(x * 3, y * 5) * 0.2; g.f.push(new THREE.Color(hl, hl, hl)); continue; }
      const kommt = objektKommt(typ.id, x, y); if (kommt) spaet.add(kommt);
      if (dekoStatt(typ)) { /* Bewuchs mit leichtem 3D-Modell (deko3d.ts): instanziert je Art, Viertel und Chunk; zufällig gedreht, etwas verschieden groß und hell */
        const gk = t * 4 + (x - s.d.cx * C >= C / 2 ? 1 : 0) + (y - s.d.cy * C >= C / 2 ? 2 : 0), g = deko.get(gk) || { m: [], f: [] }; deko.set(gk, g);
        const sk = dekoMass(typ) * sk0 * (0.88 + zufall(y, x) * 0.24), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), zufall(x, y) * Math.PI * 2 - (dr * Math.PI) / 180);
        g.m.push(new THREE.Matrix4().compose(new THREE.Vector3(x, gy - 0.05, y), q, new THREE.Vector3(sk, sk, sk))); const hl = 0.88 + zufall(x * 3, y * 5) * 0.24; g.f.push(new THREE.Color(hl, hl, hl)); continue; }
      const geo = modell(typ);
      if (geo) { let ry = 0;
        if (istBaum(typ)) ry = zufall(x, y) * Math.PI * 2;
        if (istReihe(typ)) ry = reiheDrehung(x, y, dr, reihen); /* Zaun und Palisade: dreh aus den Weltdaten (wie das Gehraster), sonst nach den Nachbarn in der Reihe (reihe.ts) */
        else ry -= (dr * Math.PI) / 180; /* #148: gedreht, im Uhrzeigersinn von oben */
        const gk = istBaum(typ) && this.lodAb < 99 ? t * 4 + (x - s.d.cx * C >= C / 2 ? 1 : 0) + (y - s.d.cy * C >= C / 2 ? 2 : 0) : t * 4; /* #103: Bäume je Viertel des Chunks (Detailstufe nach Abstand) */
        if (!gruppen.has(gk)) gruppen.set(gk, { m: [], f: [] });
        const sk = sk0 * (istBaum(typ) ? 0.9 + zufall(y, x) * 0.2 : 1), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        gruppen.get(gk)!.m.push(new THREE.Matrix4().compose(new THREE.Vector3(x, gy - (istBaum(typ) ? 0.1 : 0), y), q, new THREE.Vector3(sk, sk, sk)));
        const hl = 0.88 + zufall(x * 3, y * 5) * 0.24; gruppen.get(gk)!.f.push(new THREE.Color(hl, hl, hl)); continue; }
      if (/nebel/.test(typ.id)) continue;
      if (/moorlicht/.test(typ.id)) { const gl = new THREE.Sprite(IRRLICHT); gl.position.set(x + 0.08, gy + 1.75, y); gl.scale.setScalar(1.6); this.szene.add(gl); s.obj.push(gl); }
      if (/feuerkorb|festfeuer|fackel|laterne/.test(typ.id)) { const hoch = /festfeuer/.test(typ.id) ? 0.9 : /laterne/.test(typ.id) ? 1.5 : 1.7, p = new THREE.Vector3(x, gy + hoch, y); s.feuer.push(p); const gl = new THREE.Sprite(GLUT); gl.position.copy(p); gl.scale.setScalar(/festfeuer/.test(typ.id) ? 4 : 2.4); this.szene.add(gl); s.obj.push(gl); }
      /* Kein Modell: das gemalte Bild als Billboard (Mischform) */
      const bild = () => { if (!this.bildMat.has(typ.id)) this.bildMat.set(typ.id, new THREE.SpriteMaterial({ map: this.textur(typ.bild), alphaTest: 0.2, toneMapped: false }));
        const sp = new THREE.Sprite(this.bildMat.get(typ.id)!), f = (typ.massstab * sk0) / 48; sp.center.set(typ.anker[0], 1 - typ.anker[1]); sp.scale.set(typ.groesse[0] * f, typ.groesse[1] * f, 1); sp.position.set(x, gy, y); this.szene.add(sp); s.obj.push(sp); };
      if (glbStatt(typ)) { glbSetzen(this.szene, s.obj, typ.glb!, x, gy, y, typ.massstab * sk0, dr, bild, "../", typ.glbNull); continue; } /* #231: eigenes 3D-Modell statt des Bilds (fehlt es: das Bild) */
      bild(); }
    for (const [gk, g] of gruppen) { const t = gk >> 2, im = new THREE.InstancedMesh(modell(typen[t])!, MATERIALIEN, g.m.length);
      g.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, g.f[i]); }); im.castShadow = !(HANDY && istBaum(typen[t])); /* Handy: Deko-Bäume werfen keinen Schatten (spart viel) */ im.receiveShadow = true; im.computeBoundingSphere(); this.szene.add(im); s.obj.push(im);
      const fg = istBaum(typen[t]) && this.lodAb < 99 ? modellFern(typen[t]) : null; /* #103: ferne Bäume als einfache Form (rund 30 statt 1.800 Dreiecke) */
      if (fg) { const fm = new THREE.InstancedMesh(fg, MATERIALIEN, g.m.length); im.userData.lodX = s.d.cx * C + (gk & 1 ? 0.75 : 0.25) * C; im.userData.lodZ = s.d.cy * C + (gk & 2 ? 0.75 : 0.25) * C; g.m.forEach((m, i) => { fm.setMatrixAt(i, m); fm.setColorAt(i, g.f[i]); }); fm.castShadow = false; fm.receiveShadow = true; fm.computeBoundingSphere(); fm.visible = false;
        this.szene.add(fm); s.obj.push(fm); const L = s.lod || (s.lod = { nah: [], fern: [] }); L.nah.push(im); L.fern.push(fm); } }
    for (const [, g] of ersatz) for (const teil of g.v.teile) { const im = new THREE.InstancedMesh(teil.geo, teil.mat, g.m.length); g.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, g.f[i]); });
      im.castShadow = !(HANDY && g.v.baum); im.receiveShadow = !g.v.baum; /* Laubkarten beschatten sich sonst selbst (schwarze Kronen) */ im.computeBoundingSphere(); this.szene.add(im); s.obj.push(im);
      if (g.v.baum && this.lodAb < 99) { const gk = g.q; im.userData.lodX = s.d.cx * C + (gk & 1 ? 0.75 : 0.25) * C; im.userData.lodZ = s.d.cy * C + (gk & 2 ? 0.75 : 0.25) * C; im.userData.lodMal = HANDY ? 1.25 : 1.8; /* Handy: Bäume nicht so weit (Leistung) */
        const L = s.lod || (s.lod = { nah: [], fern: [] }); L.nah.push(im); L.fern.push(LEER); } }
    if (spaet.size) { const k = s.d.cx + "_" + s.d.cy; Promise.all(spaet).then(() => { if (this.st.get(k) === s) { this.freigeben(k); this.nachladen(); } }); } /* Modelle kamen erst nach dem Bauen: Chunk neu */
    for (const [gk, g] of deko) { const typ = typen[gk >> 2], v = dekoVorlage(typ)!, klein = v.hoehe * dekoMass(typ) < 2.2; /* Büsche */
      for (const teil of v.teile) { const im = new THREE.InstancedMesh(teil.geo, dekoMaterial(typ, teil), g.m.length); g.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, g.f[i]); });
        im.castShadow = !HANDY && !klein; im.receiveShadow = true; im.computeBoundingSphere(); im.name = "deko:" + typ.id; this.szene.add(im); s.obj.push(im); /* Schatten: nur Bäume am Rechner */
        if (this.lodAb < 99) { im.userData.lodX = s.d.cx * C + (gk & 1 ? 0.75 : 0.25) * C; im.userData.lodZ = s.d.cy * C + (gk & 2 ? 0.75 : 0.25) * C; im.userData.lodMal = klein ? 1 : 1.8; /* Sichtweite: Büsche wie die Detailstufe, Bäume weiter */
          const L = s.lod || (s.lod = { nah: [], fern: [] }); L.nah.push(im); L.fern.push(LEER); } } }
  }
  textur(pfad: string, fertig?: (t: THREE.Texture) => void): THREE.Texture { let t = this.bildTex.get(pfad);
    if (!t) { t = this.bilder.load(BILD + pfad, fertig ? (q) => setTimeout(() => fertig(q), 0) : undefined); t.colorSpace = THREE.SRGBColorSpace; this.bildTex.set(pfad, t); }
    else if (fertig) { const tt = t; if (tt.image && (tt.image as HTMLImageElement).complete !== false) fertig(tt); else setTimeout(() => this.textur(pfad, fertig), 200); }
    return t; }
  figuren(s: Stueck) {
    /* nur Figuren mit 3D-Modell (npc3d.ts: die Wachen) – keine 2D-Bilder mehr in der Welt */
    for (const f of s.d.figuren) { if (!NPC3D[f.figur]) continue; /* ohne 3D-Modell: weggelassen */ const n = new Npc3D(NPC3D[f.figur]); n.gruppe.position.set(f.x, this.hoehe(f.x, f.y), f.y); n.blick(0, 1); this.szene.add(n.gruppe); s.obj.push(n.gruppe); if (!FLECK_STATT_SCHATTEN) s.obj.push(this.fleck(f.x, f.y)); /* Handy: der Fleck hängt schon an der Figur (fleck.ts) */ (s.npcs ||= []).push(n); }
    /* Bewohner, die in ihrem Haus umhergehen (Nia in ihrem Salon) */
    for (const w of WANDERER) if (w.chunk === s.d.cx + "_" + s.d.cy) { const n = new Wanderer(this, w); this.szene.add(n.npc.gruppe); s.obj.push(n.npc.gruppe); (s.wanderer ||= []).push(n); } }
  fleck(x: number, z: number) { const m = new THREE.Mesh(FLECK, FLECK_MAT); m.rotation.x = -Math.PI / 2; m.position.set(x, this.hoehe(x, z) + 0.05, z); this.szene.add(m); return m; }

  /* ───────── Held ───────── */
  /** den Helden versetzen (Weltfelder) – die Kamera springt mit */
  springen(x: number, z: number) { this.held.x = x; this.held.z = z; this.ziel.set(0, 0, 0); this.nachladen(); }
  frei(x: number, z: number) { const r = 0.28; for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) if (!this.gehbar(Math.floor(x + dx), Math.floor(z + dz))) return false; return true; }
  /** A* auf dem Feldraster der geladenen Chunks (8 Richtungen, keine Ecken abschneiden) */
  weg(ax: number, az: number, bx: number, bz: number, felder = false): { x: number; z: number }[] { /* felder: Feldmitten ohne Glätten, schräg = gerade */
    const ok = (x: number, z: number) => this.gehbar(x, z), K = 1 << 16;
    let zx = Math.floor(bx), zz = Math.floor(bz);
    if (!ok(zx, zz)) { /* Ziel gesperrt (Baum, Wand): das nächste freie Feld daneben */ let best = 1e9, nx = 0, nz = 0;
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (ok(zx + dx, zz + dz) && dx * dx + dz * dz < best) { best = dx * dx + dz * dz; nx = zx + dx; nz = zz + dz; }
      if (best === 1e9) return []; zx = nx; zz = nz; bx = nx + 0.5; bz = nz + 0.5; }
    const sx = Math.floor(ax), sz = Math.floor(az), key = (x: number, z: number) => z * K + x, g = new Map<number, number>(), von = new Map<number, number>(), offen: [number, number][] = [];
    const push = (k: number, f: number) => { offen.push([f, k]); let i = offen.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (offen[p][0] <= offen[i][0]) break; [offen[p], offen[i]] = [offen[i], offen[p]]; i = p; } };
    const pop = () => { const top = offen[0], last = offen.pop()!; if (offen.length) { offen[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < offen.length && offen[l][0] < offen[m][0]) m = l; if (r < offen.length && offen[r][0] < offen[m][0]) m = r; if (m === i) break; [offen[m], offen[i]] = [offen[i], offen[m]]; i = m; } } return top; };
    const hh = (x: number, z: number) => { const dx = Math.abs(x - zx), dz = Math.abs(z - zz); return Math.max(dx, dz) + (felder ? 0.001 : 0.414) * Math.min(dx, dz); };
    g.set(key(sx, sz), 0); push(key(sx, sz), hh(sx, sz)); let n = 0, gefunden = false;
    while (offen.length && n++ < 40000) { const [, k] = pop(), x = k % K, z = (k - x) / K; if (x === zx && z === zz) { gefunden = true; break; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, nz = z + dz; if (!ok(nx, nz)) continue; if (dx && dz && (!ok(x + dx, z) || !ok(x, z + dz))) continue;
        const nk = key(nx, nz), ng = g.get(k)! + (dx && dz ? (felder ? 1.001 : 1.414) : 1); if (ng < (g.get(nk) ?? Infinity)) { g.set(nk, ng); von.set(nk, k); push(nk, ng + hh(nx, nz)); } } }
    if (!gefunden) return [];
    const p: { x: number; z: number }[] = []; let k = key(zx, zz); while (k !== key(sx, sz)) { const x = k % K; p.unshift({ x: x + 0.5, z: (k - x) / K + 0.5 }); k = von.get(k)!; }
    if (felder) return p;
    if (p.length) p[p.length - 1] = { x: bx, z: bz };
    const glatt: { x: number; z: number }[] = []; let a = { x: ax, z: az }, i = 0;   /* glätten: Punkte überspringen, solange die Linie frei ist */
    while (i < p.length) { let j = p.length - 1; while (j > i && !this.sicht(a, p[j])) j--; glatt.push(p[j]); a = p[j]; i = j + 1; }
    return glatt; }
  sicht(a: { x: number; z: number }, b: { x: number; z: number }) { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 3); for (let i = 1; i <= n; i++) { const t = i / n; if (!this.frei(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; } return true; }

  /* ───────── Minikarte: von oben, ohne Dächer, mit der Kamera gedreht ───────── */
  private karteZiel: THREE.WebGLRenderTarget | null = null; private karteKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400); private kartePixel: Uint8Array | null = null;
  /** Die Umgebung des Helden von oben in eine 2D-Leinwand zeichnen: felder = Breite des Ausschnitts in Weltfeldern; oben ist die Blickrichtung der Kamera */
  /** danach: wird gerufen, sobald das Bild in der Leinwand steht (Marken darüber zeichnen) */
  karteZeichnen(ziel: HTMLCanvasElement, felder: number, danach?: () => void): void {
    if (karteDeckt()) return; /* #183: die Minikarte liegt unter der Weltkarte */
    const n = ziel.width; if (!n || this.karteLiest) return; /* #103: das vorige Bild ist noch unterwegs */ if (!this.karteZiel || this.karteZiel.width !== n) { this.karteZiel = new THREE.WebGLRenderTarget(n, n); this.kartePixel = new Uint8Array(n * n * 4); }
    const H = this.held, k = this.karteKam, h = felder / 2; k.left = -h; k.right = h; k.top = h; k.bottom = -h; k.updateProjectionMatrix();
    k.position.set(H.x, this.gelaendeHoehe(H.x, H.z) + 200, H.z); k.up.set(-Math.sin(this.gieren), 0, -Math.cos(this.gieren)); k.lookAt(H.x, 0, H.z);
    const daecher: THREE.Object3D[] = []; for (const s of this.st.values()) for (const b of s.bauten) for (const d of b.daecher) if (d.visible) { d.visible = false; daecher.push(d); }
    const figuren = karteVerbergen(this.szene); /* Figurenbilder und Pets (ohneKarte) nicht ins Kartenbild */
    /* Nebel nur weit wegschieben statt abschalten: sonst braucht jedes Material ein zweites Shaderprogramm (Haken beim ersten Kartenbild) */
    const nebel = this.szene.fog as THREE.Fog | null, nah = nebel ? nebel.near : 0, fern = nebel ? nebel.far : 0, schatten = this.r.shadowMap.autoUpdate, belichtung = this.r.toneMappingExposure, himmel = this.himmelLicht.intensity;
    if (nebel) { nebel.near = 1e5; nebel.far = 1e5 + 1; } this.r.shadowMap.autoUpdate = false;
    this.r.toneMappingExposure = belichtung * 1.35; this.himmelLicht.intensity = Math.max(himmel, 1.1) * 4.5; /* von oben ist es sonst zu dunkel (flaches Licht, Wände werfen Schatten) */
    this.r.setRenderTarget(this.karteZiel); this.r.render(this.szene, k); this.r.setRenderTarget(null);
    if (nebel) { nebel.near = nah; nebel.far = fern; } this.r.shadowMap.autoUpdate = schatten; this.r.toneMappingExposure = belichtung; this.himmelLicht.intensity = himmel; for (const d of daecher) d.visible = true; for (const f of figuren) f.visible = true;
    const zeigen = () => { const g = ziel.getContext("2d")!, bild = g.createImageData(n, n), q = this.kartePixel!; /* die Grafikkarte liefert die Zeilen von unten nach oben */
      for (let y = 0; y < n; y++) bild.data.set(q.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); g.putImageData(bild, 0, 0); if (danach) danach(); };
    /* #103: ohne Warten auf die Grafikkarte zurücklesen (WebGL 2) – das synchrone readPixels hielt jedes Kartenbild an (Messung: 0,1 s je Sekunde auf dem Handy-Profil) */
    const r = this.r as THREE.WebGLRenderer & { readRenderTargetPixelsAsync?: (t: THREE.WebGLRenderTarget, x: number, y: number, w: number, h: number, b: Uint8Array) => Promise<unknown> };
    if (r.readRenderTargetPixelsAsync && r.capabilities.isWebGL2) { this.karteLiest = true; r.readRenderTargetPixelsAsync(this.karteZiel, 0, 0, n, n, this.kartePixel!).then(() => { this.karteLiest = false; if (this.kartePixel && this.kartePixel.length === n * n * 4) zeigen(); }, () => { this.karteLiest = false; }); return; }
    this.r.readRenderTargetPixels(this.karteZiel, 0, 0, n, n, this.kartePixel!); zeigen(); }
  private karteLiest = false;
  /* ───────── Eingaben: nur die Kamera (Laufen und Antippen macht das Spiel) ───────── */
  /** Bildschirmpunkt → Bodenpunkt (Weltfelder) oder null */
  boden(px: number, py: number): { x: number; z: number } | null { const ray = new THREE.Raycaster(), b = this.r.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((px - b.left) / b.width) * 2 - 1, -((py - b.top) / b.height) * 2 + 1), this.kamera);
    const t = ray.intersectObjects([...this.st.values()].map((s) => s.boden).filter((m): m is THREE.Mesh => Boolean(m)), false)[0]; return t ? { x: t.point.x, z: t.point.z } : null; }
  /** Weltpunkt → Bildschirmpunkt (CSS-Pixel) oder null, wenn hinter der Kamera */
  bildschirm(x: number, y: number, z: number): { x: number; y: number } | null { const v = new THREE.Vector3(x, y, z).project(this.kamera); if (v.z > 1) return null; const b = this.r.domElement.getBoundingClientRect(); return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height }; }
  /** Ebene für Namen, Balken, Zahlen und Blasen – liegt genau über dem 3D-Bild und bewegt sich mit ihm (Safari verschiebt im Querformat sonst die Seite gegen das Bild) */
  readonly schilder: HTMLElement = (() => { const e = document.createElement("div"); e.className = "ez-ebene3d"; return e; })();
  /** Weltpunkt → Punkt in der Ebene (Bildpunkte des 3D-Bilds) oder null */
  aufEbene(x: number, y: number, z: number): { x: number; y: number } | null { const v = new THREE.Vector3(x, y, z).project(this.kamera); if (v.z > 1) return null; const el = this.r.domElement; return { x: (v.x + 1) / 2 * el.clientWidth, y: (1 - v.y) / 2 * el.clientHeight }; }
  eingaben() {
    if (!this.film) filmAnbinden(this); /* #212 */ const G = () => (this.film ? this.film.grenzen() : { abstand: [9, 60], neigen: [0.42, 1.35] });
    const el = this.r.domElement; let dreht = false, lx = 0, ly = 0; const finger = new Map<number, { x: number; y: number }>(); let pinch = 0, winkel = 0;
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") { finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (finger.size === 2) { const [a, b] = [...finger.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); winkel = Math.atan2(b.y - a.y, b.x - a.x); } return; }
      if (e.button === 1 || e.button === 2) { dreht = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); e.preventDefault(); } });
    el.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") { if (!finger.has(e.pointerId)) return; finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (finger.size === 2) { const [a, b] = [...finger.values()], d = Math.hypot(a.x - b.x, a.y - b.y), w = Math.atan2(b.y - a.y, b.x - a.x); if (pinch) this.abstand = Math.max(G().abstand[0], Math.min(G().abstand[1], this.abstand * pinch / d)); let dw = w - winkel; if (dw > Math.PI) dw -= 2 * Math.PI; if (dw < -Math.PI) dw += 2 * Math.PI; this.gieren += dw; pinch = d; winkel = w; } return; }
      if (!dreht) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; this.gieren -= dx * 0.006; this.neigen = Math.max(G().neigen[0], Math.min(G().neigen[1], this.neigen + dy * 0.004)); });
    const los = (e: PointerEvent) => { finger.delete(e.pointerId); if (finger.size < 2) pinch = 0; if (e.button === 1 || e.button === 2) dreht = false; };
    el.addEventListener("pointerup", los); el.addEventListener("pointercancel", los);
    el.addEventListener("wheel", (e) => { e.preventDefault(); this.abstand = Math.max(G().abstand[0], Math.min(G().abstand[1], this.abstand * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
  }
  /** Zwei Finger liegen auf dem Bild (dann steuert das Spiel nicht mit dem Stick) */
  get zweiFinger(): boolean { return false; }
  klick(px: number, py: number) { const p = this.boden(px, py); if (p && this.beimKlick) this.beimKlick(p.x, p.z); }

  /** Licht und Himmel je Ebene: Oberwelt am Tag, Untergrund dunkel mit Fackelschein */
  stimmung(ebene: string, art = ebene === "oberwelt" ? "oberwelt" : "untergrund") { if (ebene === this.ebene) return; this.ebene = ebene; this.art = art; const unten = art !== "oberwelt" && art !== "draussen" /* #164: der Horst liegt unter freiem Himmel */, f = this.szene.fog as THREE.Fog;
    const himmel = new THREE.Color(unten ? "#0e0c0a" : art === "draussen" ? "#cfdeea" : "#b9cfe0"); this.szene.background = himmel; f.color.copy(himmel);
    this.himmelLicht.intensity = unten ? 0.62 : 1.1; this.himmelLicht.color.set(unten ? 0xb09a82 : 0xc6dcff); this.licht.intensity = unten ? 0.35 : 2.9; this.fackel.intensity = unten ? 30 : 0; this.fackel.distance = 20; }

  /* ───────── Bild für Bild ───────── */
  /** Ein umhergehender Bewohner mit diesem Modell (Quests: der Bürgermeister im Rathaus), falls sein Chunk geladen ist */
  wandererMit(datei: string): { x: number; z: number } | null { for (const s of this.st.values()) for (const w of s.wanderer || []) if (w.datei === datei) return w; return null; }
  /* ───────── Mitwachsende Auflösung am Handy (Leitstelle 02.12.): fällt die Bildrate (Mittel über 2 s) unter 45 Bilder/s, sinkt die Renderskala in Schritten von 0,1
     bis höchstens 0,8 (Freigabe des Nutzers 02.12.); läuft es 6 s lang mit über 56 Bildern/s, steigt sie wieder um 0,1. Höchstens ein Schritt alle 2,5 s (kein Flackern). Am Rechner und mit ?aufloesung aus. ───────── */
  skala = 1; private fenster: [number, number][] = []; private skalaZeit = -1e9; private gutSeit = 0;
  aufloesungPruefen(roh: number, jetzt = performance.now()): void {
    if (!HANDY || P.get("aufloesung") || !(roh > 0) || roh > 0.5) return; /* > 0,5 s: Seite war im Hintergrund – nicht mitzählen */
    const F = this.fenster; F.push([jetzt, roh]); while (F.length && jetzt - F[0][0] > 2000) F.shift(); const summe = F.reduce((a, q) => a + q[1], 0); if (summe < 1.5) return;
    const fps = F.length / summe, alt = this.skala;
    if (fps < 45) { this.gutSeit = 0; if (this.skala > 0.8 && jetzt - this.skalaZeit >= 2500) this.skala = Math.max(0.8, Math.round((this.skala - 0.1) * 10) / 10); }
    else if (fps > 56) { if (!this.gutSeit) this.gutSeit = jetzt; if (this.skala < 1 && jetzt - this.gutSeit >= 6000 && jetzt - this.skalaZeit >= 2500) { this.skala = Math.min(1, Math.round((this.skala + 0.1) * 10) / 10); this.gutSeit = jetzt; } }
    else this.gutSeit = 0;
    if (this.skala !== alt) { this.skalaZeit = jetzt; this.r.setPixelRatio(pixelVerhaeltnis(grafikStufe()) * this.skala); } }
  bild() {
    /* #183: hinter der offenen Weltkarte läuft die Spiellogik gedrosselt (etwa 10-mal je Sekunde, die Zeit wird gesammelt) – der Held läuft weiter, das HUD dahinter wird nicht jedes Bild angefasst */
    let roh = this.uhr.getDelta() + this.gesammelt; this.gesammelt = 0;
    if (karteDeckt() && roh < 0.1) { this.gesammelt = roh; return; }
    this.aufloesungPruefen(roh);
    const dt = Math.min(DT_MAX, roh) * this.zeitMal, H = this.held; ZEIT.value += dt; /* #212 Zeitlupe: zeitMal < 1 */   /* auf schwachen Geräten bis 0,1 s je Bild – sonst liefe der Held dort langsamer */
    /* fertig geladene Chunks bauen: einer je Bild, damit nichts ruckelt */
    if (this.warte.length) { this.bauSchritt(); if (this.ladeschirm) { const t = performance.now(); while (this.warte.length && performance.now() - t < 60) { const n = this.warte.length; this.bauSchritt(); if (this.warte.length === n && !this.warte.some((k) => this.imRadius(k))) break; } } } /* Ladezeit 01.12.: hinter dem Ladeschirm mehrere Bauschritte je Bild (bis 60 ms) – dort ruckelt nichts sichtbar */
    this.lodPruefen();
    if (performance.now() > this.naechsterBlick) { this.naechsterBlick = performance.now() + 300; this.nachladen(); }
    npcNahLaden(this.held.x, this.held.z); npcGpuSchritt(this.r, dt); /* Ladezeit 01.12.: Modelle der Figuren erst in der Nähe, Bilder vorgeladener Modelle verteilt auf die Grafikkarte (npc3d.ts) */
    if (this.beimBild) this.beimBild(dt);
    weltglbSchritt(dt, this.held.x, this.held.z); /* Animationen der Weltobjekte (Splitterstein gebunden) */
    { const W = figurWeit(), hx = this.held.x, hz = this.held.z; /* #103: 3D-Figuren (je rund 35.000 Dreiecke) nur in der Nähe – auf dem Handy „flüssig“ bis 28 Felder */
      for (const s of this.st.values()) { if (s.npcs) for (const n of s.npcs) { const p = n.gruppe.position, an = Math.hypot(p.x - hx, p.z - hz) < W; n.gruppe.visible = an; if (an) n.schritt(dt); }
        if (s.wanderer) for (const w of s.wanderer) { w.schritt(dt); w.npc.gruppe.visible = Math.hypot(w.x - hx, w.z - hz) < W; } }
      /* Reisende auf der Südstraße (#126): erst anlegen, wenn der Held in die Nähe der Straße kommt; gehen nur, solange sie nah sind */
      if (performance.now() > this.naechsterAnlegen) { this.naechsterAnlegen = performance.now() + 1000;
        for (const r of REISENDE) if (!this.reiseDa.has(r.id) && r.punkte.some(([x, y]) => Math.abs(x - hx) < 160 && Math.abs(y - hz) < 160)) { this.reiseDa.add(r.id); const f = new ReisenderFigur(this, r); (this.reisende ||= []).push(f); this.szene.add(f.npc.gruppe); }
        for (const p of TIERPLAETZE) if (!this.tierDa.has(p.id) && Math.abs(p.x - hx) < 120 && Math.abs(p.y - hz) < 120) { this.tierDa.add(p.id); for (let i = 0; i < p.anzahl; i++) { const t = new TierFigur(this, p, i); this.tiere.push(t); this.szene.add(t.npc.gruppe); } } }
      if (this.reisende) for (const r of this.reisende) { r.schritt(Math.hypot(r.x - hx, r.z - hz) < W ? dt : 0); r.npc.gruppe.visible = Math.hypot(r.x - hx, r.z - hz) < W; }
      for (const t of this.tiere) { const an = Math.hypot(t.x - hx, t.z - hz) < W; t.npc.gruppe.visible = an; if (an) t.schritt(dt); } /* fern der Helden: nicht gerechnet */ }
    const y = this.hoehe(H.x, H.z);
    /* Kamera folgt; Nebel bis an den Rand der geladenen Chunks */
    if (!(this.film && this.film.schritt(dt / (this.zeitMal || 1)))) this.ziel.lerp(new THREE.Vector3(H.x, y + 1.1, H.z), this.ziel.lengthSq() ? 0.18 : 1); /* #212: Filmkamera (frei, Fahrt) in echter Zeit */
    const cp = Math.cos(this.neigen), sp = Math.sin(this.neigen); this.kamera.position.set(this.ziel.x + Math.sin(this.gieren) * cp * this.abstand, this.ziel.y + sp * this.abstand, this.ziel.z + Math.cos(this.gieren) * cp * this.abstand); this.kamera.lookAt(this.ziel); if (this.wackelBis > performance.now()) { const k = (this.wackelBis - performance.now()) / this.wackelDauer, a = this.wackelStaerke * k; this.kamera.position.x += (Math.random() - 0.5) * a; this.kamera.position.y += (Math.random() - 0.5) * a; this.kamera.position.z += (Math.random() - 0.5) * a; } /* Kamerawackeln (Boss-Einschläge), nur Darstellung */
    const hier = this.chunkBei(H.x, H.z); if (hier) this.stimmung(hier.d.ebene, hier.d.art); else this.stimmung(this.ebene || "oberwelt", this.art); const unten = this.art !== "oberwelt" && this.art !== "draussen", fog = this.szene.fog as THREE.Fog;
    const weit = Math.min((RADIUS + 0.4) * C, unten ? 34 + this.abstand : HANDY ? 36 + this.abstand * 1.1 : 60 + this.abstand * 1.8); fog.far = weit; fog.near = unten ? 6 + this.abstand * 0.4 : weit * (HANDY ? 0.6 : 0.45); /* Handy: kürzere Sichtweite (02.12.: 36 statt 42 + Abstand); der Nebel setzt erst spät ein, damit die Farben satt bleiben (Freigabe des Nutzers) */
    if (this.nachNebel) this.nachNebel(dt, fog); /* #186 Wetter: Schneesturm */
    { const fern = Math.max(fog.far, 16) + 10; if (Math.abs(this.kamera.far - fern) > 2) { this.kamera.far = fern; this.kamera.updateProjectionMatrix(); } } /* nichts hinter dem Nebel zeichnen */
    this.licht.position.set(this.ziel.x - 30, this.ziel.y + 55, this.ziel.z + 22); this.licht.target.position.copy(this.ziel); this.fackel.position.set(H.x + 0.4, y + 2.6, H.z + 0.6);
    /* Gebäude: drinnen kein Dach, Türen öffnen sich in der Nähe, Mühlenflügel drehen sich */
    for (const s of this.st.values()) for (const b of s.bauten) { const drin = b.raeume.some((r) => H.x > r.x0 && H.x < r.x1 && H.z > r.z0 && H.z < r.z1);
      for (const d of b.daecher) d.visible = !drin && !daecherAus(); /* Einstellung „Dächer ausblenden“ (Menü) */
      for (const t of b.tueren) { const soll = Math.hypot(H.x - t.x, H.z - t.z) < 2.2 || (s.wanderer || []).some((w) => Math.hypot(w.x - t.x, w.z - t.z) < 1.8) ? t.auf : t.zu; t.fluegel.rotation.y += (soll - t.fluegel.rotation.y) * 0.18; }
      for (const f of b.drehen) { if (this.drehtHier) { const w = (f.userData.welt as THREE.Vector3 | undefined) || (f.userData.welt = f.getWorldPosition(new THREE.Vector3())); if (!this.drehtHier(w.x, w.z)) continue; } f.rotation.z -= dt * 0.6; } }
    /* Feuerlichter zu den nächsten Feuern (nur im Untergrund und abends wichtig), leicht flackernd */
    { const nah: THREE.Vector3[] = []; for (const s of this.st.values()) for (const p of s.feuer) nah.push(p); nah.sort((a, b) => (a.x - H.x) ** 2 + (a.z - H.z) ** 2 - ((b.x - H.x) ** 2 + (b.z - H.z) ** 2));
      const t = performance.now() / 1000; this.feuerLichter.forEach((l, i) => { const p = nah[i]; if (!p || !unten) { l.intensity = 0; return; } l.position.copy(p); l.intensity = 22 * (0.85 + 0.15 * Math.sin(t * 9 + i * 2.1) * Math.sin(t * 5.3 + i)); }); }
    /* Schattenkarte nur jedes zweite Bild neu (halbiert die teuerste Arbeit je Bild; der Schatten folgt einen Bruchteil später) */
    if (this.r.shadowMap.enabled) { this.bildNr++; this.r.shadowMap.autoUpdate = false; this.r.shadowMap.needsUpdate = this.bildNr % (HANDY ? 3 : 2) === 0; }
    if (karteDeckt()) return; /* #183: hinter der offenen Weltkarte nicht zeichnen (auf dem Handy ruckelte sonst das Ziehen) */
    /* hinter dem deckenden Ladeschirm: solange noch gebaut wird, nur jedes 6. Bild zeichnen – sonst bremst auf langsamen Geräten das Zeichnen das Bauen */
    if (this.ladeschirm && this.warte.length && ++this.ladeBild % 6 !== 0) return;
    this.r.render(this.szene, this.kamera);
  }
  private ladeBild = 0;
  private bildNr = 0;
  private gesammelt = 0;
}
/** Platzhalter für „fern = nichts“ (Bewuchs, deko3d.ts) */
const LEER = new THREE.Group();
const FLECK = new THREE.CircleGeometry(0.42, 16); FLECK.userData.geteilt = true;
/** Leuchtschein über Feuern und Laternen (additiv, ohne Tiefe) */
const IRRLICHT = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, "rgba(200,255,220,0.95)"); v.addColorStop(0.4, "rgba(120,230,170,0.35)"); v.addColorStop(1, "rgba(80,200,140,0)"); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }); })();
const GLUT = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, "rgba(255,210,140,0.9)"); v.addColorStop(0.35, "rgba(255,150,60,0.35)"); v.addColorStop(1, "rgba(255,120,40,0)"); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }); })();
const FLECK_MAT = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false });

