/*
 * Mythara – die Bank (seit 24.11.2026): ein Konto je Held, überall dasselbe – in der Bank der Waldmark (zwei Schalter) und am Bankschalter in Weidenhain.
 * Bankmitarbeiter antippen → Gespräch („Ich möchte auf mein Konto zugreifen“) oder lange drücken → „Bank“; den Schalter antippen → gleich die Bank.
 * Im Bankfenster stapelt alles (auch Waffen und Rüstung). Der Server rechnet allein (server/src/inventar.ts): Nähe zum Schalter, Platz, Mengen.
 * Gespeichert wird die Bank im Inventar des Helden (rpg_held.inventar, Feld „bank“) – dieselbe Spalte und Funktion wie der Rucksack, keine neue Tabelle.
 * Stellen: Weltfelder. Die Schalter stehen in den Weltdaten (welt/regionen/waldmark|weidenhain/spiel.json, Interaktionen „bankschalter…“);
 * die Bankmitarbeiter stehen dahinter (Bauplan waldmark_bank_01: Schalter 3 Felder hinter der Südwand; weidenhain_bankschalter_01: im Häuschen).
 */

/** So viele verschiedene Gegenstände fasst ein Bankkonto */
import { STATIONEN_ORTE, stellenAbgleichen } from "./stationen_orte";
import { werkstattErreichbar, versperrt } from "./handwerk";
import { weltFelderSperren } from "./karten";
import { stationsFelder } from "./stationen_kollision";
export const BANK_PLAETZE = 200;
/** Reiter der Bank: höchstens so viele; ein leerer Reiter verschwindet, die folgenden rücken auf */
export const BANK_REITER = 9;
/** Höchstmenge je Gegenstand in der Bank */
export const BANK_MAX = 2_147_483_647;
/** So nah muss man an einem Schalter oder Bankmitarbeiter stehen (Felder) */
export const BANK_WEIT = 3.5;

export interface Bankschalter { id: string; ort: "waldmark" | "weidenhain"; x: number; y: number; /** Name der Bank im Fenster */ bank?: string }
/** Die Schalter (wo der Kunde steht) – gleich den Interaktionen in den Weltdaten */
export const BANKSCHALTER: Bankschalter[] = [
  { id: "bankschalter_links", ort: "waldmark", x: 6457.6, y: 6427.1 },
  { id: "bankschalter_rechts", ort: "waldmark", x: 6460.4, y: 6427.1 },
  { id: "bankschalter", ort: "weidenhain", x: 6436.5, y: 6678.4 },
];
/* #169 (Regel des Nutzers: jede etwas größere Stadt hat mindestens einen Bankschalter): die Bankgebäude der Welt (Bauplan waldmark_bank_01, ungedreht) in Graufurt,
   Grauwacht, Steinhag, Glutbrunn und Kielmund bekommen den linken Schalter wie in der Waldmark – Schalter 1,4 links und 1,9 hinter dem Bauplan-Punkt, der Bankier 3,7 dahinter.
   Ort „waldmark“ = die eine Kampfwelt (wie bei Steinhag). Haferstedt und Sandquell: Welt 72658709 (#169), Bauplan waldmark_bank_01 bei bl_haferstedt_bank / bl_sandquell_bank. */
