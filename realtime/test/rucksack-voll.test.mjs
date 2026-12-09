/*
 * Riftmere – #305: gibt eine Figur etwas und der Rucksack ist voll, kommt „Rucksack voll – liegt am Boden“, nicht der Text „nichts zu geben“;
 * den gibt es nur, wenn der Spieler den Gegenstand wirklich schon hat. Ankerholm (Telse: „Ich habe kein Holzbeil mehr“), ohne Supabase.
 * Aufruf (im Ordner realtime): node test/rucksack-voll.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-rucksack-voll-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as QM from "./server/src/questmotor"; export * as I from "./server/src/inventar"; export * as QB from "./shared/questbau"; export { QUEST_ANKERHOLM } from "./shared/quest_ankerholm"; export { GEGENSTAENDE } from "./shared/gegenstaende";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { QM, I, QB, QUEST_ANKERHOLM: Q, GEGENSTAENDE } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const ROW = [{ waffe: "schwert", inventar: { angelegt: {}, rucksack: [], v: 2 } }], sb = async (p) => (p.includes("rpg_held?") ? ROW : true);
const T = Q.figuren.find((x) => x.id === "telse_brack"), s = QB.stand({ phase: "laeuft", bits: 1 << Q.schritte.findIndex((x) => x.id === "telse_brack"), z: Q.schritte.filter((x) => x.anzahl).map(() => 0), angeboten: true });
const nichts = Q.dialoge.telse_brack.optionen.find((o) => o.id === "beil_neu").folge[0].f.nichtsZuGeben[0];
async function frage(n, fuellen, beil) { await I.inventarLaden(sb, n); if (beil) I.aufnehmen(sb, n, "holzbeil_training", 1);
  if (fuellen) for (const g of Object.keys(GEGENSTAENDE)) { if (I.freieFaecher(n) <= 0) break; if (!g.startsWith("holzbeil")) I.aufnehmen(sb, n, g, 1); }
  QM.staendeLaden(n, { [Q.id]: { s } }, sb); QM.motorReden(sb, n, "telse_brack", T.x, T.y);
  const a = await QM.motorAntworten(sb, n, "telse_brack", "beil_neu", { x: T.x, y: T.y }); return { a, text: (a.zeilen || []).map((z) => z.text).join(" ") }; }

const v = await frage("voll", true, false);
check(I.freieFaecher("voll") === 0 && v.a.amBoden === true && /Rucksack ist voll/.test(v.text) && /Du bekommst: Trainings-Holzbeil/.test(v.text) && !v.text.includes(nichts), "voller Rucksack: Beil liegt am Boden, Meldung „Rucksack voll“, nicht „nichts zu geben“");
const h = await frage("hat", false, true);
check(h.text.includes(nichts) && !/Du bekommst/.test(h.text), "Beil schon im Rucksack: „nichts zu geben“ (Du hast doch eins …)");
const l = await frage("leer", false, false);
check(/Du bekommst: Trainings-Holzbeil/.test(l.text) && I.besitzt("leer").includes("holzbeil_training") && !l.a.amBoden, "Platz frei: Beil in den Rucksack");
console.log(f ? `\n✗ ${f} Prüfung(en) fehlgeschlagen` : "\nRucksack voll (#305): alles in Ordnung"); process.exit(f ? 1 : 0);
