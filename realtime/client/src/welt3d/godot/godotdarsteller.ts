/*
 * GodotDarsteller – Umsetzung der Darsteller-Schnittstelle (../darsteller.ts) über die Brücke zur Godot-App.
 * Rolle Godot-Brücke (B). Ziel-Ort nach Schritt A: realtime/client/src/welt3d/godot/godotdarsteller.ts
 *
 * - Befehle an Godot werden je Bild gebündelt (eine postMessage {b:[…]} je requestAnimationFrame).
 * - Godot schickt je Bild __darsteller.bild({g,n,a,kam,w,h}): Blickwinkel und Sicht-Projektion → aufEbene() rechnet hier, synchron.
 * - Tipp/langes Drücken kommen mit Treffer-Paket; boden()/figurenAm() antworten für genau diese Stelle daraus.
 * - hoehe(): aus einer Höhenfunktion, die die Spiellogik setzt (Chunkdaten liegen im JS) – bis dahin 0.
 */
import type { Darsteller, Figur, FigurArt, Punkt, StelleOptionen, Zustand } from "../darsteller";

/** Ursprung der Godot-Welt in Weltfeldern (Godot-Position = Feld − 6400) */
const GODOT_NULL = 6400;
type Bote = { postMessage(x: unknown): void };
const bote = (): Bote | null => (window as unknown as { webkit?: { messageHandlers?: { godot?: Bote } } }).webkit?.messageHandlers?.godot || null;

type Befehl = Record<string, unknown> & { t: string };
interface Treffer { px: number; py: number; boden: { x: number; z: number } | null; fig: { art: string; id: string | number }[] }

export class GodotDarsteller implements Darsteller {
  gieren = 0; neigen = 0; abstand = 26; ladeschirm = true;
  ausbauDa: (marke: string) => boolean = () => true;
  beimBild: ((dt: number) => void) | null = null;
  beimKlick: ((x: number, z: number) => void) | null = null;
  beimTipp: ((px: number, py: number) => void) | null = null;
  beimLang: ((px: number, py: number) => void) | null = null;
  readonly schilder: HTMLElement = (() => { const e = document.createElement("div"); e.className = "ez-ebene3d"; return e; })();
  /** Höhe des Geländes (setzt die Spiellogik aus den Chunkdaten); Godot rechnet seine Höhe selbst */
  hoeheQuelle: ((x: number, y: number) => number) | null = null;

  private puffer: Befehl[] = [];
  private kam: number[] | null = null; private breite = innerWidth; private hoch = innerHeight;
  private treffer: Treffer | null = null;
  private letztesBild = performance.now();
  private figuren = new Map<string, GodotFigur>();
  private clipMs = new Map<string, Record<string, number>>();
  private versatz = new Map<string, number>();
  private fussH: Record<string, number> = {};
  readonly bildzeitKontext = null;

  constructor() {
    (window as unknown as { __darsteller: unknown }).__darsteller = {
      bild: (d: { g: number; n: number; a: number; kam: number[]; w?: number; h?: number; fig?: Record<string, number> }) => this.bildVonGodot(d),
      tipp: (t: Treffer) => { this.treffer = t; this.klickDaneben(t.px, t.py); if (this.beimTipp) this.beimTipp(t.px, t.py); else if (t.boden && this.beimKlick) this.beimKlick(t.boden.x, t.boden.z); },
      lang: (t: Treffer) => { this.treffer = t; this.klickDaneben(t.px, t.py); if (this.beimLang) this.beimLang(t.px, t.py); },
      fertig: (d: { id: string; dauer: Record<string, number> }) => { this.clipMs.set(d.id, d.dauer); const f = this.figuren.get(d.id); if (f) f.geladen = true; },
      stelle_bereit: (d: { id: string; versatz: number }) => { this.versatz.set(d.id, d.versatz); },
      geladen: () => { this.ladeschirm = false; },
    };
    const takt = () => { this.senden(); requestAnimationFrame(takt); };
    requestAnimationFrame(takt);
  }

  /** Ein Tipp/langes Drücken von Godot ist für die Seite ein Klick auf die Welt: Alles, was „Klick daneben schließt“ (Aktionsmenü, Mengenfenster, Tooltips …),
   *  hört auf pointerdown im Fenster (Capture). Wie im Web zuerst schließen, dann erst handeln. Ziel ist body, nicht die Welt-Fläche: deren eigene
   *  Eingabe (Stick, Laufen) läuft über beimTipp/beimLang und darf nicht doppelt ausgelöst werden. */
  private klickDaneben(px: number, py: number): void {
    try { document.body.dispatchEvent(new PointerEvent("pointerdown", { clientX: px, clientY: py, bubbles: true, composed: true, pointerType: "touch", isPrimary: true, button: 0 })); } catch { /* ohne PointerEvent egal */ } }

