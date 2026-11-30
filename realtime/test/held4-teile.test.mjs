/*
 * Riftmere – Helden v4 (#205): Jeder Gegenstand zeigt ein Teil, das es für Mann und Frau in img/figuren-echt3d/held4<g>.teile gibt
 * (Rüstungen nach held4<g>.json „ersetzt“, Grundsets je Stufe, Wachbogen eigenes Teil). Kein Gegenstand zeigt mehr ein v3-Teil
 * (Eisenwacht, Jäger, Steinvogt …). Die Spielnamen bleiben (Löwenwacht, Sturmfeder, Frostschleier).
 * Aufruf (im Ordner realtime): node test/held4-teile.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { existsSync, readFileSync } from "node:fs";
const WURZEL = new URL("..", import.meta.url).pathname, datei = join(tmpdir(), `riftmere-held4-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { GEGENSTAENDE, startAusruestung, V4_TEIL, v4Teil } from "./shared/gegenstaende";', resolveDir: WURZEL, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { GEGENSTAENDE, startAusruestung, V4_TEIL, v4Teil } = await import(datei);
let fehler = 0; const check = (ok, text) => { console.log((ok ? "✓ " : "✗ ") + text); if (!ok) fehler++; };
const IMG = join(WURZEL, "..", "img", "figuren-echt3d");

/* 1. jedes Teil eines Gegenstands gibt es für beide Figuren (volle und Handy-Fassung) */
const fehlt = [];
for (const G of Object.values(GEGENSTAENDE)) for (const e of G.ebenen || []) for (const g of ["mann", "frau"]) {
  for (const f of [`${e}.glb`, `${e}.mobil.glb`]) if (!existsSync(join(IMG, `held4${g}.teile`, f))) fehlt.push(`${G.id} → held4${g}.teile/${f}`);
}
check(fehlt.length === 0, `alle Teile der Gegenstände liegen für Mann und Frau vor${fehlt.length ? " – fehlt: " + fehlt.slice(0, 8).join(", ") + (fehlt.length > 8 ? " …" : "") : ""}`);

/* 2. die Zuordnung deckt „ersetzt“ aus beiden Figuren-Verzeichnissen ab */
for (const g of ["mann", "frau"]) {
  const j = JSON.parse(readFileSync(join(IMG, `held4${g}.json`), "utf8")), ab = Object.entries(j.ersetzt).filter(([a, b]) => a !== b && (V4_TEIL[a] || "") !== b);
  check(ab.length === 0, `held4${g}.json „ersetzt“ stimmt mit V4_TEIL überein${ab.length ? ": " + ab.map(([a, b]) => a + "→" + b).join(", ") : ""}`);
}

/* 3. kein v3-Teil mehr, Spielnamen unverändert, einzelne Fälle */
const alt = Object.values(GEGENSTAENDE).filter((G) => (G.ebenen || []).some((e) => /\.(eisenwacht|eisenschienen|jaeger|jaegerkapuze|magierkapuze|magierrock|steinvogt|sturmfeder|frostschleier|lederpanzer|magiepanzer|rabe)(\.|$)/.test(e)));
check(alt.length === 0, `kein Gegenstand zeigt ein v3-Teil${alt.length ? ": " + alt.map((G) => G.id).join(", ") : ""}`);
const E = (id) => (GEGENSTAENDE[id] && GEGENSTAENDE[id].ebenen) || [];
check(E("wachbogen").includes("waffe.bogen.wache") && E("jagdbogen").includes("waffe.bogen.jagd"), "Wachbogen → waffe.bogen.wache, Trainingsbogen (jagdbogen) → waffe.bogen.jagd");
check(E("eisenwacht")[0] === "ruestung.brust.plattenpanzer.selten" && E("jaegerkapuze")[0] === "kopf.helm.waldlaeufer.gewoehnlich" && E("magierrobe_mythisch")[0] === "ruestung.brust.magier.mythisch", "Grundsets zeigen die Stufe ihres Gegenstands");
check(E("steinvogt_platte")[0] === "ruestung.brust.gladiator" && /Löwenwacht/.test(GEGENSTAENDE.steinvogt_platte.name), "Löwenwacht heißt weiter so, Modell gladiator");
check(E("sturmfeder_wams")[0] === "ruestung.brust.goldadler" && /Sturmfeder/.test(GEGENSTAENDE.sturmfeder_wams.name), "Sturmfeder heißt weiter so, Modell goldadler");
check(E("frostschleier_robe")[0] === "ruestung.brust.frostmagier" && /Frostschleier/.test(GEGENSTAENDE.frostschleier_robe.name), "Frostschleier heißt weiter so, Modell frostmagier");
check(E("fellhaube")[0] === "kopf.helm.fellhaube", "Fellhaube behält ihr Teil");
check(v4Teil(v4Teil("ruestung.brust.eisenwacht", "episch")) === "ruestung.brust.plattenpanzer.episch", "Zuordnung doppelt angewandt ändert nichts");
const s = startAusruestung("bogen"); check(s.waffe === "jagdbogen" && E(s.brust)[0] === "ruestung.brust.trainingsleder", "Startausrüstung Bogen: Trainingsbogen und Trainingsleder");
check(E(startAusruestung("stab").brust)[0] === "ruestung.brust.trainingsrobe", "Startausrüstung Stab: Trainingsrobe");
console.log(fehler ? fehler + " Fehler" : "Helden v4 – Teile: alles in Ordnung"); process.exit(fehler ? 1 : 0);
