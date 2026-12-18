/*
 * Riftmere – Filmmodus für Admins (#212): freie Kamera, Kreisfahrt um den Helden, langsame Fahrten über Wegpunkte, Zeitlupe (nur Darstellung), Namensschilder aus.
 * Nur sichtbar, wenn der Server { t: "film", erlaubt: true } schickt (Konto in rpg_admins). Die Simulation auf dem Server bleibt unberührt.
 * Bedienung baut Oberfläche (filmmodus.ts) gegen window.RIFT_FILM; Stand und Fahrt-Ende kommen als Ereignis „ez-film“.
 *
 * Tasten in der freien Kamera (nur dann, der Held steht so lange): W/A/S/D bzw. Pfeile = schieben, Q/E = tiefer/höher, Umschalt = schneller.
 * Drehen und Abstand wie sonst (rechte Maustaste/zwei Finger, Mausrad), im Filmmodus mit weiteren Grenzen.
 */
import * as THREE from "three";
import { filmAnsichtSetzen, filmPetSetzen } from "../filmansicht";

/** Teleport-Ziel der Admin-Welt (shared/adminziele.ts, ohne Koordinaten) */
export interface AdminZielInfo { id: string; name: string; kategorie: "stadt" | "region" | "splitterstein" | "boss"; region: string; stufe?: number }
let zieleListe: AdminZielInfo[] = [];

export interface FilmPose { x: number; y: number; z: number; gieren: number; neigen: number; abstand: number }
/** Was die Filmkamera vom Motor braucht (Welt3D) */
export interface FilmMotor { ziel: THREE.Vector3; gieren: number; neigen: number; abstand: number; held: { x: number; z: number }; schilder: HTMLElement; zeitMal: number; film: FilmKamera | null }
export interface FilmStand { erlaubt: boolean; an: boolean; frei: boolean; kreis: boolean; fahrt: boolean | "ende"; zeitlupe: number; namen: boolean; aus: FilmAus }
export interface FilmAus { hud: boolean; chat: boolean; minikarte: boolean; namen: boolean }

const weich = (t: number) => t * t * (3 - 2 * t);
/** Winkel auf dem kürzesten Weg mischen */
const winkelMix = (a: number, b: number, t: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };

