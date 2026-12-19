import type { Gegenstand, Passiv, PassivId, Seltenheit } from "./gegenstaende";
import { istSpezial } from "./spezial";
import { HIEB_BEWEGUNG } from "./bewegung";

// Archetypen erben aus dem Grundbestand. Fertige Gegenstände wählen eine
// Vorlage ODER einen Archetyp. Beide Stufen werden unabhängig von der Reihenfolge geprüft.
// Aussehen, Waffenart und Steckplatz bleiben zusammen. Für neue Bewegungsfolgen
// steht zusätzlich angriffsclips.json bereit. Beute und Verkauf sind separat.
type Objekt = Record<string, unknown>;
function objekt(v: unknown, ort: string, erlaubt: string[]): Objekt {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw Error(ort + ": Objekt erwartet");
  for (const k of Object.keys(v)) if (!erlaubt.includes(k)) throw Error(ort + ": unbekanntes Feld " + k);
  return v as Objekt;
}
function zahl(v: unknown, ort: string, min: number, max: number, ganz = true): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max || (ganz && !Number.isInteger(v))) throw Error(ort + ": ungültiger Wert");
  return v;
}
function text(v: unknown, ort: string): string {
  if (typeof v !== "string" || !v.trim()) throw Error(ort + ": Text erwartet");
  return v;
}
const vorhanden = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const felder = ["vorlage", "aussehen", "zweihand", "seltenheit", "wert", "todWert", "untauschbar", "stapel", "anforderung", "bonus", "abwehr", "waffe", "bewegung", "passiv", "spezial"];
const angriffe = ["geschick", "staerke", "fernAngriff", "fernStaerke", "genau", "magieStaerke"];

export function neueGegenstaende(daten: unknown, bestand: Record<string, Gegenstand>, passive: Record<PassivId, Passiv>,
  seltenheiten: Record<Seltenheit, unknown>, archetypen: unknown = {}): Record<string, Gegenstand> {
  const typen = lesen(archetypen, bestand, passive, seltenheiten);
  return lesen(daten, bestand, passive, seltenheiten, typen);
}

