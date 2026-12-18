/*
 * Riftmere – Trainingsrobe → Trainingshose (Auftrag des Nutzers 14.12.): „Trainingsrobe“ (magiepanzer, Brust) gibt es nicht mehr,
 * dafür die „Trainingshose“ (trainingshose, Beine, gleiche Werte). Beim Laden des Inventars wird jede Robe eines Spielers zu einer Hose:
 *  – angelegt (Brust): die Hose kommt auf die Beine, Brust wird frei; sind die Beine belegt, in den Rucksack, ist der voll, in die Bank;
 *  – im Rucksack: im selben Fach; – in der Bank: als Hose in der Bank (Reiter bleibt).
 * Danach steht nirgends mehr magiepanzer (angelegt, Rucksack, Bank, Reiter). Läuft auf den rohen Daten vor der Prüfung (invPruefen),
 * damit es auch klappt, wenn magiepanzer kein Gegenstand mehr ist. Zweimal ausgeführt ändert es nichts mehr (keine Robe → keine Änderung).
 */
export const ROBE = "magiepanzer", HOSE = "trainingshose";
type Roh = Record<string, unknown>;
const istRobe = (f: unknown): boolean => f === ROBE || Boolean(f && typeof f === "object" && (f as { g?: unknown }).g === ROBE);
const menge = (f: unknown): number => (typeof f === "string" ? 1 : Math.max(1, Math.floor(Number((f as { n?: unknown }).n)) || 1));

/** Enthält das rohe Inventar eine Robe? (dann muss es nach der Umstellung gespeichert werden) */
export function hatRobe(roh: unknown): boolean {
  if (!roh || typeof roh !== "object") return false; const o = roh as Roh;
  const a = o.angelegt as Roh | undefined; if (a && typeof a === "object" && Object.values(a).includes(ROBE)) return true;
  if (Array.isArray(o.rucksack) && o.rucksack.some(istRobe)) return true;
  return Array.isArray(o.bank) && o.bank.some((b) => Array.isArray(b) && b[0] === ROBE); }

/** Umstellung auf einer Kopie der rohen Daten. plaetze/bankPlaetze: Grenzen von Rucksack und Bank */
export function robeUmstellen(roh: unknown, plaetze: number, bankPlaetze: number): unknown {
  if (!hatRobe(roh)) return roh;
  const o = JSON.parse(JSON.stringify(roh)) as Roh, v0 = Number(o.v) || 1;
  const angelegt = { ...((o.angelegt as Roh) || {}) }, angelegtD = o.angelegtD && typeof o.angelegtD === "object" ? { ...(o.angelegtD as Roh) } : null;
  const rucksack = Array.isArray(o.rucksack) ? [...o.rucksack] : [], bank: unknown[][] = Array.isArray(o.bank) ? (o.bank as unknown[]).filter(Array.isArray).map((b) => [...(b as unknown[])]) : [];
  const tabs = o.bankTabs && typeof o.bankTabs === "object" ? { ...(o.bankTabs as Roh) } : null;
  let uebrig = 0; /* Hosen, die noch einen Platz brauchen */
  /* angelegt: auf die Beine, wenn frei – sonst später in Rucksack oder Bank */
  for (const [platz, g] of Object.entries(angelegt)) if (g === ROBE) { delete angelegt[platz]; if (angelegtD) delete angelegtD[platz]; if (!angelegt.beine) angelegt.beine = HOSE; else uebrig++; }
  /* Rucksack: im selben Fach (Hosen stapeln nicht: je Robe eine Hose, weitere in freie Fächer) */
  for (let i = 0; i < rucksack.length; i++) if (istRobe(rucksack[i])) { const n = menge(rucksack[i]); rucksack[i] = HOSE; uebrig += n - 1; }
  /* Bank: Roben werden Hosen (mit vorhandenen Hosen zusammengelegt, Reiter wandert mit) */
  { let inBank = 0, platzhalter = false; for (let i = bank.length - 1; i >= 0; i--) if (bank[i][0] === ROBE) { const n = Math.max(0, Math.floor(Number(bank[i][1])) || 0); if (n === 0) platzhalter = true; inBank += n; bank.splice(i, 1); }
    if (inBank > 0 || platzhalter) { const h = bank.find((b) => b[0] === HOSE && b.length < 3); if (h) h[1] = (Math.floor(Number(h[1])) || 0) + inBank; else bank.push([HOSE, inBank]); }
    if (tabs && ROBE in tabs) { if (!(HOSE in tabs)) tabs[HOSE] = tabs[ROBE]; delete tabs[ROBE]; } }
  /* übrige Hosen: freie Fächer im Rucksack, dann Bank */
  const frei = (): number => { const i = rucksack.findIndex((f) => f === null || f === undefined); if (i >= 0 && i < plaetze) return i; return v0 < 3 && rucksack.length < plaetze ? rucksack.length : -1; };
  while (uebrig > 0) { const i = frei(); if (i < 0) break; rucksack[i] = HOSE; uebrig--; }
  if (uebrig > 0) { const h = bank.find((b) => b[0] === HOSE && b.length < 3); if (h) h[1] = (Math.floor(Number(h[1])) || 0) + uebrig; else if (bank.length < bankPlaetze) bank.push([HOSE, uebrig]); else console.error(`Trainingshose: kein Platz für ${uebrig} Hose(n) – Rucksack und Bank voll`); uebrig = 0; }
  o.angelegt = angelegt; if (angelegtD) o.angelegtD = angelegtD; o.rucksack = rucksack; if (bank.length || Array.isArray(o.bank)) o.bank = bank; if (tabs) o.bankTabs = tabs;
  return o; }
