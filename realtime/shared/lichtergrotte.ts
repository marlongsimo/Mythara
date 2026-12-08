/*
 * Riftmere – Lichtergrotte (Etappe 2, Konzept doku/konzepte/lichtergrotte.md): Regeln und Ablauf eines Durchgangs als reine Logik, ohne Server und Client.
 * Alles in Spielschritten (1 Schritt = 0,5 s, OSRS-Takt). Der Server ruft grotteSchritt() je Schritt und gibt Eingaben (laufen, antippen) als Ereignisse hinein.
 * Zufall kommt von außen (rng), damit Tests und der Server gleich rechnen. Die Zahlen sind Richtwerte aus dem Konzept – Feinabstimmung der XP nach Simulation.
 * Solange LICHTERGROTTE nicht an ist (etappe2.ts), wird das nirgends aufgerufen.
 */

export const GROTTE = {
  dauer: 1200,          // 10 Minuten
  lichtLeben: 24,       // Lichter verlöschen nach 12 s
  tragen: 12,           // Lichter und Kristalle zusammen
  bindenSchritte: 3,    // ein Licht wird alle 1,5 s zum Kristall
  steinWechsel: [70, 100] as const, steinVorlauf: 10, // aktiver Stein wandert alle 35–50 s, glimmt 5 s vorher
  laternen: 5, laterneHalt: 360, // 3 Minuten von 100 auf 0
  kristallFuellung: 20, rettungSchwelle: 15, neuEntzuenden: 3,
  irrwischStart: 240, irrwischAbstand: [160, 260] as const, irrwischMalDunkler: 2,
  eintritt: 15, lootchanceMax: 10,
  stillstandGrenze: 120, // 60 s ohne Bewegung und Aktion: Durchgang endet
  aktionsAnteil: 0.3,   // etwa 30 % der XP sofort, 70 % als Bonus nach Erfolg (Julian 07.12.)
};

/** Licht-Stufen: Level, Punkte beim Binden */
export const GROTTE_LICHTER = [
  { id: "irrlicht", name: "Irrlicht", level: 1, punkte: 1 },
  { id: "nebellicht", name: "Nebellicht", level: 30, punkte: 2 },
  { id: "mondlicht", name: "Mondlicht", level: 50, punkte: 3 },
  { id: "sternlicht", name: "Sternlicht", level: 70, punkte: 5 },
] as const;
export type GrotteLichtArt = (typeof GROTTE_LICHTER)[number]["id"];
const stufeNr = (id: string) => GROTTE_LICHTER.findIndex((l) => l.id === id);

export interface GrotteLicht { id: number; art: GrotteLichtArt; x: number; y: number; rest: number; gesperrt: boolean }
export interface GrotteLaterne { x: number; y: number; hell: number; aus: boolean; kristalleNeu: number }
export interface GrotteStein { x: number; y: number }
export interface GrotteWisch { laterne: number; ziel: number }
export interface GrotteZustand {
  schritt: number; level: number; ende: null | "erfolg" | "verloren" | "abgebrochen";
  held: { x: number; y: number; lichter: GrotteLichtArt[]; kristalle: GrotteLichtArt[]; still: number; bindeZaehler: number };
  lichter: GrotteLicht[]; laternen: GrotteLaterne[]; steine: GrotteStein[]; aktiverStein: number; naechsterWechsel: number;
  wische: GrotteWisch[]; naechsterWisch: number; nextId: number;
  punkte: number; aktionsXp: number; verscheucht: number;
}
export type Zufall = () => number;
const zw = (r: Zufall, [a, b]: readonly [number, number]) => a + Math.floor(r() * (b - a + 1));

/** Ein Spieler-Ereignis je Schritt: neue Position (Feld), Antippen eines Irrwischs (Index in wische) */
export interface GrotteEingabe { x?: number; y?: number; antippen?: number }

/** Ziel-XP je Stunde bei gutem Spiel: wie Holz und Bergbau am ergiebigsten Rohstoff (doku/berufe: Level 10 nach 6 min, 30 nach 40 min, 50 nach 2½ h, 70 nach 9 h, 99 nach 95 h
 *  → XP/h aus der XP-Kurve je Abschnitt; Beschluss KANON 02.12.: die Grotte soll Splitterbinden etwa so schnell machen wie Holz und Fischen). Dazwischen gerade Linien. */
