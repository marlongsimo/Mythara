/*
 * Riftmere – Etappen je Welt im Browser (shared/etappen.ts). Der Server schickt beim Anmelden { t: "etappen", an } (welt.ts → etappenHierSetzen, Ereignis „ez-etappen“).
 * Hier wird nachgezogen, was beim Laden der Seite schon feststand: die Plätze Hals/Ring (Etappe 1, Schmuck), die Weltobjekte der Etappe 1 (Scheinstadt „etappe1“)
 * und die Quest „Für die Wacht“ (nur mit Jagd). Alles Übrige fragt bei Gebrauch etappeHier/splitternetzAn()/jagdAn()/lagerscheinAn() und bekommt so die Welt dieser Seite.
 */
import { etappenHoeren, etappeHier } from "../../shared/etappen";
import { PLAETZE, type Platz } from "../../shared/gegenstaende";
import { etappe1SichtSetzen } from "../../shared/stadtstufen";
import { QUESTS } from "../../shared/quests";
import { QUEST_FUER_DIE_WACHT } from "../../shared/quest_jagd";
import { jagdAn } from "../../shared/jagd";
import { teilAn } from "../../shared/etappen";
import { QUEST_LICHTER_WISSEN } from "../../shared/quest_lichtergrotte";

const SCHMUCK: { id: Platz; name: string }[] = [{ id: "hals" as Platz, name: "Hals" }, { id: "ring" as Platz, name: "Ring" }];
const HAENDE_FUESSE: { id: Platz; name: string }[] = [{ id: "haende" as Platz, name: "Hände" }, { id: "fuesse" as Platz, name: "Füße" }];
/** Plätze, Weltobjekte und Quests an den Stand dieser Seite angleichen (auch für Tests aufrufbar) */
export function etappenAngleichen(): void {
  const schmuck = teilAn(1, undefined); /* Schmuck: Etappe 1 dieser Seite */
  for (const p of SCHMUCK) { const i = PLAETZE.findIndex((x) => x.id === p.id); if (schmuck && i < 0) PLAETZE.push({ ...p }); else if (!schmuck && i >= 0) PLAETZE.splice(i, 1); }
  const hf = etappeHier(2); /* Etappe 2: Hände und Füße */
  for (const p of HAENDE_FUESSE) { const i = PLAETZE.findIndex((x) => x.id === p.id); if (hf && i < 0) PLAETZE.push({ ...p }); else if (!hf && i >= 0) PLAETZE.splice(i, 1); }
  { const lq = QUESTS.indexOf(QUEST_LICHTER_WISSEN); if (hf && lq < 0) QUESTS.push(QUEST_LICHTER_WISSEN); else if (!hf && lq >= 0) QUESTS.splice(lq, 1); } /* Lichtergrotte-Quest */
  etappe1SichtSetzen(etappeHier(1));
  const q = QUESTS.indexOf(QUEST_FUER_DIE_WACHT); if (jagdAn() && q < 0) QUESTS.push(QUEST_FUER_DIE_WACHT); else if (!jagdAn() && q >= 0) QUESTS.splice(q, 1);
}
etappenHoeren(etappenAngleichen);
