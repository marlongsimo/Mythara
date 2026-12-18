/*
 * Riftmere – Nias Salon in der Waldmark (#207, vom Nutzer abgesegnet 30.11.): das Aussehen des Helden gegen Splitter ändern.
 * Geschlecht, Frisur, Bart, Haar- und Hautfarbe wie im Heldeneditor; Werte, Klasse, Fortschritt und Startwaffe bleiben. Geschlechtswechsel zum selben Preis,
 * die angelegte Rüstung passt sich an (dieselben Gegenstände, die Figur lädt ihre Fassung für Mann oder Frau).
 * Der Server prüft Nähe, Splitter und Aussehen, zieht den Preis erst beim Bestätigen ab und speichert (Migration 053 rpg_held_aussehen_setzen).
 */
import { Held, heldPruefen, aussehenSchluessel } from "./aussehen";
import { STATIONEN_ORTE, stellenAbgleichen } from "./stationen_orte";

export const SALON = {
  name: "Nias Salon", wer: "Nia", region: "waldmark",
  /** Tür salon_tuer (realtime/welt/regionen/waldmark/spiel.json: 58,5 | 28,6 in der Waldmark, x0/y0 6400) – in diesem Umkreis darf geändert werden */
  x: 6465.5, y: 6429.6, weit: 5,
  preis: 500, waehrung: "splitter",
  gruss: "Na, wer schaut mich da aus dem Spiegel an? Neuer Schnitt, neue Farbe, ein ganz neues Gesicht? Für 500 Splitter mach ich aus dir, wen du willst.",
  ja: "Zeig mir den Spiegel.", nein: "Ein andermal.",
  danach: "Steht dir. Und falls nicht: Ich bin jeden Tag hier.",
};
/** Alle Salons (welt/stationen_orte.json salons: nia = Nias Salon; weitere mit ws_ von der Werkstatt, gleiche Leistung und Preis; null löscht) */
export const SALONS: { id: string; x: number; y: number; region: string }[] = stellenAbgleichen([{ id: "nia", x: SALON.x, y: SALON.y, region: SALON.region }], STATIONEN_ORTE.salons, (id, o) => ({ id, x: o.x, y: o.y, region: "waldmark" }));
{ const nia = SALONS.find((s) => s.id === "nia") || SALONS[0]; if (nia) { SALON.x = nia.x; SALON.y = nia.y; } } /* Texte und Karte: Nias Salon (oder der erste) */
/** Nia als Figur am Salon (Auftrag des Nutzers 15.12., Godot: Tipp auf Nia öffnet Gespräch und Spiegel statt der Tür): neben der Tür (Ostseite), Blick zur Straße (Süden).
    Je Salon eine Figur (salon = Kennung aus SALONS); Modell npc.nia (Figuren, NPC-Baukasten v5). */
export const SALON_FIGUR = { modell: "npc.nia", name: "Nia", dx: 1.5, dy: 0.3, blick: [0, 1] as [number, number] };
export const SALON_FIGUREN: { id: string; salon: string; modell: string; name: string; x: number; y: number; blick: [number, number] }[] =
  SALONS.map((S) => ({ id: "salon_" + S.id, salon: S.id, modell: SALON_FIGUR.modell, name: SALON_FIGUR.name, x: S.x + SALON_FIGUR.dx, y: S.y + SALON_FIGUR.dy, blick: SALON_FIGUR.blick }));
/** Tat der Tür (spiel.json daten.tat), die den Salon öffnet */
export const SALON_TAT = "salon";

/** Ein gewünschtes neues Aussehen prüfen: gültig (wie im Editor) und anders als das jetzige. Die Startwaffe bleibt immer */
export function salonPruefen(jetzt: Held, wunsch: unknown): { held: Held } | { fehler: string } {
  const h = heldPruefen({ aussehen: wunsch, waffe: jetzt.waffe }); if (!h) return { fehler: "So ein Aussehen kann Nia nicht machen." };
  if (aussehenSchluessel(h) === aussehenSchluessel(jetzt)) return { fehler: "Das bist du doch schon." };
  return { held: h }; }
/** Nah genug an einem Salon? */
export const amSalon = (ort: string, x: number | undefined, y: number | undefined): boolean =>
  x !== undefined && y !== undefined && SALONS.some((s) => ort === s.region && Math.hypot(x - s.x, y - s.y) <= SALON.weit);