  /* ── intern ── */
  befehl(b: Befehl): void { this.puffer.push(b); }
  private senden(): void { if (!this.puffer.length) return; const b = bote(), l = this.puffer; this.puffer = []; if (b) b.postMessage(JSON.stringify({ b: l })); }
  private bildVonGodot(d: { g: number; n: number; a: number; kam: number[]; w?: number; h?: number; fig?: Record<string, number> }): void {
    if (d.fig) this.fussH = d.fig; /* Fußhöhe (Godots y) je Figur-Id, nur für Figuren im Umkreis */
    this.gieren = d.g; this.neigen = d.n; this.abstand = d.a; this.kam = d.kam; this.breite = d.w || innerWidth; this.hoch = d.h || innerHeight;
    const jetzt = performance.now(), dt = Math.min(0.1, (jetzt - this.letztesBild) / 1000); this.letztesBild = jetzt; if (this.beimBild) this.beimBild(dt);
  }
  clipDauer(id: string, clip: string, sonst: number): number { const d = this.clipMs.get(id); return d && typeof d[clip] === "number" ? d[clip] : sonst; }

  /* ── Welt und Kamera ── */
  async start(behaelter: HTMLElement, x: number, y: number): Promise<void> { behaelter.appendChild(this.schilder); this.befehl({ t: "start", x, y }); }
  springen(x: number, y: number): void { this.befehl({ t: "springen", x, y }); }
  private mitteZuletzt = "";
  mitte(x: number, y: number): void { const k = x.toFixed(2) + "," + y.toFixed(2); if (k === this.mitteZuletzt) return; this.mitteZuletzt = k; this.befehl({ t: "mitte", x, y }); } /* nur bei Änderung: die Logik ruft es jedes Bild */
  hoehe(x: number, y: number): number { return this.hoeheQuelle ? this.hoeheQuelle(x, y) : 0; }
  stimmung(ebene: string): void { this.befehl({ t: "stimmung", e: ebene }); }
  ausbauNeu(): void { this.befehl({ t: "ausbau" }); }
  dachAus(an: boolean): void { this.befehl({ t: "dach", an }); }

  bereit(): boolean { return !this.ladeschirm; }
  async vorbereiten(): Promise<void> { /* Godot lädt selbst */ }
  stelleVersatz(id: string): number | null { return this.versatz.get(id) ?? null; }
  stelleGeladen(id: string): boolean { return this.versatz.has(id); }
  /** Fußhöhe einer Figur auf Godots echtem Boden (Godots y; Schilder und Treffer sitzen dann dort), null = unbekannt → hoehe() aus den Chunkdaten */
  fussHoehe(id: string): number | null { const h = this.fussH[id]; return typeof h === "number" ? h : null; }

  /* ── Bildschirm ── */
  aufSeite(x: number, y: number, z: number): Punkt { return this.aufEbene(x, y, z); } /* die Ebene deckt die ganze Seite */
  boden(px: number, py: number): { x: number; z: number } | null { const t = this.treffer; return t && Math.hypot(t.px - px, t.py - py) < 2 ? t.boden : null; }
  figurenAm(px: number, py: number): { art: string; id: string | number }[] { const t = this.treffer; return t && Math.hypot(t.px - px, t.py - py) < 2 ? t.fig : []; }
  /** Weltpunkt → Seite (CSS-Pixel) mit der Sicht-Projektion aus Godot (Spalten-Reihenfolge wie Godots Projection: kam[i*4+j] = Spalte i, Zeile j) */
  aufEbene(x: number, y: number, z: number): Punkt {
    const m = this.kam; if (!m) return null;
    /* Godot rechnet in Feldern MINUS 6400 (Waldmark = Ursprung, ARCHITEKTUR 2); die Seite kennt volle Weltfelder → für die Projektion umrechnen */
    x -= GODOT_NULL; z -= GODOT_NULL;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 1e-6) return null;
    return { x: (cx / cw + 1) / 2 * this.breite, y: (1 - cy / cw) / 2 * this.hoch };
  }

  /* ── Figuren ── */
  figur(id: string, art: FigurArt, hoehe: number): Figur { const f = new GodotFigur(this, id); this.figuren.set(id, f); this.befehl({ t: "fig", id, a: art, h: hoehe }); return f; }
  figurWeg(id: string): void { this.figuren.delete(id); }

  /* ── Dinge und Stellen ── */
  stelle(id: string, modell: string, x: number, y: number, o?: StelleOptionen): void { this.befehl({ t: "st", id, m: modell, x, y, ...(o || {}) }); }
  stelleZustand(id: string, z: { leer?: boolean; moment?: boolean; aktiv?: boolean }): void { this.befehl({ t: "stz", id, ...z }); }
  stelleWeg(id: string): void { this.befehl({ t: "stweg", id }); }
  bodenDing(id: number, bild: string | null, modell: string | null, x: number, y: number): void { this.befehl({ t: "bd", id, bild, modell, x, y }); }
  bodenDingWeg(id: number): void { this.befehl({ t: "bdweg", id }); }
  marke(x: number, y: number): void { this.befehl({ t: "marke", x, y }); }
  markeWeg(): void { this.befehl({ t: "marke", x: null, y: null }); }

  /* ── Effekte ── */
  geschoss(art: "pfeil" | "bolzen" | "zauber" | "feuer", von: string, nach: string, ms: number): void { this.befehl({ t: "gesch", art, von, nach, ms }); }
  effekt(art: string, x: number, y: number, o?: Record<string, unknown>): void { this.befehl({ t: "fx", art, x, y, o: o || {} }); }
  wackeln(staerke: number): void { this.befehl({ t: "wackeln", s: staerke }); }
  wetter(art: "schnee" | "aus", staerke?: number): void { this.befehl({ t: "wetter", art, s: staerke ?? 0 }); }

  /* ── Minikarte: Godot zeichnet den Untergrund in den Kreis unter der durchsichtigen Seite; Marken malt JS (danach) ── */
  private karteZuletzt = "";
  karteZeichnen(ziel: HTMLCanvasElement, felder: number, danach?: () => void): void {
    const c = ziel.getContext("2d"); if (c) c.clearRect(0, 0, ziel.width, ziel.height);
    const kreis = (ziel.parentElement || ziel).getBoundingClientRect(), r = [kreis.left, kreis.top, kreis.width, kreis.height].map((v) => Math.round(v)), k = r.join(",") + "/" + felder;
    if (k !== this.karteZuletzt) { this.karteZuletzt = k; this.befehl({ t: "karte", r, felder: felder / 1.5 }); }
    if (danach) danach(); }
  karteAus(): void { this.karteZuletzt = ""; this.befehl({ t: "karte", r: null, felder: 0 }); }
}

