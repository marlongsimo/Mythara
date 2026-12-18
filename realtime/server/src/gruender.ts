/*
 * Riftmere – Gründer-Pet „Splitterfuchs“ (shared/pets.ts GRUENDER). Entscheidung des Nutzers 03.12. (über die Leitstelle):
 *  – Jeder, der bis 31.12.2026 (deutsche Zeit) einen Helden erstellt hat und in der Welt war, bekommt ihn – beim (nächsten) Betreten der Welt,
 *    auch nach dem Stichtag; wer erst danach kommt, nie. Wer ihn hat, behält ihn.
 *  – Gäste (anonyme Anmeldung) nicht: die Weltverbindung prüft das Konto (index.ts nutzerAus).
 *  – Rein optisch: keine Werte, untauschbar, nicht fallen lassen (welt.ts), Eintrag im Sammelbuch (Pets).
 *  – Einmal je Konto (Merker). Schalter GRUENDER (Etappe 1, Standard aus): live mit Etappe 1 auf das Wort des Nutzers.
 */
import { teilAn, weltVonKennung } from "../../shared/etappen";
import { GRUENDER, PETS, gruenderBerechtigt, petGegenstand } from "../../shared/pets";
import { merkerHat, merkerDazu, petDazu, heldAngaben } from "./inventar";
import { sammelPet } from "./sammelbuch";

type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
export const gruenderAn = (nutzer?: string): boolean => teilAn(1, process.env.GRUENDER, weltVonKennung(nutzer)); /* Etappen je Welt; in der Admin-Welt gibt es ohnehin kein Pet (kein Kontodatum) */

/** Beim Betreten der Welt (Inventar geladen): Gründer-Pet geben, wenn berechtigt und noch nicht bekommen. Zurück: wohin (rucksack/bank) oder null */
export function gruenderPruefen(sb: Sb, nutzer: string, jetzt = Date.now()): "rucksack" | "bank" | null {
  if (!gruenderAn(nutzer) || !nutzer || merkerHat(nutzer, GRUENDER.merker)) return null;
  const h = heldAngaben(nutzer); if (!h || !gruenderBerechtigt(h.heldAm, h.warInWelt, jetzt)) return null;
  const wo = petDazu(sb, nutzer, GRUENDER.pet); if (!wo) return null; /* schon da oder kein Platz (Rucksack und Bank voll): beim nächsten Mal wieder */
  merkerDazu(sb, nutzer, GRUENDER.merker); sammelPet(nutzer, GRUENDER.pet, jetzt); return wo;
}
export const gruenderText = (wo: "rucksack" | "bank"): string =>
  wo === "rucksack" ? `Danke, dass du von Anfang an dabei bist! Der ${PETS[GRUENDER.pet].name} begleitet dich jetzt – er liegt in deinem Rucksack.` : `Danke, dass du von Anfang an dabei bist! Der ${PETS[GRUENDER.pet].name} begleitet dich jetzt – er liegt in deiner Bank.`;
/** ist das der Gegenstand des Gründer-Pets? (nicht fallen lassen) */
export const istGruenderGegenstand = (g: string): boolean => g === petGegenstand(GRUENDER.pet);
