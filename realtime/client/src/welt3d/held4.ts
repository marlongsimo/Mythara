/*
 * Riftmere – Helden v4 (#204): Verzeichnis der Spieldateien und Übersetzung der Teil-Kennungen.
 * Figuren-Fabrik (fabrik/assets/helden.v4/UEBERGABE.md): img/figuren-echt3d/held4<g>.glb (+ .mobil.glb), held4<g>.json, held4<g>.haut.<farbe>.webp,
 * held4<g>.teile/<id>[.<stufe>].glb. Die Gegenstände nennen weiter die Teile von v3 (shared/gegenstaende.ts ebenen) – hier werden sie übersetzt:
 *  – Rüstungen über json `ersetzt` (Eisenwacht → plattenpanzer, Steinvogt → gladiator …)
 *  – Grundsets gibt es nur je Stufe (datei mit <stufe>): ohne Stufe in der Kennung gilt die Seltenheit des Gegenstands, sonst „selten“ bzw. die erste
 *  – Waffen und Schilde haben dieselben Kennungen und Stufen wie bei v3.
 * Ohne three.js, damit es sich ohne Browser prüfen lässt (test/held4.test.mjs).
 */
import { datenFetch } from "../daten";
export const HELD4: Record<string, string> = { mann: "held4mann", frau: "held4frau" };
export const STUFEN4 = ["training", "gewoehnlich", "selten", "episch", "legendaer", "mythisch"];

export interface Teil4 { art: string; platz: string | null; verdeckt?: string[]; haar?: boolean; bart?: boolean; stufen?: string[]; datei?: string; sehne?: { form: string; ruhe_m: number; weg_m: number } }
export interface Haar4 { id: string; name: string; teil: string; gebaut: [number, number, number] }
export interface Verzeichnis4 { figur: string; teile: Record<string, Teil4>; aktionen: Record<string, { dauer: number; schleife: boolean }>; frisuren: Haar4[]; baerte: Haar4[]; ersetzt: Record<string, string> }

/** Teil-Kennung (wie in den Gegenständen, v3) → Kennung der Datei bei v4 (ohne .glb). seltenheit: die des Gegenstands, falls bekannt */
export function teilV4(id: string, V: Pick<Verzeichnis4, "teile" | "ersetzt">, seltenheit?: string): string {
  const s = id.split("."), letzte = s[s.length - 1], stufe = s.length > 2 && STUFEN4.includes(letzte) ? letzte : "", basis = stufe ? s.slice(0, -1).join(".") : id;
  const b4 = V.ersetzt[basis] || basis, T = V.teile[b4];
  if (!T) return stufe ? b4 + "." + stufe : b4; /* unbekannt: so laden, wie es heißt (fehlt die Datei, meldet das der Lader) */
  const st = T.stufen || [], mussStufe = Boolean(T.datei && T.datei.includes("<stufe>"));
  if (stufe && st.includes(stufe)) return b4 + "." + stufe;
  if (!mussStufe) return b4; /* die Datei ohne Stufe (gibt es diese Stufe nicht, die Grundform) */
  const ersatz = seltenheit && st.includes(seltenheit) ? seltenheit : st.includes("selten") ? "selten" : st[0];
  return ersatz ? b4 + "." + ersatz : b4;
}

/** Bezugsfarbe zum Einfärben einer Frisur oder eines Barts (Texturen sind grau, json gebaut) */
export function gebautVon(V: Pick<Verzeichnis4, "frisuren" | "baerte">, art: "haar" | "bart", id: string): [number, number, number] | null {
  const e = (art === "haar" ? V.frisuren : V.baerte).find((x) => x.id === id); return e ? e.gebaut : null; }

const verzeichnisse = new Map<string, Promise<Verzeichnis4>>();
/** das Verzeichnis einer Figur (einmal geladen) */
export function verzeichnis4(basis: string, g: string): Promise<Verzeichnis4> {
  const url = basis + HELD4[g] + ".json"; let p = verzeichnisse.get(url);
  if (!p) { p = datenFetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json() as Promise<Verzeichnis4>; }); /* Stufe B: von R2 mit Rückfall */ verzeichnisse.set(url, p); p.catch(() => verzeichnisse.delete(url)); }
  return p; }
