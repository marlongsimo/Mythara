/*
 * Riftmere – in welcher Welt ist ein Spieler gerade? (Weltzustand und Tod je Welt, Entscheidungen des Nutzers 07.12.)
 * welt.ts trägt die Abfrage ein (aktive Weltverbindung: Riftmere Admin = "admin", sonst die Welt dieses Servers); ohne Verbindung gilt die Kennung
 * (admin:<uuid> = Admin-Welt, sonst die Welt dieses Servers). Boden, Todeshaufen und Sammelstellen fragen hier – so bleibt alles in der Welt, in der es geschah.
 * Laufen später weitere normale Welten (Riftmere 2 …) in eigenen Serverprozessen, ist ihr Zustand ohnehin getrennt; WELT_NAME benennt die Welt eines Servers.
 */
import { ADMIN_PROZESS } from "./adminschutz";
import { weltVonKennung } from "../../shared/etappen";

/** Name der normalen Welt dieses Servers (Standard "beta" = Riftmere 1) */
export const NUR_ADMIN_WELT = ADMIN_PROZESS;
export const WELT_HIER = NUR_ADMIN_WELT ? "admin" : (process.env.WELT_NAME || "beta").trim() || "beta";
const nachKennung = (nutzer: string): string => (weltVonKennung(nutzer) === "admin" ? "admin" : WELT_HIER);
let abfrage: (nutzer: string) => string | undefined = () => undefined;
/** Welt eines Spielers (oder einer Kennung) */
export const weltVonNutzer = (nutzer: string): string => abfrage(nutzer) || nachKennung(nutzer);
/** welt.ts: aktive Verbindungen eintragen */
export function weltZuordnungSetzen(f: (nutzer: string) => string | undefined): void { abfrage = f; }
