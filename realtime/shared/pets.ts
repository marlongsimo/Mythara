/*
 * Riftmere – Skilling-Pets (#170, Wunsch des Nutzers 27.11.): kleine Begleiter, die man beim Arbeiten eines Berufs findet.
 * Bei jedem erfolgreichen Abbau (Baum gefällt, Erz abgebaut – je Stück) eine kleine Chance, die mit der Stufe der Ressource steigt:
 * Arbeitswert 1 : (60.000 − 800 × Stufe) → Stufe 1 ≈ 1 : 59.200, Stufe 40 = 1 : 28.000, Stufe 65 = 1 : 8.000. Je Beruf nur eins; wer es hat, würfelt nicht mehr.
 * Gebunden: gespeichert im Spielerstand (Inventar-Feld pets, nicht im Rucksack – nicht handelbar, nicht verkaufbar, geht nicht verloren, auch nicht beim Tod).
 * Das aktive Pet folgt dem Spieler (alle sehen es), kämpft nicht; wegschicken und rufen. Modelle von Figuren (#170: ruhe, gehen, laufen, freude).
 */
export interface PetDef { id: string; name: string; /** Gründer-Pet (Nutzer 03.12.): wer bis 31.12.2026 einen Helden hat und in der Welt war; nie wieder vergeben, rein optisch, kein Wurf */ gruender?: boolean; /** eigener Text des Gegenstands (sonst „gefunden <tat>“) */ text?: string; /** #180 (Nutzer 28.11.): nur als Beute (Rabenküken: Oberster Rabenpriester 1:2000) – kein Wurf beim Sammeln */ nurBeute?: boolean; /** Beruf (shared/berufe.ts) */ beruf: string; /** Modell img/figuren-echt3d/<datei>.glb */ datei: string; bild: string; /** für die Ansage: „… hat <tat> einen kleinen Begleiter gefunden!“ */ tat: string }
export const PETS: Record<string, PetDef> = {
  nagbert: { id: "nagbert", name: "Nagbert", beruf: "holzfaellerei", datei: "pet.nagbert", bild: "img/objekte3d/pets/pet.nagbert.webp", tat: "beim Holzfällen" },
  steinbert: { id: "steinbert", name: "Steinbert", beruf: "bergbau", datei: "pet.steinbert", bild: "img/objekte3d/pets/pet.steinbert.webp", tat: "beim Bergbau" },
  /* #180 (Entscheidung des Nutzers 28.11., gegenstaende-berufe.md Punkt 4): das Pet des Splitterbindens, fällt aber NUR beim Obersten Rabenpriester (1:2000), nicht beim Einfangen (Modell Figuren df9c8e87e) */
  rabenkueken: { id: "rabenkueken", name: "Rabenküken", beruf: "splitterbinden", nurBeute: true, datei: "pet.rabenkueken", bild: "img/objekte3d/pets/pet.rabenkueken.webp", tat: "beim Obersten Rabenpriester" /* Lore-Kern 02.12.: Beute des Obersten Rabenpriesters */ },
  /* Etappe 2 (Nutzer 09.12., Modelle Figuren #316): Pets der Skilling-Bosse, NUR als Beute (1 : 400 je Sieg, config.ts) */
  steinbohrer: { id: "steinbohrer", name: "Mini-Steinbohrer", beruf: "bergbau", nurBeute: true, datei: "pet.steinbohrer", bild: "img/objekte3d/pets/pet.steinbohrer.webp", tat: "beim Steinbohrer" },
  kernsetzling: { id: "kernsetzling", name: "Kernsetzling", beruf: "holzfaellerei", nurBeute: true, datei: "pet.kernsetzling", bild: "img/objekte3d/pets/pet.kernsetzling.webp", tat: "beim Kranken Kernbaum" },
  /* Gründer-Pet (Leitstelle 02.12., Wunsch des Nutzers): rein kosmetisch, gebunden; Vergabe server/src/gruender.ts (Schalter GRUENDER, Etappe 1). Modell von Figuren */
  splitterfuchs: { id: "splitterfuchs", name: "Splitterfuchs", beruf: "", gruender: true, datei: "pet.splitterfuchs_gruender", bild: "img/objekte3d/pets/pet.splitterfuchs_gruender.webp", tat: "als Gründer",
    text: "Ein kleiner Fuchs mit splitterhellem Fell – ein Dank an alle, die Riftmere von Anfang an begleitet haben. Aus dem Rucksack heraus folgt er dir – alle sehen ihn. Gebunden: nicht handelbar." },
};
/** #170 (Entscheidung des Nutzers, KANON fd1014fd0): jedes Pet ist ein Gegenstand – im Rucksack, folgt von dort aus, darf in die Bank (gebunden: nicht handelbar) */
export const petGegenstand = (id: string): string => "pet_" + id;
export const petAusGegenstand = (g: string): string | null => (g.startsWith("pet_") && g.slice(4) in PETS ? g.slice(4) : null);
export const petFuerBeruf = (beruf: string): PetDef | undefined => Object.values(PETS).find((p) => p.beruf === beruf && !p.nurBeute && !p.gruender); /* #180: Beute-Pets nicht beim Sammeln */
/** 1 : petNenner(Stufe) je Abbau (nie seltener als 1 : 60.000, nie häufiger als 1 : 1.000) */
export const petNenner = (stufe: number): number => Math.max(1000, 60000 - 800 * Math.max(0, stufe));
export const petChance = (stufe: number): number => 1 / petNenner(stufe);
/** Ansage im Chat */
export const petAnsage = (name: string, P: PetDef): string => `${name} hat ${P.tat} einen kleinen Begleiter gefunden: ${P.name}!`;

