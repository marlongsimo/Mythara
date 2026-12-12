/*
 * Riftmere – Quests in der 3D-Welt, alles aus den Quest-Daten (shared/quests.ts, shared/questbau.ts): Figuren mit Namen und Questmarker
 * (wer umhergeht, z. B. der Bürgermeister im Rathaus, nur aus der Nähe), Figuren, die dem Spieler entgegenlaufen (kommt) oder beiseitetreten (beiseite),
 * Baumstamm-Sperren (schranken/freigaben) samt persönlicher Sperre im Gehraster, Questobjekte, Pfeil und Minikarten-Marke, Antippen zum Reden.
 * Alles, was man sieht, richtet sich nach dem eigenen Stand – andere Spieler sehen ihre eigene Welt.
 */
import { LADEN_LISTE, ladenOffen } from "../../../shared/laeden";
import { ladenZeigen } from "../laden";
import * as THREE from "three";
import { bildnisseVon, dialogOffen, gespraechMit } from "../dialog"; /* Gesprächsfenster */
import { kopfbild } from "./kopfbild";
import { eigenesBildnis, aktiverHeld } from "../held";
import { questGeladen, rede, questVerfolgt, questStandB, questDing, faehreFahren } from "../welt";
import { faehreBei, FAEHRE_NAH } from "../../../shared/faehre";
import { QUESTS as QUESTS_B, questDef, schalterAn, questPhase } from "../../../shared/quests";
import { Folger } from "../../../shared/folgen";
import { zeichenAlle, ziel as zielB, objektLage, gilt, frei, lage, figurDa, figurFolgt, type QuestObjekt, type QuestFigur, type QuestDeko, type QuestDef, type Schranke, type Kontext, ANGRIFF_FIGUR_MS } from "../../../shared/questbau";
import { STATIONEN } from "../../../shared/handwerk";
import { gltfLader } from "./gltf";
import { TUEREN, INSTANZEN } from "../../../shared/bosse";
import { tuerenZu } from "../../../shared/boss";
import { bossWahl } from "../welt";
import { zielQuest, einsteigerHilfe } from "../einsteiger";
import { inventar } from "../inventar";
import { levelAus } from "../../../shared/kampfwerte";
import type { Darsteller, Figur as DFigur, StelleOptionen } from "./darsteller";
import { schildAn } from "./mitspieler";
import { type Welt3D, figurWeit } from "./motor";

/** Was die Welt der Quest zur Verfügung stellt */
export interface QuestUmgebung { d: Darsteller; /** nur in der three-Darstellung (Web); App: null – Sperrstämme, Deko, Objekte und Pfeil folgen für Godot */ drei: { motor: Welt3D } | null; motor: Welt3D; ort: { x: number; y: number }; hier: string; gesperrt: boolean; sperrenNeu(): void }
/** q: Id der Quest (shared/quests.ts); beiseite: steht gerade zur Seite; laeuft/fertig: entgegenlaufen (kommt) */
interface Figur { /** wendet sich gerade dem Helden zu (Gespräch offen, #100) */ zugewandt?: boolean; n: QuestFigur; q: string; /** alle Quests, in denen die Figur steht (Othmar: Quest 1, B3, B4) – ein Modell für alle */ qs: string[]; npc: DFigur | null; x: number; y: number; nm: HTMLElement; mk: HTMLElement; beiseite?: boolean; laeuft?: boolean; fertig?: boolean; /** folgt dem Spieler (QuestFigur.folgt) */ folger?: Folger; zx?: number; zy?: number }
interface Objekt { d: QuestObjekt; q: string; g: THREE.Group; kaputt?: THREE.Group; heil?: THREE.Group; ring: THREE.Mesh }
/** benannte Stellen für den Pfeil (QuestDef-Schritte mit wo: "esse" …) */
const ORTE: Record<string, [number, number]> = { esse: [STATIONEN.esse.x, STATIONEN.esse.y], amboss: [STATIONEN.amboss.x, STATIONEN.amboss.y] };
const SCHRANKEN: { q: QuestDef; s: Schranke }[] = QUESTS_B.flatMap((q) => (q.schranken || []).map((s) => ({ q, s })));
const offenFuer = (q: QuestDef, id: string): boolean => frei(q, questStandB(q.id), id) !== false;