const XPH: [number, number][] = [[1, 5000], [6, 9800], [20, 18300], [40, 40800], [60, 83200], [85, 121500], [100, 130000]];
export const xpProStunde = (level: number): number => { const L = Math.min(100, Math.max(1, level)); for (let i = 1; i < XPH.length; i++) if (L <= XPH[i][0]) { const [l0, x0] = XPH[i - 1], [l1, x1] = XPH[i]; return x0 + ((x1 - x0) * (L - l0)) / (l1 - l0); } return XPH[XPH.length - 1][1]; };
/** Punkte eines guten Durchgangs (gemessen mit dem Test-Spieler, Tests: lichtergrotte.test.mjs): höhere Lichter geben mehr Punkte, also dort weniger XP je Punkt */
export const punkteRichtwert = (level: number): number => (level >= 70 ? 208 : level >= 50 ? 160 : level >= 30 ? 148 : 124);
/** XP je Punkt bei einem guten Durchgang (2 bis 3 brennende Laternen): der 10-Minuten-Anteil der Stunde */
export const xpJePunkt = (level: number): number => xpProStunde(level) / 6 / punkteRichtwert(level);
/** Aktions-XP, sofort: etwa 30 % der XP, im Verhältnis zu den Punkten der Aktion */
export const aktionsXp = (punkte: number, level: number): number => Math.max(1, Math.round(xpJePunkt(level) * GROTTE.aktionsAnteil * punkte));
/** Bonus-XP nach Erfolg: der große Rest (etwa 70 %), wächst mit dem Level; je brennende Laterne +10 % (2,5 Laternen = Sollwert) */
export const bonusXp = (punkte: number, level: number, brennend: number): number => Math.round(xpJePunkt(level) * (1 - GROTTE.aktionsAnteil) * punkte * (1 + 0.1 * brennend) / 1.25);
/** Lichtmarken: 1 je 4 Punkte, +1 je brennende Laterne */
export const marken = (punkte: number, brennend: number): number => Math.floor(punkte / 4) + brennend;

export function grotteStart(level: number, karte: { eingang: [number, number]; laternen: [number, number][]; steine: [number, number][] }, r: Zufall): GrotteZustand {
  return { schritt: 0, level, ende: null,
    held: { x: karte.eingang[0], y: karte.eingang[1], lichter: [], kristalle: [], still: 0, bindeZaehler: 0 },
    lichter: [], laternen: karte.laternen.map(([x, y]) => ({ x, y, hell: 100, aus: false, kristalleNeu: 0 })),
    steine: karte.steine.map(([x, y]) => ({ x, y })), aktiverStein: Math.floor(r() * karte.steine.length), naechsterWechsel: zw(r, GROTTE.steinWechsel),
    wische: [], naechsterWisch: GROTTE.irrwischStart, nextId: 1, punkte: 0, aktionsXp: 0, verscheucht: 0 };
}

const brennend = (z: GrotteZustand) => z.laternen.filter((l) => !l.aus).length;
const nah = (ax: number, ay: number, bx: number, by: number, d = 1.5) => Math.hypot(ax - bx, ay - by) <= d;

/** Wie viele Lichter entstehen: Rhythmus nach Phase und Anzahl brennender Laternen; Quellen = Felder über dem Wasser */
function lichtAbstand(z: GrotteZustand): number {
  const t = z.schritt; let a = t < 120 ? 10 : t < 480 ? 7 : 5; // alle 5 s, 3,5 s, 2,5 s
  if (brennend(z) < z.laternen.length) a += 2 * (z.laternen.length - brennend(z)); // dunkler = weniger Lichter
  return a;
}
/** Art eines neuen Lichts: Mischung der Stufen, die der Held schon tragen darf (höhere nur sichtbar, gesperrt) */
function lichtArt(z: GrotteZustand, r: Zufall): { art: GrotteLichtArt; gesperrt: boolean } {
  const maxErlaubt = GROTTE_LICHTER.reduce((m, l, i) => (z.level >= l.level ? i : m), 0);
  const maxSichtbar = Math.min(GROTTE_LICHTER.length - 1, maxErlaubt + 1);
  const w = r(); let i = 0; const anteil = [0.5, 0.25, 0.15, 0.1].slice(0, maxSichtbar + 1);
  const summe = anteil.reduce((a, b) => a + b, 0); let acc = 0;
  for (let k = 0; k < anteil.length; k++) { acc += anteil[k] / summe; if (w <= acc) { i = k; break; } i = k; }
  return { art: GROTTE_LICHTER[i].id, gesperrt: i > maxErlaubt };
}