/** Figur-Griff: dieselben Methoden wie FigurArt; Rückgabe-Dauern aus den Clip-Längen, die Godot mit „fertig“ meldet */
class GodotFigur implements Figur {
  blickWinkel = Math.PI / 2; geladen = false; private x = 0; private y = 0;
  constructor(private d: GodotDarsteller, private id: string) {}
  private b(t: string, o: Record<string, unknown> = {}): void { this.d.befehl({ t, id: this.id, ...o }); }
  private tat(was: string, o: Record<string, unknown> = {}): void { this.b("fa", { was, ...o }); }
  stelle(x: number, _y: number, z: number): void { if (x === this.x && z === this.y) return; this.x = x; this.y = z; this.b("fs", { x, y: z }); }
  blick(wx: number, wz: number): void { if (Math.hypot(wx, wz) < 1e-3) return; const w = Math.atan2(wz, wx); if (Math.abs(w - this.blickWinkel) < 1e-3) return; this.blickWinkel = w; this.b("fb", { wx, wz }); }
  richten(wx: number, wz: number): void { this.blick(wx, wz); this.tat("richten"); }
  private zustand: Zustand | "" = ""; private sicht: boolean | null = null; /* Befehle nur bei Änderung: die Logik ruft setze/sichtbar für alle Figuren in jedem Bild (230 Figuren × 60 Bilder) */
  setze(z: Zustand): void { if (z === this.zustand) return; this.zustand = z; this.b("fz", { z }); }
  angriff(): void { this.tat("angriff"); }
  bewegungEinmal(name: string, vorlauf?: number): void { this.tat("einmal", { name, vorlauf: vorlauf ?? 0 }); }
  spezialBewegung(name: string): boolean { this.tat("spezial", { name }); return true; }
  flugSetzen(an: boolean): void { this.tat("flug", { an }); }
  beilHieb(url: string, clipWahl = ""): number { this.tat("beil", { url, clip: clipWahl }); return this.d.clipDauer(this.id, clipWahl || "hieb", 900); }
  werken(wahl: string[], url = "", links = ""): number { this.tat("werken", { wahl, url, links }); return this.d.clipDauer(this.id, wahl[0] || "werken", 1200); }
  beilWeg(): void { this.tat("beilweg"); }
  angeln(url: string, phase: "auswerfen" | "warten" | "einholen"): boolean { this.tat("angeln", { url, phase }); return true; }
  aufladen(an: boolean, rest = 1): void { this.tat("aufladen", { an, rest }); }
  trinken(): number { this.tat("trinken"); return this.d.clipDauer(this.id, "trinken", 900); }
  sterben(): number { this.tat("sterben"); return this.d.clipDauer(this.id, "tod", 1500); }
  teleport(): number { this.tat("teleport"); return 1400; }
  ankunft(): void { this.tat("ankunft"); }
  sichtbar(an: boolean): void { if (an === this.sicht) return; this.sicht = an; this.b("fsicht", { an }); }
  readonly werkzeug = true;
  ausruesten(teile: string[]): void { this.tat("ausruesten", { teile }); }
  stil(nr: number): void { this.tat("stil", { nr }); }
  schritt(): void { /* Godot animiert selbst */ }
  entfernen(): void { this.b("fweg"); this.d.figurWeg(this.id); }
}