export const BANKGEBAEUDE: { id: string; stadt: string; x: number; y: number; bankier: [string, string] }[] = [
  { id: "graufurt", stadt: "Graufurt", x: 6703, y: 6482, bankier: ["Albrecht Münzer", "Bankmitarbeiter"] },
  { id: "grauwacht", stadt: "Grauwacht", x: 6716, y: 5730, bankier: ["Hedwig Taler", "Bankmitarbeiterin"] },
  { id: "steinhag", stadt: "Steinhag", x: 6969, y: 5878, bankier: ["Greta Pfand", "Bankmitarbeiterin"] },
  { id: "glutbrunn", stadt: "Glutbrunn", x: 7160, y: 6932, bankier: ["Selim Sandgold", "Bankmitarbeiter"] },
  { id: "kielmund", stadt: "Kielmund", x: 6452, y: 7296, bankier: ["Ole Heuer", "Bankmitarbeiter"] },
  { id: "haferstedt", stadt: "Haferstedt", x: 6246, y: 6978, bankier: ["Jorinde Scheffel", "Bankmitarbeiterin"] },
  { id: "sandquell", stadt: "Sandquell", x: 7407, y: 6730, bankier: ["Yusuf Ockerstein", "Bankmitarbeiter"] },
  /* Ockerlande (Welt: Bankgebäude und Türen in ockerlande_orte.json, Tür = Stelle wie bei Kielmund); Nebenbefund der Händler-Bestandsaufnahme 02.12. */
  { id: "rotlehm", stadt: "Rotlehm", x: 6842, y: 7329, bankier: ["Nasrin Münzstein", "Bankmitarbeiterin"] },
  { id: "dornhag", stadt: "Dornhag", x: 7299, y: 7404, bankier: ["Laila Silberwolle", "Bankmitarbeiterin"] },
  { id: "rotbucht", stadt: "Rotbucht", x: 7851, y: 7383, bankier: ["Zainab Perlmuth", "Bankmitarbeiterin"] },
];
for (const B of BANKGEBAEUDE) BANKSCHALTER.push({ id: B.id + "_bankschalter", ort: "waldmark", x: B.x - 1.4, y: B.y - 1.9, bank: "Bank von " + B.stadt }); /* Wort des Nutzers 15.12.: das Gebäude ist nur ein Haus, die Bank ist der Schalter – verschiebbar wie jeder Schalter (welt/stationen_orte.json bankschalter) */
/* #167: die zweite Bank von Steinhag im Zunftviertel (Welt 72658709, hochlande_orte.json → hauptstadt.banken): der Kunde steht vor der Tür und schaut nach Norden,
   die Bankmitarbeiterin steht drinnen hinter dem Schalter */
/* #174: die Hafenbank von Kielmund (Welt 7a15f6624): Schalter vor der Tür (Süden), der Bankier drinnen */
BANKSCHALTER.push({ id: "kielmund_hafenbank_bankschalter", ort: "waldmark", x: 6414, y: 7333.4, bank: "Hafenbank von Kielmund" });
BANKSCHALTER.push({ id: "steinhag_zunftbank_bankschalter", ort: "waldmark", x: 7065, y: 5916.4, bank: "Zunftbank von Steinhag" });
stellenAbgleichen(BANKSCHALTER, STATIONEN_ORTE.bankschalter, (id, o) => ({ id, ort: "waldmark" as const, x: o.x, y: o.y, bank: "Bank" })); /* Positionen aus welt/stationen_orte.json (die Schalter der Bankgebäude stehen dort nicht, sie folgen dem Gebäude) */
export const istBankschalter = (id: string): boolean => BANKSCHALTER.some((b) => b.id === id);

export interface Bankier { id: string; name: string; titel: string; ort: "waldmark" | "weidenhain"; modell: string; x: number; y: number; blick: [number, number]; schalter: string; /** Name der Bank im Fenster (sonst nach ort) */ bank?: string }
/** Die Bankmitarbeiter, je einer hinter jedem Schalter (Figuren-Fabrik: npc.bankmitarbeiter), Blick nach Süden zum Kunden */
export const BANKIERS: Bankier[] = [
  { id: "lorenz", name: "Lorenz Gülden", titel: "Bankmitarbeiter", ort: "waldmark", modell: "npc.bankmitarbeiter", x: 6457.6, y: 6425.3, blick: [0, 1], schalter: "bankschalter_links" },
  { id: "edwin", name: "Edwin Pfennig", titel: "Bankmitarbeiter", ort: "waldmark", modell: "npc.bankmitarbeiter", x: 6460.4, y: 6425.3, blick: [0, 1], schalter: "bankschalter_rechts" },
  { id: "mattis", name: "Mattis Schober", titel: "Bankmitarbeiter", ort: "weidenhain", modell: "npc.bankmitarbeiter", x: 6436.5, y: 6677.1, blick: [0, 1], schalter: "bankschalter" },
];
/* #169: je Bankgebäude ein Bankier hinter dem Schalter (Steinhag: Greta Pfand stand bisher vor dem Gebäude, jetzt hinter dem Schalter) */
for (const B of BANKGEBAEUDE) BANKIERS.push({ id: B.id === "steinhag" ? "steinhag_bank" : B.id + "_bank", name: B.bankier[0], titel: B.bankier[1], ort: "waldmark", modell: B.bankier[1].endsWith("in") ? "npc.bankmitarbeiterin" : "npc.bankmitarbeiter", /* Frauen: eigenes Modell (Figuren, Baukasten 07.12.) */
  x: B.x - 1.4, y: B.y - 3.7, blick: [0, 1], schalter: B.id + "_bankschalter", bank: "Bank von " + B.stadt });
