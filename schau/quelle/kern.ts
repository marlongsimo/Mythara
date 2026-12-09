/*
 * Schau-Szenen zum Selbstfilmen – Grundgerüst. Benutzt den echten 3D-Motor des Spiels (client/src/welt3d/motor.ts: Gelände, Bäume,
 * Gebäude, Bewohner, Licht, Nebel, Schatten) und die echten Figuren (held3d.ts). Nur die Kamera-Eingabe ist ersetzt: frei drehen, zoomen, verschieben.
 * Die Seite setzt ihre Basis auf echtzeit/ wie das Spiel (Weltdaten welt3d/…, Modelle ../img/…).
 * Aufnahme-Modus ?auto=1: keine Bedienung, Start sobald alles geladen ist, feste Kamerafahrt (Szene.fahrt), nach Szene.dauer Sekunden
 * window.SZENE_FERTIG = true und console.log("SZENE_FERTIG"). ?format=quer (16:9) bzw. hoch (9:16) legt das Bildformat fest.
 */
import * as THREE from "three";
import { Welt3D } from "../../realtime/client/src/welt3d/motor";
import { heldenFigur3D } from "../../realtime/client/src/welt3d/held3d";
import type { Held } from "../../realtime/shared/aussehen";

export { THREE };
export const HOEHE = 2.0; /* wie spielwelt.ts */
const Q = new URLSearchParams(location.search);
/** Bildwinkel-Faktor für geführte Kameras (?hfov=1.7: Hochkant-Aufnahmen weiter, damit die Figuren im schmalen Bild bleiben; Standard 1) */ export const HFOV = Number(Q.get("hfov")) || 1;
/** Aufnahme-Modus (?auto=1) */ export const AUTO = Q.get("auto") === "1";
export type Figur = ReturnType<typeof heldenFigur3D>;

/* Kamera: die Eingaben des Spiels (nur drehen und zoomen in festen Grenzen) durch freie ersetzen */
(Welt3D.prototype as unknown as { eingaben: () => void }).eingaben = function () { /* siehe Buehne.steuerung */ };

export interface Szene {
  /** Startpunkt (Weltfelder) – dort wird geladen */ x: number; z: number;
  /** Kamera zu Beginn */ gieren: number; neigen: number; abstand: number;
  /** nach dem Laden der Welt: Figuren anlegen; gibt zurück, wann alles geladen ist */ aufbauen(b: Buehne): Promise<void> | void;
  /** je Bild; t = Sekunden seit Start (läuft in Schleife, wenn die Szene es will) */ schritt(b: Buehne, dt: number, t: number): void;
  /** Szene auf Anfang */ zuruecksetzen(b: Buehne): void;
  /** Aufnahme-Modus: Dauer in Sekunden und Kamerafahrt als Stützpunkte [t, gieren, neigen, abstand, (versatz x, z)] (weich dazwischen) */ dauer?: number; fahrt?: Fahrt;
  /** Aufnahme-Modus, einzelne Kameraeinstellungen (?shot=name): Handlung ab Sekunde ab, Länge dauer, Fahrt mit Zeiten ab Shot-Beginn */ shots?: Record<string, { ab: number; dauer: number; kamera: Fahrt; inhalt: string; /** Zeitlupe in diesem Shot: [von, bis (Szenensekunden), Faktor] */ zeitlupe?: [number, number, number] }>;
}
export type Fahrt = number[][];
/** Kamera der Fahrt zur Zeit t: zwischen zwei Stützpunkten weich (smoothstep) */
function fahrtBei(f: Fahrt, t: number): number[] { const voll = (p: number[]) => [p[1], p[2], p[3], p[4] || 0, p[5] || 0]; if (t <= f[0][0]) return voll(f[0]);
  for (let i = 1; i < f.length; i++) if (t <= f[i][0]) { const a = voll(f[i - 1]), b = voll(f[i]), k = (t - f[i - 1][0]) / Math.max(1e-6, f[i][0] - f[i - 1][0]), s = k * k * (3 - 2 * k); return a.map((v, j) => v + (b[j] - v) * s); }
  return voll(f[f.length - 1]); }
