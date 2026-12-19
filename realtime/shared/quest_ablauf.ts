// Nur deklarative Daten. Der Motor in questbau.ts bleibt für sämtliche Aktionen zuständig.
import ablaeufe from "./quest_ablaeufe.json";
import signaturen from "./quest_stand.json";
import schema from "./quest_schema.json";
import zusatz from "./quest_zusatz.json";
import { questInhalt } from "./quest_inhalt";
import type { QuestDef, Bed } from "./questbau";

type Form = string | Form[] | { [key: string]: Form };
function istForm(w: unknown): w is Form {
  return typeof w === "string" || (w !== null && typeof w === "object" && Object.values(w).every(istForm));
}
const typen: Record<string, Form> = {};
for (const [name, form] of Object.entries(schema)) {
  if (!istForm(form)) throw new Error("Ungültiges Questschema " + name);
  typen[name] = form;
}
const hat = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
function passt(w: unknown, form: Form): boolean {
  if (typeof form === "string") {
    if (form.startsWith("=")) return form === "=true" ? w === true : w === form.slice(1);
    if (hat(typen, form)) return passt(w, typen[form]);
    return typeof w === form && (form !== "number" || Number.isFinite(w));
  }
  if (Array.isArray(form)) return Array.isArray(w) && (form.length === 1 || form.length === w.length)
    && w.every((x, i) => passt(x, form.length === 1 ? form[0] : form[i]));
  if (Array.isArray(form["|"])) return form["|"].some(f => passt(w, f));
  if (!w || typeof w !== "object" || Array.isArray(w)) return false;
  const obj = w as Record<string, unknown>;
  return Object.keys(form).every(k => k === "*" || k.endsWith("?") || hat(obj, k))
    && Object.keys(obj).every(k => {
      if (["constructor","__proto__","prototype","*"].includes(k) || k.endsWith("?")) return false;
      const f = form["*"] ?? form[k] ?? form[k + "?"];
      return f !== undefined && passt(obj[k], f);
    });
}

type Ablauf = Pick<QuestDef, "schritte" | "dialoge" | "voraussetzungen">;
const stand: Record<string, string[]> = signaturen;
function pruefe(id: string, a: Ablauf, layout: string[]) {
  function check(ok: unknown, meldung: string) { if (!ok) throw new Error(id + ": " + meldung); }
  check(/^[a-z0-9_]{1,40}$/.test(id) && !["constructor","prototype","__proto__"].includes(id), "Quest-ID");
  const ids = new Set(a.schritte.map(s => s.id));
  check(ids.size && ids.size === a.schritte.length && ids.size <= 20, "Schrittzahl oder doppelte ID");
  check(Array.isArray(layout) && layout.length === ids.size && a.schritte.every((s,i) =>
    layout[i] === s.id + (s.anzahl ? ":" + s.anzahl : "")), "Spielstand inkompatibel (Schrittfolge oder Zähler)");
  const fertig = new Set<string>();
  for (const s of a.schritte) {
    check(/^\w+$/.test(s.id) && s.text.trim() && s.log.trim(), "Schritt " + s.id);
    if (s.anzahl !== undefined) check(Number.isInteger(s.anzahl) && s.anzahl > 0 && s.anzahl <= 9999, "Zähler " + s.id);
  }
  for (let i=0; i<ids.size; i++) for (const s of a.schritte)
    if ((s.nach || []).every(k => fertig.has(k))) fertig.add(s.id);
  check(fertig.size === ids.size, "unbekannter Vorgänger oder Zyklus");
  const bed = (b?: Bed) => {
    if (!b) return;
    for (const k of [...b.offen || [], ...b.erledigt || []]) check(ids.has(k), "Bedingung " + k);
    if (b.zaehler) check(a.schritte.some(s => s.id === b.zaehler!.schritt && s.anzahl), "unbekannter Zähler");
  };
  for (const v of a.voraussetzungen || []) bed(v.wenn);
  for (const d of Object.values(a.dialoge)) {
    const optionen = new Set(d.optionen.map(o => o.id));
    check(optionen.size === d.optionen.length, "doppelte Option");
    for (const r of d.reden) {
      bed(r.wenn);
      for (const k of r.antworten) check(optionen.has(k), "unbekannte Antwort " + k);
    }
    for (const o of d.optionen) {
      bed(o.wenn);
      check(o.folge.length, "leere Folge " + o.id);
      for (const { wenn, f } of o.folge) {
        bed(wenn);
        for (const k of f.erledige || []) check(ids.has(k), "unbekannte Aktion " + k);
        for (const g of f.geben || []) if (g.gleich) check(/^\^[a-z_]+(\([a-z_|]+\)\$)?$/.test(g.gleich), "unsicheres Gegenstandsmuster");
      }
    }
  }
}

