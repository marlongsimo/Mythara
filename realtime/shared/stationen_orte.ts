/*
 * Riftmere – Positionen der Stationen aus realtime/welt/stationen_orte.json (Leitstelle 15.12.: die Werkstatt verschiebt sie).
 * Werkstätten (Amboss, Esse, Werkbank, Schneidertisch, Bindestein, Herd …), Bankschalter, Bankgebäude, Bankkisten und der Friseur übernehmen x/y aus der Datei.
 * Was fehlt oder ungültig ist, behält die Stelle aus dem Code. Kochstellen stehen in shared/kochstellen.json, Kräuterkessel in welt/kraeuter_standorte.json.
 */
import ORTE from "../welt/stationen_orte.json";

export interface StationOrt { x: number; y: number }
/* Neu setzen und löschen (Wort des Nutzers 15.12.): Schlüssel mit „ws_“ (von der Werkstatt) legen neue Stationen an; null löscht eine Station des Codes;
   ein fehlender Schlüssel behält die Stelle aus dem Code (Schutz vor versehentlichem Verlust). welt/stationen_verweise.json listet, welche Kennungen Quests und Tests brauchen. */
type Tabelle<T> = Record<string, (StationOrt & T) | null>;
export const STATIONEN_ORTE = ORTE as unknown as { werkstaetten: Tabelle<{ station?: string }>; bankschalter: Tabelle<object>; /** entfallen (15.12.: die Bank ist der Schalter) */ bankgebaeude?: Tabelle<object>; bankkisten: Tabelle<object>; /** Handelskontore (Großmarkt, Leitstelle 16.12.: mehrere, ein Markt) */ kontore?: Tabelle<{ name?: string }>; salons?: Tabelle<object> };
/** Kennungen, die die Werkstatt neu anlegt */
export const NEU_PRAEFIX = "ws_";
/** In der Datei gelöscht (null)? */
export const stelleGeloescht = (tabelle: Record<string, unknown> | undefined, id: string): boolean => Boolean(tabelle) && Object.prototype.hasOwnProperty.call(tabelle, id) && tabelle![id] === null;
/** Liste mit der Datei abgleichen: gelöschte entfernen, übrige verschieben, neue (ws_…) mit neu() anlegen. Liefert die Liste selbst (gleiches Objekt) */
export function stellenAbgleichen<T extends { id: string; x: number; y: number }>(liste: T[], tabelle: Tabelle<object> | undefined, neu?: (id: string, o: StationOrt & Record<string, unknown>) => T | null): T[] {
  if (!tabelle) return liste;
  for (let i = liste.length - 1; i >= 0; i--) if (stelleGeloescht(tabelle, liste[i].id)) liste.splice(i, 1); else stelleSetzen(liste[i], tabelle[liste[i].id] || undefined);
  if (neu) for (const [id, o] of Object.entries(tabelle)) if (id.startsWith(NEU_PRAEFIX) && stelleGueltig(o) && !liste.some((x) => x.id === id)) { const n = neu(id, o as StationOrt & Record<string, unknown>); if (n) liste.push(n); }
  return liste; }
const zahl = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
export const stelleGueltig = (o: unknown): o is StationOrt => Boolean(o && typeof o === "object") && zahl((o as StationOrt).x) && zahl((o as StationOrt).y);
/** x/y aus der Datei übernehmen (ungültige Einträge bleiben unbeachtet) */
export function stelleSetzen(ziel: { x: number; y: number }, o: StationOrt | null | undefined): void { if (stelleGueltig(o)) { ziel.x = o.x; ziel.y = o.y; } }
