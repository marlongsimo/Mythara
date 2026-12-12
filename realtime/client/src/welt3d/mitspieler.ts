/*
 * Mythara – Mitspieler in der 3D-Welt: dieselben Daten wie in der 2D-Welt (welt.ts, Fremder: Stelle in Bildpunkten der Region,
 * Blick, Laufen, Stufe, Leben, Aussehen), dieselben Bilder (FigurLeinwand), Namen, Lebensbalken und Sprechblasen als HTML über der Szene.
 * Schnittstelle wie welt.ts Mitspieler: liste, weg, blase, schritt – dazu unter(px, py) fürs Antippen.
 */
import { ArbeitAnzeige } from "./arbeit3d";
import { PetFigur } from "./npc3d";
import type { Figur as DFigur, FigurArt, Darsteller } from "./darsteller";
import type { DreiDarsteller } from "./drei/darsteller3";
import type { Welt3D } from "./motor";
import type { Fremder } from "../welt";
import { heldPruefen, aussehenSchluessel } from "../../../shared/aussehen";
import { FELD_PX } from "../../../shared/welt/typen";

const HOEHE = 2.0, MODUL: Record<string, string> = { schildwaechter: "held.krieger" };
interface Figur { /** #170: sein Pet */ pet?: PetFigur; /** #67 */ ar?: ArbeitAnzeige; f: DFigur; nm: HTMLElement; lb: HTMLElement; d: Fremder; x: number; y: number; /** Weltfelder (weich nachgeführt) */ wx?: number; wy?: number; held: string; a: string; /** zuletzt gemeldetes Leben und Ende des Kampfs (Lebensbalken nur im Kampf, #66) */ lpAlt?: number; kampfBis?: number }

