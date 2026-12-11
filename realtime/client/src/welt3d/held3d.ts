/*
 * Mythara – der eigene Held (und die Helden der Mitspieler) als echtes 3D-Modell in der 3D-Welt.
 *
 * Modelle der Figuren-Fabrik: img/figuren-echt3d/basemann3d.glb und basefrau3d.glb (die Grundfiguren) – Skelett, Körper, alle Frisuren und Bärte, Brustrüstungen,
 * alle Waffen als Teile, Bewegungen ruhe, gehen, laufen, stich, bogen, zauber_stab, block, tod (fabrik/export3d.py).
 * Sichtbar ist, was der Held trägt: Frisur und Bart aus dem Heldeneditor, beim eigenen Helden die angelegten Waffen.
 * Gefärbt wie die 2D-Figuren: Haar und Bart relativ zur Farbe, in der sie gebaut sind; die Haut im Shader über dieselbe Farberkennung,
 * mit der die 2D-Hautebene entstand (werkzeug/grundfigur.py), auf die Zielhautfarbe (Helligkeit × Zielfarbe / Bezugshelligkeit).
 * Bis das Modell geladen ist (5–8 MB), steht das bisherige Bild da (FigurLeinwand); schlägt das Laden fehl, bleibt es dabei.
 * Abschaltbar je Gerät: ?held3d=0 (wieder an: ?held3d=1).
 * Schnittstelle wie FigurLeinwand: stelle, blick, blickWinkel, setze, angriff, sterben, sichtbar, schritt, entfernen, geladen, bild.gruppe.
 */
import { schattenFleck } from "./fleck";
import { TICK } from "../../../shared/kampfwerte";
import { TeleportEffekt } from "../echt3d/darsteller";
import { Aufladung, SPLITTER_VIOLETT } from "../echt3d/aufladung";
/** Dauer des Teleport-Effekts (Sekunden, wie echt3d/figur.ts) */
const TELEPORT_S = 1.8;
import * as THREE from "three";
import { angriffFuer, ANGRIFF_ERSATZ } from "../../../shared/gegenstaende";
import { gltfLader } from "./gltf";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { FigurLeinwand } from "./figurleinwand";
import { Held, HAARFARBEN, HAUTFARBEN, STARTWAFFEN, STANDARD } from "../../../shared/aussehen";
import { FIGUR_MOBIL } from "../figurstufe";
import { Deckung, datenAn, deckungIn, hautBezug, hautFest, hautStelle, verdecktDurch } from "./deckung";
import { teilAnhaengen, hautTeilFaerben } from "./teilanhaengen";
import { amulettAnlegen } from "./amulett";
import { HELD4, Verzeichnis4, gebautVon, teilV4, verzeichnis4 } from "./held4";
import { GEGENSTAENDE } from "../../../shared/gegenstaende";
/** #204: Seltenheit des Gegenstands zu einer Teil-Kennung (für Grundsets, die es bei v4 nur je Stufe gibt) */
let seltenheiten: Map<string, string> | null = null;
const seltenheitVon = (id: string): string | undefined => { if (!seltenheiten) { seltenheiten = new Map(); for (const g of Object.values(GEGENSTAENDE)) for (const e of g.ebenen || []) if (!seltenheiten.has(e)) seltenheiten.set(e, g.seltenheit); } return seltenheiten.get(id); };

const MODELLE = "../img/figuren-echt3d/", P = new URLSearchParams(location.search);
/* ausgelagerte Teile (Rüstungen, Helme): eigene Dateien <figur>.teile/<id>.glb (Figuren-Fabrik, wie echt3d/darsteller.ts) – erst beim Anlegen geladen */
/** Beil und Spitzhacke in der Hand größer (sie wirkten sehr klein, 26.11.2026) */
/** Werkzeug-Modell (img/objekte3d/skilling/utensilien/<art>[.<stufe>].glb) → gleichnamiges Waffenteil der Figur (base…3d.teile/waffe.<art>[.<stufe>].glb, Figuren-Fabrik) */
const werkzeugTeil = (url: string): string => { const m = /((?:holzbeil|spitzhacke|angelrute|hammer|messer)(?:\.\w+)?)\.glb$/.exec(url); return m ? "waffe." + m[1] : ""; }; /* #203: auch der Hammer (Schmieden); #221: das Messer (Schnitzen im Rucksack) */
/** Ruhe-Bewegung (Stehen) halb so schnell: dauert doppelt so lang (26.11.2026) */
export const RUHE_TEMPO = 0.5;
/** Welches Werkzeug der eigene Held angelegt hat (Modell-Adresse oder "") – gesetzt von spielwelt.ts */
const AUSGELAGERT = /^(ruestung|kopf\.helm|waffe|schild|werkstueck)\./, teilVorlagen = new Map<string, Promise<THREE.Object3D>>();
const teilVorlage = (url: string): Promise<THREE.Object3D> => { let p = teilVorlagen.get(url); if (!p) { p = glbStufe(url).then((g) => g.scene); teilVorlagen.set(url, p); } return p; };
/** #112: bei Grafik „flüssig“ (Handy) die einfache Fassung <name>.mobil.glb (gleiches Skelett, rund 5.000 statt 35.000 Dreiecke); fehlt sie, die volle */
function glbStufe(url: string): Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] }> {
  if (!FIGUR_MOBIL || !/\.glb$/.test(url)) return gltfLader().loadAsync(url);
  return gltfLader().loadAsync(url.replace(/\.glb$/, ".mobil.glb")).catch(() => gltfLader().loadAsync(url)); }
/** Farbe, in der Haare und Bärte gebaut sind (fabrik/frisuren.py, fabrik/bart.py) und Bezugshelligkeit der Haut (img/figuren-fabrik/held.*: bezug.haut) */
const GEBAUT: Record<string, [number, number, number]> = { mann: [59, 38, 24], frau: [110, 69, 41] }, HAUT_BEZUG: Record<string, number> = { mann: 203, frau: 210.3 }; /* nur für Grundfiguren ohne userData.haut_bezug (vor dem Baukasten, #201) */
const teil = (id: string) => id.replace(/[.[\]:/]/g, "");
/* #234 Amulette: Ebene „amulett.<modell>“ (Gegenstand.ebenen, Integration) – das Modell liefert Figuren (img/objekte3d/schmuck/getragen/) */
const AMULETT = /^amulett\./, amulettVorlagen = new Map<string, Promise<THREE.Object3D>>();
const amulettVorlage = (modell: string): Promise<THREE.Object3D> => { let p = amulettVorlagen.get(modell); if (!p) { p = gltfLader().loadAsync("../img/objekte3d/schmuck/getragen/" + modell + ".glb").then((g) => { g.scene.userData = { ...g.scene.userData }; return g.scene; }); amulettVorlagen.set(modell, p); } return p; };
/** für Prüfungen: wie lange das Anlegen dauerte (ms) */
export const AMULETT_ZEIT: number[] = []; /* three.js entfernt diese Zeichen aus Knotennamen */
/** Handknochen: v3 hand.R/hand.L, v4 RightHand/LeftHand (#204) */
/** #204: Zughand an der Sehne (Anteil der Bewegung „bogen“) */
const SEHNE_VON = 0.27, SEHNE_BIS = 0.69;
const RECHTE_HAND = /^hand\.?R$|^right.?hand$/i, LINKE_HAND = /^hand\.?L$|^left.?hand$/i;
const linear = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };

/** Sind 3D-Helden eingeschaltet? Standard ja; ?held3d=0 schaltet auf diesem Gerät die Bilder ein (gemerkt) */
export function held3dAn(): boolean { try { if (P.get("held3d") === "0") localStorage.setItem("ez_held3d", "0"); if (P.get("held3d") === "1") localStorage.removeItem("ez_held3d"); return localStorage.getItem("ez_held3d") !== "0"; } catch { return P.get("held3d") !== "0"; } }

export interface Vorlage { szene: THREE.Object3D; clips: Map<string, THREE.AnimationClip> }
const vorlagen = new Map<string, Promise<Vorlage>>();
export function vorlage(g: string): Promise<Vorlage> { let p = vorlagen.get(g);
  if (!p) { p = glbStufe(MODELLE + g + ".glb").then((x) => ({ szene: x.scene, clips: new Map(x.animations.map((c) => [c.name, c])) })); vorlagen.set(g, p); p.catch(() => vorlagen.delete(g));
    /* Grundfiguren: die Werk-Bewegungen des Handwerks (fabrik/werk_bewegungen.py) liegen in einer eigenen kleinen Datei – danach nachladen, sie kommen in dieselbe Liste */
    if (WERK_BEWEGUNGEN.has(g)) for (const datei of ["werk_", "angeln_"]) /* Angeln (Phase 3b): angeln, angeln_warten, angeln_einholen – fabrik/angel_bewegungen.py */
      void p.then((v) => gltfLader().loadAsync(MODELLE + datei + g + ".glb").then((x) => { for (const c of x.animations) v.clips.set(c.name, c); })).catch(() => { /* ohne: Ersatzbewegungen */ }); }
  return p; }