/** Ein Spielschritt. quellen: Felder, an denen Lichter aufsteigen. Gibt zurück, welche Ereignisse für den Server/Client entstanden. */
export function grotteSchritt(z: GrotteZustand, ein: GrotteEingabe, quellen: [number, number][], r: Zufall): string[] {
  const ev: string[] = []; if (z.ende) return ev;
  z.schritt++;
  const h = z.held; const bewegt = ein.x !== undefined && (ein.x !== h.x || ein.y !== h.y);
  if (ein.x !== undefined) { h.x = ein.x; h.y = ein.y as number; }
  let aktiv = bewegt;
  // Lichter: altern, verlöschen, entstehen
  for (const l of z.lichter) l.rest--;
  z.lichter = z.lichter.filter((l) => { if (l.rest <= 0) { ev.push("licht_verloschen"); return false; } return true; });
  if (z.schritt % lichtAbstand(z) === 0 && quellen.length) {
    const q = quellen[Math.floor(r() * quellen.length)]; const { art, gesperrt } = lichtArt(z, r);
    z.lichter.push({ id: z.nextId++, art, x: q[0], y: q[1], rest: GROTTE.lichtLeben, gesperrt }); ev.push("licht_neu");
  }
  // Einsammeln: dicht vorbeilaufen
  for (const l of [...z.lichter]) {
    if (!l.gesperrt && h.lichter.length + h.kristalle.length < GROTTE.tragen && nah(h.x, h.y, l.x, l.y)) {
      h.lichter.push(l.art); z.lichter = z.lichter.filter((o) => o !== l); z.punkte += 1;
      z.aktionsXp += aktionsXp(1, z.level); ev.push("gesammelt"); aktiv = true;
    }
  }
  // Binden: am leuchtenden Stein stehen
  const stein = z.steine[z.aktiverStein];
  if (h.lichter.length && nah(h.x, h.y, stein.x, stein.y, 1.5) && !bewegt) {
    if (++h.bindeZaehler >= GROTTE.bindenSchritte) {
      h.bindeZaehler = 0; const art = h.lichter.shift() as GrotteLichtArt; h.kristalle.push(art);
      const p = GROTTE_LICHTER[stufeNr(art)].punkte; z.punkte += p; z.aktionsXp += aktionsXp(p, z.level); ev.push("gebunden"); aktiv = true;
    }
  } else h.bindeZaehler = 0;
  // Bringen: Kristall zur Laterne
  for (let i = 0; i < z.laternen.length && h.kristalle.length; i++) {
    const la = z.laternen[i]; if (!nah(h.x, h.y, la.x, la.y, 1.5)) continue;
    const art = h.kristalle.shift() as GrotteLichtArt; const p = GROTTE_LICHTER[stufeNr(art)].punkte; aktiv = true;
    if (la.aus) { la.kristalleNeu++; if (la.kristalleNeu >= GROTTE.neuEntzuenden) { la.aus = false; la.hell = 50; la.kristalleNeu = 0; ev.push("entzuendet"); } else ev.push("kristall_geliefert"); z.punkte += p; z.aktionsXp += aktionsXp(p, z.level); continue; }
    const gerettet = la.hell < GROTTE.rettungSchwelle; la.hell = Math.min(100, la.hell + GROTTE.kristallFuellung * (1 + (p - 1) * 0.25));
    z.punkte += gerettet ? p * 2 : p; z.aktionsXp += aktionsXp(gerettet ? p * 2 : p, z.level); ev.push(gerettet ? "gerettet" : "geliefert");
  }
  // Stein wandert
  if (z.schritt >= z.naechsterWechsel) { z.aktiverStein = (z.aktiverStein + 1 + Math.floor(r() * (z.steine.length - 1))) % z.steine.length; z.naechsterWechsel = z.schritt + zw(r, GROTTE.steinWechsel); h.bindeZaehler = 0; ev.push("stein_gewandert"); }
  // Irrwische
  if (z.schritt >= z.naechsterWisch) {
    const max = z.schritt > 960 ? 2 : 1; const ziele = z.laternen.map((l, i) => (l.aus ? -1 : i)).filter((i) => i >= 0);
    if (z.wische.length < max && ziele.length) { z.wische.push({ laterne: ziele[Math.floor(r() * ziele.length)], ziel: 0 }); ev.push("irrwisch"); }
    z.naechsterWisch = z.schritt + zw(r, GROTTE.irrwischAbstand);
  }
  if (ein.antippen !== undefined && z.wische[ein.antippen]) { z.wische.splice(ein.antippen, 1); z.verscheucht++; z.punkte += 3; z.aktionsXp += aktionsXp(3, z.level); ev.push("verscheucht"); aktiv = true; }
  // Laternen dunkeln
  const wischAn = new Set(z.wische.map((w) => w.laterne));
  z.laternen.forEach((la, i) => { if (la.aus) return; la.hell -= (100 / GROTTE.laterneHalt) * (wischAn.has(i) ? GROTTE.irrwischMalDunkler : 1); if (la.hell <= 0) { la.hell = 0; la.aus = true; la.kristalleNeu = 0; z.wische = z.wische.filter((w) => w.laterne !== i); ev.push("laterne_aus"); } });
  // Stillstand, Ende
  h.still = aktiv ? 0 : h.still + 1;
  if (h.still >= GROTTE.stillstandGrenze) { z.ende = "abgebrochen"; ev.push("abgebrochen"); }
  else if (brennend(z) === 0) { z.ende = "verloren"; ev.push("verloren"); }
  else if (z.schritt >= GROTTE.dauer) { z.ende = "erfolg"; ev.push("erfolg"); }
  return ev;
}

/** Lohn nach dem Ende: Aktions-XP sind schon gutgeschrieben; Bonus, Marken und Lootchance nur bei Erfolg */
export function grotteLohn(z: GrotteZustand): { bonusXp: number; marken: number; lootchance: boolean } {
  if (z.ende !== "erfolg") return { bonusXp: 0, marken: 0, lootchance: false };
  const b = brennend(z); return { bonusXp: bonusXp(z.punkte, z.level, b), marken: marken(z.punkte, b), lootchance: true };
}

/** Lichtkiste: Anzahl der Würfe 1/2/3 mit 50/35/15 % */
export const kistenWuerfe = (r: Zufall): 1 | 2 | 3 => { const w = r(); return w < 0.5 ? 1 : w < 0.85 ? 2 : 3; };
