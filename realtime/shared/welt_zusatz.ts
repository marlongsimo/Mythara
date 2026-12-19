// Weltfelder wie in npc_orte.json. Bestehende Lager behalten ihre Reihenfolge und Gruppennummer.
import daten from "./welt_zusatz.json";
import signaturen from "./quest_stand.json";
import { WELTKAMPF, type WeltKampfGebiet } from "./weltzonen";
import type { Lager } from "./karte";
import type { QuestDef } from "./questbau";
import { felder, id, text, zahl, type Regel } from "./kampfschema";

interface Ort { x: number; y: number; region: string }
interface Platz extends Ort { id: string; art: string; gruppe?: string; aggro?: number; leine?: number; wandern?: number }
interface Ziel extends Ort { id: string; name: string; quest: string; sperre: string }
interface Interaktion extends Ort { quest: string; objekt: string; tatText?: string; text?: string }
interface Paket { lager: Platz[]; ziele: Ziel[]; interaktionen: Interaktion[] }

function check(ok: unknown, p: string): asserts ok {
  if (!ok) throw Error("welt_zusatz.json: " + p);
}
const kennung: Regel = (v, p) => check(typeof v === "string" && /^[a-z][a-z0-9_]{0,39}$/.test(v) && !(v in Object.prototype), p);
const quest: Regel = (v, p) => {
  kennung(v, p);
  check(Object.prototype.hasOwnProperty.call(signaturen, String(v)), p + " unbekannt");
};
const ort = { x: zahl(0, 100000), y: zahl(0, 100000), region: id };
const liste = (regel: Regel, max: number): Regel => (v, p) => {
  check(Array.isArray(v) && v.length <= max, p);
  v.forEach((eintrag,i) => regel(eintrag, p + "." + i));
};
const schema = felder({
  lager: liste(felder({ ...ort, id: kennung, art: id },
    { gruppe: kennung, aggro: zahl(0, 64), leine: zahl(0, 128), wandern: zahl(0, 64) }), 512),
  ziele: liste(felder({ ...ort, id: kennung, name: text, quest, sperre: text }), 64),
  interaktionen: liste(felder({ ...ort, quest, objekt: id }, { tatText: text, text }), 256)
});

// Prüfe nur die betroffene Zeile des verdichteten Rasters. Das gesamte Raster
// muss beim Erzeugen der Godot-Reisedaten nicht in den Speicher geladen werden.
function gebiet(o: Ort): WeltKampfGebiet {
  const z = WELTKAMPF.find(g => g.region === o.region);
  check(z && o.x >= z.x0 && o.y >= z.y0 && o.x < z.x0+z.b && o.y < z.y0+z.h, "Region oder Position " + o.region);
  let spalte = Math.floor(o.x - z.x0);
  for (const [,n,f] of z.lauf[Math.floor(o.y-z.y0)].matchAll(/(\d*)(\D)/g)) {
    spalte -= Number(n || 1);
    if (spalte < 0) {
      check(f === ".", "gesperrtes Feld " + o.region + " " + o.x + "/" + o.y);
      return z;
    }
  }
  throw Error("welt_zusatz.json: fehlendes Rasterfeld");
}

export function weltZusatz(w: unknown): Paket {
  schema(w, "welt_zusatz.json");
  const paket = w as Paket;
  const ids = new Set<string>();
  const positionen = new Set<string>();
  for (const o of [...paket.lager, ...paket.ziele, ...paket.interaktionen]) {
    const k = "id" in o ? o.id : o.quest + ":" + o.objekt;
    const pos = Math.floor(o.x) + "/" + Math.floor(o.y);
    check(!ids.has(k) && !positionen.has(pos), "doppelte ID oder Position " + k);
    ids.add(k);
    positionen.add(pos);
    gebiet(o);
  }
  return paket;
}
export const WELT_ZUSATZ = weltZusatz(daten);

export function weitereLager(basis: Lager[], monster: object, x0: number, y0: number, paket = WELT_ZUSATZ): Lager[] {
  const gruppen = new Map<string, number>();
  let nr = basis.reduce((max,l) => Math.max(max, l.gruppe), 0);
  return paket.lager.map(p => {
    check(Object.prototype.hasOwnProperty.call(monster, p.art), "Gegner unbekannt " + p.art);
    const z = gebiet(p);
    const x = (p.x-x0)/2, y = (p.y-y0)/2;
    check(!basis.some(l => Math.floor(l.x*2) === Math.floor(x*2) && Math.floor(l.y*2) === Math.floor(y*2)), "Lager belegt " + p.id);
    const gruppe = p.gruppe ? p.region + ":" + p.gruppe : p.id;
    if (!gruppen.has(gruppe)) gruppen.set(gruppe, ++nr);
    return { art: p.art, x, y, gruppe: gruppen.get(gruppe)!, stufe: z.stufe,
      aggro: p.aggro ?? z.aggro, leine: p.leine ?? z.leine, wandern: p.wandern ?? z.wandern };
  });
}

export function weitereZiele(basis: {id: string}[], paket = WELT_ZUSATZ): Ziel[] {
  for (const z of paket.ziele) check(!basis.some(a => a.id === z.id), "Ziel belegt " + z.id);
  return paket.ziele;
}

export function interaktionenSetzen(quests: QuestDef[], paket = WELT_ZUSATZ): void {
  for (const p of paket.interaktionen) {
    const q = quests.find(q => q.id === p.quest);
    const o = q?.objekte?.find(o => o.id === p.objekt);
    check(o, "Questobjekt unbekannt " + p.quest + "/" + p.objekt);
    o.x = p.x;
    o.y = p.y;
    if (p.tatText) o.tatText = p.tatText;
    if (p.text) o.text = p.text;
  }
}
