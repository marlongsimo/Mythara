/*
 * Riftmere – drei neue Ringe (Auftrag des Nutzers 16.12., über die Leitstelle), ohne Server-Verbindung:
 *  – Ring der Späherin und Sternleser-Ring: mythisch, Werte und Anforderung, Drop vom Sandfürsten bzw. Turmmeister 1 : 400 (nur Etappe 1)
 *  – Ring der Waage: Reise-Schmuck ohne Werte zu den beiden Handelskontoren, 5 Ladungen, Aufladen am Bindestein,
 *    zu kaufen bei den Kontor-Schreiberinnen für 2.500 Splitter, nur mit Schmuck (Etappe 1)
 * Aufruf: node test/ringe.test.mjs
 */
process.env.SCHMUCK = "an";
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import path from "node:path"; import fs from "node:fs";
const HIER = path.dirname(fileURLToPath(import.meta.url)), AUS = path.join(HIER, "ringe.gebaut.mjs");
await build({ stdin: { contents: `export { GEGENSTAENDE } from "../shared/gegenstaende.ts"; export { MONSTER } from "../shared/config.ts"; export * as SM from "../shared/schmuck.ts";
  export { REZEPTE } from "../shared/handwerk.ts"; export { LAEDEN, ladenOffen } from "../shared/laeden.ts"; export { schalter } from "../server/src/quests.ts";
  export { versperrt } from "../shared/handwerk.ts"; export { kampfwerte, NULL_XP } from "../shared/kampfwerte.ts"; export { JAGD_LADEN, JAGD_PREIS_TAPFER } from "../shared/jagd.ts";`, resolveDir: HIER, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const { GEGENSTAENDE: G, MONSTER, SM, REZEPTE, LAEDEN, ladenOffen, schalter, versperrt, kampfwerte, NULL_XP, JAGD_LADEN, JAGD_PREIS_TAPFER } = await import(AUS + "?" + Date.now()); fs.unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; return ok; };
console.log("\nDrei neue Ringe (Nutzer 16.12.)");
const sp = G.ring_spaeherin, st = G.ring_sternleser, wa = G.ring_waage;
check(sp && sp.platz === "ring" && sp.seltenheit === "mythisch" && sp.bonus.fernAngriff === 5 && sp.bonus.fernStaerke === 4 && sp.anforderung.skill === "fernkampf" && sp.anforderung.level === 40 && !sp.abwehr, "Ring der Späherin: mythisch, Fernkampf-Angriff +5, Fernkampf-Stärke +4, Fernkampf 40");
check(st && st.platz === "ring" && st.seltenheit === "mythisch" && st.bonus.genau === 5 && st.bonus.magieStaerke === 4 && st.anforderung.skill === "magie" && st.anforderung.level === 40 && !st.abwehr, "Sternleser-Ring: mythisch, Magie-Genauigkeit +5, Magie-Stärke +4, Magie 40");
const drop = (m, g) => (MONSTER[m].drops || []).some((d) => d.wurf.some((w) => w.g === g && (w.nur || d.nur) === "etappe1" && Math.abs(w.chance - 100 / 400) < 1e-9));
check(drop("sandfuerst", "ring_spaeherin") && drop("turmmeister", "ring_sternleser"), "Drops: Sandfürst → Späherin, Turmmeister → Sternleser, je 1 : 400, nur Etappe 1");
const R = SM.REISE_SCHMUCK[SM.RING_DER_WAAGE];
check(wa && wa.platz === "ring" && !SM.hatWerte(wa) && SM.reiseErlaubt("ring_waage", wa) && !SM.schmuckRegelFehler(G).length, "Ring der Waage: Ring ohne Werte, darf reisen (Teleport ODER Boni)");
check(R && R.ladungen === 5 && R.ziele.map((z) => z.id).join() === "kontor_sandwaage,kontor_steinhag", "Ziele: Kontor Sandwaage und Kontor Steinhag, 5 Ladungen");
check(R.ziele.every((z) => !versperrt(Math.floor(z.x), Math.floor(z.y)) && /^fl_/.test(z.region)), "Ankunft auf freiem Feld vor dem Kontor");
check(["splitter", "seelenlicht"].every((z) => REZEPTE.some((r) => r.ergebnis === "reise:ring_waage" && r.station === "bindestein" && r.zutaten[0].g.includes(z))), "Aufladen am Bindestein mit Splittern oder Seelenlicht");
for (const id of ["kontor_sandwaage", "kontor_steinhag"]) { const L = LAEDEN[id];
  check(L && L.waren.some((w) => w.g === "ring_waage" && w.preis === 2500) && L.figurInWelt && L.schalter === "etappe1_schmuck", `${id}: Ring der Waage für 2.500 Splitter, nur mit Schmuck`); }
check(ladenOffen(LAEDEN.kontor_sandwaage, () => "", (id) => schalter("kai", id)), "Schmuck an: Kontor-Laden offen");
process.env.SCHMUCK = "aus"; check(!ladenOffen(LAEDEN.kontor_sandwaage, () => "", (id) => schalter("kai", id)), "Schmuck aus: Kontor-Laden zu"); process.env.SCHMUCK = "an";
console.log("\nAmulett des Tapferen (Nutzer 16.12.)");
{ const A = G.amulett_tapfer; check(A && A.platz === "hals" && A.seltenheit === "selten" && JSON.stringify(A.abwehr) === JSON.stringify({ nah: 4, fern: 4, magie: 4 }) && !A.bonus && A.anforderung.skill === "defense" && A.anforderung.level === 40 && A.ebenen[0] === "amulett.amulett_schwarzeisen",
    "Hals, selten, Abwehr +4/+4/+4, kein Angriff, ab Abwehr 40, Modell Schwarzeisen");
  check(JAGD_LADEN.some((w) => w.id === "amulett_tapfer" && w.preis === JAGD_PREIS_TAPFER && JAGD_PREIS_TAPFER === 40 && w.etappe === 1), "im Jagdmarken-Laden für 40 Marken (Etappe 1)");
  check(!SM.reiseErlaubt("amulett_tapfer", A) && Object.values(MONSTER).every((M) => !(M.drops || []).some((d) => d.wurf.some((w) => w.g === "amulett_tapfer"))), "kein Reise-Schmuck, kein Drop");
  const X = { ...NULL_XP, defense: 13_000_000 }, ohne = kampfwerte(X, { waffe: "schwert" }), mit = kampfwerte(X, { waffe: "schwert", hals: "amulett_tapfer" });
  check(["nah", "fern", "magie"].every((k) => mit.abwehr[k] > ohne.abwehr[k]) && mit.angriff.nah === ohne.angriff.nah, `im Kampf: Abwehr nah ${ohne.abwehr.nah} → ${mit.abwehr.nah}, Angriff unverändert`); }
check(SM.reiseRest("ring_waage", undefined) === 0, "Ring der Waage: gekauft (ohne Merker) ist er leer (Nutzer 16.12.)");
console.log(f ? `\nRinge: ${f} FEHLER` : "\nRinge: alles in Ordnung"); process.exit(f ? 1 : 0);
