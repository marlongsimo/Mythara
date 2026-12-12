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
      tipp: (t: Treffer) => { this.treffer = t; this.trefferLog("tipp", t); this.klickDaneben(t.px, t.py); if (this.beimTipp) this.beimTipp(t.px, t.py); else if (t.boden && this.beimKlick) this.beimKlick(t.boden.x, t.boden.z); },
      lang: (t: Treffer) => { this.treffer = t; this.trefferLog("lang", t); this.klickDaneben(t.px, t.py); if (this.beimLang) this.beimLang(t.px, t.py); },
      fertig: (d: { id: string; dauer: Record<string, number> }) => { this.clipMs.set(d.id, d.dauer); const f = this.figuren.get(d.id); if (f) f.geladen = true; },
      stelle_bereit: (d: { id: string; versatz: number }) => { this.versatz.set(d.id, d.versatz); },
      geladen: () => { this.ladeschirm = false; },
    };
    const takt = (t: number) => { this.m.rafGap(t); this.senden(); requestAnimationFrame(takt); };
    requestAnimationFrame(takt);
    this.m.anzeigeStarten();
  }
  readonly m = new Messung();

  /** Diagnose (Leitstelle: falscher „Sprechen: Anselm“): was Godot getroffen hat und wo die SEITE diese Figur platziert hat. Weicht die Seitenstelle weit vom Boden-Treffer ab,
   *  zeigt Godot die Figur woanders als die Logik (id vertauscht/verschoben). Ausgabe: console.info + Messfeld (?mess) + __rmTreffer(). */
  private trefferLog(was: string, t: Treffer): void {
    const ich = this.figuren.get("ich")?.pos();
    let weit = 0;
    const teile = t.fig.map((h) => { const k = [`${h.art}:${h.id}`, String(h.id)].find((q) => this.figuren.has(q) || this.stPos.has(q)); const f = k ? this.figuren.get(k) : undefined, q = f ? f.pos() : k ? this.stPos.get(k) : undefined;
      const dd = q && t.boden ? Math.hypot(q.x - t.boden.x, q.y - t.boden.z) : NaN; if (dd > weit) weit = dd;
      const abstand = q && t.boden ? dd.toFixed(1) : "?";
      return `${h.art}:${h.id}${k ? "" : " (Seite kennt id nicht)"} Seite@${q ? q.x.toFixed(1) + "," + q.y.toFixed(1) : "-"} dBoden ${abstand}`; });
    const text = `${was} px ${Math.round(t.px)},${Math.round(t.py)} Boden ${t.boden ? t.boden.x.toFixed(1) + "," + t.boden.z.toFixed(1) : "-"} ich ${ich ? ich.x.toFixed(1) + "," + ich.y.toFixed(1) : "-"} | ${teile.join(" ; ") || "keine Figur"}`;
    this.m.treffer = text; try { console.info("Treffer " + text); } catch { /* egal */ }
    (window as unknown as { __rmTreffer?: () => string }).__rmTreffer = () => text;
    /* Fehlgriff: getroffene Figur/Stelle liegt laut Seite mehr als 3 Felder vom getippten Boden entfernt → einmal je Geste ins rote Feld (console.warn „Tipp-Fehlgriff“, bruecke_app.ts), mit Godots Zeile */
    if (weit > 3) setTimeout(() => { const g = (window as unknown as { __rmGodotZeile?: string }).__rmGodotZeile || "(keine Godot-Zeile)"; try { console.warn("Tipp-Fehlgriff: " + text + " || " + g); } catch { /* egal */ } }, 200);
  }

  /** Ein Tipp/langes Drücken von Godot ist für die Seite ein Klick auf die Welt: Alles, was „Klick daneben schließt“ (Aktionsmenü, Mengenfenster, Tooltips …),
   *  hört auf pointerdown im Fenster (Capture). Wie im Web zuerst schließen, dann erst handeln. Ziel ist body, nicht die Welt-Fläche: deren eigene
   *  Eingabe (Stick, Laufen) läuft über beimTipp/beimLang und darf nicht doppelt ausgelöst werden. */
  private klickDaneben(px: number, py: number): void {
    try { document.body.dispatchEvent(new PointerEvent("pointerdown", { clientX: px, clientY: py, bubbles: true, composed: true, pointerType: "touch", isPrimary: true, button: 0 })); } catch { /* ohne PointerEvent egal */ } }

  /* ── intern ── */
  befehl(b: Befehl): void { this.puffer.push(b); }
  private senden(): void { if (!this.puffer.length) return; const b = bote(), l = this.puffer; this.puffer = []; if (b) { this.m.gesendet(l); b.postMessage(JSON.stringify({ b: l, n: ++this.folge, t: Math.round(performance.now() * 10) / 10 })); } }
  private folge = 0;
  private bildVonGodot(d: { g: number; n: number; a: number; kam: number[]; w?: number; h?: number; fig?: Record<string, number> }): void {
    if (d.fig) this.fussH = d.fig; /* Fußhöhe (Godots y) je Figur-Id, nur für Figuren im Umkreis */
    this.gieren = d.g; this.neigen = d.n; this.abstand = d.a; this.kam = d.kam; this.breite = d.w || innerWidth; this.hoch = d.h || innerHeight;
    this.m.bildGap(performance.now());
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
  private stPos = new Map<string, { x: number; y: number }>();
  stelle(id: string, modell: string, x: number, y: number, o?: StelleOptionen): void { this.stPos.set(id, { x, y }); this.befehl({ t: "st", id, m: modell, x, y, ...(o || {}) }); }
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
  /** zuletzt gesendete Seitenstelle (Weltfelder) */ pos(): { x: number; y: number } { return { x: this.x, y: this.y }; }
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

/** Messung der Bewegung des eigenen Helden (Auftrag Leitstelle: messen statt raten), nur auf der Seite, ohne Eingriff in Godot.
 *  rAF = Abstand der Animationstakte der WebView; Bild = Abstand der Bild-Pakete von Godot; Stelle = Abstand der gesendeten Stellen des Helden und
 *  Sprungweite je Stelle (Felder). Zahlen p50/p95/max der letzten ~240 Werte. Anzeige: URL ?mess, localStorage rm_mess=1 oder __rmMessAn(true);
 *  Text auch über __rmMess(). Batches tragen n (Folge) und t (Seitenzeit ms) für Godots Ankunftsmessung. */
class Messung {
  private raf: number[] = []; private bild: number[] = []; private fs: number[] = []; private sprung: number[] = [];
  private tRaf = 0; private tBild = 0; private tFs = 0; private ex = NaN; private ey = NaN;
  private n = { raf: 0, bild: 0, fs: 0 }; private pro = { raf: 0, bild: 0, fs: 0 }; private zaehlt = performance.now();
  private feld: HTMLElement | null = null; treffer = "";
  private kapp(a: number[]): void { if (a.length > 240) a.splice(0, a.length - 240); }
  rafGap(t: number): void { if (this.tRaf) { this.raf.push(t - this.tRaf); this.kapp(this.raf); } this.tRaf = t; this.n.raf++; }
  bildGap(t: number): void { if (this.tBild) { this.bild.push(t - this.tBild); this.kapp(this.bild); } this.tBild = t; this.n.bild++; }
  gesendet(l: Befehl[]): void {
    for (const b of l) if (b.t === "fs" && b.id === "ich") {
      const t = performance.now(); if (this.tFs) { this.fs.push(t - this.tFs); this.kapp(this.fs); } this.tFs = t; this.n.fs++;
      const x = b.x as number, y = b.y as number; if (!Number.isNaN(this.ex)) { this.sprung.push(Math.hypot(x - this.ex, y - this.ey)); this.kapp(this.sprung); } this.ex = x; this.ey = y;
    }
  }
  private p(a: number[], q: number): number { if (!a.length) return 0; const c = a.slice().sort((u, v) => u - v); return c[Math.min(c.length - 1, Math.floor(q * c.length))]; }
  private z(a: number[], d = 1): string { return a.length ? `${this.p(a, 0.5).toFixed(d)}/${this.p(a, 0.95).toFixed(d)}/${Math.max(...a).toFixed(d)}` : "-"; }
  text(): string {
    return (this.treffer ? this.treffer + "\n" : "") + `rAF ms ${this.z(this.raf)} (${this.pro.raf}/s)\nBild Godot ${this.z(this.bild)} (${this.pro.bild}/s)\nStelle ich ${this.z(this.fs)} (${this.pro.fs}/s)\nSprung Feld ${this.z(this.sprung, 3)}`;
  }
  an(ein: boolean): void { try { localStorage.setItem("rm_mess", ein ? "1" : "0"); } catch { /* egal */ } if (ein) this.anzeigeStarten(); else if (this.feld) { this.feld.remove(); this.feld = null; } }
  anzeigeStarten(): void {
    const w = window as unknown as { __rmMess?: () => string; __rmMessAn?: (e: boolean) => void };
    w.__rmMess = () => this.text(); w.__rmMessAn = (e) => this.an(e);
    let ein = /[?&]mess\b/.test(location.search); try { if (localStorage.getItem("rm_mess") === "1") ein = true; } catch { /* egal */ }
    if (!ein || this.feld || !document.body) return;
    const f = document.createElement("pre"); f.id = "rm-mess";
    f.style.cssText = "position:fixed;left:6px;bottom:6px;z-index:99999;margin:0;padding:4px 6px;font:11px/1.25 monospace;color:#9f9;background:rgba(0,0,0,.6);pointer-events:none;white-space:pre-wrap;max-width:92vw";
    document.body.appendChild(f); this.feld = f;
    setInterval(() => {
      const t = performance.now(), s = (t - this.zaehlt) / 1000;
      if (s >= 1) { this.pro = { raf: Math.round(this.n.raf / s), bild: Math.round(this.n.bild / s), fs: Math.round(this.n.fs / s) }; this.n = { raf: 0, bild: 0, fs: 0 }; this.zaehlt = t; }
      f.textContent = this.text();
    }, 500);
  }
}