function lesen(daten: unknown, bestand: Record<string, Gegenstand>, passive: Record<PassivId, Passiv>,
  seltenheiten: Record<Seltenheit, unknown>, typen?: Record<string, Gegenstand>): Record<string, Gegenstand> {
  const datei = typen ? "gegenstaende_neu.json" : "gegenstaende_archetypen.json";
  const neu: Record<string, Gegenstand> = {};
  if (!daten || typeof daten !== "object" || Array.isArray(daten)) throw Error(datei + ": Objekt erwartet");
  for (const [id, wert] of Object.entries(daten)) {
    const ort = datei + ": " + id;
    if (!/^[a-z][a-z0-9_]*$/.test(id) || id in Object.prototype || (typen && id in bestand)) throw Error(ort + ": unzulässige oder belegte ID");
    const d = objekt(wert, ort, typen ? [...felder, "name", "text", "archetyp"] : felder);
    if (("vorlage" in d) === ("archetyp" in d)) throw Error(ort + ": genau eine Vorlage oder einen Archetyp wählen");
    const quelle = "archetyp" in d ? "archetyp" : "vorlage";
    const auswahl = quelle === "archetyp" && typen ? typen : bestand;
    const schluessel = text(d[quelle], ort + "." + quelle);
    if (!vorhanden(auswahl, schluessel)) throw Error(ort + (quelle === "archetyp" ? ": unbekannter Archetyp " : ": unbekannte Vorlage ") + schluessel);
    const g: Gegenstand = { ...auswahl[schluessel], id };
    if (typen) {
      g.name = text(d.name, ort + ".name");
      g.text = text(d.text, ort + ".text");
    } else if (!g.platz) throw Error(ort + ": Archetypen benötigen Ausrüstung");
    if ("zweihand" in d) {
      if (!g.waffe || g.platz !== "waffe" || typeof d.zweihand !== "boolean") throw Error(ort + ": zweihand verlangt eine Waffe und einen Wahrheitswert");
      g.zweihand = d.zweihand;
    }
    if ("aussehen" in d) {
      const quelle = text(d.aussehen, ort + ".aussehen");
      const bild = vorhanden(bestand, quelle) ? bestand[quelle] : undefined;
      if (!bild?.ebenen?.length || !g.platz || bild.platz !== g.platz || bild.waffe?.art !== g.waffe?.art ||
          (g.waffe && (bild.art !== g.art || !!bild.zweihand !== !!g.zweihand))) throw Error(ort + ": unpassende Ausrüstung für aussehen");
      g.ebenen = [...bild.ebenen];
      g.bild = bild.bild;
      g.modell3d = bild.modell3d;
      g.symbol = bild.symbol;
    }
    if (d.seltenheit !== undefined) {
      if (typeof d.seltenheit !== "string" || !vorhanden(seltenheiten, d.seltenheit)) throw Error(ort + ": unbekannte Seltenheit");
      g.seltenheit = d.seltenheit as Seltenheit;
    }
    for (const k of ["wert", "todWert"] as const) if (k in d) g[k] = zahl(d[k], ort + "." + k, 0, Number.MAX_SAFE_INTEGER);
    if ("untauschbar" in d) {
      if (typeof d.untauschbar !== "boolean") throw Error(ort + ": untauschbar muss boolesch sein");
      g.untauschbar = d.untauschbar;
    }
    if ("stapel" in d) {
      if (g.platz) throw Error(ort + ": Ausrüstung nicht stapelbar");
      g.stapel = zahl(d.stapel, ort + ".stapel", 1, Number.MAX_SAFE_INTEGER);
    }
    if (!g.platz && ["anforderung", "bonus", "abwehr"].some(k => k in d)) throw Error(ort + ": Ausrüstung erforderlich");
    if ("anforderung" in d) {
      const a = objekt(d.anforderung, ort + ".anforderung", ["skill", "level"]);
      if (!["geschick","staerke","fernkampf","magie","defense"].includes(text(a.skill, ort))) throw Error(ort + ": unbekannter Skill");
      g.anforderung = { skill: a.skill as NonNullable<Gegenstand["anforderung"]>["skill"], level: zahl(a.level, ort + ".level", 1, 99) };
    }
    for (const k of ["abwehr", "bonus"] as const) if (k in d) {
      const werte = objekt(d[k], ort + "." + k, k === "abwehr" ? ["nah","fern","magie"] : [...angriffe,"magieSchaden"]);
      for (const [feld, n] of Object.entries(werte)) zahl(n, ort + "." + feld, -10000, 10000);
      if (k === "abwehr") g.abwehr = { nah: 0, fern: 0, magie: 0, ...g.abwehr, ...werte };
      else g.bonus = { ...g.bonus, ...werte };
    }
    if (["waffe","bewegung","passiv","spezial"].some(k => k in d) && (!g.waffe || g.platz !== "waffe")) throw Error(ort + ": Waffenvorlage erforderlich");
    if ("waffe" in d && g.waffe) {
      const art = g.waffe.art, werte = objekt(d.waffe, ort + ".waffe", ["ticks", "reich", "gegen",
        ...(art === "nah" ? ["geschick","staerke"] : art === "fern" ? ["flug","fernAngriff","fernStaerke"] : ["flug","genau","magieStaerke"])]);
      for (const [k, n] of Object.entries(werte)) {
        if (k === "gegen") {
          if (!n || typeof n !== "object" || Array.isArray(n)) throw Error(ort + ": Familien erwartet");
          for (const [familie, anteil] of Object.entries(n)) {
            if (!/^[a-z][a-z0-9_]*$/.test(familie) || familie in Object.prototype) throw Error(ort + ": ungültige Familie");
            zahl(anteil, ort + "." + familie, 0, 10, false);
          }
        } else if (k === "reich" || k === "flug") zahl(n, ort + "." + k, 0.01, 1000, false);
        else zahl(n, ort + "." + k, k === "ticks" ? 1 : 0, 10000);
      }
      g.waffe = { ...g.waffe, ...werte };
    }
    if ("bewegung" in d) {
      g.bewegung = text(d.bewegung, ort);
      if (!Object.values(HIEB_BEWEGUNG).includes(g.bewegung)) throw Error(ort + ": unbekannte Bewegung");
    }
    // null entfernt einen geerbten Effekt. Am Bindestein hat das Spezialrezept Vorrang.
    if (d.passiv === null) delete g.passiv;
    else if ("passiv" in d) {
      const p = objekt(d.passiv, ort + ".passiv", ["id","chance"]);
      if (typeof p.id !== "string" || !vorhanden(passive, p.id)) throw Error(ort + ": unbekannte Passive");
      const basis = passive[p.id as PassivId];
      g.passiv = { ...basis, chance: "chance" in p ? zahl(p.chance, ort + ".chance", 0, 1, false) : basis.chance };
    }
    if (d.spezial === null) delete g.spezial;
    else if ("spezial" in d) {
      if (!istSpezial(d.spezial)) throw Error(ort + ": unbekannter Spezialangriff");
      g.spezial = d.spezial;
    }
    neu[id] = g;
  }
  return neu;
}