/** Aufnahme: gewählter Shot (oder die ganze Fahrt), Beginn der Handlung, Dauer */
function aufnahme(s: Szene): { ab: number; dauer: number; fahrt?: Fahrt; zl?: [number, number, number] } { const sh = Q.get("shot"), S = sh && s.shots ? s.shots[sh] : undefined;
  if (sh && !S) console.warn("Shot unbekannt:", sh, "– vorhanden:", Object.keys(s.shots || {}).join(", "));
  const zl = Q.get("zl") ? (Q.get("zl")!.split(",").map(Number) as [number, number, number]) : S ? S.zeitlupe : undefined; /* ?zl=von,bis,faktor: Zeitlupe für jede Szene */
  return S ? { ab: Number(Q.get("ab") ?? S.ab), dauer: S.dauer, fahrt: S.kamera, zl } : { ab: Number(Q.get("ab") || 0), dauer: s.dauer || 20, fahrt: s.fahrt, zl }; }

let passenNeu = () => {};
export class Buehne {
  motor = new Welt3D(); figuren: Figur[] = []; t = 0; laeuft = false;
  /** Zeitlupe: Faktor für die Szenenzeit (1 = normal, 0,25 = viermal langsamer) – gilt für Handlung, Figuren und Kamerafahrt */ zeitlupe = 1;
  /** echte Sekunden seit dem Laden (für SZENE_FERTIG: die Aufnahme dauert so lange wie angegeben, auch mit Zeitlupe) */ echt = 0;
  /** filmische Kamera (geführt, ersetzt die Spielkamera): je Bild Position, Blickpunkt und Brennweite; null = Spielkamera */
  film: ((t: number) => { pos: THREE.Vector3; ziel: THREE.Vector3; fov?: number } | null) | null = null;
  /** je Bild direkt vor dem Zeichnen (nach der Spielkamera und dem Licht des Motors): Licht, Himmel, Kamera der Szene */ vorBild: (() => void)[] = []; /** Kamera-Verschiebung gegenüber dem Blickpunkt der Szene */ versatz = new THREE.Vector2();
  /** worauf die Kamera schaut (setzt die Szene je Bild, meist der Held) */ blick = { x: 0, z: 0 };
  constructor(private s: Szene) {}
  /** Später in Szenenzeit (Sekunden) – läuft mit der Szene (auch beim Vorspulen und mit angehaltener Uhr) */
  /** Zeitmarke eines Höhepunkts (für die Shot-Liste): console.log("MARKE name t") */
  marke(name: string): void { console.log("MARKE " + name + " " + this.t.toFixed(2)); }
  spaeter(tun: () => void, sek: number): void { this.warten.push({ t: this.t + sek, tun }); } /* Reihenfolge wie setTimeout(tun, …), Zeit in Sekunden */
  private warten: { t: number; tun: () => void }[] = [];
  held(aussehen: Held["aussehen"], teile: string[], waffe: Held["waffe"] = "schwert"): Figur {
    const f = heldenFigur3D(this.motor.szene, "held.krieger", HOEHE, { aussehen, waffe, ich: true }, () => teile); this.figuren.push(f); return f; }
  /** Figur an eine Stelle setzen (Höhe aus dem Gelände) */
  stelle(f: Figur, x: number, z: number): void { f.stelle(x, this.motor.hoehe(x, z), z); }
  async starten(behaelter: HTMLElement, fortschritt: (text: string, anteil: number) => void): Promise<void> {
    const m = this.motor; m.gieren = this.s.gieren; m.neigen = this.s.neigen; m.abstand = this.s.abstand; this.blick = { x: this.s.x, z: this.s.z };
    await m.start(behaelter, this.s.x, this.s.z, (t) => fortschritt(t, 0.3));
    let fertig = false; const A = aufnahme(this.s); this.aufnahmeAb = A.ab;
    let echt0 = 0; const kam = m.kamera;
    m.szene.onBeforeRender = () => { for (const f of this.vorBild) f(); const k = this.film && (this.laeuft || AUTO) ? this.film(this.t) : null; if (!k) return;
      kam.position.copy(k.pos); kam.lookAt(k.ziel); const fov = Math.min(95, (k.fov || 42) * HFOV); if (Math.abs(kam.fov - fov) > 0.01) { kam.fov = fov; kam.updateProjectionMatrix(); } kam.updateMatrixWorld(); m.abstand = Math.max(9, k.pos.distanceTo(k.ziel)); };
    m.beimBild = (dt0) => { this.echt += dt0; if (A.zl) this.zeitlupe = this.t >= A.zl[0] && this.t < A.zl[1] ? A.zl[2] : 1; const dt = dt0 * this.zeitlupe; if (this.laeuft) this.t += dt; this.s.schritt(this, dt, this.t); for (const f of this.figuren) f.schritt(dt * 1000, m.gieren);
      if (this.warten.length) { const jetzt = this.warten.filter((w) => w.t <= this.t); this.warten = this.warten.filter((w) => w.t > this.t); for (const w of jetzt) w.tun(); }
      if (AUTO && this.laeuft && !this.spult) { const st = this.t - A.ab; if (A.fahrt && !this.film) { const k = fahrtBei(A.fahrt, st); [m.gieren, m.neigen, m.abstand] = k; this.versatz.set(k[3], k[4]); }
        if (!echt0) echt0 = this.echt; if (!fertig && this.echt - echt0 >= A.dauer) { fertig = true; (window as unknown as { SZENE_FERTIG: boolean }).SZENE_FERTIG = true; console.log("SZENE_FERTIG"); } }
      m.held.x = this.blick.x + this.versatz.x; m.held.z = this.blick.z + this.versatz.y; };
    fortschritt("Figuren werden geladen …", 0.6); await this.s.aufbauen(this);
    const t0 = performance.now(); while (performance.now() - t0 < 60000) { const fertig = this.figuren.every((f) => !("vollstaendig" in f) || (f as { vollstaendig: boolean }).vollstaendig) && m.nahGebaut();
      if (fertig) break; await new Promise((r) => setTimeout(r, 200)); }
    m.ladeschirm = false; this.steuerung(m.r.domElement); passenNeu(); fortschritt("Bereit", 1); }
  zuruecksetzen(): void { this.t = 0; this.warten = []; this.s.zuruecksetzen(this); }
  aufnahmeAb = 0; private spult = false;
  /** Aufnahme ab einer Zeitmarke: die Handlung bis dahin ohne Bild vorspulen (Schritte zu 1/30 s), danach liegengebliebene Einblendungen weg */
  vorspulen(bis: number): void { if (bis <= 0) return; this.spult = true; const m = this.motor, dt = 1 / 30; for (let i = 0; i < bis * 120 + 5 && this.t < bis - 1e-6; i++) m.beimBild!(Math.min(dt, bis - this.t) / this.zeitlupe); /* höchstens so viele Schritte: setzt sich die Szene am Schleifenende zurück, endet das Spulen trotzdem */ this.spult = false;
    document.querySelectorAll(".ez-splat, .ez-zahl3d, .ez-blase3d, #ez-xpdrops > *").forEach((e) => e.remove()); }
  /** freie Kamera: linke Maus/ein Finger drehen, rechte Maus oder Umschalt/zwei Finger verschieben, Rad/zwei Finger zoomen */
  private steuerung(el: HTMLElement): void {
    const m = this.motor, finger = new Map<number, { x: number; y: number }>(); let art = "", lx = 0, ly = 0, pinch = 0, mx = 0, my = 0;
    const schieben = (dx: number, dy: number) => { const k = m.abstand * 0.0016, c = Math.cos(m.gieren), s = Math.sin(m.gieren); this.versatz.x += (-dx * c - dy * s) * k; this.versatz.y += (dx * s - dy * c) * k; };
    const drehen = (dx: number, dy: number) => { m.gieren -= dx * 0.006; m.neigen = Math.max(0.05, Math.min(1.5, m.neigen + dy * 0.004)); };
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => { el.setPointerCapture(e.pointerId);
      if (e.pointerType === "touch") { finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (finger.size === 2) { const [a, b] = [...finger.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); mx = (a.x + b.x) / 2; my = (a.y + b.y) / 2; } return; }
      art = e.button === 2 || e.button === 1 || e.shiftKey ? "schieben" : "drehen"; lx = e.clientX; ly = e.clientY; e.preventDefault(); });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") { const alt = finger.get(e.pointerId); if (!alt) return; finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (finger.size === 1) drehen(e.clientX - alt.x, e.clientY - alt.y);
        else if (finger.size === 2) { const [a, b] = [...finger.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
          if (pinch) m.abstand = Math.max(2.5, Math.min(70, m.abstand * pinch / d)); schieben(cx - mx, cy - my); pinch = d; mx = cx; my = cy; } return; }
      if (!art) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; if (art === "drehen") drehen(dx, dy); else schieben(dx, dy); });
    const los = (e: PointerEvent) => { finger.delete(e.pointerId); if (finger.size < 2) pinch = 0; art = ""; };
    el.addEventListener("pointerup", los); el.addEventListener("pointercancel", los);
    el.addEventListener("wheel", (e) => { e.preventDefault(); m.abstand = Math.max(2.5, Math.min(70, m.abstand * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
    addEventListener("keydown", (e) => { if (e.key === "r" || e.key === "R") { this.versatz.set(0, 0); m.gieren = this.s.gieren; m.neigen = this.s.neigen; m.abstand = this.s.abstand; } });
  }
}

/** Seite: Startkarte (Figur, Format, Start), danach nur das Bild. Esc oder Doppelklick holt die Karte zurück. */
export function seite(s: Szene, optionen: { geschlecht?: boolean } = {}): Buehne {
  const $ = (id: string) => document.getElementById(id) as HTMLElement;
  let b = new Buehne(s); const buehne = $("buehne"); let format = Q.get("format") === "hoch" || Q.get("format") === "quer" ? Q.get("format")! : "auto";
  /* Einblendungen des Spiels (Aufstiegs-Banner, XP-Anzeige) hängen sich an body – in die Bühne holen, damit sie im gefilmten Bild liegen
     (die Bühne ist verschoben, fixierte Kinder richten sich daher nach ihr) */
  new MutationObserver(() => { for (const id of ["ez-stufe", "ez-xpdrops"]) void id; for (const e of [document.getElementById("ez-stufe"), document.getElementById("ez-xpdrops"), document.querySelector(".ez-handel")] as (HTMLElement | null)[]) { if (e && e.parentElement !== buehne) buehne.appendChild(e); } }).observe(document.body, { childList: true });
  const FB = Number(Q.get("b")) || 0, FH = Number(Q.get("h")) || 0; /* feste Bildgröße in Bildpunkten (?b=1920&h=1080), Pixelverhältnis 1 */
  const passen = () => { const W = innerWidth, H = innerHeight; let w = W, h = H; if (FB && FH) { buehne.style.width = FB + "px"; buehne.style.height = FH + "px"; if (b.motor.r) { b.motor.r.setPixelRatio(1); b.motor.groesse(); } return; }
    if (format === "quer") { w = Math.min(W, H * 16 / 9); h = w * 9 / 16; } else if (format === "hoch") { h = Math.min(H, W * 16 / 9); w = h * 9 / 16; }
    buehne.style.width = w + "px"; buehne.style.height = h + "px"; if (b.motor.r) b.motor.groesse(); };
  addEventListener("resize", passen); passen(); passenNeu = passen;
  for (const [id, f] of [["f-auto", "auto"], ["f-quer", "quer"], ["f-hoch", "hoch"]]) $(id).addEventListener("click", () => { format = f; for (const k of ["f-auto", "f-quer", "f-hoch"]) $(k).setAttribute("aria-pressed", String(k === id)); passen(); });
  const start = $("start") as HTMLButtonElement, karte = $("karte"), hinweis = $("hinweis");
  void b.starten(buehne, (text, anteil) => { $("status").textContent = text; $("balken").style.width = Math.round(anteil * 100) + "%"; if (anteil >= 1) { start.disabled = false; start.textContent = "Start"; } }).catch((e) => { $("status").textContent = "Fehler beim Laden: " + e; console.error(e); });
  start.addEventListener("click", () => { karte.hidden = true; hinweis.hidden = false; setTimeout(() => (hinweis.style.opacity = "0"), 2500); document.body.classList.add("laeuft"); b.zuruecksetzen(); b.laeuft = true; });
  const zeigen = () => { karte.hidden = false; hinweis.hidden = true; hinweis.style.opacity = "1"; document.body.classList.remove("laeuft"); b.laeuft = false; };
  addEventListener("keydown", (e) => { if (e.key === "Escape") zeigen(); });
  buehne.addEventListener("dblclick", zeigen);
  if (AUTO) { karte.hidden = true; hinweis.remove(); document.body.classList.add("auto");
    const warte = () => { if (start.disabled) { requestAnimationFrame(warte); return; } b.zuruecksetzen(); b.laeuft = true; b.vorspulen(b.aufnahmeAb); (window as unknown as { SZENE_LAEUFT: boolean }).SZENE_LAEUFT = true; console.log("SZENE_LAEUFT"); }; warte(); }
  void optionen; (window as unknown as { __b: Buehne }).__b = b;
  return b;
}
