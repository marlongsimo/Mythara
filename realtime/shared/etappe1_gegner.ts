/*
 * Riftmere – Gegner, die erst mit Etappe 1 in die Welt kommen (Nutzer 07.12.): zwei neue Midgame-Bosse in der offenen Welt.
 * Der Server stellt sie beim Eröffnen einer Zone nur dort auf, wo Etappe 1 gilt (etappeAn je Welt) – in den übrigen Welten gibt es sie nicht, auch nicht als Spur.
 * karte: Zonenschlüssel (weltzonen.ts), x/y: Weltfelder.
 */
export interface Etappe1Gegner { karte: string; art: string; x: number; y: number }
export const ETAPPE1_GEGNER: Etappe1Gegner[] = [
  /* Das Lager der Karawanenräuber in den Glutsanden: die Oberwelt ist eine Zone (karte „welt“, Weltfelder; Räuber bei 7207–7211 × 6726–6728) */
  { karte: "welt", art: "sandfuerst", x: 7209, y: 6730 },
  /* Oberste Turmebene: die Wächterstube (turm_ebene3, Wächter bei 10960 × 9612) – der Turmmeister steht dahinter */
  { karte: "welt_turm_ebene3", art: "turmmeister", x: 10962, y: 9612 },
];