BANKIERS.push({ id: "kielmund_hafenbank", name: "Tjalda Münz", titel: "Bankmitarbeiterin", ort: "waldmark", modell: "npc.bankmitarbeiterin", x: 6414, y: 7329.5, blick: [0, 1],
  schalter: "kielmund_hafenbank_bankschalter", bank: "Hafenbank von Kielmund" });
BANKIERS.push({ id: "steinhag_zunftbank", name: "Barbara Schlägel", titel: "Bankmitarbeiterin", ort: "waldmark", modell: "npc.bankmitarbeiterin", x: 7065, y: 5912.6, blick: [0, 1],
  schalter: "steinhag_zunftbank_bankschalter", bank: "Zunftbank von Steinhag" });

/** Gespräch: Gruß, dann drei Antworten */
export const BANK_GRUSS = "Guten Tag. Wie kann ich dir helfen?";
export const BANK_ANTWORTEN = [
  { id: "konto", text: "Ich möchte auf mein Bankkonto zugreifen." },
  { id: "ort", text: "Was ist das hier für ein Ort?" },
  { id: "nein", text: "Nichts, danke." },
];
export const BANK_ORT = ["Das ist die Bank der Splitterlande. Was du bei uns einlagerst, ist sicher – auch wenn du im Kampf fällst.",
  "Dein Konto ist überall dasselbe: hier, in der Bank der Waldmark und am Schalter in Weidenhain."];
export const BANK_TSCHUESS = "Dann einen schönen Tag noch.";

/* #167/#168: Bankkisten in den Zunfthäusern – nur Ablegen und Abheben (keine Reiter, kein Tauschen, keine Platzhalter). Die Kisten stehen als Interaktionen
   in den Weltdaten (Welt baut sie, die Kennung steht hier). Ort wie bei den Bankmitarbeitern: die eine Kampfwelt („waldmark“). */
export interface Bankkiste { id: string; name: string; x: number; y: number; ort: string }
export const BANKKISTEN: Bankkiste[] = [
  /* Entscheidung des Nutzers (27.11., #169): kleinere Orte bekommen eine Bankkiste – Rabenmoor, Möwenbucht und das Bergwerk am Erzberg.
     Welt hat sie aufgestellt (22d95c3a, 72658709): Kennung = Interaktion in den Weltdaten, Stelle = deren Weltfeld */
  { id: "rabenmoor_bankkiste", name: "Bankkiste von Rabenmoor", x: 6312.5, y: 6705.15, ort: "waldmark" },
  { id: "moewenbucht_bankkiste", name: "Bankkiste der Möwenbucht", x: 6223.5, y: 7156.8, ort: "waldmark" },
  { id: "bergwerk_bankkiste", name: "Bankkiste an der Kaue", x: 7118.5, y: 5821.8, ort: "waldmark" },
  /* Skilling-Schwachstellen (Welt 6da82c8b, welt/bankkisten.json; Stelle = Stehplatz vor der Kiste) */
  { id: "hirsehof_bankkiste", name: "Bankkiste vom Hirsehof", x: 7574.5, y: 7563.9, ort: "waldmark" }, /* Roter Tisch (Ureisen) */
  { id: "kamelwarte_bankkiste", name: "Bankkiste an der Kamelwarte", x: 6836.5, y: 7701.9, ort: "waldmark" }, /* Ockerstrom-Mündung (Glutwels) */
  { id: "sturmlager_bankkiste", name: "Bankkiste im Sturmlager", x: 7294.5, y: 5355.9, ort: "waldmark" }, /* Nordklippen (Klippenbarsch, Adern) */
  { id: "alm_bankkiste", name: "Bankkiste auf der Hohen Alm", x: 7188.5, y: 6002.9, ort: "waldmark" }, /* Kernbäume an der Hohen Alm */
  { id: "einsiedelei_bankkiste", name: "Bankkiste an der Einsiedelei", x: 7342.5, y: 5667.9, ort: "waldmark" }, /* Spiegelsee (Bäume, Welse) */
  { id: "passwacht_bankkiste", name: "Bankkiste der Passwacht", x: 6960.5, y: 5607.9, ort: "waldmark" }, /* Hochlande-Kräuter (Eisenhut, Nebelkraut) */
  { id: "kraeuterhof_bankkiste", name: "Bankkiste vom Kräuterhof", x: 6416.5, y: 7067.9, ort: "waldmark" }, /* Beete am Kräuterhof */
];
stellenAbgleichen(BANKKISTEN, STATIONEN_ORTE.bankkisten, (id, o) => ({ id, name: "Bankkiste", x: o.x, y: o.y, ort: "waldmark" })); /* neu (ws_): Kennung = Interaktion des Kistenmodells, das die Werkstatt setzt */ /* Positionen aus welt/stationen_orte.json (Zunft-Kisten: shared/zunft.ts) */
export const istBankkiste = (id: string): boolean => BANKKISTEN.some((k) => k.id === id);
/** Steht man an einer Bankkiste (und nicht an einer richtigen Bank)? */
/** Bugfix des Nutzers 15.12.: die Bank ging durch die Wand auf (nur der Abstand zählte). Jetzt zusätzlich wie bei den Werkstätten (#57):
    vom Feld des Spielers in wenigen Schritten über freie Felder bis neben die Stelle – durch eine Mauer geht das nicht */