/** Ein HTML-Schild, das einem Punkt der 3D-Welt folgt */
export function schildAn(el: HTMLElement, m: Pick<Darsteller, "schilder" | "aufEbene">, x: number, y: number, z: number): boolean {
  if (el.classList.contains("ez-name3d") && !el.classList.contains("boden")) { if (!el.hidden) el.hidden = true; return false; } /* Namensschilder über Figuren gibt es nicht mehr (25.11.2026): Name und Level stehen im Menü beim Gedrückthalten – spart jedes Bild Rechenzeit */
  if (el.parentElement !== m.schilder) m.schilder.appendChild(el); const p = m.aufEbene(x, y, z); el.hidden = !p; if (p) el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`; return Boolean(p); }
/** Sprechblase über einem Punkt der 3D-Welt (wo: Weltfelder und Höhe; null = weg) */
export function blase3d(m: Pick<Darsteller, "schilder" | "aufEbene">, wo: () => { x: number; y: number; z: number } | null, text: string): void {
  const t = text.length > 60 ? text.slice(0, 58) + "…" : text, el = document.createElement("div"); el.className = "ez-blase3d"; el.textContent = t; document.body.appendChild(el);
  let an = true; const folge = () => { if (!an) return; const p = wo(); if (!p) { weg(); return; } schildAn(el, m, p.x, p.y, p.z); requestAnimationFrame(folge); };
  const weg = () => { an = false; el.remove(); }; folge(); setTimeout(weg, Math.min(9000, 3500 + t.length * 60)); }

export class Mitspieler3D {
  figuren = new Map<number, Figur>();
  /** versatz: Ursprung der Region in Bildpunkten (die Stellen der Mitspieler sind relativ dazu); karte: Größe der Region in Bildpunkten (Punkte auf der Minikarte) */
  /** m: Übergang (Pets, Bildschirmpunkte) – die Figuren kommen vom Darsteller */ private m: Welt3D | null;
  constructor(private d: Darsteller, private o: { versatz: { x: number; y: number }; karte?: { breit: number; hoch: number }; /** #213: wie weit eine Figur, die am Baum bei (zx, zy) fällt, sichtbar vom Stamm wegrückt (holz3d) */ stamm?: (zx: number, zy: number, px: number, py: number) => { x: number; y: number } | null }) { this.m = (d as { motor?: Welt3D }).motor ?? null;}
  private feld(f: { x: number; y: number; wx?: number; wy?: number }) { return f.wx !== undefined && f.wy !== undefined ? { x: f.wx, z: f.wy } : { x: (f.x + this.o.versatz.x) / FELD_PX, z: (f.y + this.o.versatz.y) / FELD_PX }; } /* Weltfelder vom Server (auch aus der Nachbarregion), sonst relativ zur eigenen Region */
  /** Welcher Mitspieler steht unter diesem Bildschirmpunkt? */
  unterPunkt(px: number, py: number): Fremder | null { let best: Fremder | null = null, bd = 1e9;
    if (!(this.d as { motor?: unknown }).motor) { for (const h of this.d.figurenAm(px, py)) { const [art, nr] = String(h.id).split(":"); const f = art === "spieler" ? this.figuren.get(Number(nr)) : undefined; if (f) return f.d; } return null; } /* App: Godots Strahltest */
    for (const f of this.figuren.values()) { const w = this.feld(f), h = this.d.hoehe(w.x, w.z), a = this.d.aufSeite(w.x, h, w.z), b = this.d.aufSeite(w.x, h + HOEHE, w.z); if (!a || !b) continue;
      const breit = Math.max(18, Math.abs(a.y - b.y) * 0.35), dx = Math.abs(px - a.x), innen = py <= a.y + 6 && py >= b.y - 6 && dx <= breit; if (innen && dx < bd) { bd = dx; best = f.d; } } return best; }
  /** Folgen (#54): Stelle eines Mitspielers in Weltfeldern, nach Namen */
  ortVon(name: string): { x: number; y: number } | null { for (const f of this.figuren.values()) if (f.d.n === name) { const w = this.feld(f.d.wx !== undefined && f.d.wy !== undefined ? { x: f.d.x, y: f.d.y, wx: f.d.wx, wy: f.d.wy } : f.d); return { x: w.x, y: w.z }; } return null; }
  blase(id: number, text: string): void { const f = this.figuren.get(id); if (!f) return; blase3d(this.d, () => { if (this.figuren.get(id) !== f) return null; const w = this.feld(f); return { x: w.x, y: this.d.hoehe(w.x, w.z) + HOEHE + 0.9, z: w.z }; }, text); }
  liste(l: Fremder[]): void { const da = new Set<number>();
    for (const d of l) { da.add(d.i); let f = this.figuren.get(d.i); const a = d.a ? heldPruefen(d.a) : null, k = a ? aussehenSchluessel(a) : "";
      if (!f || f.held !== d.h || f.a !== k) { if (f) this.weg(d.i); f = this.neu(d); } f.d = d; }
    for (const id of [...this.figuren.keys()]) if (!da.has(id)) this.weg(id); }
  weg(id: number): void { const f = this.figuren.get(id); if (!f) return; f.f.entfernen(); if (f.pet && this.m) { this.m.szene.remove(f.pet.npc.gruppe); f.pet = undefined; } f.nm.remove(); f.lb.remove(); this.figuren.delete(id); const u = document.querySelector(`#ez-karte u[data-sp="${id}"]`); if (u) u.remove(); }
  private neu(d: Fremder): Figur { const a = d.a ? heldPruefen(d.a) : null;
    const nm = document.createElement("div"), lb = document.createElement("div"); nm.className = "ez-name3d fremd"; lb.className = "ez-balken3d"; lb.innerHTML = "<i></i>"; lb.hidden = true; document.body.append(nm, lb);
    const f: Figur = { f: this.d.figur("spieler:" + d.i, { art: "held", ich: false, typ: d.h, aussehen: a ? a.aussehen : null, waffe: a ? a.waffe : "", teile: [] } as FigurArt, HOEHE), nm, lb, d, x: d.x, y: d.y, wx: d.wx, wy: d.wy, held: d.h, a: a ? aussehenSchluessel(a) : "" }; this.figuren.set(d.i, f); return f; }
  /** Jedes Bild: weich zur gemeldeten Stelle, Name mit Stufe, Lebensbalken nur im Kampf (wenn er gerade Leben verloren hat), Punkt auf der Minikarte */
  schritt(dt: number): void { for (const f of this.figuren.values()) { const d = f.d, k = Math.min(1, dt * 4); /* Stelle kommt 2-mal je Sekunde im Spieltakt: weicher nachführen (Rechenprobe: 8 % Stillstand statt 33 % bei k=10), Rückstand etwa 0,7 s wie im Spieltakt */ f.x += (d.x - f.x) * k; f.y += (d.y - f.y) * k;
    if (d.wx !== undefined && d.wy !== undefined) { f.wx = f.wx === undefined || Math.hypot(d.wx - f.wx, (d.wy) - (f.wy ?? d.wy)) > 6 ? d.wx : f.wx + (d.wx - f.wx) * k; f.wy = f.wy === undefined || Math.abs(d.wy - f.wy) > 6 ? d.wy : f.wy + (d.wy - f.wy) * k; } /* Sprünge (Teleport) nicht nachziehen */
    const w = this.feld(f), h = this.d.fussHoehe?.("spieler:" + d.i) ?? this.d.hoehe(w.x, w.z);
    { const v = d.w || f.ar ? (f.ar || (f.ar = new ArbeitAnzeige())).versatz(d.l ? undefined : d.w, w.x, w.z, dt, this.o.stamm) : { x: 0, y: 0 }; f.f.stelle(w.x + v.x, this.d.hoehe(w.x + v.x, w.z + v.y), w.z + v.y); } /* #213: fremde Holzfäller am selben Abstand wie die eigene Figur */
    if (f.pet && this.m && f.pet.id !== d.p) { this.m.szene.remove(f.pet.npc.gruppe); f.pet = undefined; } /* #170: sein Pet folgt ihm */
    if (d.p && !f.pet && this.m) { f.pet = new PetFigur(this.m, d.p, w.x, w.z); this.m.szene.add(f.pet.npc.gruppe); } if (f.pet) f.pet.schritt(dt, w); f.f.blick(Math.cos(d.b), Math.sin(d.b)); f.f.setze(d.l ? "laufen" : "ruhe"); if (d.w || f.ar) (f.ar || (f.ar = new ArbeitAnzeige())).schritt(f.f as never, d.l ? undefined : d.w, w.x, w.z); /* #67 */ f.f.schritt(dt * 1000, this.d.gieren);
    const text = d.s ? `${d.n} · Lv ${d.s}` : d.n; if (f.nm.textContent !== text) f.nm.textContent = text; schildAn(f.nm, this.d, w.x, h + HOEHE + 0.35, w.z);
    if (d.lp !== undefined && f.lpAlt !== undefined && d.lp < f.lpAlt) f.kampfBis = performance.now() + 7000; f.lpAlt = d.lp; /* Leben verloren = im Kampf (#66) */
    if (d.max && d.lp !== undefined && (f.kampfBis || 0) > performance.now()) { const a = Math.max(0, Math.min(1, d.lp / d.max)), i = f.lb.firstChild as HTMLElement; i.style.width = Math.round(a * 100) + "%"; i.className = a > 0.5 ? "" : a > 0.25 ? "mittel" : "wenig"; schildAn(f.lb, this.d, w.x, h + HOEHE + 0.12, w.z); } else f.lb.hidden = true;
    if (this.o.karte) { let u = document.querySelector(`#ez-karte u[data-sp="${d.i}"]`) as HTMLElement | null; const kk = document.getElementById("ez-karte"); if (!u && kk) { u = document.createElement("u"); u.className = "freund"; u.dataset.sp = String(d.i); kk.appendChild(u); }
      if (u) { u.title = d.n; u.style.left = (100 * f.x / this.o.karte.breit) + "%"; u.style.top = (100 * f.y / this.o.karte.hoch) + "%"; } } } }
}