const ablaufForm: Form = {schritte: ["Schritt"], dialoge: {"*": {reden: ["Rede"], optionen: ["Option"]}}, "voraussetzungen?": ["Voraussetzung"]};
export function questAblauf(id: string): Ablauf {
  const daten: Record<string, unknown> = ablaeufe;
  const roh = daten[id] as Ablauf;
  const texte = questInhalt(id).schritte;
  const a = { ...roh, schritte: roh.schritte.map(s => ({ ...s, ...texte[s.id] })) };
  if (!passt(a, ablaufForm)) throw new Error(id + ": ungültiges Ablauf-Format");
  pruefe(id, a, stand[id]);
  return a;
}

// Neue Quests als vollständige QuestDef in quest_zusatz.json, dazu die feste
// Schrittfolge in quest_stand.json (z.B. ["treffen:3","melden"]). Kein TS-Eintrag.
export function zusatzQuests(basis: QuestDef[], daten: unknown = zusatz, layout = stand): QuestDef[] {
  if (!Array.isArray(daten)) throw new Error("quest_zusatz muss eine Liste sein");
  const belegt = new Set([...Object.keys(ablaeufe), ...basis.flatMap(q => [q.id, ...(q.nimmtAuf || []).map(x => x.id)])]);
  const figuren = new Set(basis.flatMap(q => q.figuren.map(f => f.id)));
  const objekte = new Set(basis.flatMap(q => (q.objekte || []).map(f => f.id)));
  return daten.map((wert: unknown) => {
    if (!passt(wert, "QuestDef")) throw new Error("Zusatzquest: ungültiges Format oder unbekanntes Feld");
    const q = wert as QuestDef;
    if (belegt.has(q.id) || q.nimmtAuf || q.belohnungAlt || q.abgeloest || q.aufgabeSeit)
      throw new Error(q.id + ": reservierte Quest-ID oder Migration");
    belegt.add(q.id);
    pruefe(q.id, q, layout[q.id]);
    const fehler = (meldung: string) => { throw new Error(q.id + ": " + meldung); };
    const positiv = (n: number, max = 50000) => {
      if (!Number.isSafeInteger(n) || n < 1 || n > max) fehler("ungültige Menge");
    };
    if (q.punkte !== undefined && q.punkte !== 0) positiv(q.punkte, 10);
    const b = q.belohnung || {};
    for (const n of [...Object.values(b.xp || {}), ...Object.values(b.berufe || {}), ...Object.values(b.ladungen || {}), b.splitter, b.jagdmarken])
      if (n !== undefined) positiv(n);
    for (const g of [...b.gegenstaende || [], ...(b.wahl || []).flatMap(w => [w, ...w.mit || []])]) positiv(g.n ?? 1);
    const lokal = new Set(q.figuren.map(f => f.id));
    for (const f of q.figuren) {
      if (figuren.has(f.id) || !hat(q.dialoge, f.id)) fehler("Figur doppelt oder stumm " + f.id);
      figuren.add(f.id);
    }
    for (const o of q.objekte || []) {
      if (objekte.has(o.id)) fehler("Objekt doppelt " + o.id);
      objekte.add(o.id);
      for (const g of [...o.geben || [], ...o.nehmen || []]) positiv(g.n ?? 1);
    }
    const aktiv = new Set<string>();
    for (const [npc,d] of Object.entries(q.dialoge)) {
      if (!lokal.has(npc)) fehler("fehlende Figur " + npc);
      for (const o of d.optionen) for (const {f} of o.folge) {
        if (f.start && npc === q.geber) aktiv.add("start");
        if (f.abschluss && npc === (q.abgabe || q.geber)) aktiv.add("abschluss");
        for (const g of f.nehmen || []) positiv(g.n ?? 1);
      }
    }
    if (aktiv.size !== 2) fehler("Start oder Abschluss fehlt");
    for (const s of q.schritte) {
      for (const npc of [s.bei || []].flat()) if (!lokal.has(npc)) fehler("unbekannte Figur " + npc);
      const e = s.ereignis;
      if (e.art === "objekt" && !q.objekte?.some(o => o.id === e.id)) fehler("fehlendes Objekt " + e.id);
    }
    return q;
  });
}