/** Folgen: so weit hinter dem Spieler, Tempo (Felder/s) gehen und laufen, ab dieser Entfernung laufen, ab dieser springt es zum Spieler */
export const PET_FOLGE = { abstand: 1.6, gehen: 2.2, laufen: 4.6, laufenAb: 4, springenAb: 14 };
export interface PetStelle { x: number; y: number; dx: number; dy: number; tat: "ruhe" | "gehen" | "laufen" }
/** Ein Schritt des Pets hinter dem Spieler her (Weltfelder; dt Sekunden). Ohne Wege: es läuft gerade, springt bei zu großem Abstand zum Spieler. */
export function petFolgen(p: { x: number; y: number }, ziel: { x: number; y: number }, dt: number): PetStelle {
  const ax = ziel.x - p.x, ay = ziel.y - p.y, d = Math.hypot(ax, ay);
  if (d > PET_FOLGE.springenAb) return { x: ziel.x - PET_FOLGE.abstand * 0.7, y: ziel.y + PET_FOLGE.abstand * 0.7, dx: ax, dy: ay, tat: "ruhe" };
  if (d <= PET_FOLGE.abstand) return { x: p.x, y: p.y, dx: ax, dy: ay, tat: "ruhe" };
  const tat = d - PET_FOLGE.abstand > PET_FOLGE.laufenAb ? "laufen" : "gehen", s = Math.min(d - PET_FOLGE.abstand, (tat === "laufen" ? PET_FOLGE.laufen : PET_FOLGE.gehen) * dt);
  return { x: p.x + (ax / d) * s, y: p.y + (ay / d) * s, dx: ax, dy: ay, tat }; }

/* ───────── Gründer-Pet (Entscheidung des Nutzers 03.12.: „jeder, der sich bis zum 31.12. anmeldet und einen Helden erstellt hat und in der Welt war; nur optisch“) ─────────
 * Berechtigt: Konto (kein Gast), Held angelegt vor dem Stichtag (rpg_held.created_at) UND vor dem Stichtag in der Welt gewesen.
 * „In der Welt gewesen“ ohne neue Migration: der Spielserver legt das Inventar (rpg_held.inventar) erst in der Welt an, Quests gibt es nur dort –
 * wer heute vor dem Stichtag die Welt betritt, ist es ohnehin. Vergabe beim Betreten der Welt (auch nach dem Stichtag für die, die es erfüllen); danach nie neu. */
export const GRUENDER = { pet: "splitterfuchs", /** Stichtag: 1.1.2027 0:00 Uhr deutscher Zeit */ bis: Date.parse("2027-01-01T00:00:00+01:00"), merker: "gruender_splitterfuchs" };
/** Darf dieser Held den Gründer-Pet haben? heldAm: rpg_held.created_at (ISO, unbekannt = nein); warInWelt: schon vor diesem Besuch in der Welt gewesen (Inventar/Quests gespeichert) */
export function gruenderBerechtigt(heldAm: string | null | undefined, warInWelt: boolean, jetzt = Date.now()): boolean {
  const t = heldAm ? Date.parse(heldAm) : NaN; return Number.isFinite(t) && t < GRUENDER.bis && (jetzt < GRUENDER.bis || warInWelt); }
