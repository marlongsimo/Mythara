/*
 * Riftmere – Gegnerbeute in die Berufe (A5, #180, doku/konzepte/gegnerbeute-berufe.md): die Rezepte, die ohne neue Bausteine auskommen –
 * Krebsscheren in Salzkruste (Kochen 38), Scherenragout (Kochen 55), Panzersud (Kräuterkunde 42), Steinhaut sehr stark (Kräuterkunde 65), Fellhaube (Handwerk 40).
 * Regel: keine neuen Rohstoffe, nur neue Rezepte; alle Ergebnisse handelbar. Aufruf (im Ordner realtime): node test/gegnerbeute-berufe.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { existsSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-gegnerbeute-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { REZEPTE, rezept, rezeptBeruf } from "./shared/handwerk"; export { GEGENSTAENDE, VERBRAUCH } from "./shared/gegenstaende"; export { WIRKUNGEN, wirkungDazu, skillPlus } from "./shared/wirkungen"; export { MONSTER } from "./shared/config";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { REZEPTE, rezept, rezeptBeruf, GEGENSTAENDE: G, VERBRAUCH: V, WIRKUNGEN, wirkungDazu, skillPlus, MONSTER } = await import(datei);
const wurzel = new URL("../../", import.meta.url).pathname;
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };

/* [Rezept-Id, Ergebnis, Werkstatt, Beruf, Stufe, Beute darin] – Stufen aus dem abgesegneten Konzept */
const NEU = [
  ["krebsscheren_salzkruste", "krebsscheren_salzkruste", "feuer", "kochen", 38, "krebsschere"],
  ["scherenragout", "scherenragout", "kessel", "kochen", 55, "krebsschere"],
  ["brauen_panzersud", "panzersud", "kessel", "kraeuterkunde", 42, "krebsschere"],
  ["brauen_steinhaut_sehr_stark", "steinhaut_sehr_stark", "kessel", "kraeuterkunde", 65, "chitin"],
  ["fellhaube", "fellhaube", "werkbank", "handwerk", 40, "wolfsfell"],
];

console.log("\nRezepte (Werkstatt, Beruf, Stufe aus dem Konzept)");
for (const [id, erg, st, beruf, L, beute] of NEU) { const r = rezept(id);
  check(r && r.ergebnis === erg && r.station === st && rezeptBeruf(r) === beruf && r.level === L && r.xp > 0 && r.zutaten.some((z) => z.g.includes(beute)),
    `${id}: ${st}, ${beruf} ${L}, braucht ${beute} (${r ? r.xp + " XP" : "fehlt"})`); }
check(REZEPTE.filter((r) => NEU.some(([id]) => id === r.id)).length === NEU.length, "jedes Rezept genau einmal");

console.log("\nKeine neuen Rohstoffe – alle Zutaten gibt es schon, die Beute fällt bei Gegnern");
const zutaten = new Set(NEU.flatMap(([id]) => rezept(id).zutaten.flatMap((z) => z.g)));
check([...zutaten].every((g) => G[g] && !NEU.some(([, e]) => e === g)), `Zutaten bekannt: ${[...zutaten].join(", ")}`);
const faellt = (g) => Object.values(MONSTER).some((m) => (m.drops || []).some((d) => (d.wurf || []).some((w) => w.g === g)));
check(["krebsschere", "chitin", "wolfsfell", "wolfsfleisch"].every(faellt), "Krebsschere, Chitin, Wolfsfell und Wolfsfleisch fallen bei Gegnern");

console.log("\nErgebnisse: handelbar, mit Bild (und Modell, wo es eins gibt)");
for (const [, erg] of NEU) { const g = G[erg];
  check(g && !g.untauschbar && g.bild && existsSync(wurzel + g.bild) && (!g.modell3d || existsSync(wurzel + g.modell3d)), `${erg}: handelbar, Bild ${g && g.bild}`); }

console.log("\nWirkungen (vorhandene Bausteine: Essen und Trank mit Defense)");
const defense = (id) => skillPlus(wirkungDazu([], id, 0), 1).defense || 0;
check(V.krebsscheren_salzkruste && V.krebsscheren_salzkruste.heilt.fest === 11 && !V.krebsscheren_salzkruste.wirkung, "Krebsscheren in Salzkruste heilen 11 (wie Fisch dieser Stufe, zwischen Klippenbarsch 9 und Barsch in Salzkruste 12)");
check(V.scherenragout && V.scherenragout.heilt.fest === 15 && WIRKUNGEN.scherenragout.art === "essen" && defense("scherenragout") === 3, "Scherenragout heilt 15, Essen: Defense +3 für 5 Minuten");
check(V.panzersud && V.panzersud.flaeschchen && WIRKUNGEN.panzersud.art === "trank" && defense("panzersud") === 3 && WIRKUNGEN.panzersud.ms === 5 * 60_000, "Panzersud: Trank, Defense +3, 5 Minuten, gibt das Fläschchen zurück");
check(V.steinhaut_sehr_stark && V.steinhaut_sehr_stark.flaeschchen && defense("steinhaut_sehr_stark") === 6 && defense("steinhaut_sehr_stark") > defense("steinhaut_stark"), "Steinhaut (sehr stark): Defense +6, stärker als Steinhaut (stark) +4");

console.log("\nFellhaube: leichte Fernkampf-Haube zwischen den Jägerkapuzen");
const H = G.fellhaube, ep = G.jaegerkapuze_episch, le = G.jaegerkapuze_legendaer, sum = (g) => g.abwehr.nah + g.abwehr.fern + g.abwehr.magie;
check(H && H.platz === "kopf" && H.art === "Leichte Rüstung" && H.ebenen.includes("kopf.helm.fellhaube") && H.anforderung.skill === "defense" && H.anforderung.level === 40, "Kopf, Leichte Rüstung, Defense 40, Modell kopf.helm.fellhaube");
check(["basemann3d", "basefrau3d"].every((b) => existsSync(`${wurzel}img/figuren-echt3d/${b}.teile/kopf.helm.fellhaube.glb`)), "Modell für Mann und Frau vorhanden");
check(sum(H) >= sum(ep) && sum(H) <= sum(le) && H.abwehr.fern >= H.abwehr.nah && H.bonus.fernAngriff >= ep.bonus.fernAngriff && H.bonus.fernAngriff <= le.bonus.fernAngriff,
  `Abwehr zwischen Jägerkapuze episch (35) und legendär (45), Fernkampf betont (${JSON.stringify(H.abwehr)}, Fernkampf-Angriff ${H.bonus.fernAngriff})`);

console.log(f ? `\n${f} FEHLER` : "\nGegnerbeute in die Berufe (A5): alles in Ordnung");
process.exit(f ? 1 : 0);