const WERK_BEWEGUNGEN = new Set(["basemann3d", "basefrau3d"]);

/** Hautfarbe im Shader: Bildpunkte, die nach Haut aussehen (wie werkzeug/grundfigur.py), bekommen Helligkeit × Zielfarbe / Bezug */
function hautFaerben(m: THREE.MeshStandardMaterial, faktor: THREE.Vector3) {
  m.onBeforeCompile = (sh) => { sh.uniforms.hautFaktor = { value: faktor };
    sh.fragmentShader = "uniform vec3 hautFaktor;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      { vec3 s = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2)); float mx = max(s.r, max(s.g, s.b)), mn = min(s.r, min(s.g, s.b)), sat = mx > 0.0 ? (mx - mn) / mx : 0.0;
        float haut = smoothstep(0.13, 0.17, s.r - s.g) * smoothstep(0.18, 0.22, s.r - s.b) * smoothstep(0.34, 0.38, sat);
        vec3 t = clamp(dot(s, vec3(0.299, 0.587, 0.114)) * hautFaktor, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, pow(t, vec3(2.2)), haut); }`); };
  m.customProgramCacheKey = () => "haut"; m.needsUpdate = true; }

/** So lange dauert ein Angriff bzw. Beilhieb: 2 Ticks (shared/kampfwerte.ts → TICK = 0,5 s) */
const HIEB_MS = 2 * TICK * 1000;
export class Held3D {
  /** wie FigurLeinwand: die Gruppe, die in der Welt steht (für Prüfungen: bild.gruppe.position) */
  readonly bild = { gruppe: new THREE.Group() }; private ersatz: FigurLeinwand; private wurzel: THREE.Object3D | null = null; private mixer: THREE.AnimationMixer | null = null;
  private clips = new Map<string, THREE.AnimationClip>(); private aktion: THREE.AnimationAction | null = null; private name = ""; private teile = new Map<string, THREE.Object3D>(); private mats: THREE.Material[] = [];
  private zustand = "ruhe"; private einmal = false; private gestorben = false; private blickW = Math.PI / 2; private dreh = Math.PI / 2; private weg = false; private an = true;
  fertig: (() => void) | null = null; private effekt: TeleportEffekt | null = null; private skala = 1;
  /** held: eigener Held oder Mitspieler (gefärbt, nur getragene Teile); gegner: ein Gegner-Modell (alle Teile, z. B. Dolch und Beuteschild) */
  constructor(private szene: THREE.Scene, private hoehe: number, private held: (Held & { ich?: boolean }) | null, private waffenQuelle?: (() => string[]) | null, private gegner?: { datei: string; angriff: string; ersatz: string; mass?: number; modellHoehe?: number; variante?: string; teile?: string[]; stile?: string[]; namen?: Record<string, string>; flug?: Record<string, string> }) {
    this.ersatz = new FigurLeinwand(szene, gegner ? gegner.ersatz : "", hoehe, held, waffenQuelle, true /* Bilder erst laden, wenn das 3D-Modell scheitert */); this.ersatz.aus = true; /* kein 2D-Bild, während das Modell lädt – nur wenn es nicht lädt */ szene.add(this.bild.gruppe); schattenFleck(this.bild.gruppe, ((gegner && gegner.mass) || hoehe) / 1.8); /* Handy: Fleck statt Schatten (Held, Mitspieler, Gegner) */
    /* angelegte Teile (Waffe, Schild, Rüstung) gleich mitladen – nicht erst nach dem Grundmodell: dann stehen Held und Ausrüstung zusammen da */
    const fehlschlag = (e: unknown) => { console.warn("3D-Figur:", e); this.ersatz.aus = false; this.ersatz.jetztLaden(); this.ersatz.sichtbar(this.an); };
    if (gegner || !held) { Promise.all([vorlage(gegner ? gegner.datei : ""), gegner ? modellJson(gegner.datei) : Promise.resolve(null)]).then(([v, j]) => { this.jsonHoehe = j ? j.hoehe : null; this.treffer = j ? j.treffer : {}; this.varianten = j ? j.varianten : {}; this.aufbauen(v); }).catch(fehlschlag); return; } /* Gegner: Standhöhe aus der json (Figuren 05.12.) */
    /* #204 Helden v4: Grundfigur held4<g> und ihr Verzeichnis (Teile, Frisuren, Bärte, Zuordnung v3 → v4) */
    const g = held.aussehen.g; void verzeichnis4(MODELLE, g).then((V) => { this.V = V; const ids = held.ich && waffenQuelle ? waffenQuelle() : STARTWAFFEN[held.waffe].waffen;
      for (const id of ids) if (AUSGELAGERT.test(id)) void teilVorlage(this.teilPfad(this.v4(id))).catch(() => { /* fehlt: später beim Anlegen gemeldet */ }); }).catch(() => { /* ohne Verzeichnis: unten */ });
    Promise.all([vorlage(HELD4[g]), verzeichnis4(MODELLE, g)]).then(([v, V]) => { this.V = V; this.aufbauen(v); }).catch(fehlschlag); }
  /** Standhöhe des Gegnermodells aus seiner json (hoehe, Figuren 05.12.) – null: nicht angegeben */
  private jsonHoehe: number | null = null;
  /** Treffpunkt je Bewegung in Sekunden (json aktionen.<name>.mehr.treffer, Bild bei rate) – Figuren 05.12. */
  private treffer: Record<string, number> = {};
  /** #240: Varianten des Modells (json) */
  private varianten: Record<string, string[]> = {};
  /** #204: Verzeichnis der Helden-Figur (v4) – null bei Gegnern */
  private V: Verzeichnis4 | null = null;
  /** Teil-Kennung der Gegenstände (v3) → Kennung der Datei der Figur */
  private v4(id: string): string { return this.V ? teilV4(id, this.V, seltenheitVon(id)) : id; }
  private teilPfad(id: string): string { return MODELLE + (this.held ? HELD4[this.held.aussehen.g] : "") + ".teile/" + id + ".glb"; }
  private aufbauen(v: Vorlage) {
    if (this.weg) return; const w = SkeletonUtils.clone(v.szene); this.clips = v.clips;
    if (this.gegner && this.gegner.namen) { this.clips = new Map(this.clips); for (const [n, z] of Object.entries(this.gegner.namen)) { const c = v.clips.get(z); if (c) this.clips.set(n, c); } } /* #160: Bewegungen unter anderem Namen (Sturmschwinge: ruhe = kreisen) */
    w.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; } });
    if (!this.held) { this.hautDa = true; this.fertigBauen(w); return; } const A = this.held.aussehen;
    let bezug = HAUT_BEZUG[A.g]; w.traverse((o) => { const hb = /^koerper/.test(o.name) ? hautBezug(o) : null; if (hb) bezug = hb; }); /* #201: aus der Grundfigur */
    let fest = Boolean(this.V); w.traverse((o) => { if (/^koerper/.test(o.name) && hautFest(o)) fest = true; }); /* #202: eine Hautfarbe für alle – die Textur bleibt, wie sie gebaut ist; v4: Haut nur über die Körpertextur */
    const hf = HAUTFARBEN[A.haut].rgb, faktor = new THREE.Vector3(hf[0] / bezug, hf[1] / bezug, hf[2] / bezug);
    const hz = HAARFARBEN[A.haar].rgb, farbe = (gb: [number, number, number]) => new THREE.Color(...([0, 1, 2].map((i) => linear(hz[i]) / Math.max(1e-4, linear(gb[i]))) as [number, number, number]));
    const V = this.V, haar = farbe(GEBAUT[A.g]), haarJe = new Map<string, THREE.Color>(); /* v4: je Frisur und Bart eigene Bezugsfarbe (json gebaut) */
    if (V) for (const [art, l] of [["haar", V.frisuren], ["bart", V.baerte]] as const) for (const e of l) { const gb = gebautVon(V, art, e.id); if (gb) haarJe.set(teil(e.teil), farbe(gb)); }
    w.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; }
      const n = o.name; if (/^(waffe|schild|kopf|ruestung)/.test(n) && !(o.parent && /^(waffe|schild|kopf|ruestung)/.test(o.parent.name)) && !this.teile.has(n)) { this.teile.set(n, o); const d = deckungIn(o); if (d) this.deckung.set(n, d); }
      const st = m.isMesh && /^koerper/.test(n) ? datenAn(o, "stelle") : null; if (st && typeof st.stelle === "string") this.stellen.push([st.stelle, o]); }); /* #201: Körperstellen (koerper.<stelle>) */
    w.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; let haarTeil = ""; const zuTeil = (() => { let q: THREE.Object3D | null = o; while (q) { if (/^kopf(haar|bart)/.test(q.name)) { if (!haarTeil || haarJe.has(q.name)) haarTeil = q.name; if (!q.parent || !/^kopf(haar|bart)/.test(q.parent.name)) return "haar"; } /* mehrteilige Frisur: Gruppe kopfhaar<id> mit Netzen <…>_1, _2 */ if (/^(waffe|schild|ruestung)/.test(q.name)) return "waffe"; q = q.parent; } return "koerper"; })();
      if (zuTeil === "waffe") return; const mat = (m.material as THREE.MeshStandardMaterial).clone(); this.mats.push(mat); m.material = mat;
      if (zuTeil === "haar") mat.color.copy(haarJe.get(haarTeil) || haar); else if (!fest && hautStelle(o)) hautFaerben(mat, faktor); }); /* #202: nur Hautstellen färben – Hemd, Hose, Schuhe (haut: false) behalten ihre Farbe */
    if (V) { /* #204: Hautfarbe über die Körpertextur held4<g>.haut.<farbe>.webp, auf alle Netze koerper.* */
      new THREE.TextureLoader().loadAsync(MODELLE + HELD4[A.g] + ".haut." + A.haut + ".webp").then((t) => { if (this.weg) return; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
        w.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !/^koerper/.test(o.name)) return; const mat = m.material as THREE.MeshStandardMaterial; mat.map = t; mat.needsUpdate = true; }); }).catch((e) => console.warn("Haut:", e)).finally(() => { this.hautDa = true; }); } else this.hautDa = true;
    this.fertigBauen(w); }
  private fertigBauen(w: THREE.Object3D) {
    if (this.gegner) { const sicht = gegnerTeileSichtbar(this.gegner, this.varianten); if (sicht) w.traverse((o) => { if (/^(waffe|schild)/.test(o.name) && !(o.parent && /^(waffe|schild)/.test(o.parent.name))) o.visible = sicht.has(o.name); }); } /* #240: nur die Teile der Variante (oberster Knoten je Teil) */
    const s = ((this.gegner && this.gegner.mass) || this.hoehe) / gegnerModellHoehe(this.gegner, this.jsonHoehe); /* bisher: jedes Modell ~1,8 hoch; jetzt die echte (modellHoehe bzw. json) */ w.scale.setScalar(s); this.wurzel = w; this.bild.gruppe.add(w); this.mixer = new THREE.AnimationMixer(w);
    this.mixer.addEventListener("finished", () => { if (this.einmal) { this.einmal = false; this.anwenden(); const f = this.fertig; if (f) f(); } });
    this.zeigen(); this.anwenden(); this.ersatz.sichtbar(false); this.ersatz.entfernen(this.szene); }
  get geladen(): boolean { return Boolean(this.wurzel) || this.ersatz.geladen; }
  /** das geladene 3D-Modell (mit den angelegten Teilen) – für das Bild der eigenen Figur in der Werte-Übersicht (welt3d/heldbild.ts) */
  get modell(): THREE.Object3D | null { return this.wurzel; }
  /** Modell und alle angelegten Ausrüstungsteile sind da (für den Ladebildschirm: erst dann aufdecken) */
  get vollstaendig(): boolean { return Boolean(this.wurzel) && this.ladend.size === 0 && this.hautDa; }
  /** #204: die Hauttextur ist gesetzt (oder es gibt keine) */
  private hautDa = false;
  /** sofort in eine Richtung drehen (Standbilder: Heldeneditor, Profilbild) */
  richten(wx: number, wz: number): void { this.blick(wx, wz); this.dreh = Math.atan2(Math.cos(this.blickW), Math.sin(this.blickW)); if (this.wurzel) this.wurzel.rotation.y = this.dreh; }
  /** angelegte Waffen, Frisur und Bart sichtbar, alles andere aus */
  private zeigen() { if (!this.held) return; const A = this.held.aussehen, ids = [...(this.held.ich && this.waffenQuelle ? this.waffenQuelle() : STARTWAFFEN[this.held.waffe].waffen), ...this.links].map((id) => this.v4(id)); /* #204: Dateien von v4; #221: Werkstück in der linken Hand */
    /* #201: was die angelegten Teile verdecken (userData der Teile); ohne Angabe gilt wie bisher: unter dem Helm keine Frisur */
    const { stellen: verdeckt, haarAus, bartAus } = verdecktDurch(ids, this.deckung, teil);
    for (const [st, o] of this.stellen) o.visible = !verdeckt.has(st); /* verdeckte Körperstellen aus – sonst sticht der Körper durch die Rüstung */
    const soll = new Set([...ids, ...(A.frisur !== "glatze" && !haarAus ? ["kopf.haar." + A.frisur] : []), ...(A.g === "mann" && A.bart !== "ohne" && !bartAus ? ["kopf.bart." + A.bart] : [])].map(teil));
    this.soll = soll; const beil = Boolean(this.beil && this.beil.visible) || this.haendeFrei; for (const [n, o] of this.teile) o.visible = soll.has(n) && !(beil && this.verdeckt.test(n)); /* während eines Beilhiebs bleibt die Waffe weg */
    for (const id of ids) { const n = teil(id); if (AUSGELAGERT.test(id) && !this.teile.has(n) && !this.ladend.has(n) && !this.fehlt.has(n)) { this.ladend.add(n); void this.teilLaden(id, n); } }
    this.ids = ids; this.amulettPruefen(); }
  /** Teile, deren Datei nicht geladen werden konnte – nicht in jedem Bild neu versuchen */
  private fehlt = new Set<string>();
  private soll = new Set<string>(); private ladend = new Set<string>();
  /** #221: Teile nur für die Dauer des Werkens (Werkstück in der linken Hand) */
  private links: string[] = [];
  /** #201: Deckung je Teil (Knotenname) und die Körperstellen der Grundfigur */
  private deckung = new Map<string, Deckung>(); private stellen: [string, THREE.Object3D][] = [];
  /** #234: das getragene Amulett (Ebene „amulett.<modell>“ → img/objekte3d/schmuck/getragen/<modell>.glb) – angelegt für diesen Stand von Brust, Helm und Kopf */
  private ids: string[] = []; private amulett: { schluessel: string; obj: THREE.Object3D | null } | null = null; private amulettLaedt = "";
  private amulettPruefen(): void { const w = this.wurzel; if (!w || this.weg || !this.held) return;
    const a = this.ids.find((id) => AMULETT.test(id)), oben = this.ids.filter((id) => /^(ruestung|kopf)/.test(id)).sort(), schluessel = a ? a + "|" + oben.join() : "";
    if ((this.amulett ? this.amulett.schluessel : "") === schluessel) return;
    if (a && oben.some((id) => AUSGELAGERT.test(id) && this.ladend.has(teil(id)))) return; /* erst, wenn die Rüstung da ist (sie bestimmt die Oberfläche) */
    if (this.amulett && this.amulett.obj) { const o = this.amulett.obj; o.removeFromParent(); o.traverse((m) => { const g = (m as THREE.Mesh).geometry; if (g) g.dispose(); }); }
    this.amulett = schluessel ? { schluessel, obj: null } : null; if (!a || this.amulettLaedt === schluessel) return; this.amulettLaedt = schluessel;
    void amulettVorlage(a.slice(8)).then((q) => { this.amulettLaedt = ""; if (this.weg || !this.amulett || this.amulett.schluessel !== schluessel || !this.wurzel) return;
      const kopie = q.clone(true); kopie.traverse((m) => { const n = m as THREE.Mesh; if (n.isMesh) { n.geometry = n.geometry.clone(); n.castShadow = true; } }); /* je Held eine eigene Geometrie (sie wird angepasst) */
      const t0 = performance.now(), o = amulettAnlegen(this.wurzel, kopie); if (o) { this.amulett.obj = o; AMULETT_ZEIT.push(performance.now() - t0); } })
      .catch((e) => { this.amulettLaedt = ""; console.warn("Amulett fehlt:", a, e); }); }
  /** Ein ausgelagertes Teil laden und an das Skelett hängen (Knochen nach Namen, gleiche Grundhaltung: aus demselben Rig gebaut) */
  private async teilLaden(id: string, n: string): Promise<void> {
    try { const quelle = await teilVorlage(this.teilPfad(id)), w = this.wurzel; if (!w || this.weg || this.teile.has(n)) return;
      const t = teilAnhaengen(quelle, w, n, id, true); if (t) { if (this.held) this.mats.push(...(hautTeilFaerben(t, HAUTFARBEN[this.held.aussehen.haut].rgb) as THREE.MeshStandardMaterial[])); /* #233: Hautstellen der Rüstung (Löwenwacht) in der Hautfarbe */ t.visible = this.soll.has(n); this.teile.set(n, t); const d = deckungIn(quelle); if (d) this.deckung.set(n, d); this.sehneMerken(id, quelle, t); } /* alle Netze des Teils (Umhänge, mehrteilige Waffen); #201: Deckung aus allen Netzen */
    } catch (e) { console.warn("Teil fehlt:", id, e); this.fehlt.add(n); } finally { this.ladend.delete(n); }
    if (!this.weg) this.amulettPruefen(); /* #234: die Kette hängt von der Rüstung ab – neu anlegen, sobald alle Teile da sind */
    if (this.deckung.has(n) && !this.weg) this.zeigen(); /* #201: erst jetzt ist bekannt, was das Teil verdeckt (nur nach Erfolg – sonst lüde zeigen() ein fehlendes Teil endlos neu) */ }
  stelle(x: number, y: number, z: number): void { this.bild.gruppe.position.set(x, y, z); if (!this.wurzel) this.ersatz.stelle(x, y, z); }
  blick(wx: number, wz: number): void { if (Math.hypot(wx, wz) > 1e-3) this.blickW = Math.atan2(wz, wx); this.ersatz.blick(wx, wz); }
  get blickWinkel(): number { return this.blickW; }
  setze(z: "ruhe" | "laufen" | "rennen" | "block" | "schild_laufen"): void { this.ersatz.setze(z === "rennen" ? "laufen" : z); if (this.gestorben || z === this.zustand) return; this.zustand = z; if (!this.einmal) this.anwenden(); }
  /** eine einmalige Bewegung, wenn das Modell sie hat (Rotmantel: rundumschlag, ruf, trinken) */
  /** Boss in der Luft (Ereignis schweben) oder wieder am Boden (landen): Ruhe- und Gehbewegung wechseln, sobald die einmalige Bewegung (abheben/landen) vorbei ist */
  flugSetzen(an: boolean): void { const G = this.gegner; if (!G || !G.flug || !this.wurzel) return; const V = an ? G.flug : G.namen || {}; this.clips = new Map(this.clips); for (const [n, z] of Object.entries(V)) { const c = this.clips.get(z); if (c) this.clips.set(n, c); } this.name = ""; if (!this.einmal && !this.gestorben) this.anwenden(); }
  bewegungEinmal(name: string, vorlauf?: number): void { if (this.gestorben || !this.mixer || !this.clips.has(name)) return; this.einmal = true; this.spiele(name, true, true, ansageTempo(this.treffer[name], vorlauf)); } /* Ansage: Treffpunkt am Ende des Vorlaufs */
  /** Stilwechsel (Ereignis „stil“): die Angriffsbewegung des neuen Stils */
  private stilNr = 0; stil(nr: number): void { this.stilNr = nr; }
  /** Spezialangriff (Etappe 1): die Spezial-Bewegung der Waffe (z. B. spezial_speer) einmal spielen, falls das Modell sie hat. Zurück: ob sie lief */
  spezialBewegung(name: string): boolean { if (this.gestorben || !this.mixer || !name || !this.clips.has(name)) return false; this.einmal = true; this.spiele(name, true, true, 1); return true; }
  angriff(): void { this.ersatz.angriff(); if (this.gestorben || !this.mixer) return; this.einmal = true; const a = this.gegner ? null : angriffFuer(this.held!.ich && this.waffenQuelle ? this.waffenQuelle() : STARTWAFFEN[this.held!.waffe].waffen); /* Bewegung zur angelegten Waffe */
    const n = this.gegner ? (this.gegner.stile && this.gegner.stile[this.stilNr]) || this.gegner.angriff : a && this.clips.has(a) ? a : a && ANGRIFF_ERSATZ[a] && this.clips.has(ANGRIFF_ERSATZ[a]) ? ANGRIFF_ERSATZ[a] : STARTWAFFEN[this.held!.waffe].angriff, c = this.clips.get(n);
    if (this.gegner && c && this.treffer[n] !== undefined) { this.spiele(n, true, true, 1, angriffAb(this.treffer[n])); return; } /* Boss mit Treffpunkt: der Schlag sitzt kurz nach dem Schaden */
    this.spiele(n, true, true, c ? (c.duration * 1000) / HIEB_MS : 1); /* jeder Angriff dauert 2 Ticks, egal wie lang der Clip ist */ }
  /* ───────── Holzfällerei: Hieb mit dem Beil (das Beil liegt im Rucksack; während des Hiebs ist es in der rechten Hand, die angelegte Waffe ist so lange weg) ───────── */
  /** was während eines Werkzeugschlags verschwindet */ private verdeckt = /^waffe/; /** Werken ohne Werkzeug: Waffe und Schild sind weg */ private haendeFrei = false;
  private beil: THREE.Object3D | null = null; private beilUrl = ""; private beilZurueck: ReturnType<typeof setTimeout> | null = null;
  /** Werkzeug für einen Hieb (es liegt im Rucksack) in die rechte Hand: dasselbe Waffenteil, das die Figur trägt, wenn es angelegt ist – gleiche Lage und Größe */
  private async beilAnhaengen(url: string): Promise<THREE.Object3D | null> {
    const w = this.wurzel; if (!w) return null; if (this.beil && this.beilUrl === url) return this.beil;
    if (this.beil) { this.beil.removeFromParent(); this.beil = null; }
    let hand: THREE.Object3D | null = null; w.traverse((o) => { if (!hand && (o as THREE.Bone).isBone && RECHTE_HAND.test(o.name)) hand = o; }); const id = this.v4(werkzeugTeil(url)); if (!hand || !id) return null;
    const q = await teilVorlage(this.teilPfad(id)); if (this.weg || !this.wurzel) return null; q.updateWorldMatrix(true, true);
    const g = new THREE.Group(); g.name = "werkzeug.beil";
    q.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; let pk = m.parent; while (pk && !RECHTE_HAND.test(pk.name)) pk = pk.parent; if (!pk) return; /* alle Netze des Werkzeugs */
      new THREE.Matrix4().copy(pk.matrixWorld).invert().multiply(m.matrixWorld).decompose(g.position, g.quaternion, g.scale);
      const k = new THREE.Mesh(m.geometry, m.material); k.castShadow = true; k.frustumCulled = false; g.add(k); });
    if (!g.children.length) return null; g.visible = false; (hand as THREE.Object3D).add(g); this.beil = g; this.beilUrl = url; return g; }
  /** Ein Hieb mit dem Beil (url: 3D-Modell des Beils). Dauer in ms */
  beilHieb(url: string, clipWahl = ""): number {
    if (this.gestorben || !this.mixer || !this.wurzel) { this.ersatz.angriff(); return 0; }
    /* der Einhand-Hieb (0,33 s im Kampf) wird zum Holzfällen auf HIEB_MS gedehnt: ausholen, zuschlagen – das Beil ist den ganzen Schwung zu sehen */
    const clip = clipWahl && this.clips.has(clipWahl) ? clipWahl : this.clips.has("angriff") ? "angriff" : "stich", c = this.clips.get(clip);
    this.verdeckt = /2h$|^werk_/.test(clip) ? /^(waffe|schild)/ : /^waffe/; /* beidhändig (Spitzhacke) und beim Werken (#203: Hammer): auch der Schild ist weg */ const dauer = c ? HIEB_MS : 800;
    if (this.beilZurueck) clearTimeout(this.beilZurueck); this.beilZurueck = setTimeout(() => this.beilWeg(), dauer + 120);
    void this.beilAnhaengen(url).catch(() => null /* #221: Teil fehlt (Figur ohne waffe.messer) – dann ohne Werkzeug in der Hand */).then((b) => { if (!b || this.gestorben || !this.beilZurueck /* Schwung schon vorbei (Beil lud zu lange) */) return; b.visible = true; for (const [n, o] of this.teile) if (this.verdeckt.test(n)) o.visible = false; });
    this.einmal = true; this.spiele(clip, true, true, c ? (c.duration * 1000) / HIEB_MS : 1);
    return dauer; }
  /** Werken (Handwerk): die erste Bewegung aus wahl, die das Modell hat (eigene Werk-Clips der Figuren-Fabrik, sonst Ersatz); mit url ein Werkzeug in der Hand. Dauer in ms */
  werken(wahl: string[], url = "", links = ""): number { const clip = wahl.find((c) => this.clips.has(c)) || "";
    { const l = links && clip === wahl[0] ? [links] : []; /* das Werkstück passt nur zur eigenen Bewegung (wahl[0]), nicht zum Ersatz */ if (l.join() !== this.links.join()) { this.links = l; this.zeigen(); } }
    if (url) return this.beilHieb(url, clip);
    if (this.gestorben || !this.mixer || !this.wurzel || !clip) return 0; const c = this.clips.get(clip)!;
    this.verdeckt = /^(waffe|schild)/; this.haendeFrei = true; for (const [n, o] of this.teile) if (this.verdeckt.test(n)) o.visible = false; /* Hände frei */
    if (this.beilZurueck) clearTimeout(this.beilZurueck); this.beilZurueck = setTimeout(() => this.beilWeg(), HIEB_MS + 120);
    this.einmal = true; this.spiele(clip, true, true, (c.duration * 1000) / HIEB_MS); return HIEB_MS; }
  /** Beil weg, angelegte Waffe wieder sichtbar */
  beilWeg(): void { if (this.links.length) { this.links = []; this.zeigen(); } const angelte = Boolean(this.angelClip); this.angelClip = null; if (angelte && !this.einmal) this.anwenden(); this.haendeFrei = false; if (this.beilZurueck) { clearTimeout(this.beilZurueck); this.beilZurueck = null; } if (this.beil) this.beil.visible = false; for (const [n, o] of this.teile) if (/^(waffe|schild)/.test(n)) o.visible = this.soll.has(n) && !(this.beil && this.beil.visible); }
  sterben(): number { if (!this.wurzel) return this.ersatz.sterben(); const c = this.clips.get("tod"); if (!c) return 0; this.gestorben = true; this.einmal = false; this.spiele("tod", true); return c.duration * 1000; }
  /** Trinken (Figuren-Fabrik „trinken“, Hand zum Mund) – nur wenn das Modell die Bewegung hat. Zurück: Dauer in ms */
  trinken(): number { if (!this.wurzel || this.gestorben || !this.mixer) return 0; const c = this.clips.get("trinken"); if (!c) return 0; this.einmal = true; this.spiele("trinken", true); return c.duration * 1000; }
  /** Teleport (Abreise, Figuren-Fabrik): Bewegung teleport_weg, Lichtsäule, die Figur vergeht im Licht und bleibt weg. Zurück: Dauer in ms (0 = kein Modell) */
  teleport(): number { if (!this.wurzel || this.gestorben || this.effekt) return 0; this.gestorben = true; this.einmal = false; if (this.clips.has("teleport_weg")) this.spiele("teleport_weg", true);
    const fx = new TeleportEffekt(this.wurzel, TELEPORT_S, 60); fx.gruppe.scale.setScalar(this.hoehe / 1.8); fx.gruppe.visible = true; this.bild.gruppe.add(fx.gruppe); this.effekt = fx;
    this.skala = this.wurzel.scale.x; return TELEPORT_S * 1000; }
  /** Ankunft nach einem Teleport ohne Neuladen der Seite (Freunde, Wegstein): Lichtsäule weg, Figur wieder da (#53). Ohne laufenden Teleport: nichts */
  ankunft(): void { const fx = this.effekt; if (!fx || !this.wurzel) return; fx.weg(); fx.gruppe.removeFromParent(); this.effekt = null;
    this.wurzel.scale.setScalar(this.skala); this.wurzel.visible = true; this.gestorben = false; this.einmal = false; this.anwenden(); }
  sichtbar(an: boolean): void { this.an = an; this.bild.gruppe.visible = an; if (!this.wurzel) this.ersatz.sichtbar(an); }
  /* Bewegungen der Figuren-Fabrik: „gehen“ fürs normale Bewegen, „laufen“ ist dort das Rennen (Sprint). Abgespielt so schnell, dass die Schritte zum Tempo passen
     (Fabrik: Gehen 1,6 m/s, Rennen 4,2 m/s bei 1,8 m; hier 2,0 m, also 1,78 / 4,67 Felder/s: Gehen 2 Felder/s → ×1,12, Sprint 4 Felder/s → ×0,86 – „Felder und Schräge“) */
  /* ───────── Angeln (Phase 3b): die Rute bleibt in der Hand, bis beilWeg; auswerfen → warten (Schleife) → einholen → warten ───────── */
  private angelClip: string | null = null;
  /** Rute (url des Modells) in die Hand und eine Phase des Angelns; Zurück: ob das Modell die Bewegung hat */
  angeln(url: string, phase: "auswerfen" | "warten" | "einholen"): boolean {
    if (this.gestorben || !this.mixer || !this.wurzel) return false; const clip = phase === "warten" ? "angeln_warten" : phase === "einholen" ? "angeln_einholen" : "angeln";
    if (!this.clips.has(clip)) return false;
    if (this.beilZurueck) { clearTimeout(this.beilZurueck); this.beilZurueck = null; } this.verdeckt = /^(waffe|schild)/;
    void this.beilAnhaengen(url).then((b) => { if (!b || this.gestorben || !this.angelClip) return; b.visible = true; for (const [n, o] of this.teile) if (this.verdeckt.test(n)) o.visible = false; });
    this.angelClip = "angeln_warten";
    if (phase === "warten") { this.einmal = false; this.spiele(clip, false); } else { this.einmal = true; this.spiele(clip, true, true); }
    return true; }
  /** #204: Haltung zur Waffe, sofern die Figur die Bewegung hat – Bogen „_bogen“, Zweihänder „_2h“ (auf der Schulter),
   *  Speer und Stab „_aufrecht“ (Figuren 1377a0fc0: Spitze oben, nicht im Boden) – für ruhe, gehen, laufen */
  private mitHaltung(n: string): string { if (!this.held || this.gegner) return n; const ids = this.held.ich && this.waffenQuelle ? this.waffenQuelle() : STARTWAFFEN[this.held.waffe].waffen;
    const a = angriffFuer(ids), z = a === "bogen" ? "_bogen" : a === "hieb2h" ? "_2h" : a === "stich2h" || a === "zauber_stab" ? "_aufrecht" : a === "zauber_buch" ? "_buch" : "";
    return z && this.clips.has(n + z) ? n + z : n; }
  private anwenden() { if (this.angelClip && (this.zustand === "ruhe" || this.zustand === "")) { this.spiele(this.angelClip, false); return; } const z = this.zustand; if (z === "block") this.spiele(this.clips.has("block") ? "block" : "treffer" /* Mooshocker: zuckt zusammen */, true, true);
    else if (z === "rennen") this.spiele(this.mitHaltung("laufen"), false, false, 0.86);
    else if (z === "laufen") { if (this.clips.has("gehen")) this.spiele(this.mitHaltung("gehen"), false, false, 1.12); else this.spiele("laufen", false, false, 0.45); }
    else if (z === "schild_laufen") this.spiele(this.clips.has("schild_laufen") ? "schild_laufen" : "gehen", false); else this.spiele(this.mitHaltung("ruhe"), false, false, RUHE_TEMPO); } /* Ruhe-Bewegung doppelt so lang (26.11.2026) */
  /* ───────── #204 Sehne spannen: Bögen mit Spann-Form „Draw“ (json sehne) – Wert = (Abstand Zughand–Bogenfaust − ruhe_m) / weg_m, 0…1 ───────── */
  private sehnen: { n: string; netze: THREE.Mesh[]; i: number; ruhe: number; weg: number }[] = [];
  private sehneMerken(id: string, quelle: THREE.Object3D, t: THREE.Object3D): void { const V = this.V; if (!V) return;
    const basis = Object.keys(V.teile).filter((k) => id === k || id.startsWith(k + ".")).sort((a, b) => b.length - a.length)[0], S = basis ? V.teile[basis].sehne : undefined; if (!S) return;
    let i = -1; quelle.traverse((o) => { const m = o as THREE.Mesh; if (i < 0 && m.isMesh && m.morphTargetDictionary && S.form in m.morphTargetDictionary) i = m.morphTargetDictionary[S.form]; });
    const netze: THREE.Mesh[] = []; t.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.morphTargetInfluences && m.morphTargetInfluences.length) netze.push(m); });
    if (netze.length) this.sehnen.push({ n: teil(id), netze, i: Math.max(0, i), ruhe: S.ruhe_m, weg: S.weg_m }); }
  private sehneSpannen(): void { const w = this.wurzel; if (!w || !this.sehnen.length) return; let r: THREE.Object3D | null = null, l: THREE.Object3D | null = null;
    w.traverse((o) => { if (!(o as THREE.Bone).isBone) return; if (!r && RECHTE_HAND.test(o.name)) r = o; else if (!l && LINKE_HAND.test(o.name)) l = o; }); if (!r || !l) return;
    const a = new THREE.Vector3(), b = new THREE.Vector3(); (r as THREE.Object3D).getWorldPosition(a); (l as THREE.Object3D).getWorldPosition(b); const abstand = a.distanceTo(b) / Math.max(1e-6, w.scale.x);
    /* nur beim Schuss, solange die Zughand an der Sehne ist (UEBERGABE.md: etwa 27 % bis 69 % der Bewegung „bogen“) – in Ruhe, beim Gehen und nach dem Lösen bleibt sie entspannt */
    const ak = this.aktion, anteil = ak && this.name === "bogen" ? ak.time / Math.max(1e-6, ak.getClip().duration) : -1, schuss = anteil >= SEHNE_VON && anteil <= SEHNE_BIS;
    for (const s of this.sehnen) { const wert = schuss ? Math.min(1, Math.max(0, (abstand - s.ruhe) / s.weg)) : 0; for (const m of s.netze) m.morphTargetInfluences![s.i] = wert; } }
  private spiele(name: string, einmal: boolean, halten = einmal, tempo = 1, ab = 0) { const c = this.clips.get(name), m = this.mixer; if (!c || !m) return; if (this.name === name && !einmal) { if (this.aktion) this.aktion.timeScale = tempo; return; }
    const neu = m.clipAction(c); neu.reset(); neu.setLoop(einmal ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); neu.clampWhenFinished = halten; neu.timeScale = tempo; if (ab > 0) neu.time = Math.min(ab, c.duration - 0.01); /* Boss-Treffer: ab hier */
    if (this.aktion && this.aktion !== neu) neu.crossFadeFrom(this.aktion, 0.12, false); neu.play(); this.aktion = neu; this.name = name; }
  /** weiterrechnen; der Blick dreht weich zur Laufrichtung (Modell schaut nach +z, also Süden) */
  /* ───────── Geladene Waffe „(s)“ (Phase 5b, #47): violettes Splitterleuchten an der sichtbaren Waffe, solange sie Ladungen hat ───────── */
  private aufladungFx: Aufladung | null = null; private aufladungTeil: THREE.Object3D | null = null;
  /** an: die sichtbare Waffe leuchtet; rest (0…1): unter 0,2 flackert es (gleich leer) */
  aufladen(an: boolean, rest = 1): void { const w = an ? [...this.teile].find(([n, o]) => /^waffe/.test(n) && o.visible) : undefined;
    if (!an || !w || !this.wurzel || (this.aufladungFx && this.aufladungTeil !== w[1])) { if (this.aufladungFx) { this.aufladungFx.entfernen(); this.aufladungFx = null; this.aufladungTeil = null; } if (!an || !w || !this.wurzel) return; }
    if (!this.aufladungFx) { this.aufladungFx = new Aufladung(w[1], this.wurzel, SPLITTER_VIOLETT, { zart: true }); this.aufladungTeil = w[1]; }
    this.aufladungFx.rest = rest; }
  schritt(dtMs: number, gieren: number): void {
    if (!this.wurzel) { this.ersatz.schritt(dtMs, gieren); return; } if (!this.an) return; const dt = dtMs / 1000;
    if (this.aufladungFx) this.aufladungFx.weiter(dt);
    if (this.held && this.held.ich) this.zeigen(); /* angelegte Waffen können sich ändern (Ausrüstung) */
    const ziel = Math.atan2(Math.cos(this.blickW), Math.sin(this.blickW)); let d = ziel - this.dreh; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    this.dreh += d * Math.min(1, dt * 12); this.wurzel.rotation.y = this.dreh; if (this.mixer) this.mixer.update(dt); this.sehneSpannen();
    const fx = this.effekt; if (fx) { fx.weiter(dt); this.wurzel.scale.multiplyScalar(this.skala); /* der Effekt zieht die Figur schmal und lang (Maßstab 1) – hier auf die Weltgröße */ this.wurzel.visible = !fx.vergangen; } }
  /** Darsteller-Schnittstelle (darsteller.ts): kann Werkzeug schwingen (beilHieb, angeln …) */ readonly werkzeug = true;
  /** Darsteller-Schnittstelle: angelegte Teile wechseln – die three-Figur liest sie selbst aus ihrer Quelle (waffenQuelle), hier nichts zu tun */ ausruesten(_teile: string[]): void { /* siehe Quelle */ }
  entfernen(szene: THREE.Scene = this.szene): void { if (this.amulett && this.amulett.obj) this.amulett.obj.traverse((m) => { const g = (m as THREE.Mesh).geometry; if (g) g.dispose(); }); this.weg = true; szene.remove(this.bild.gruppe); this.ersatz.entfernen(szene); if (this.mixer) this.mixer.stopAllAction(); for (const m of this.mats) m.dispose(); }
}
/** Figur eines Helden: mit eigenem Aussehen als 3D-Modell (wenn eingeschaltet), sonst das bisherige Bild */
export function heldenFigur3D(szene: THREE.Scene, figur: string, hoehe: number, eigen?: (Held & { ich?: boolean }) | null, quelle?: (() => string[]) | null): FigurLeinwand | Held3D {
  /* ohne eigenes Aussehen (Gast, ältere Mitspieler): der Basismann im Standardaussehen statt des alten Heldenbilds */
  return held3dAn() ? new Held3D(szene, hoehe, eigen || STANDARD, quelle) : new FigurLeinwand(szene, figur, hoehe, eigen, quelle); }
export type FigurArt = FigurLeinwand | Held3D;
/** Höhe, auf die sich die Skalierung eines Gegnermodells bezieht: modellHoehe (echte Größe im glb) oder die bisherige Grundgröße 1,8 */
export const gegnerModellHoehe = (g?: { modellHoehe?: number } | null, json?: number | null): number =>
  (g && typeof g.modellHoehe === "number" && g.modellHoehe > 0.05 ? g.modellHoehe : typeof json === "number" && json > 0.05 ? json : 1.8);
/** Standhöhe aus der json des Modells (Figuren 05.12.: „hoehe“ in Metern, in Ruhe, ohne Effektgeometrie – Effektnetze liegen bis −8 m unter dem Boden,
 *  darum nicht per Box3 messen). Je Datei einmal; fehlt sie oder die Angabe: null (dann 1,8 wie bisher). */
export interface ModellJson { hoehe: number | null; /** Bewegung → Treffpunkt in Sekunden */ treffer: Record<string, number>; /** #240: Variante → sichtbare Teile */ varianten: Record<string, string[]> }
/** aus der json: Standhöhe und Treffpunkte (aktionen.<name>.mehr.treffer = Bild, rate Bilder/s) */
export function modellJsonLesen(j: unknown): ModellJson { const o = (j || {}) as { hoehe?: unknown; varianten?: unknown; aktionen?: Record<string, { rate?: number; mehr?: { treffer?: number } }> }, treffer: Record<string, number> = {}, varianten: Record<string, string[]> = {};
  if (o.varianten && typeof o.varianten === "object") for (const [n, l] of Object.entries(o.varianten as Record<string, unknown>)) if (Array.isArray(l)) varianten[n] = l.filter((x): x is string => typeof x === "string");
  for (const [n, a] of Object.entries(o.aktionen || {})) { const t = a && a.mehr && a.mehr.treffer; if (typeof t === "number" && t >= 0) treffer[n] = t / (a.rate && a.rate > 0 ? a.rate : 24); }
  return { hoehe: typeof o.hoehe === "number" ? o.hoehe : null, treffer, varianten }; }
const modellJsons = new Map<string, Promise<ModellJson | null>>();
function modellJson(datei: string): Promise<ModellJson | null> { let p = modellJsons.get(datei);
  if (!p) { p = fetch(MODELLE + datei + ".json").then((r) => (r.ok ? r.json() : null)).then((j) => (j ? modellJsonLesen(j) : null), () => null); modellJsons.set(datei, p); }
  return p; }
/** #240: welche Teile (Knotennamen wie im glb, ohne Punkte) ein Gegner zeigt – null: alle wie bisher (keine Angabe oder unbekannte Variante) */
export function gegnerTeileSichtbar(g: { variante?: string; teile?: string[] }, varianten: Record<string, string[]>): Set<string> | null {
  const l = g.teile || (g.variante ? varianten[g.variante] : undefined); if (!l) { if (g.variante) console.warn("Gegner-Variante fehlt in der json:", g.variante); return null; }
  return new Set(l.map(teil)); }
/** So lange nach dem Schaden (Ereignis „hieb“) ist der Treffpunkt eines Angriffs zu sehen (Sekunden) */
export const TREFFER_NACH = 0.12;
/** Boss-Treffer (Integration 05.12.): Angriff – ab welcher Stelle der Clip läuft (Treffpunkt kurz nach dem Schaden, dann in eigenem Tempo) */
export const angriffAb = (treffer: number | undefined): number => (typeof treffer === "number" ? Math.max(0, treffer - TREFFER_NACH) : 0);
/** Ansage: Tempo, damit der Treffpunkt am Ende des Vorlaufs liegt (0,25…4); ohne Angaben 1 */
export const ansageTempo = (treffer: number | undefined, vorlauf: number | undefined): number =>
  typeof treffer === "number" && treffer > 0 && typeof vorlauf === "number" && vorlauf > 0 ? Math.min(4, Math.max(0.25, treffer / vorlauf)) : 1;
/** Gegner mit 3D-Modell (img/figuren-echt3d/): bis geladen das bisherige Bild der Fabrik */
const GEGNER3D: Record<string, { datei: string; angriff: string; ersatz: string; mass?: number; /** Höhe des Modells im glb (Einheiten), wenn es nicht in der Grundgröße 1,8 gebaut ist (Integration 05.12.: neue Bosse in echter Größe) – dann gilt MONSTER.hoehe (bzw. mass) als Zielhöhe */ modellHoehe?: number;
  /** #240: Modell mit mehreren Waffen als Teilen (deserteur3d …): sichtbar nur die Teile dieser Variante (json „varianten“) bzw. diese Teile – alle übrigen Teile aus */ variante?: string; teile?: string[]; /** Angriffsbewegung je Stil (Stilwechsel) */ stile?: string[]; /** #160: Bewegung unter anderem Namen, z. B. { ruhe: "kreisen" } */ namen?: Record<string, string>; /** Bewegungen in der Luft (nach „schweben“, bis „landen“) – vorher gelten `namen` */ flug?: Record<string, string> }> = { bandit_dolch: { datei: "bandit_baukasten3d", variante: "messerstecher", angriff: "stich", ersatz: "gegner.bandit.v003" },
  /* Mooshocker: Modell in echter Größe (0,7 m hoch) im Maßstab der Helden (2,0 m statt 1,8 m); die Gegnerhöhe (Name, Lebensbalken) kommt aus MONSTER.hoehe */
  mooshocker: { datei: "mooshocker3d", angriff: "kopfstoss", ersatz: "gegner.bandit.v003", mass: 2.0 },
  /* #193 (Figuren ce2698f22, 59bc605bd, 18420751a): live sichtbare Gegner, bisher nur als 2D-Bild – die Junge Kröte nutzt das Modell der Riesenkröte (Höhe aus MONSTER.hoehe) */
  schlammkroete: { datei: "schlammkroete3d", angriff: "zunge", ersatz: "gegner.bandit.v003" },
  kroetchen: { datei: "schlammkroete3d", angriff: "zunge", ersatz: "gegner.bandit.v003" },
  irrlicht: { datei: "irrlicht3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  moorleiche: { datei: "moorleiche3d", angriff: "faustschlag", ersatz: "gegner.bandit.v003" },
  /* #193 Kampfkarten-Gegner (Figuren a55ccf063, ee75623d2, 137ab6847) – der Kornsack greift nicht an */
  alte_unke: { datei: "alte_unke3d", angriff: "zunge", ersatz: "gegner.bandit.v003" },
  kornsack: { datei: "kornsack3d", angriff: "treffer", ersatz: "gegner.bandit.v003" },
  alwine: { datei: "alwine3d", angriff: "zauber", ersatz: "gegner.bandit.v003" },
  /* #190 Ankerholm (Figuren fcd9aac98): Plünderer mit Axt, der Schwarze Ole mit Zweihänder (Rundumschlag: Bewegung „rundumschlag“) */
  pluenderer: { datei: "bandit_baukasten3d", variante: "messerstecher", angriff: "stich", ersatz: "gegner.bandit.v003" },
  schwarzer_ole: { datei: "bandit3d_schwarzer_ole", angriff: "hieb2h", ersatz: "gegner.bandit.v003" },
  waldgolem: { datei: "waldgolem3d", angriff: "faustschlag", ersatz: "gegner.bandit.v003" },
  /* Phase 4 (#24): Banditen-Varianten und Hauptmann Rotmantel – eigene Modelle der Figuren-Fabrik, mit echtzeit=1 exportiert (Tempo stimmt) */
  /* Figuren 07.12.: ein Bandit-Baukasten, Waffen als Teile (#240) – Schwarzer Ole behält sein Modell */
  bandit_spaeher: { datei: "bandit_baukasten3d", variante: "bogenschuetze", angriff: "bogen", ersatz: "gegner.bandit.v003", namen: { ruhe: "ruhe_bogen", gehen: "gehen_bogen" } },
  bandit_schlaeger: { datei: "bandit_baukasten3d", variante: "schwertkaempfer", angriff: "hieb1h", ersatz: "gegner.bandit.v003" },
  bandit_armbrust: { datei: "bandit_baukasten3d", variante: "armbrustschuetze", angriff: "schiessen", ersatz: "gegner.bandit.v003" },
  rotmantel: { datei: "banditenboss3d", angriff: "hieb2h", ersatz: "gegner.bandit.v003", modellHoehe: 2.28 /* neues Modell 2.29 m, altes 1.81: Größe im Spiel wie bisher */ },
  kuh: { datei: "kuh3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 },
  zielscheibe: { datei: "zielscheibe3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 },
  /* #190 Übungspuppen (Ankerholm): die statischen Puppen-Modelle von Figuren (img/objekte3d/ankerholm/uebungspuppe_<farbe>.glb, ohne Bewegungen – sie stehen still; mass 1.8 = Maßstab 1 wie das Weltobjekt).
     datei hängt an MODELLE ("../img/figuren-echt3d/"), ein relativer Pfad führt zu objekte3d; am Handy erst .mobil.glb, sonst diese Datei */
  puppe_nah: { datei: "../objekte3d/ankerholm/uebungspuppe_rot", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 1.8 }, puppe_fern: { datei: "../objekte3d/ankerholm/uebungspuppe_gruen", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 1.8 }, puppe_magie: { datei: "../objekte3d/ankerholm/uebungspuppe_blau", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 1.8 },
  /* Phase 6 (#26): der Rabenorden (Figuren #20). Federmutter: Angriffsbewegung je Stil (MonsterDef.stile: Stab, Bogen, Speer) */
  moorrabe: { datei: "moorrabe3d", angriff: "sturz", ersatz: "gegner.bandit.v003" },
  rabenpriester_novize: { datei: "rabenpriester_novize3d", angriff: "zauber_stab", ersatz: "gegner.bandit.v003" },
  rabenpriester_akoluth: { datei: "rabenpriester_akoluth3d", angriff: "bogen", ersatz: "gegner.bandit.v003" },
  rabenpriester_akoluth_speer: { datei: "rabenpriester_akoluth_speer3d", angriff: "stich2h", ersatz: "gegner.bandit.v003" },
  kerkermeister: { datei: "kerkermeister3d", angriff: "stich2h", ersatz: "gegner.bandit.v003" }, /* C3: eigenes Modell mit Hellebarde */
  federmutter: { datei: "rabenpriester_federmutter3d", angriff: "zauber_stab", stile: ["zauber_stab", "bogen", "stich2h"], ersatz: "gegner.bandit.v003", modellHoehe: 3.73 /* neues Modell 3.75 m, altes 1.81: Größe im Spiel wie bisher */ },
  oberster_rabenpriester: { datei: "oberster_rabenpriester3d", angriff: "doppelhieb", ersatz: "gegner.bandit.v003", mass: 2.2, modellHoehe: 2.17 /* Modell 3.02 m; Nutzer 08.12.: menschlicher Boss nur wenig größer als der Held, höchstens 2 m */ },
  /* Phase 7 (#40): Graufurt, Ostufer, Turm (Figuren #37) */
  schlickkrebs: { datei: "schlickkrebs3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  splitterreiher: { datei: "splitterreiher3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  turmwaechter: { datei: "turmwaechter3d", angriff: "stich2h", ersatz: "gegner.bandit.v003" },
  gruenlicht: { datei: "gruenlicht3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  /* Phase 8 (#58): Fahle Weiten und Grauwacht (Figuren #51, Modelle auf dem Figuren-Zweig) */
  heidewolf: { datei: "heidewolf3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  rudelfuehrer: { datei: "rudelfuehrer3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  wiedergaenger: { datei: "wiedergaenger3d", angriff: "stich2h", ersatz: "gegner.bandit.v003" },
  deserteur_schwert: { datei: "deserteur3d", variante: "deserteur_schwert", angriff: "stich", ersatz: "gegner.bandit.v003" }, /* Figuren 07.12.: ein Modell, Waffen als Teile (#240) – Schild + Dolch */
  deserteur_armbrust: { datei: "deserteur3d", variante: "deserteur_armbrust", angriff: "schiessen", ersatz: "gegner.bandit.v003" },
  tjark: { datei: "tjark3d", angriff: "hieb2h", ersatz: "gegner.bandit.v003", modellHoehe: 3.18 /* neues Modell 3.2 m, altes 1.81: Größe im Spiel wie bisher */ },
  grabwaechter: { datei: "grabwaechter3d", angriff: "stich2h", ersatz: "gegner.bandit.v003" },
  grauer_hauptmann: { datei: "grauer_hauptmann3d", angriff: "stich2h", ersatz: "gegner.bandit.v003", modellHoehe: 3.28 /* neues Modell 3.3 m, altes 1.81: Größe im Spiel wie bisher */ },
  /* Phase 9 (#86): Glutsande und der versandete Tempel (Figuren #75; bis die Modelle da sind, der Ersatz) */
  sandkriecher: { datei: "sandkriecher3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  glutskorpion: { datei: "glutskorpion3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  karawanenraeuber_saebel: { datei: "wuestenkaempfer3d", variante: "saebelkaempfer", angriff: "hieb1h", ersatz: "gegner.bandit.v003" }, /* Figuren 07.12.: Wüstenkämpfer, Säbel + Schild */
  karawanenraeuber_bogen: { datei: "wuestenkaempfer3d", variante: "bogenschuetze", angriff: "bogen", ersatz: "gegner.bandit.v003", namen: { ruhe: "ruhe_bogen", gehen: "gehen_bogen" } },
  glutgeist: { datei: "glutgeist3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  /* Etappe 1 (Nutzer 07.12.): die zwei neuen Bosse – Modelle von Figuren (img/figuren-echt3d/sandfuerst3d.*, turmmeister3d.*); ohne diese Einträge stand der Ersatz im Spiel */
  sandfuerst: { datei: "sandfuerst3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  turmmeister: { datei: "turmmeister3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  sandmutter: { datei: "sandmutter3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.4, modellHoehe: 1.71 /* neues Modell 4.78 m, altes 5.03: Größe im Spiel wie bisher */ },
  /* Phase 10 (#92): Smaragdküste und Klippenhöhlen (Figuren #83, Modelle auf dem Figuren-Zweig) – Seevogel 1,4-mal so groß wie der Moorrabe, der Wrackkapitän durchscheinend */
  strandkrabbe: { datei: "strandkrabbe3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  riesenkrabbe: { datei: "riesenkrabbe3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  seevogel: { datei: "seevogel3d", angriff: "sturz", ersatz: "gegner.bandit.v003" },
  strandraeuber_saebel: { datei: "strandraeuber_saebel3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  strandraeuber_armbrust: { datei: "strandraeuber_armbrust3d", angriff: "schiessen", ersatz: "gegner.bandit.v003" },
  mangrovenlurch: { datei: "mangrovenlurch3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  wrackkapitaen: { datei: "wrackkapitaen3d", angriff: "angriff", ersatz: "gegner.bandit.v003", modellHoehe: 3.09 /* neues Modell 3.31 m, altes 1.93: Größe im Spiel wie bisher */ },
  /* Süden (#126/#127, Figuren #121): Gegner und Tiere vom Figuren-Zweig */
  feldhase: { datei: "feldhase3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  kraehenschwarm: { datei: "kraehe3d", angriff: "sturz", ersatz: "gegner.bandit.v003" },
  wildbienen_schwarm: { datei: "wildbienen3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  schilfkroete: { datei: "schilfkroete3d", angriff: "kopfstoss", ersatz: "gegner.bandit.v003" },
  fuchs: { datei: "fuchs3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  wildschwein: { datei: "wildschwein3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  wegelagerer_knueppel: { datei: "wegelagerer_knueppel3d", angriff: "angriff_axt", ersatz: "gegner.bandit.v003" },
  wegelagerer_schleuder: { datei: "wegelagerer_schleuder3d", angriff: "dolchwurf", ersatz: "gegner.bandit.v003" },
  steinschlucker: { datei: "steinschlucker3d", angriff: "faustschlag", ersatz: "gegner.bandit.v003" },
  graupelz: { datei: "graupelz3d", angriff: "angriff", ersatz: "gegner.bandit.v003" },
  schaf: { datei: "schaf3d", angriff: "treffer", ersatz: "gegner.bandit.v003" },
  ente: { datei: "ente3d", angriff: "laufen", ersatz: "gegner.bandit.v003" },
  /* #138: zehn Gegner aus den Modellen des Nutzers (Figuren 8c2ed9b25, Modelle in echter Größe → Heldenmaßstab 2,0); der Drakling folgt als Bodengegner */
  steppenwolf: { datei: "steppenwolf3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 },
  ockerhyaene: { datei: "ockerhyaene3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 },
  hochlandwidder: { datei: "hochlandwidder3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 },
  hochlandbaer: { datei: "hochlandbaer3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 },
  klippenadler: { datei: "klippenadler3d", angriff: "sturz", ersatz: "gegner.bandit.v003", mass: 2.0 },
  /* #160: die Hüter der Hochlande – vorerst Platzhalter aus dem Bestand, bis Figuren die Modelle liefert (#159) */
  /* #160: die Hüter der Hochlande (Figuren 940ff531c, #159): Bewegungen der Ansagen stehen in shared/bosse.ts (Ansage.bewegung) */
  grumhold: { datei: "grumhold3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0, modellHoehe: 1.76 /* neues Modell 3.53 m, altes 3.6: Größe im Spiel wie bisher */ }, felsbrocken_waechter: { datei: "felsbrocken_waechter3d", angriff: "faustschlag", ersatz: "gegner.bandit.v003", mass: 2.0 },
  sturmschwinge: { datei: "sturmschwinge3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0, namen: { ruhe: "am_boden", gehen: "am_boden" }, flug: { ruhe: "kreisen", gehen: "fliegen" } /* erst nach dem Erheben (Ereignis schweben) kreist sie, vorher steht sie am Boden */, modellHoehe: 1.82 /* neues Modell 2.83 m am Boden; altes ≈2,8 ohne Flughöhe (Knochen boden 1,73): Größe im Spiel wie bisher */ },
  frostwitwe: { datei: "frostwitwe3d", angriff: "zauber", ersatz: "gegner.bandit.v003", mass: 2.0, modellHoehe: 3.16 /* neues Modell 3.3 m, altes 1.88: Größe im Spiel wie bisher */ }, eissplitter_waechter: { datei: "eissplitter_waechter3d", angriff: "faustschlag", ersatz: "gegner.bandit.v003", mass: 2.0 },
  bergtroll: { datei: "bergtroll3d", angriff: "faustschlag", ersatz: "gegner.bandit.v003", mass: 2.0 },
  tundraelch: { datei: "tundraelch3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 },
  frostwolf: { datei: "frostwolf3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 },
  eisgolem: { datei: "eisgolem3d", angriff: "faustschlag", ersatz: "gegner.bandit.v003", mass: 2.0 },
  knochenwaechter: { datei: "knochenwaechter3d", angriff: "angriff", ersatz: "gegner.bandit.v003" }, /* Figuren 10.12. (Nutzer: „Ja bitte“): eigenes Modell statt Bandit; Standhöhe aus der json (1,9) */
  drakling: { datei: "drakling3d", angriff: "angriff", ersatz: "gegner.bandit.v003", mass: 2.0 } /* Bodengegner (Figuren 7cd8342fd) */ }; /* Zielscheibe (Phase 2): festes Modell in Metern, ohne Bewegungen (fabrik/waldland_dinge.py) */ /* Kuh in echter Größe (Modell in Metern), wie der Mooshocker */
/** #139: die Modelldatei einer Gegnerart (für das Vorladen beim Einloggen) – oder undefined */
/** Meshy-Modelle (08.12.): Turmwächter und Grabwächter, bemalt und geriggt – vorerst nur in Riftmere Admin, die normalen Welten behalten ihr Modell, bis Julian sie freigibt */
const MESHY_ADMIN: Record<string, string> = { turmwaechter: "turmwaechter3d_meshy", grabwaechter: "grabwaechter3d_meshy" };
const adminWelt = (): boolean => { try { return localStorage.getItem("rift_welt") === "admin"; } catch { return false; } };
const gegnerDef = (typ: string) => { const G = GEGNER3D[typ]; return G && MESHY_ADMIN[typ] && adminWelt() ? { ...G, datei: MESHY_ADMIN[typ] } : G; };
export const gegnerModell = (typ: string): string | undefined => { const G = gegnerDef(typ); return G ? G.datei : undefined; };
export function gegnerFigur3D(szene: THREE.Scene, typ: string, ersatz: string, hoehe: number): FigurArt {
  const G = gegnerDef(typ); return G && held3dAn() ? new Held3D(szene, hoehe, null, null, G) : new FigurLeinwand(szene, ersatz, hoehe, null); }
