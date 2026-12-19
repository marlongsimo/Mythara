import { aufgabenPruefen, type Zeitaufgabe } from "./zeitaufgaben";
import { readFileSync, statSync } from "node:fs";

// Nur zusätzliche Sperren. Kein Schalter hebt Konto-, Welt- oder Etappenregeln auf.
const standard = Object.freeze({
  handelsanfragen: true, marktauftraege: true, ladenkaeufe: true, ladenverkaeufe: true,
  bankeinzahlungen: true, bankkisten: true,
});
type Funktion = keyof typeof standard;
type Schalter = Readonly<Record<Funktion, boolean>>;
type Boni = { xpMal?: number; lohnMal?: number };
type Ereignis = Boni & { von: number; bis: number; text: string; pause: Funktion[] };
type Plan = Schalter & { aufgaben?: Zeitaufgabe[]; marktwertMax?: number; events?: Ereignis[] };
const bekannt = (k: unknown): k is Funktion => typeof k === "string" && Object.prototype.hasOwnProperty.call(standard, k);
function objekt(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function zeit(v: unknown): number {
  if (typeof v !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(v)
    || !Number.isFinite(Date.parse(v)) || new Date(v).toISOString() !== v.replace("Z", ".000Z"))
    throw new Error("UTC-Zeit mit Sekunden erwartet");
  return Date.parse(v);
}

function faktor(v: unknown): number {
  if (typeof v !== "number" || !(v >= 1 && v <= 3) || Math.round(v * 100) / 100 !== v)
    throw new Error("Eventfaktor muss zwischen 1 und 3 liegen, mit höchstens zwei Nachkommastellen");
  return v;
}

function ereignis(v: unknown): Ereignis {
  if (!objekt(v) || Object.keys(v).some(k => !["von", "bis", "text", "pause", "xpMal", "lohnMal"].includes(k)))
    throw new Error("Unbekanntes Eventformat");
  const von = zeit(v.von), bis = zeit(v.bis), pause = v.pause === undefined ? [] : v.pause;
  if (bis <= von || typeof v.text !== "string" || !v.text.trim() || v.text.length > 240
    || /[\x00-\x1f<>]/.test(v.text) || !Array.isArray(pause) || !pause.every(bekannt))
    throw new Error("Ungültiges Event");
  return { von, bis, text: v.text.trim(), pause: [...pause],
    ...(v.xpMal !== undefined ? { xpMal: faktor(v.xpMal) } : {}),
    ...(v.lohnMal !== undefined ? { lohnMal: faktor(v.lohnMal) } : {}) };
}

export function spielschalterPruefen(roh: unknown): Plan {
  if (!objekt(roh)) throw new Error("Objekt erwartet");
  const wert: Record<Funktion, boolean> & { aufgaben?: Zeitaufgabe[]; marktwertMax?: number; events?: Ereignis[] } = { ...standard };
  for (const [k, v] of Object.entries(roh)) {
    if (k === "aufgaben") wert.aufgaben = aufgabenPruefen(v);
    else if (k === "marktwertMax") {
      if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 1 || v > 100_000_000_000)
        throw new Error("Ungültiger Auftragswert");
      wert.marktwertMax = v;
    } else if (k === "events") {
      if (!Array.isArray(v) || v.length > 12) throw new Error("Bis zu zwölf Events erwartet");
      wert.events = v.map(ereignis).sort((a, b) => a.von - b.von);
      if (wert.events.some((e, i, liste) => i > 0 && e.von < liste[i - 1].bis))
        throw new Error("Events überschneiden sich");
    } else if (bekannt(k) && typeof v === "boolean") wert[k] = v;
    else throw new Error("Unbekannter Schalter oder kein Wahrheitswert");
  }
  return Object.freeze(wert);
}

let cache: { datei: string; bis: number; wert: Plan } | undefined;

/** Bei Fehlern den letzten gültigen Stand desselben Pfads behalten. Mit {} zurücksetzen. */
function laden(datei: string, jetzt: number): Plan {
  const alt = cache?.datei === datei ? cache : undefined;
  if (alt && jetzt < alt.bis) return alt.wert;
  let wert = alt?.wert ?? standard;
  try {
    const info = statSync(datei, { throwIfNoEntry: false });
    if (info) {
      if (!info.isFile() || info.size > 4096) throw new Error("Ungültige Datei");
      wert = spielschalterPruefen(JSON.parse(readFileSync(datei, "utf8")));
    }
  } catch {
    console.error("Spielschalter ungültig oder unlesbar. Bisherige Einstellungen bleiben aktiv.");
  }
  cache = { datei, bis: jetzt + 5000, wert };
  return wert;
}

// Zeitgrenzen auch innerhalb der fünf Sekunden beachten. Ein Event kann nur zusätzlich sperren.
export function spielschalter(datei = process.env.SPIELSCHALTER_DATEI || "spielschalter.json", jetzt = Date.now()):
    Schalter & Boni & { aufgaben?: Zeitaufgabe[]; marktwertMax?: number; eventText?: string } {
  const plan = laden(datei, jetzt);
  if (!plan.events) return plan;
  const { events, ...aktiv } = plan;
  const event = events.find(e => e.von <= jetzt && jetzt < e.bis);
  if (!event) return aktiv;
  for (const k of event.pause) aktiv[k] = false;
  return { ...aktiv, eventText: event.text,
    ...(event.xpMal ? { xpMal: event.xpMal } : {}), ...(event.lohnMal ? { lohnMal: event.lohnMal } : {}) };
}

// Einmal am Ursprung eines neuen Ertrags anwenden. Keine Bestände, Rückgaben oder Speicherwiederholungen.
export function eventErtrag(basis: number, mal = 1): number {
  return mal === 1 ? basis : Math.round(basis * Math.round(mal * 100) / 100);
}
