/*
 * Mythara – Sammelberufe in der 3D-Welt: Holzfäller-Bäume (holz3d.ts) und Erzadern (berg3d.ts). Gemeinsamer Ablauf, die Unterschiede stehen in der Einstellung.
 *   · Modelle der Figuren-Fabrik (voll / leer bzw. Stumpf), Wind und pulsierende blaue Adern im Shader (wie echt3d/darsteller.ts).
 *   · Antippen: hingehen und sammeln. Der Held schlägt mit dem Werkzeug aus dem Rucksack; die angelegte Waffe ist so lange weg.
 *   · Aktiver Moment (Kernschlag / Riss): die Adern glühen hell – das Ziel schnell antippen.
 *   · Leer (gefällt / erschöpft) ist ein Ziel für alle, bis es nachwächst. Die Felder der Ziele sperrt das Gehraster (werkzeug/welt/lichtungen.mjs).
 */
import { letzteListe } from "../welt";
import { nachbarfelder, nebenan } from "../../../shared/nebenan";
import { arbeitMelden } from "../arbeit";
import { GEGENSTAENDE } from "../../../shared/gegenstaende";
import { chatSystem } from "../welt";
import { berufDrop } from "../skills";
import { gegenstandUntersuchen } from "../rahmen";
import type { Darsteller, Figur, StelleOptionen } from "./darsteller";

export interface SammelZiel3D { id: string; art: string; x: number; y: number }
export interface SammelDef3D { name: string; level: number; xp: number; ertrag: string; modell: string; /** leer = kein Leer-Modell (verloschen: nichts zu sehen) */ leer: string; /** so hoch über dem Boden (Felder, Seelenlicht) */ schweben?: number; /** Größe im Spiel: Höhe (Baum) bzw. längste Seite (Ader) */ mass: number; /** Tönung (Waldstein) */ farbe?: number; weiblich: boolean }
export interface SammelEinstellung {
  beruf: string; berufName: string; /** Ereignisse aus welt.ts */ ereignis: string; liste: string;
  ziele: SammelZiel3D[]; def: (art: string) => SammelDef3D; bitten: (tat: string, id?: string) => void;
  /** Nachrichtennamen des Servers */ tatErtrag: string; tatMoment: string; grundLeer: string;
  werkzeugUrl: (g: string) => string; werkzeugStandard: string; /** Clip des Werkzeugschlags ("" = Einhand-Hieb) */ clip: string;
  /** #214: nur von den vier angrenzenden Feldern (N, O, S, W) – Holzfällen, Bergbau */ nurNebenan?: boolean;
  /** #213: Reichweite des Werkzeugs (Felder, Mitte des Helden bis Klinge). Gesetzt: beim Sammeln steht die Figur so weit vom Stamm weg, dass die Klinge die Rinde trifft statt im Stamm zu verschwinden */ stammReich?: number;
  /** Größe als Höhe (Bäume) oder längste Seite (Adern) */ massArt: "hoehe" | "laenge"; /** Krone durchsichtig, wenn der Held darunter steht */ durchsicht: boolean; spanFarbe: number;
  /** ohne Modell: selbst gebautes Bild – „wellen“ (Kreise auf dem Wasser, Fischen) oder „erde“ (frisches Erdhäufchen, Würmer) */ prozedural?: "wellen" | "erde"; /** leere (ruhende) Ziele gar nicht antippbar (Fischen: die Fische sind weg, das Wasser ist nur Wasser) */ leerUnsichtbar?: boolean; /** Angeln: Rute bleibt in der Hand (held3d.angeln), Auswerfen beim Start, Einholen beim Fang – nur mit diesem Werkzeug */ angelnMit?: string; /** Ziel gerade für diesen Spieler da? (Wehrkolk nur mit Quest-Schalter) */ sichtbar?: (id: string) => boolean;
  texte: { tun: (d: SammelDef3D) => string; start: (d: SammelDef3D, art: (f: "nom" | "akk" | "ein") => string) => string; moment: string; momentKnopf: string; leerKnopf: string;
    leer: (d: SammelDef3D, art: (f: "nom" | "akk" | "ein") => string) => string; leerAnsehen: (d: SammelDef3D, art: (f: "nom" | "akk" | "ein") => string) => string; einStueck: string; je: string };
}
/** Was ein Sammelberuf von der Spielwelt braucht: den Darsteller (alles Sichtbare), den Standort des Helden, seine Figur und die Frage „ist das Feld frei?“ (Gehraster der Logik) */
export interface SammelUmgebung { d: Darsteller; ort: { x: number; y: number }; figur: Figur | null; frei(x: number, y: number): boolean }
/** da: beim Darsteller angemeldet (nur im Umkreis des Helden – sonst bekäme Godot beim Start alle Stellen der Welt auf einmal) */
interface Bild { z: SammelZiel3D; leer: boolean; da: boolean; modell: string; o: StelleOptionen }
const ANMELDEN = 70, ABMELDEN = 90;
/** Artikel: die/der (Nominativ), die/den (Akkusativ), eine/ein */
const artikel = (weiblich: boolean) => (f: "nom" | "akk" | "ein") => (weiblich ? (f === "ein" ? "eine" : "die") : f === "nom" ? "der" : f === "akk" ? "den" : "ein");