/** Folge.angriff (E3): Figuren, die gerade Gegner sind – bis wann (performance.now) sie beiseite treten */
const FORT = new Map<string, number>();
addEventListener("ez-dialog", (e) => { const m = (e as CustomEvent).detail as { angriff?: string }; if (m && m.angriff) FORT.set(m.angriff, performance.now() + ANGRIFF_FIGUR_MS); });
export class QuestWelt {
  private figuren: Figur[] = []; private staemme: THREE.Group[] = [];
  constructor(private u: QuestUmgebung) { einsteigerHilfe(); /* #190: Tafel unten, solange Ankerholm läuft */
    const holz = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.95 }), schnitt = new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.8 });
    if (this.u.drei) for (const { q, s: sp } of SCHRANKEN) for (const [x, y, l, w] of sp.staemme) { const g = new THREE.Group(), r = 0.32;
      const stamm = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, l, 12), [holz, schnitt, schnitt]); stamm.rotation.z = Math.PI / 2; stamm.position.y = r; g.add(stamm);
      g.position.set(x, this.u.motor.hoehe(x, y), y); g.rotation.y = w; g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); g.userData.sperre = sp.id; g.userData.q = q.id; this.u.motor.szene.add(g); this.staemme.push(g); }
    for (const q of QUESTS_B) for (const n of q.figuren) { const da = this.figuren.find((f) => f.n.id === n.id); if (da) { da.qs.push(q.id); continue; } /* Figur in mehreren Quests: ein Modell */ const nm = document.createElement("div"); nm.className = "ez-name3d quest"; nm.textContent = n.name; document.body.appendChild(nm);
      const mk = document.createElement("div"); mk.className = "ez-questmarke"; mk.textContent = "!"; mk.hidden = true; document.body.appendChild(mk);
      let npc: DFigur | null = null; if (!n.wandert) { npc = this.u.d.figur("npc:" + n.id, { art: "npc", datei: n.modell }, 2.0 * (n.mass ?? 1)); npc.blick(n.blick[0], n.blick[1]); }
      this.figuren.push({ n, q: q.id, qs: [q.id], npc, x: n.x, y: n.y, nm, mk }); }
    if (this.u.drei) { this.objekteBauen(); this.dekoBauen(); } else this.sperrenApp();
    /* Mühlenflügel je Spieler (QuestDef.drehen): bei uns steht die Mühle, bis unser Schalter an ist */
    const DREHEN = QUESTS_B.flatMap((q) => q.drehen || []);
    if (DREHEN.length && this.u.drei) this.u.motor.drehtHier = (x, z) => { const D = DREHEN.find((d) => Math.hypot(d.x - x, d.y - z) <= d.r); return !D || (questGeladen() && schalterAn((id) => questStandB(id), D.schalter)); };
    addEventListener("ez-quest", () => this.stand()); addEventListener("ez-inventar", () => this.stand()); this.stand();
    /* Kopfbilder fürs Gespräch: die Figur aus ihrem 3D-Modell, der eigene Held aus seinem Bildnis (sonst die Grundfigur) */
    bildnisseVon(async (wer) => { if (wer === "Du") { const b = eigenesBildnis(); if (b) return b; const h = aktiverHeld(); return kopfbild(h ? "held4" + h.aussehen.g : "held4mann") /* #204 */; }
      const n = QUESTS_B.flatMap((q) => q.figuren).find((x) => x.name === wer || x.name.endsWith(" " + wer) || x.name.startsWith(wer + " ")); if (n) return kopfbild(n.modell);
      const l = LADEN_LISTE.find((x) => x.haendler === wer); return l ? kopfbild(l.modell) : ""; }); }
  /** Stand geändert: Sperren (Baumstämme, Gehraster), Figuren, die beiseitetreten */
  private offenSchluessel = "";
  private stand() { const schl = SCHRANKEN.map(({ q, s }) => (offenFuer(q, s.id) ? 1 : 0)).join("") + "|" + this.tuerenZu().map((t) => t.id).join(",");
    if (schl !== this.offenSchluessel) { this.offenSchluessel = schl; for (const g of this.staemme) g.visible = !offenFuer(questDef(g.userData.q)!, g.userData.sperre); this.sperrenApp(); this.u.sperrenNeu(); }
    for (const f of this.figuren) { const B = f.n.beiseite; if (!B) continue; const q = questDef(f.q)!, auf = gilt(q, questStandB(q.id), B.wenn, this.kontext()); if (auf === Boolean(f.beiseite)) continue; f.beiseite = auf;
      f.x = f.n.x + (auf ? B.dx : 0); f.y = f.n.y + (auf ? B.dy : 0); if (f.npc) f.npc.blick(...(auf ? B.blick : f.n.blick)); } }
  /** Die gesperrten Felder für diesen Spieler (leer, sobald die Quest sie freigibt) */
  sperren(): number[][] { return [...SCHRANKEN.filter(({ q, s }) => !offenFuer(q, s.id)).map(({ s }) => [...s.feld]), ...this.tuerenZu().map((t) => [t.feld[0], t.feld[1], t.feld[2] + 1, t.feld[3] + 1])]; } /* Türen: Ecken eingeschlossen, das Raster sperrt bis ausschließlich x1/y1 */
  /** Türen (shared/bosse.ts), die für diesen Spieler zu sind – dieselben sperrt der Server in der Kampfwelt */
  private tuerenZu() { return TUEREN.length && questGeladen() ? tuerenZu(TUEREN, (s) => schalterAn((id) => questStandB(id), s), { hat: (g) => inventar().rucksack.includes(g), x: this.u.ort.x, y: this.u.ort.y, beruf: (b) => levelAus((inventar().berufe || {})[b] || 0) /* #167: Zunft-Türen */, wahl: (id) => bossWahl(id) /* #125 */ }, INSTANZEN) : TUEREN; }
  /** Eingang der Welt hinter einer Tür (Tuer.eingang): ihr Text, solange sie für diesen Spieler zu ist – sonst null */
  eingangZu(id: string): string | null { const t = TUEREN.find((x) => x.eingang === id); if (!t) return null; return this.tuerenZu().some((x) => x.id === t.id) ? t.zu : null; }
  /** Türen vor Instanzen mit Eintritt hängen an der Stelle (im Raum, in der Tür): zweimal je Sekunde nachsehen */
  private tuerT = 0;
  /** Wo steht die Figur gerade (wer umhergeht: der Wanderer in der Welt) */
  private wo(f: Figur): { x: number; y: number } | null { if (!this.da(f)) return null; if (!f.n.wandert) return { x: f.x, y: f.y };
    const w = this.u.drei ? this.u.drei.motor.wandererMit(f.n.wandert) : null; return w ? { x: w.x, y: w.z } : null; }
  /** Ist die Figur für diesen Spieler da (QuestFigur.sichtbar, #49)? Vor dem Laden der Stände: nur Figuren ohne Bedingung */
  /** Kontext für Bedingungen (Rucksack, merker, andere Quests, Schalter) – auch für kommt und beiseite: ohne ihn ist z. B. „quest: ankerholm_gestrandet“ immer falsch (Jori kam nie, quest01-ui) */
  private kontext(): Kontext { return { hat: (g: string) => inventar().rucksack.includes(g), verloren: () => false, merker: (m: string) => (inventar().merker || []).includes(m), quest: (id: string) => questPhase(id, questStandB(id)) /* #307 */, schalter: (s: string) => schalterAn((id: string) => questStandB(id), s) }; }
  private da(f: Figur): boolean { if ((FORT.get(f.n.id) || 0) > performance.now()) return false; /* Folge.angriff: gerade Gegner */ if (!f.n.sichtbar && !f.n.ausbau && !f.n.ausbau_bis) return true; const q = questDef(f.q);
    if (!questGeladen()) return !f.n.sichtbar && Boolean(q) && figurDa(q!, f.n, "", { hat: () => false, verloren: () => false }); /* vor dem Laden: die erste Stadtstufe */
    return Boolean(q && figurDa(q, f.n, questStandB(q.id), this.kontext())); }
  /** Befreite folgen (QuestFigur.folgt, #49): hinter dem Spieler her (shared/folgen.ts); hört es auf, steht die Figur wieder an ihrer Stelle */
  private folgen(f: Figur, dt: number) { const q = questDef(f.q), an = Boolean(q && questGeladen() && this.da(f) && figurFolgt(q, f.n, questStandB(q.id)));
    if (!an) { if (f.folger) { f.folger = undefined; const B = f.n.beiseite; f.x = f.n.x + (f.beiseite && B ? B.dx : 0); f.y = f.n.y + (f.beiseite && B ? B.dy : 0); f.zx = f.zy = undefined; if (f.npc) { f.npc.setze("ruhe"); f.npc.blick(...(f.beiseite && B ? B.blick : f.n.blick)); } } return; }
    const o = this.u.ort, ab = f.n.folgt!.abstand ?? 1.5; if (!f.folger) f.folger = new Folger("spieler", { abstand: ab });
    const t = f.folger.schritt(dt, { x: f.x, y: f.y }, { x: o.x, y: o.y });
    if (t.tun === "ende") { f.folger = undefined; f.x = o.x - ab; f.y = o.y; f.zx = f.zy = undefined; return; } /* Sprung (Teleport) oder zu weit: wieder beim Spieler */
    if (t.tun === "gehen") { f.zx = t.x; f.zy = t.y; }
    if (f.zx === undefined || f.zy === undefined) return; const dx = f.zx - f.x, dy = f.zy - f.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { if (f.npc && f.laeuft) { f.laeuft = false; f.npc.setze("ruhe"); } return; }
    const v = Math.min(d, (d > 4 ? 6 : 3.6) * dt); f.x += dx / d * v; f.y += dy / d * v; if (f.npc) { f.npc.blick(dx, dy); if (!f.laeuft) f.npc.setze("laufen"); } f.laeuft = true; }
  /** Wo steht die Figur mit dieser Id (Gespräch abbrechen, wenn man sich entfernt) */
  ortVon(id: string): { x: number; y: number } | null { const f = this.figuren.find((x) => x.n.id === id); return f ? this.wo(f) : null; }
  /** Wo die Questfiguren gerade stehen (für das Antippen am Bildschirm: die ganze Figur zählt) */
  punkte(): { x: number; y: number; id: string }[] { if (!questGeladen()) return []; const aus: { x: number; y: number; id: string }[] = []; for (const f of this.figuren) { const p = this.wo(f); if (p) aus.push({ ...p, id: "npc:" + f.n.id }); } return aus; }
  /** Antippen: liegt dort eine Questfigur? Dann „Mit … sprechen“ (hingehen, dann reden) */
  stelle(x: number, y: number): { npc: boolean; x: number; y: number; text: string; tat: () => void; da: () => boolean; mehr?: { text: string; sym: string; tat: () => void }[] } | null {
    if (!questGeladen()) return null; let best: Figur | null = null, bd = 1.3;
    for (const f of this.figuren) { const p = this.wo(f); if (!p) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = f; } }
    if (!best) return this.faehreStelle(x, y) || this.objektStelle(x, y); const f = best, p = this.wo(f)!;
    const laden = LADEN_LISTE.find((l) => l.questFigur === f.n.id && ladenOffen(l, (id) => questStandB(id), (x) => schalterAn((id) => questStandB(id), x)));   /* Questfigur mit Laden (Hanne Kalk nach B2): dazu „Laden ansehen“ */
    return { npc: true, x: p.x, y: p.y, text: `Mit ${f.n.name.replace(/^Wacht(mann|frau) /, "").replace(/ (Wegner|Kern)$/, "").replace(/^Förster /, "")} sprechen`, tat: () => rede(f.n.id), da: () => { const q = this.wo(f); return !!q && Math.hypot(q.x - this.u.ort.x, q.y - this.u.ort.y) <= 2.6; },
      ...(laden ? { mehr: [{ text: "Laden ansehen", sym: "🛒", tat: () => ladenZeigen(laden.id) }] } : {}) }; }
  /** Fähre (#49): am Anleger „Übersetzen nach …“ – ob sie fährt, entscheidet der Server (Schalter) */
  private faehreStelle(x: number, y: number) { const F = faehreBei(x, y, 1.5); if (!F) return null; const A = F.von;
    return { npc: false, x: A.x, y: A.y, text: `Übersetzen zum ${F.nach.name}`, tat: () => faehreFahren(F.f.id), da: () => Math.hypot(A.x - this.u.ort.x, A.y - this.u.ort.y) <= FAEHRE_NAH - 0.5 }; }
  /** Figuren mit „kommt“ (z. B. Jori beim ersten Besuch): laufen dem Spieler in ihrer Region entgegen und sprechen ihn an */
  private entgegen(f: Figur, dt: number) { const K = f.n.kommt!, q = questDef(f.q)!;
    if (questGeladen() && gilt(q, questStandB(q.id), K.wenn, this.kontext()) && this.u.hier === K.region && !f.fertig && !this.u.gesperrt) {
      const dx = this.u.ort.x - f.x, dy = this.u.ort.y - f.y, d = Math.hypot(dx, dy);
      if (d >= 14) { /* der Spieler steht woanders in der Region: die Figur kommt aus seiner Nähe herbeigelaufen (gut 12 Felder vor ihm, von ihrem Platz her) */
        f.x = this.u.ort.x - dx / d * 12; f.y = this.u.ort.y - dy / d * 12; }
      else if (d > 1.8) { const v = 3.2 * dt; f.x += dx / d * Math.min(v, d - 1.8); f.y += dy / d * Math.min(v, d - 1.8); f.laeuft = true; if (f.npc) { f.npc.blick(dx, dy); f.npc.setze("laufen"); } }
      else if (f.laeuft) { f.fertig = true; if (f.npc) { f.npc.setze("ruhe"); f.npc.blick(dx, dy); } rede(f.n.id); } }
    else if (f.npc && f.laeuft && !f.fertig) { f.laeuft = false; f.npc.setze("ruhe"); } }
  schritt(dt: number) { const M = this.u.d;
    if (this.u.drei) { this.objekteSchritt(); this.dekoSchritt(); } else this.appSchritt();
    if (TUEREN.some((t) => t.instanz)) { this.tuerT -= dt; if (this.tuerT <= 0) { this.tuerT = 0.5; this.stand(); } }
    for (const f of this.figuren) if (f.n.kommt) this.entgegen(f, dt);
    for (const f of this.figuren) if (f.n.folgt) this.folgen(f, dt);
    for (const f of this.figuren) { const p = this.wo(f), sichtbar = !!p && Math.hypot(p.x - this.u.ort.x, p.y - this.u.ort.y) < figurWeit(); /* #103 */
      if (f.npc) { f.npc.sichtbar(sichtbar); if (sichtbar) { f.npc.stelle(f.x, 0, f.y); f.npc.schritt(dt * 1000, 0); } }
      if (f.npc && !f.laeuft) { const im = dialogOffen() && gespraechMit() === f.n.id; /* #100: im Gespräch dreht sich die Figur zum Helden, danach zurück in ihre Grundhaltung */
        if (im) { f.npc.blick(this.u.ort.x - f.x, this.u.ort.y - f.y); f.zugewandt = true; }
        else if (f.zugewandt) { f.zugewandt = false; const B = f.n.beiseite; f.npc.blick(...(f.beiseite && B ? B.blick : f.n.blick)); } }
      /* wer im Haus umhergeht (der Bürgermeister im Rathaus): Name und Marker nur aus der Nähe – sonst schweben sie über dem Dach */
      const nah = !f.n.wandert || (!!p && Math.hypot(p.x - this.u.ort.x, p.y - this.u.ort.y) < 7), h = p ? M.hoehe(p.x, p.y) : 0; f.nm.hidden = !sichtbar || !nah || !schildAn(f.nm, this.u.d, p!.x, h + 2.35, p!.y);
      /* „!“ / „?“ aus den Quest-Daten, nur beim Verfolgen – eine Einführung zeigt ihren Geber auch vorher */
      const z = questGeladen() ? zeichenAlle(QUESTS_B, questStandB, f.n.id, (q) => questVerfolgt(q.id) || (Boolean(q.einsteiger) && zielQuest() === q.id) || Boolean(q.einfuehrung && lage(q, questStandB(q.id)).phase === "neu")) : null; /* mehrere Quests: „?“ vor „!“ */
      f.mk.hidden = !sichtbar || !nah || !z || !schildAn(f.mk, M, p!.x, h + 2.85, p!.y); if (z) f.mk.textContent = z; }
    if (this.u.drei) this.pfeilSchritt(); else this.pfeilApp(); }
  /** Das nächste Ziel (Figur oder Stelle) der verfolgten Quest; null: nichts zu tun */
  ziel(): { x: number; y: number } | null { if (!questGeladen()) return null;
    const qb = questDef(zielQuest()); if (!qb) return null; /* #190: auf Ankerholm immer die Insel */ const z = zielB(qb, questStandB(qb.id), ORTE); if (!z) return null; if (Array.isArray(z)) return { x: z[0], y: z[1] };
    const f = this.figuren.find((x) => x.qs.includes(qb.id) && x.n.id === z); return f ? this.wo(f) || { x: f.n.x, y: f.n.y } : null; }
  /* Pfeil am Fuß des Helden (nur wenn die Quest im Quest-Tab abgehakt ist) */
  private pfeil: THREE.Mesh | null = null;
  private pfeilSchritt() { const z = zielQuest() ? this.ziel() : null, o = this.u.ort, d = z ? Math.hypot(z.x - o.x, z.y - o.y) : 0;
    if (!this.pfeil) { const form = new THREE.Shape(); form.moveTo(0, 0.55); form.lineTo(0.32, 0.05); form.lineTo(0.12, 0.05); form.lineTo(0.12, -0.35); form.lineTo(-0.12, -0.35); form.lineTo(-0.12, 0.05); form.lineTo(-0.32, 0.05); form.closePath();
      const g = new THREE.ShapeGeometry(form); g.rotateX(-Math.PI / 2); this.pfeil = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide })); this.pfeil.renderOrder = 5; this.u.motor.szene.add(this.pfeil); }
    const p = this.pfeil; p.visible = !!z && d > 2.5; if (!p.visible || !z) return;
    const w = Math.atan2(z.x - o.x, z.y - o.y), puls = 1.15 + 0.12 * Math.sin(performance.now() / 220); /* zeigt in Laufrichtung, ein wenig vor dem Helden */
    p.position.set(o.x + Math.sin(w) * puls, this.u.motor.hoehe(o.x, o.y) + 0.06, o.y + Math.cos(w) * puls); p.rotation.y = w + Math.PI; }
  /** Gelbes ! auf der Minikarte, nur wenn die Quest verfolgt wird (gezeichnet ins Kartenbild: mitte = Held, felder = Breite in Feldern, g = Drehung der Kamera beim Zeichnen) – nur, wenn das Ziel in ihrer Reichweite liegt */
  karteMarke(c: HTMLCanvasElement, felder: number, o: { x: number; y: number }, g: number) { if (!zielQuest()) return; /* nur beim Verfolgen */ const z = this.ziel(), x = c.getContext("2d"); if (!z || !x) return; const n = c.width, k = n / felder, dx = z.x - o.x, dy = z.y - o.y;
    let px = (dx * Math.cos(g) + dy * -Math.sin(g)) * k, py = -(dx * -Math.sin(g) + dy * -Math.cos(g)) * k; const gr0 = Math.max(18, n * 0.12), rand = n / 2 / 1.5 - gr0 * 0.75 /* der runde Ausschnitt zeigt nur die Mitte des Kartenbilds (KARTE_RAND 1,5) */, l = Math.hypot(px, py); if (l > rand) return; /* nur wenn das Ziel im Ausschnitt der Minikarte liegt */
    const sx = n / 2 + px, sy = n / 2 + py, gr = Math.max(18, n * 0.12); x.save(); x.font = `900 ${gr}px Georgia, serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = Math.max(3, gr * 0.22); x.strokeStyle = "#2a1a05"; x.strokeText("!", sx, sy); x.fillStyle = "#ffd23a"; x.fillText("!", sx, sy); x.restore(); }
  /* ───────── App (Godot): Sperrstämme, Deko, Questobjekte und Pfeil gehen als Stellen/Effekt an den Darsteller; Kennungen „quest:stamm“, „quest:zaun“, „quest:ruten“, „quest:ring“, „deko:<id>“ ───────── */
  private angemeldet = new Set<string>(); private zust = new Map<string, string>(); private pfeilAn = false;
  private an(id: string, modell: string, x: number, y: number, o: StelleOptionen, da: boolean): boolean { const war = this.angemeldet.has(id);
    if (da && !war) { this.u.d.stelle(id, modell, x, y, o); this.angemeldet.add(id); this.zust.delete(id); return true; } if (!da && war) { this.u.d.stelleWeg(id); this.angemeldet.delete(id); this.zust.delete(id); } return false; }
  private zustandApp(id: string, z: { leer?: boolean; aktiv?: boolean }): void { const s = JSON.stringify(z); if (this.zust.get(id) === s) return; this.zust.set(id, s); this.u.d.stelleZustand(id, z); }
  /** Sperrstämme: nur wo die Sperre (noch) steht */
  private sperrenApp(): void { for (const { q, s: sp } of SCHRANKEN) sp.staemme.forEach(([x, y, l, w], i) => this.an(`sperre:${sp.id}:${i}`, "quest:stamm", x, y, { form: "stamm", mass: l, dreh: w }, !offenFuer(q, sp.id))); }
  private appSchritt(): void { const o = this.u.ort, k = { hat: (g: string) => inventar().rucksack.includes(g), verloren: () => false, merker: (m: string) => (inventar().merker || []).includes(m), quest: (id: string) => questPhase(id, questStandB(id)), schalter: (s: string) => schalterAn((id) => questStandB(id), s) };
    for (const q of QUESTS_B) { const def = questDef(q.id); if (!def || !questGeladen()) { for (const d of q.deko || []) this.an("deko:" + d.id, "", 0, 0, {}, false); for (const d of q.objekte || []) this.an("quest:" + d.id, "", 0, 0, {}, false); continue; }
      for (const d of q.deko || []) this.an("deko:" + d.id, "deko:" + d.id, d.x, d.y, { url: d.glb, nativ: true, mass: d.mass ?? 1, dreh: ((d.dreh || 0) * Math.PI) / 180, schweben: d.h || 0 }, Math.hypot(d.x - o.x, d.y - o.y) < 45 && gilt(def, questStandB(q.id), d.sichtbar, k));
      (q.objekte || []).forEach((d, nr) => { const L = objektLage(def, questStandB(q.id), d), id = "quest:" + d.id, leuchtet = L.leuchtet, da = Math.hypot(d.x - o.x, d.y - o.y) < 45 && !L.weg && !(d.modell === "stelle" && !leuchtet);
        const form = d.modell === "zaun" ? "zaun" : d.modell === "ruten" ? "ruten" : "ring"; this.an(id, "quest:" + form, d.x, d.y, { form, dreh: d.modell === "zaun" ? nr * 0.9 : nr * 1.3 + 0.4 }, da);
        if (this.angemeldet.has(id)) this.zustandApp(id, { leer: L.heil, aktiv: leuchtet }); }); } }
  /** Pfeil am Fuß des Helden (Ziel der verfolgten Quest): Effekt „pfeil“ – winkel in Weltrichtung (atan2(dx, dy)), an = sichtbar */
  private pfeilApp(): void { const z = zielQuest() ? this.ziel() : null, o = this.u.ort, d = z ? Math.hypot(z.x - o.x, z.y - o.y) : 0, an = !!z && d > 2.5;
    if (an && z) { const w = Math.atan2(z.x - o.x, z.y - o.y); this.u.d.effekt("pfeil", o.x, o.y, { an: true, winkel: w, abstand: 1.15 + 0.12 * Math.sin(performance.now() / 220) }); this.pfeilAn = true; }
    else if (this.pfeilAn) { this.u.d.effekt("pfeil", o.x, o.y, { an: false }); this.pfeilAn = false; } }
  /* ───────── Questobjekte des Baukastens (QuestDef.objekte): Modelle „zaun“ (Bruchstelle, geflickt) und „ruten“ (Rutenbündel) ───────── */
  private objekte: Objekt[] = [];
  /* ───── Schmuck nach dem Questsstand (#134, QuestDef.deko): Trophäen an der Wand ───── */
  private deko: { d: QuestDeko; q: string; g: THREE.Group }[] = [];
  private dekoBauen() { const M = this.u.motor;
    for (const q of QUESTS_B) for (const d of q.deko || []) { const g = new THREE.Group(); g.position.set(d.x, M.hoehe(d.x, d.y) + (d.h || 0), d.y); g.rotation.y = ((d.dreh || 0) * Math.PI) / 180; g.visible = false; M.szene.add(g);
      gltfLader().loadAsync("../" + d.glb).then((m) => { const o = m.scene; o.scale.setScalar(d.mass ?? 1); o.traverse((x) => { (x as THREE.Mesh).castShadow = true; }); g.add(o); }).catch((e) => console.warn("Quest-Schmuck:", d.id, e));
      this.deko.push({ d, q: q.id, g }); } }
  private dekoSchritt() { if (!this.deko.length) return; const k = { hat: (g: string) => inventar().rucksack.includes(g), verloren: () => false, merker: (m: string) => (inventar().merker || []).includes(m), quest: (id: string) => questPhase(id, questStandB(id)) /* #307 */, schalter: (s: string) => schalterAn((id) => questStandB(id), s) };
    for (const o of this.deko) { const q = questDef(o.q), nah = Math.hypot(o.d.x - this.u.ort.x, o.d.y - this.u.ort.y) < 45; o.g.visible = nah && questGeladen() && Boolean(q) && gilt(q!, questStandB(o.q), o.d.sichtbar, k);
      if (o.g.visible) o.g.position.y = this.u.motor.hoehe(o.d.x, o.d.y) + (o.d.h || 0); } }
  private objekteBauen() { const M = this.u.motor, holz = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.95 }), moos = new THREE.MeshStandardMaterial({ color: 0x4f7a2e, roughness: 1 }),
      stein = new THREE.MeshStandardMaterial({ color: 0x8a8a82, roughness: 0.9 }), rute = new THREE.MeshStandardMaterial({ color: 0x9a8a4a, roughness: 0.9 }), band = new THREE.MeshStandardMaterial({ color: 0x6b8a3a, roughness: 0.9 }),
      leuchten = new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.5, depthWrite: false });
    const kiste = (b: number, h: number, t: number, m: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(b, h, t), m);
    const ring = () => { const r = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 28), leuchten); r.rotation.x = -Math.PI / 2; r.renderOrder = 4; return r; };
    const alle = QUESTS_B.flatMap((q) => (q.objekte || []).map((d, nr) => ({ d, q: q.id, nr })));
    for (const { d, q, nr } of alle.filter((o) => o.d.modell === "zaun")) { const g = new THREE.Group(), kaputt = new THREE.Group(), heil = new THREE.Group();
      /* kaputt: ein Pfahl steht, einer ist samt Wurzel herausgedrückt und liegt schräg, die Latte hängt herunter, Moos am Boden */
      const p1 = kiste(0.14, 1.1, 0.14, holz); p1.position.set(-0.7, 0.55, 0); kaputt.add(p1);
      const p2 = kiste(0.14, 1.1, 0.14, holz); p2.position.set(0.6, 0.35, 0.15); p2.rotation.z = -0.95; kaputt.add(p2);
      const l1 = kiste(1.5, 0.08, 0.06, holz); l1.position.set(-0.05, 0.45, 0); l1.rotation.z = -0.35; kaputt.add(l1);
      const pl = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14), moos); pl.rotation.x = -Math.PI / 2; pl.position.set(0.2, 0.02, 0.35); kaputt.add(pl);
      /* geflickt (nach der Abgabe der Ruten): beide Pfähle stehen, mit Weidenruten umwickelt */
      for (const x of [-0.7, 0.7]) { const p = kiste(0.14, 1.1, 0.14, holz); p.position.set(x, 0.55, 0); heil.add(p); const w = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 12), band); w.rotation.x = Math.PI / 2; w.position.set(x, 0.75, 0); heil.add(w); }
      for (const y of [0.4, 0.8]) { const l = kiste(1.5, 0.08, 0.06, holz); l.position.set(0, y, 0); heil.add(l); }
      if (/Steine/.test(d.name)) for (const [x, z, r] of [[-1.2, 0.5, 0.28], [1.1, -0.4, 0.22], [0.3, 0.9, 0.18]]) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), stein); st.position.set(x, r * 0.6, z); g.add(st); }
      g.add(kaputt, heil); const r = ring(); r.position.y = 0.03; g.add(r);
      g.position.set(d.x, M.hoehe(d.x, d.y), d.y); g.rotation.y = nr * 0.9; g.traverse((o) => { o.castShadow = o !== r; o.receiveShadow = true; }); M.szene.add(g);
      this.objekte.push({ d, q, g, kaputt, heil, ring: r }); }
    /* „stelle“: nur der Leuchtring an vorhandener Kulisse (Obelisk, Gruft, Mühle …) */
    for (const { d, q } of alle.filter((o) => o.d.modell === "stelle")) { const g = new THREE.Group(), r = ring(); r.position.y = 0.05; g.add(r); g.position.set(d.x, M.hoehe(d.x, d.y), d.y); M.szene.add(g); this.objekte.push({ d, q, g, ring: r }); }
    for (const { d, q, nr } of alle.filter((o) => o.d.modell === "ruten")) { const g = new THREE.Group();
      for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.3, 5), rute); c.rotation.z = Math.PI / 2; c.rotation.y = (i - 4) * 0.035; c.position.set(0, 0.05 + (i % 3) * 0.035, (i - 4) * 0.025); g.add(c); }
      for (const x of [-0.3, 0.3]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 5, 10), band); b.rotation.y = Math.PI / 2; b.position.set(x, 0.09, 0); g.add(b); }
      const r = ring(); r.position.y = 0.03; g.add(r);
      g.position.set(d.x, M.hoehe(d.x, d.y), d.y); g.rotation.y = nr * 1.3 + 0.4; g.traverse((o) => { o.castShadow = o !== r; o.receiveShadow = true; }); M.szene.add(g);
      this.objekte.push({ d, q, g, ring: r }); } }
  /** Sichtbarkeit nach dem eigenen Stand (aus den Quest-Daten): Aufgehobenes verschwindet; „heil“ zeigt z. B. den geflickten Zaun; leuchtet, solange es zu tun ist */
  private objekteSchritt() { const puls = 0.35 + 0.25 * Math.sin(performance.now() / 260);
    for (const o of this.objekte) { const nah = Math.hypot(o.d.x - this.u.ort.x, o.d.y - this.u.ort.y) < 45; o.g.visible = nah;
      if (!nah) continue; o.g.position.y = this.u.motor.hoehe(o.d.x, o.d.y); /* Höhe nachführen: beim Aufbau ist der Chunk oft noch nicht geladen (Start weit weg) – das Objekt läge sonst unter dem Gelände (#62) */
      const q = questDef(o.q)!, L = objektLage(q, questStandB(q.id), o.d);
      if (o.kaputt && o.heil) { o.kaputt.visible = !L.heil; o.heil.visible = L.heil; } if (L.weg) o.g.visible = false;
      if (o.d.modell === "stelle" && !(L.leuchtet && questGeladen())) o.g.visible = false; /* eine Stelle an der Kulisse gibt es nur, solange sie zu tun ist (sonst bleibt deren eigenes „Ansehen“) */
      o.ring.visible = L.leuchtet && questGeladen(); (o.ring.material as THREE.MeshBasicMaterial).opacity = puls; } }
  /** Antippen einer Bruchstelle oder eines Rutenbündels: „Untersuchen“ / „Aufheben“ (hingehen, dann den Server fragen) */
  private objektStelle(x: number, y: number): { npc: boolean; x: number; y: number; text: string; tat: () => void; da: () => boolean } | null {
    let best: Objekt | null = null, bd = 1.2; for (const o of this.objekte) { if (!o.g.visible) continue; const d = Math.hypot(o.d.x - x, o.d.y - y); if (d < bd) { bd = d; best = o; } }
    if (!best) return null; const o = best;
    return { npc: false, x: o.d.x, y: o.d.y, text: o.d.tatText || `${o.d.name} ${o.d.tat === "aufheben" ? "aufheben" : o.d.tat === "benutzen" ? "benutzen" : "untersuchen"}`, tat: () => questDing(o.d.id, { x: this.u.ort.x, y: this.u.ort.y }), da: () => Math.hypot(o.d.x - this.u.ort.x, o.d.y - this.u.ort.y) <= 1.8 }; }
  /** Stand für Tests: ist eine Sperre (Baumstämme) für diesen Spieler noch zu? */
  get sperreZu(): boolean { return SCHRANKEN.some(({ q, s }) => !offenFuer(q, s.id)); }
}