export class FilmKamera {
  erlaubt = false; an = false; frei = false; namenAn = true;
  aus: FilmAus = { hud: false, chat: false, minikarte: false, namen: false };
  private kreisDaten: { tempo: number; hoehe?: number; abstand?: number } | null = null;
  private fahrtDaten: { punkte: FilmPose[]; dauer: number; t: number; weich: boolean } | null = null;
  private tasten = new Set<string>();
  constructor(private m: FilmMotor) {
    const fang = (an: boolean) => (e: KeyboardEvent) => { if (!this.an || !this.frei) return; const k = e.key.toLowerCase();
      if (!["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) return;
      const t = e.target as HTMLElement | null; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return; /* Chat tippen bleibt */
      if (an) this.tasten.add(k); else this.tasten.delete(k); e.stopImmediatePropagation(); e.preventDefault(); };
    if (typeof window !== "undefined") { window.addEventListener("keydown", fang(true), true); window.addEventListener("keyup", fang(false), true); window.addEventListener("blur", () => this.tasten.clear()); }
  }
  /** Je Bild vor der Kamera. true: die Filmkamera hat das Ziel gesetzt (der Motor folgt dem Helden dann nicht) */
  schritt(dt: number): boolean {
    if (!this.an) return false; const m = this.m;
    if (this.fahrtDaten) { const F = this.fahrtDaten; F.t = Math.min(F.dauer, F.t + dt); const g = F.dauer > 0 ? F.t / F.dauer : 1, n = F.punkte.length - 1, u = (F.weich ? weich(g) : g) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, a = F.punkte[i], b = F.punkte[i + 1];
      m.ziel.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f); m.gieren = winkelMix(a.gieren, b.gieren, f); m.neigen = a.neigen + (b.neigen - a.neigen) * f; m.abstand = a.abstand + (b.abstand - a.abstand) * f;
      if (F.t >= F.dauer) { this.fahrtDaten = null; this.melden("ende"); } return true; }
    if (this.kreisDaten) { const K = this.kreisDaten; m.gieren += K.tempo * dt; if (K.abstand !== undefined) m.abstand = K.abstand; if (K.hoehe !== undefined) m.neigen = K.hoehe; return false; /* Ziel folgt weiter dem Helden */ }
    if (this.frei) { const v = (this.tasten.has("shift") ? 24 : 8) * dt, s = Math.sin(m.gieren), c = Math.cos(m.gieren); let vor = 0, seit = 0, hoch = 0;
      if (this.tasten.has("w") || this.tasten.has("arrowup")) vor -= 1; if (this.tasten.has("s") || this.tasten.has("arrowdown")) vor += 1;
      if (this.tasten.has("a") || this.tasten.has("arrowleft")) seit -= 1; if (this.tasten.has("d") || this.tasten.has("arrowright")) seit += 1;
      if (this.tasten.has("e")) hoch += 1; if (this.tasten.has("q")) hoch -= 1;
      m.ziel.x += (s * vor + c * seit) * v; m.ziel.z += (c * vor - s * seit) * v; m.ziel.y += hoch * v; return true; }
    return false;
  }
  /** Führt die Filmkamera gerade (frei oder Fahrt)? Dann laden die Chunks um das Kameraziel */
  fuehrt(): boolean { return this.an && (this.frei || Boolean(this.fahrtDaten)); }
  /** Grenzen für Abstand und Neigung (im Filmmodus weiter) */
  grenzen(): { abstand: [number, number]; neigen: [number, number] } { return this.an ? { abstand: [1.5, 160], neigen: [0.05, 1.55] } : { abstand: [9, 60], neigen: [0.42, 1.35] }; }
  pose(): FilmPose { const m = this.m; return { x: m.ziel.x, y: m.ziel.y, z: m.ziel.z, gieren: m.gieren, neigen: m.neigen, abstand: m.abstand }; }
  setze(p: FilmPose): void { if (!gueltig(p)) return; const m = this.m; m.ziel.set(p.x, p.y, p.z); m.gieren = p.gieren; m.neigen = p.neigen; m.abstand = p.abstand; }
  stand(fahrt: boolean | "ende" = Boolean(this.fahrtDaten)): FilmStand { return { erlaubt: this.erlaubt, an: this.an, frei: this.frei, kreis: Boolean(this.kreisDaten), fahrt, zeitlupe: this.m.zeitMal, namen: this.namenAn, aus: { ...this.aus } }; }
  melden(fahrt?: "ende"): void { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("ez-film", { detail: this.stand(fahrt) })); }
  /* ---------- Zugang für die Oberfläche (window.RIFT_FILM) ---------- */
  ein(): void { if (!this.erlaubt) return; this.an = true; this.melden(); }
  ausschalten(): void { filmAnsichtSetzen(null); filmPetSetzen(undefined); this.an = false; this.frei = false; this.kreisDaten = null; this.fahrtDaten = null; this.tasten.clear(); this.m.zeitMal = 1; this.namen(true); this.melden(); }
  freiSetzen(an: boolean): void { if (!this.an) return; this.frei = an; if (an) this.kreisDaten = null; this.tasten.clear(); this.melden(); }
  kreis(k: { tempo?: number; hoehe?: number; abstand?: number } | null): void { if (!this.an) return; this.kreisDaten = k ? { tempo: zahl(k.tempo, -2, 2, 0.15), ...(k.hoehe !== undefined ? { hoehe: zahl(k.hoehe, 0.05, 1.55, 0.6) } : {}), ...(k.abstand !== undefined ? { abstand: zahl(k.abstand, 1.5, 160, 20) } : {}) } : null; if (k) { this.frei = false; this.fahrtDaten = null; } this.melden(); }
  fahrt(punkte: FilmPose[], sekunden: number, istWeich = true): void { if (!this.an || !Array.isArray(punkte)) return; const P = punkte.filter(gueltig); if (P.length < 2) return; this.kreisDaten = null; this.fahrtDaten = { punkte: P.map((p) => ({ ...p })), dauer: zahl(sekunden, 0.5, 600, 10), t: 0, weich: istWeich !== false }; this.setze(P[0]); this.melden(); }
  fahrtStopp(): void { if (!this.fahrtDaten) return; this.fahrtDaten = null; this.melden(); }
  zeitlupe(f: number): void { if (!this.an) return; this.m.zeitMal = zahl(f, 0.05, 1, 1); this.melden(); }
  namen(an: boolean): void { this.namenAn = an !== false; this.m.schilder.style.visibility = this.namenAn ? "" : "hidden"; }
  ausblenden(a: Partial<FilmAus>): FilmAus { if (!this.an && a && Object.values(a).some(Boolean)) return { ...this.aus }; this.aus = { hud: Boolean(a && a.hud), chat: Boolean(a && a.chat), minikarte: Boolean(a && a.minikarte), namen: Boolean(a && a.namen) }; this.namen(!this.aus.namen); this.melden(); return { ...this.aus }; }
}
/** Befehl über den Kampfkanal (kampf.ts hört auf „ez-film-befehl“) */
/** Admin-Befehl über die Weltverbindung (client/src/welt.ts hört auf „ez-admin-befehl“) */
const adminBefehl = (m: Record<string, unknown>) => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("ez-admin-befehl", { detail: m })); };
const befehl = (m: Record<string, unknown>) => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("ez-film-befehl", { detail: m })); };
const zahl = (v: unknown, lo: number, hi: number, std: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : std);
const gueltig = (p: FilmPose | null | undefined): p is FilmPose => Boolean(p) && ["x", "y", "z", "gieren", "neigen", "abstand"].every((k) => typeof (p as unknown as Record<string, unknown>)[k] === "number" && Number.isFinite((p as unknown as Record<string, number>)[k]));

