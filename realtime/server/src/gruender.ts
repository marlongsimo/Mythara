/*
 * Riftmere – Gründer-Pet „Splitterfuchs“ (Leitstelle 02.12., Wunsch des Nutzers; shared/pets.ts GRUENDER).
 *  – Alle Konten, die bis 31.12.2026 (deutsche Zeit) bestehen, bekommen ihn – auch später beim Einloggen; danach angelegte Konten nie.
 *  – Gäste (anonyme Anmeldung) nicht: die Weltverbindung prüft das Konto (index.ts nutzerAus).
 *  – Einmal je Konto (Merker), danach bleibt er wie jedes Pet (inv.pets): gebunden, rein kosmetisch, kommt beim Einloggen zurück, falls er fehlt.
 *  – Schalter GRUENDER (Etappe 1, Standard aus): live mit Etappe 1 auf das Wort des Nutzers.
 */
import { etappe1An } from "../../shared/etappe1";
import { GRUENDER, PETS, gruenderBerechtigt } from "../../shared/pets";
import { merkerHat, merkerDazu, petDazu } from "./inventar";

type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
/** Wann das Konto angelegt wurde (created_at aus der Anmeldung bei Supabase), je Konto */
const angelegt = new Map<string, string>();
export function kontoAngelegt(nutzer: string, createdAt: unknown): void { if (nutzer && typeof createdAt === "string" && createdAt.length < 40) angelegt.set(nutzer, createdAt); }
export const gruenderAn = (): boolean => etappe1An(process.env.GRUENDER);

/** Beim Einloggen (Inventar geladen): Gründer-Pet geben, wenn berechtigt und noch nicht bekommen. Zurück: wohin (rucksack/bank) oder null */
export function gruenderPruefen(sb: Sb, nutzer: string): "rucksack" | "bank" | null {
  if (!gruenderAn() || !nutzer || merkerHat(nutzer, GRUENDER.merker) || !gruenderBerechtigt(angelegt.get(nutzer))) return null;
  const wo = petDazu(sb, nutzer, GRUENDER.pet); if (!wo) return null; /* schon da oder kein Platz (Rucksack und Bank voll): beim nächsten Einloggen wieder */
  merkerDazu(sb, nutzer, GRUENDER.merker); return wo;
}
export const gruenderText = (wo: "rucksack" | "bank"): string =>
  `Danke, dass du von Anfang an dabei bist! Der ${PETS[GRUENDER.pet].name} begleitet dich jetzt – er liegt ${wo === "rucksack" ? "in deinem Rucksack" : "in deiner Bank"}.`;
/** nur für Tests */
export function gruenderZuruecksetzen(): void { angelegt.clear(); }