const erreichbar = (x: number, y: number, z: { x: number; y: number }): boolean => werkstattErreichbar(x, y, z);
/** Bugfix Build 112 (Bank der Waldmark von außen vor der Südwand): am Schalter zusätzlich freie Sicht im Gehraster – die Strecke Held → Stehplatz kreuzt kein
    versperrtes Feld (das letzte 1,0 Feld vor dem Stehplatz ausgenommen, wie die App: godot orte.gd _sicht). Durch die offene Tür geht es, durch die Mauer daneben nicht. */
export function schalterSicht(x: number, y: number, z: { x: number; y: number }): boolean {
  const d = Math.hypot(z.x - x, z.y - y); if (d <= 1) return true;
  for (let t = 0; t <= d - 1; t += 0.1) { const i = Math.floor(x + ((z.x - x) * t) / d), j = Math.floor(y + ((z.y - y) * t) / d); if (versperrt(i, j)) return false; }
  return true; }
const amSchalter = (x: number, y: number, z: { x: number; y: number }): boolean => erreichbar(x, y, z) && schalterSicht(x, y, z);
export const nahAnBankkiste = (ort: string, x: number, y: number): boolean => BANKKISTEN.some((k) => k.ort === ort && Math.hypot(k.x - x, k.y - y) <= BANK_WEIT && erreichbar(x, y, k));
/** Was an einer Bankkiste geht: ablegen (auch alles) und abheben */
export const KISTE_TATEN = new Set(["ein", "ab", "alles", "einloesen"]); /* einloesen: Lagerschein (Etappe 1) */

/** Steht man nah genug an einer Bank? Am Schalter oder beim Bankier (Wort des Nutzers 15.12.: der Schalter ist anklickbar, der Bankier öffnet die Bank über seinen Dialog wie bisher) */
export function nahAnBank(ort: string, x: number, y: number): boolean {
  return BANKSCHALTER.some((b) => b.ort === ort && Math.hypot(b.x - x, b.y - y) <= BANK_WEIT && amSchalter(x, y, b))
    || BANKIERS.some((b) => { if (b.ort !== ort || Math.hypot(b.x - x, b.y - y) > BANK_WEIT) return false; const S = BANKSCHALTER.find((s) => s.id === b.schalter); return S ? amSchalter(x, y, S) : erreichbar(x, y, b); }); /* Bankier hinter dem Tresen: man muss an seinen Schalter kommen */
}
/* Kollision an Stationen (Nutzer, nach Build 104): unter Bankschaltern und Bankkisten sind die Felder gesperrt – dieselben Stellen wie in der App
   (godot/export/bank_dump.mjs: BANKSCHALTER und BANKKISTEN dieser Datei), dieselben Maße (shared/stationen_kollision.ts). Schalter: x/y ist der Stehplatz des Kunden,
   das Modell steht ein Feld nördlich (y − 1, Punkt „kunde“ des Modells; App seit #530). Bankkiste: x/y ist das Feld der Kiste, der Stehplatz liegt südlich davor. */
export const SCHALTER_VERSATZ = -1;
weltFelderSperren([...BANKSCHALTER.flatMap((b) => stationsFelder("bankschalter", b.x, b.y + SCHALTER_VERSATZ)), ...BANKKISTEN.flatMap((k) => stationsFelder("bankkiste", k.x, k.y))]);