/** Die Filmkamera an den Motor hängen und window.RIFT_FILM bereitstellen; der Server schaltet sie mit „film“ frei (welt.ts) */
export function filmAnbinden(m: FilmMotor): FilmKamera {
  const F = new FilmKamera(m); m.film = F;
  const api = { an: () => F.ein(), aus: () => F.ausschalten(), frei: (an: boolean) => F.freiSetzen(an), pose: () => F.pose(), setze: (p: FilmPose) => F.setze(p),
    fahrt: (p: FilmPose[], s: number, w = true) => F.fahrt(p, s, w), fahrtStopp: () => F.fahrtStopp(), kreis: (k: { tempo?: number; hoehe?: number; abstand?: number } | null) => F.kreis(k),
    zeitlupe: (f: number) => F.zeitlupe(f),
    /** Ausrüstung nur zur Ansicht am eigenen Helden ({ brust: "…", waffe: "…" }, null = wieder die echte) – Rückgabe: was gilt */
    ausruestung: (a: Record<string, string | null> | null) => (F.an || !a ? filmAnsichtSetzen(a) : null),
    /** Pet nur zur Ansicht (nagbert | steinbert | rabenkueken | splitterfuchs, null = keins, undefined = das echte) – nur im Filmmodus, ändert nichts am Inventar */
    pet: (id?: string | null) => (F.an || id === undefined ? filmPetSetzen(id) : undefined),
    /** Statisten (Gegnerart, Anzahl bis 30) um den eigenen Helden in der Kampfwelt – der Server prüft Admin; ohne Beute, XP und Wertung */
    statisten: (art: string, anzahl = 1) => { if (F.an) befehl({ t: "film_statisten", art: String(art), anzahl: Number(anzahl) || 1 }); },
    statistenWeg: () => { if (F.an) befehl({ t: "film_statisten_weg" }); },
    /** Spezialangriff für die Kamera (nur Admin-Welt mit Etappe 1): spezial("wirbelwind" | "arkansiegel" | "eisenschuss" | "ranken" | "bruch") macht die Leiste voll und den Angriff immer bereit, ohne passende Waffe; spezial(null) = wieder aus. Danach spezialMarkieren(true), dann zuschlagen */
    spezial: (id: string | null) => { if (F.an) befehl({ t: "film_spezial", id: id === null ? null : String(id) }); },
    /** den nächsten Angriff als Spezialangriff markieren (wie der Knopf in der Oberfläche) */
    /** Held verliert keine Lebenspunkte (nur Admin-Welt, nur im Filmmodus; der Server prüft Admin) */
    unverwundbar: (an = true) => { if (F.an) befehl({ t: "film_unverwundbar", an: an !== false }); },
    /** Held greift den nächsten Gegner selbst an (nur Admin-Welt, nur im Filmmodus) */
    angriff: (an = true) => { if (F.an) befehl({ t: "film_angriff", an: an !== false }); },
    spezialMarkieren: (an = true) => { if (F.an && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("ez-spezial", { detail: { an } })); },
    /** Admin-Welt: Teleport-Ziele (vom Server, zuletzt bekannte Liste; ein Aufruf fragt neu – die neue Liste kommt als ez-film mit detail.ziele) und Sprung (Antwort: ez-film mit detail.teleport "ok"/"fehler" und text) */
    ziele: (): AdminZielInfo[] => { adminBefehl({ t: "admin_ziele" }); return zieleListe.slice(); }, teleport: (id: string) => { if (F.erlaubt) adminBefehl({ t: "admin_teleport", id: String(id) }); }, namen: (an: boolean) => { F.namen(an); F.melden(); }, ausblenden: (a: Partial<FilmAus>) => F.ausblenden(a), stand: () => F.stand() };
  if (typeof window !== "undefined") { (window as unknown as { RIFT_FILM: typeof api }).RIFT_FILM = api;
    window.addEventListener("ez-admin-ziele", (e) => { const d = (e as CustomEvent<{ ok?: boolean; liste?: AdminZielInfo[] }>).detail; if (d && d.ok && Array.isArray(d.liste)) zieleListe = d.liste; window.dispatchEvent(new CustomEvent("ez-film", { detail: { ...F.stand(), ziele: zieleListe.slice() } })); });
    window.addEventListener("ez-admin-teleport", (e) => { const d = (e as CustomEvent<{ ok?: boolean; text?: string; name?: string; id?: string }>).detail || {}; window.dispatchEvent(new CustomEvent("ez-film", { detail: { ...F.stand(), teleport: d.ok ? "ok" : "fehler", text: d.ok ? `Teleport: ${d.name || ""}` : d.text || "Teleport geht nicht.", id: d.id } })); });
    window.addEventListener("ez-film-erlaubt", (e) => { const d = (e as CustomEvent<{ erlaubt?: boolean; studio?: boolean }>).detail; F.erlaubt = Boolean(d && d.erlaubt); if (!F.erlaubt && F.an) F.ausschalten(); else if (F.erlaubt && d && d.studio && !F.an) F.ein(); /* Admin-Welt: gleich an */ else F.melden(); }); }
  return F;
}