export class SammelWelt {
  private alle = new Map<string, Bild>(); private weg = new Set<string>();
  /** gerade am Sammeln (Ziel-id), Werkzeug (Modell), aktiver Moment bis (performance.now) */
  aktiv: string | null = null; private werkzeug = ""; private angelUrl = ""; private angelt = false; private angelNochmal = 0; private moment: { id: string; bis: number } | null = null;
  constructor(private u: SammelUmgebung, private E: SammelEinstellung) {
    const bereich = E.ereignis.replace(/^ez-/, ""); /* „holz“, „berg“, „kraut“ … – Kennung der Stelle: „<bereich>:<art>“ (Absprache mit der Godot-Brücke) */
    for (const z of E.ziele) { const D = E.def(z.art);
      const o: StelleOptionen = { url: D.modell || undefined, leerUrl: D.leer || undefined, mass: D.mass, massArt: E.massArt, schweben: D.schweben, farbe: D.farbe, form: E.prozedural, durchsicht: E.durchsicht, leerModell: D.leer ? `${bereich}:${z.art}:leer` : undefined };
      this.alle.set(z.id, { z, leer: false, da: false, modell: `${bereich}:${z.art}`, o }); }
    this.umkreis();
    const liste = (d: unknown) => { this.weg = new Set(((d || []) as [string, number][]).map(([id]) => id)); for (const a of this.alle.values()) this.zustand(a); };
    addEventListener(E.liste, (e) => liste((e as CustomEvent).detail)); if (letzteListe(E.liste) !== undefined) liste(letzteListe(E.liste)); /* kam schon vor dem Anlegen (frühe Verbindung) */
    addEventListener(E.ereignis, (e) => this.nachricht((e as CustomEvent).detail)); }
  private get figur(): Figur | null { const f = this.u.figur; return f && f.werkzeug !== false ? f : null; }
  /** leer (gefällt, erschöpft, für diesen Spieler nicht da) → der Darsteller zeigt Stumpf bzw. nichts; nur bei Änderung melden */
  /** Stellen im Umkreis des Helden beim Darsteller an-, entfernte abmelden (wie der Chunk-Radius des three-Motors) */
  private umkreis(): void { const o = this.u.ort;
    for (const a of this.alle.values()) { const d = Math.hypot(a.z.x - o.x, a.z.y - o.y);
      if (!a.da && d < ANMELDEN) { a.da = true; a.leer = false; this.u.d.stelle(a.z.id, a.modell, a.z.x, a.z.y, a.o); this.zustand(a); if (this.moment && this.moment.id === a.z.id) this.u.d.stelleZustand(a.z.id, { moment: true }); }
      else if (a.da && d > ABMELDEN && this.aktiv !== a.z.id) { a.da = false; this.u.d.stelleWeg(a.z.id); } } }
  private zustand(a: Bild) { if (!a.da) return; const leer = this.weg.has(a.z.id) || Boolean(this.E.sichtbar && !this.E.sichtbar(a.z.id)); if (leer !== a.leer) { a.leer = leer; this.u.d.stelleZustand(a.z.id, { leer }); } }
  private nachricht(m: { tat: string; id?: string; werkzeug?: string; text?: string; name?: string; n?: number; xp?: number; splitter?: number; aufstieg?: number; grund?: string; ms?: number; [k: string]: unknown }) {
    const E = this.E, a = m.id ? this.alle.get(m.id) : undefined, D = a ? E.def(a.z.art) : null, art = D ? artikel(D.weiblich) : artikel(true), f = this.figur;
    if (m.tat === "start") { this.aktiv = m.id || null; { const z = m.id ? this.alle.get(m.id) : undefined; if (z) this.versatzRechnen(z); } this.werkzeug = E.werkzeugStandard ? E.werkzeugUrl(m.werkzeug || E.werkzeugStandard) : ""; if (D) chatSystem(E.texte.start(D, art));
      this.angelUrl = E.angelnMit && m.werkzeug === E.angelnMit ? E.werkzeugUrl(E.angelnMit) : "";
      /* die Angel-Bewegungen (angeln_*.glb) laden nach dem Heldenmodell nach – auf langsamen Geräten sind sie beim ersten Auswerfen noch nicht da: dann bei jedem Takt erneut versuchen, statt ohne Rute weiterzuangeln */
      this.angelt = false; if (this.angelNochmal) { clearInterval(this.angelNochmal); this.angelNochmal = 0; }
      if (this.angelUrl && f && a) { f.blick(a.z.x - this.u.ort.x, a.z.y - this.u.ort.y); if (!f.angeln) this.angelUrl = ""; else this.angelt = f.angeln(this.angelUrl, "auswerfen"); }
      if (this.angelUrl && !this.angelt) { const url = this.angelUrl; this.angelNochmal = window.setInterval(() => { const g = this.figur;
        if (this.angelUrl !== url || this.angelt) { clearInterval(this.angelNochmal); this.angelNochmal = 0; return; } if (g && g.angeln) this.angelt = g.angeln(url, "auswerfen"); }, 500); }
      if (this.angelUrl && a) arbeitMelden({ a: "angeln", u: this.angelUrl, x: a.z.x, y: a.z.y }); } /* #67: die anderen sehen es */
    else if (m.tat === "hieb" && this.angelUrl) { /* angeln: die Rute bleibt draußen, kein Schlag */ }
    else if (m.tat === "hieb" && a && f) { f.blick(a.z.x - this.u.ort.x, a.z.y - this.u.ort.y); if (this.werkzeug) { f.beilHieb(this.werkzeug, E.clip); arbeitMelden({ a: "hieb", u: this.werkzeug, ...(E.clip ? { c: E.clip } : {}), x: a.z.x, y: a.z.y }); } this.u.d.effekt("spaene", a.z.x, a.z.y, { hoch: E.massArt === "hoehe" ? 1.0 : 0.5, farbe: E.spanFarbe }); } /* ohne Werkzeug (Pflücken): nur hinschauen */
    else if (m.tat === E.tatErtrag) { const mom = Boolean(m[E.tatMoment]); if (this.angelUrl && f && f.angeln) this.angelt = f.angeln(this.angelUrl, this.angelt ? "einholen" : "auswerfen"); if (this.angelUrl && a) arbeitMelden({ a: "angeln", u: this.angelUrl, x: a.z.x, y: a.z.y });
      chatSystem(`Du bekommst ${(m.n || 1) > 1 ? m.n + " × " : ""}${m.name || E.texte.einStueck}${mom ? ` – ${E.texte.momentKnopf}` : "."}${m.splitter ? ` Dazu ${m.splitter} Splitter.` : ""}`);
      berufDrop(E.beruf, m.xp || 0); if (m.aufstieg) chatSystem(`Glückwunsch! ${E.berufName} ist jetzt Level ${m.aufstieg}.`); /* Banner oben: skills.ts stufenPruefen */ }
    else if (m.tat === E.tatMoment && a) { this.momentSetzen({ id: a.z.id, bis: performance.now() + (m.ms || 1500) }); this.hinweis(E.texte.moment, m.ms || 1500); }
    else if (m.tat === "stop") { if (this.aktiv === m.id) this.aktiv = null; this.momentSetzen(null); this.angelUrl = ""; if (f) f.beilWeg(); arbeitMelden(null);
      if (m.grund === "voll") chatSystem("Dein Rucksack ist voll."); else if (m.grund === "koeder") chatSystem("Deine Würmer sind alle. Neue gräbst du auf dem Acker im Osthof."); else if (m.grund === E.grundLeer && D) chatSystem(E.texte.leer(D, art)); }
    else if (m.tat === "nein") { chatSystem(m.text || "Das geht hier nicht."); if (this.aktiv === m.id) this.aktiv = null; } }
  private hinweis(text: string, ms: number) { const el = document.getElementById("ez-dorf-hilfe"); if (!el) return; el.textContent = text; el.style.display = ""; setTimeout(() => { if (el.textContent === text) { el.textContent = ""; el.style.display = "none"; } }, ms); }
  /** Liegt an diesem Bodenpunkt ein Ziel? Dann „… fällen / abbauen“ (hingehen, sammeln) bzw. im aktiven Moment dessen Knopf */
  stelle(x: number, y: number): { x: number; y: number; text: string; tat: () => void; da: () => boolean; mehr: { text: string; sym: string; tat: () => void }[] } | null {
    let best: Bild | null = null, bd = 1.5; for (const a of this.alle.values()) { if (this.E.leerUnsichtbar && (this.weg.has(a.z.id) || (this.E.sichtbar && !this.E.sichtbar(a.z.id)))) continue; const d = Math.hypot(a.z.x - x, a.z.y - y); if (d < bd) { bd = d; best = a; } } if (!best) return null;
    const E = this.E, a = best, D = E.def(a.z.art), art = artikel(D.weiblich), o = this.u.ort, dx = o.x - a.z.x, dy = o.y - a.z.y, l = Math.hypot(dx, dy) || 1; let sx = a.z.x + (dx / l) * 1.4, sy = a.z.y + (dy / l) * 1.4;
    if (E.nurNebenan) { /* #214: Standplatz auf einem der vier Nachbarfelder (frei, dem Helden am nächsten), nicht über Eck */ let bn = 1e9;
      for (const [px, py] of nachbarfelder(a.z.x, a.z.y)) { if (!this.u.frei(px, py)) continue; const d = Math.hypot(px - o.x, py - o.y); if (d < bn) { bn = d; sx = px; sy = py; } }
      if (bn === 1e9) { const [px, py] = nachbarfelder(a.z.x, a.z.y).sort((p, q) => Math.hypot(p[0] - o.x, p[1] - o.y) - Math.hypot(q[0] - o.x, q[1] - o.y))[0]; sx = px; sy = py; } }
    if (E.prozedural === "wellen") { /* Fangstelle im Wasser: das nächste begehbare Ufer-Feld (bei schmalen Gräben läge der Punkt sonst noch im Wasser) */ let bu = 1e9;
      for (let ix = -2; ix <= 2; ix++) for (let iy = -2; iy <= 2; iy++) { const px = Math.floor(a.z.x) + ix + 0.5, py = Math.floor(a.z.y) + iy + 0.5; if (Math.hypot(px - a.z.x, py - a.z.y) > 2.05 || !this.u.frei(px, py)) continue;
        const d = Math.hypot(px - o.x, py - o.y); if (d < bu) { bu = d; sx = px; sy = py; } } }
    const mom = this.moment && this.moment.id === a.z.id && performance.now() < this.moment.bis, leer = this.weg.has(a.z.id);
    return { x: sx, y: sy, text: mom ? E.texte.momentKnopf : leer ? E.texte.leerKnopf : E.texte.tun(D), da: () => (E.nurNebenan ? nebenan(this.u.ort.x, this.u.ort.y, a.z.x, a.z.y) : Math.hypot(a.z.x - this.u.ort.x, a.z.y - this.u.ort.y) <= 2.0),
      tat: () => { if (mom) { this.momentSetzen(null); E.bitten(E.tatMoment); return; } if (leer) { chatSystem(E.texte.leerAnsehen(D, art)); return; } if (this.aktiv === a.z.id) return; E.bitten("start", a.z.id); },
      mehr: [{ text: "Untersuchen", sym: "🔍", tat: () => { chatSystem(D.xp ? `${D.name}: ${E.berufName} ${D.level}, ${D.xp} XP ${E.texte.je}.` : `${D.name}: kann man pflücken.`); gegenstandUntersuchen(D.ertrag); } }] }; }
  /** Wo die Ziele stehen (Antippen am Bildschirm: das ganze Ziel zählt) */
  punkte(): { x: number; y: number; h: number; id: string }[] { return [...this.alle.values()].filter((a) => Math.hypot(a.z.x - this.u.ort.x, a.z.y - this.u.ort.y) < 40 && !(this.E.leerUnsichtbar && (this.weg.has(a.z.id) || (this.E.sichtbar && !this.E.sichtbar(a.z.id)))))
    .map((a) => { const D = this.E.def(a.z.art); return { x: a.z.x, y: a.z.y, id: a.z.id, h: this.E.massArt === "hoehe" ? (this.weg.has(a.z.id) ? 1 : D.mass * 0.8) : D.mass * 0.6 }; }); }
  /** #213: wohin die eigene Figur beim Holzfällen sichtbar rückt (Felder; der Standplatz für Server und Wegfindung bleibt das Nachbarfeld) */
  private versatzSoll = { x: 0, y: 0, fuer: "", flaeche: 0 }; private versatzIst = { x: 0, y: 0 };
  versatz(): { x: number; y: number } { return this.versatzIst; }
  /** Abstand vom Stamm, bei dem die Klinge die Rinde trifft: Stammoberfläche in Richtung des Helden (Strahl in Hüfthöhe) + Reichweite – etwas in die Rinde; höchstens 2 Felder von der Stammachse */
  private versatzRechnen(a: Bild): void { const o = this.u.ort, v = this.stammVersatz(a.z.x, a.z.y, o.x, o.y); if (v) this.versatzSoll = { ...v, fuer: a.z.id }; }
  /** #213: Versatz einer Figur bei (px, py), die am Baum bei (zx, zy) fällt – auch für Mitspieler (mitspieler.ts). null: kein Baum dort oder ohne stammReich */
  stammVersatz(zx: number, zy: number, px: number, py: number): { x: number; y: number; flaeche: number } | null { const E = this.E; if (!E.stammReich) return null;
    let a: Bild | null = null; for (const b of this.alle.values()) if (Math.abs(b.z.x - zx) < 0.3 && Math.abs(b.z.y - zy) < 0.3) { a = b; break; } if (!a) return null;
    const dx = px - zx, dy = py - zy, d = Math.hypot(dx, dy); if (d < 0.3) return null;
    const fl = this.u.d.stelleVersatz(a.z.id, px, py); if (fl === null) return null; /* Krone noch nicht geladen */
    const ux = dx / d, uy = dy / d, flaeche = fl;
    const soll = Math.min(flaeche + E.stammReich - 0.05, 2.0 /* höchstens 2 Felder von der Stammachse: nur sichtbar, das Feld bleibt das Nachbarfeld */), weg = Math.max(-0.2, soll - d);
    return { x: ux * weg, y: uy * weg, flaeche }; }
  schritt(dt: number): void { const jetzt = performance.now(); this.umkreis();
    if (this.moment && jetzt > this.moment.bis) this.momentSetzen(null);
    { const ziel = this.aktiv && this.versatzSoll.fuer === this.aktiv ? this.versatzSoll : { x: 0, y: 0, flaeche: 0 }, k = Math.min(1, dt * 6); this.versatzIst.x += (ziel.x - this.versatzIst.x) * k; this.versatzIst.y += (ziel.y - this.versatzIst.y) * k; } /* #213: weich hin und zurück */
    if (this.E.sichtbar) for (const a of this.alle.values()) this.zustand(a); } /* „für diesen Spieler da?“ kann sich mit Quest-Schaltern ändern */
  /** aktiver Moment (Kernschlag, Riss, Tau): der Darsteller lässt die Stelle glühen */
  private momentSetzen(m: { id: string; bis: number } | null): void { const alt = this.moment; this.moment = m; if (alt && (!m || m.id !== alt.id)) this.u.d.stelleZustand(alt.id, { moment: false }); if (m) this.u.d.stelleZustand(m.id, { moment: true }); }
  /** für Tests */
  get liste(): { id: string; art: string; x: number; y: number; geladen: boolean; leer: boolean; stumpf: boolean }[] {
    return [...this.alle.values()].map((a) => ({ id: a.z.id, art: a.z.art, x: a.z.x, y: a.z.y, geladen: this.u.d.stelleGeladen(a.z.id), leer: this.weg.has(a.z.id), stumpf: this.weg.has(a.z.id) })); }
  /** für Tests (alter Name) */
  get faellt(): string | null { return this.aktiv; }
}
export { GEGENSTAENDE };
