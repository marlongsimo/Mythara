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
await build({ stdin: { contents: 'export { REZEPTE, rezept, rezeptBeruf, AUFWERTUNGEN } from "./shared/handwerk"; export { FISCHE } from "./shared/fischen"; export { koederFuer } from "./shared/sammeln"; export { WAFFE_LADEN } from "./shared/splitterbinden"; export { GEGENSTAENDE, VERBRAUCH } from "./shared/gegenstaende"; export { WIRKUNGEN, wirkungDazu, skillPlus, tempoMal } from "./shared/wirkungen"; export { MONSTER } from "./shared/config"; export { PETS } from "./shared/pets";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { REZEPTE, rezept, rezeptBeruf, AUFWERTUNGEN, FISCHE, koederFuer, WAFFE_LADEN, tempoMal, GEGENSTAENDE: G, VERBRAUCH: V, WIRKUNGEN, wirkungDazu, skillPlus, MONSTER, PETS } = await import(datei);
const wurzel = new URL("../../", import.meta.url).pathname;
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };

/* [Rezept-Id, Ergebnis, Werkstatt, Beruf, Stufe, Beute darin] – Stufen aus dem abgesegneten Konzept */
const NEU = [
  ["krebsscheren_salzkruste", "krebsscheren_salzkruste", "feuer", "kochen", 38, "krebsschere"],
  ["scherenragout", "scherenragout", "kessel", "kochen", 55, "krebsschere"],
  ["brauen_panzersud", "panzersud", "kessel", "kraeuterkunde", 42, "krebsschere"],
  ["brauen_steinhaut_sehr_stark", "steinhaut_sehr_stark", "kessel", "kraeuterkunde", 65, "chitin"],
  ["fellhaube", "fellhaube", "schneidertisch", "schneiderei", 40, "wolfsfell"],
  /* mit den Bausteinen von Systeme (351fcc2ed) */
  ["federkoeder", "federkoeder", "werkbank", "fischen", 25, "federn"],
  ["brauen_leichtfuss_trank", "leichtfuss_trank", "kessel", "kraeuterkunde", 30, "federn"],
  ["fellfutter", "fellfutter", "schneidertisch", "schneiderei", 55, "wolfsfell"],
  ["chitinplatten", "chitinplatten", "amboss", "schmieden", 60, "chitin"],
  ["wachtstahl", "wachtstahl", "esse", "schmieden", 60, "wachtstein"],
  ["wachtsiegel", "wachtsiegel", "bindestein", "splitterbinden", 50, "wachtstein"],
];

console.log("\nRezepte (Werkstatt, Beruf, Stufe aus dem Konzept)");
for (const [id, erg, st, beruf, L, beute] of NEU) { const r = rezept(id);
  check(r && r.ergebnis === erg && r.station === st && rezeptBeruf(r) === beruf && r.level === L && r.xp > 0 && r.zutaten.some((z) => z.g.includes(beute)),
    `${id}: ${st}, ${beruf} ${L}, braucht ${beute} (${r ? r.xp + " XP" : "fehlt"})`); }
check(REZEPTE.filter((r) => NEU.some(([id]) => id === r.id)).length === NEU.length, "jedes Rezept genau einmal");

console.log("\nKeine neuen Rohstoffe – alle Zutaten gibt es schon, die Beute fällt bei Gegnern");
const ZWISCHEN = ["fellfutter", "chitinplatten", "wachtstahl"]; /* Zwischenstücke aus Beute, keine Rohstoffe */
const zutaten = new Set(NEU.flatMap(([id]) => rezept(id).zutaten.flatMap((z) => z.g)));
check([...zutaten].every((g) => G[g] && !NEU.some(([, e]) => e === g && !ZWISCHEN.includes(e))), `Zutaten bekannt: ${[...zutaten].join(", ")}`);
const faellt = (g) => Object.values(MONSTER).some((m) => (m.drops || []).some((d) => (d.wurf || []).some((w) => w.g === g)));
check(["krebsschere", "chitin", "wolfsfell", "wolfsfleisch", "federn", "wachtstein", "gruenlicht_kern"].every(faellt), "Krebsschere, Chitin, Wolfsfell, Wolfsfleisch, Federn, Wachtstein und Grünlicht-Kern fallen bei Gegnern");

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
check(["held4mann", "held4frau"].every((b) => existsSync(`${wurzel}img/figuren-echt3d/${b}.teile/kopf.helm.fellhaube.glb`)), "Modell für Mann und Frau vorhanden");
check(sum(H) >= sum(ep) && sum(H) <= sum(le) && H.abwehr.fern >= H.abwehr.nah && H.bonus.fernAngriff >= ep.bonus.fernAngriff && H.bonus.fernAngriff <= le.bonus.fernAngriff,
  `Abwehr zwischen Jägerkapuze episch (35) und legendär (45), Fernkampf betont (${JSON.stringify(H.abwehr)}, Fernkampf-Angriff ${H.bonus.fernAngriff})`);

console.log("\nFederköder: zweiter Köder für Küstenfische, mehr Fang");
check(["hering", "klippenbarsch", "seeaal"].every((a) => FISCHE[a].koederBesser && FISCHE[a].koederBesser.g === "federkoeder" && FISCHE[a].koederBesser.bonus > 0), "Hering, Klippenbarsch und Seeaal nehmen den Federköder");
check(koederFuer(FISCHE.seeaal, () => 0) === null && koederFuer(FISCHE.seeaal, (g) => (g === "federkoeder" ? 1 : 0)).g === "federkoeder", "Seeaal (Reuse): ohne Köder fangbar, mit Federköder mehr Fang");
check(JSON.stringify(koederFuer(FISCHE.hering, (g) => (g === "federkoeder" ? 3 : 5))) === JSON.stringify({ g: "federkoeder", bonus: 0.15 }) && koederFuer(FISCHE.hering, (g) => (g === "wurm" ? 1 : 0)).g === "wurm",
  "erst der Federköder, sonst der Wurm");
check(rezept("federkoeder").menge === 5 && G.federkoeder.stapel >= 1000, "5 Federköder je Herstellen, stapelbar");

console.log("\nLeichtfuß-Trank");
check(tempoMal(wirkungDazu([], "leichtfuss_trank", 0), 1) === 1.1 && WIRKUNGEN.leichtfuss_trank.ms === 3 * 60_000 && V.leichtfuss_trank.flaeschchen, "10 % schneller für 3 Minuten, Fläschchen zurück");

console.log("\nAufwertungen: legendär → Abwehr der mythischen Stufe, Anforderung = Rezeptstufe");
for (const A of AUFWERTUNGEN) for (const [stueck, n] of A.stuecke) { const r = rezept(stueck + A.endung), B = G[stueck], N = G[stueck + A.endung], Y = G[stueck.replace("_legendaer", "_mythisch")];
  const nurFern = A.mittel === "chitinplatten";
  check(r && r.aufwertung && r.zutaten[0].g[0] === stueck && r.zutaten[1].g[0] === A.mittel && r.zutaten[1].n === n && r.level === A.level && N && !N.untauschbar && N.anforderung.level === A.level && N.platz === B.platz && JSON.stringify(N.ebenen) === JSON.stringify(B.ebenen)
    && (nurFern ? N.abwehr.fern === Y.abwehr.fern && N.abwehr.nah === B.abwehr.nah : JSON.stringify(N.abwehr) === JSON.stringify(Y.abwehr)) && N.abwehr.fern > B.abwehr.fern,
    `${N ? N.name : stueck + A.endung}: ${n} × ${A.mittel}, Stufe ${A.level}, Abwehr ${N && JSON.stringify(N.abwehr)}`); }

console.log("\nWachtsiegel und grüne Ladung");
check(G.wachtsiegel.reise && G.wachtsiegel.reise.region === "fl_201_169" && !G.wachtsiegel.untauschbar, "Wachtsiegel: einmalige Reise zum Hafen von Grauwacht, handelbar");
check(Object.keys(WAFFE_LADEN).every((sel) => { const r = rezept(`waffe_laden_${sel}_gruen`); return r && r.ladungArt === "gruen" && r.fuer === sel && r.level >= 55 && r.zutaten.some((z) => z.g.includes("gruenlicht_kern")); }), "grüne Ladung für jede Seltenheit ab selten, ab Splitterbinden 55, mit Grünlicht-Kern");
check(G.gruenlicht_kern && !G.gruenlicht_kern.untauschbar && G.splitterkern_gruen.untauschbar, "Grünlicht-Kern handelbar; der Splitterkern für D2 bleibt untauschbar");

console.log("\nRabenküken: Pet des Splitterbindens, nur beim Obersten Rabenpriester (1 : 2000)");
const rabenWurf = (MONSTER.oberster_rabenpriester.drops || []).flatMap((d) => d.wurf || []);
check(rabenWurf.some((w) => w.g === "pet_rabenkueken" && Math.abs(w.chance - 100 / 2000) < 1e-9) && !rabenWurf.some((w) => w.g === "rabenkueken") && G.pet_rabenkueken && PETS.rabenkueken.nurBeute,
  "der Rabenpriester gibt den Pet-Gegenstand (1 : 2000), beim Seelenlicht-Fangen gibt es ihn nicht");
check(Object.entries(MONSTER).filter(([id]) => id !== "oberster_rabenpriester").every(([, m]) => !(m.drops || []).some((d) => (d.wurf || []).some((w) => /rabenkueken/.test(w.g)))), "kein anderer Gegner lässt ihn fallen");

console.log(f ? `\n${f} FEHLER` : "\nGegnerbeute in die Berufe (A5): alles in Ordnung");
process.exit(f ? 1 : 0);
