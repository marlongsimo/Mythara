/*
 * Riftmere – Helden v4 (#205, Inhalt): Die Gegenstände nennen weiter die Teile von v3; der Client übersetzt sie (welt3d/held4.ts teilV4,
 * json „ersetzt“, #204). Hier: jedes übersetzte Teil gibt es für Mann und Frau (voll und Handy), die Boss-Sets zeigen die richtigen
 * Modelle bei unveränderten Spielnamen (Löwenwacht, Sturmfeder, Frostschleier), der Wachbogen hat sein eigenes Teil.
 * Aufruf (im Ordner realtime): node test/held4-teile.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { existsSync, readFileSync } from "node:fs";
const WURZEL = new URL("..", import.meta.url).pathname, datei = join(tmpdir(), `riftmere-held4-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { GEGENSTAENDE, startAusruestung } from "./shared/gegenstaende"; export { teilV4 } from "./client/src/welt3d/held4";', resolveDir: WURZEL, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { GEGENSTAENDE, startAusruestung, teilV4 } = await import(datei);
let fehler = 0; const check = (ok, text) => { console.log((ok ? "✓ " : "✗ ") + text); if (!ok) fehler++; };
const IMG = join(WURZEL, "..", "img", "figuren-echt3d");

const V = { mann: JSON.parse(readFileSync(join(IMG, "held4mann.json"), "utf8")), frau: JSON.parse(readFileSync(join(IMG, "held4frau.json"), "utf8")) };
const T = (id, g = "mann") => { const G = GEGENSTAENDE[id]; return G && G.ebenen ? teilV4(G.ebenen[0], V[g], G.seltenheit) : ""; };

/* 1. jedes übersetzte Teil gibt es für beide Figuren (volle und Handy-Fassung) */
const fehlt = [];
for (const G of Object.values(GEGENSTAENDE)) for (const e of G.ebenen || []) for (const g of ["mann", "frau"]) {
  if (/^amulett\./.test(e)) { const m = join(IMG, "../objekte3d/schmuck/getragen", e.slice(8) + ".glb"); if (g === "mann" && !existsSync(m)) fehlt.push(`${G.id} → objekte3d/schmuck/getragen/${e.slice(8)}.glb`); continue; } /* #234: Amulette nicht aus held4*.teile */
  const t = teilV4(e, V[g], G.seltenheit);
  for (const f of [`${t}.glb`, `${t}.mobil.glb`]) if (!existsSync(join(IMG, `held4${g}.teile`, f))) fehlt.push(`${G.id} → held4${g}.teile/${f}`);
}
check(fehlt.length === 0, `alle Teile der Gegenstände liegen für Mann und Frau vor${fehlt.length ? " – fehlt: " + fehlt.slice(0, 8).join(", ") + (fehlt.length > 8 ? " …" : "") : ""}`);

/* 2. einzelne Fälle */
check(T("wachbogen") === "waffe.bogen.wache" && T("jagdbogen") === "waffe.bogen.jagd", "Wachbogen → waffe.bogen.wache, Trainingsbogen (jagdbogen) → waffe.bogen.jagd");
check(T("eisenwacht") === "ruestung.brust.plattenpanzer.selten" && T("jaegerkapuze") === "kopf.helm.waldlaeufer.gewoehnlich" && T("magierrobe_mythisch") === "ruestung.brust.magier.mythisch", "Grundsets zeigen die Stufe ihres Gegenstands");
check(T("steinvogt_platte") === "ruestung.brust.gladiator" && /Löwenwacht/.test(GEGENSTAENDE.steinvogt_platte.name), "Löwenwacht heißt weiter so, Modell gladiator");
check(T("sturmfeder_wams", "frau") === "ruestung.brust.goldadler" && /Sturmfeder/.test(GEGENSTAENDE.sturmfeder_wams.name), "Sturmfeder heißt weiter so, Modell goldadler");
check(T("frostschleier_robe") === "ruestung.brust.frostmagier" && /Frostschleier/.test(GEGENSTAENDE.frostschleier_robe.name), "Frostschleier heißt weiter so, Modell frostmagier");
check(T("fellhaube") === "kopf.helm.fellhaube" && T("rabenpanzer") === "ruestung.brust.rabenmoor", "Fellhaube behält ihr Teil, Rabenset → rabenmoor");
const s = startAusruestung("bogen"); check(s.waffe === "jagdbogen" && T(s.brust) === "ruestung.brust.trainingsleder", "Startausrüstung Bogen: Trainingsbogen und Trainingsleder");
check(startAusruestung("stab").beine === "trainingshose" && !startAusruestung("stab").brust, "Startausrüstung Stab: Trainingshose auf den Beinen (Nutzer 14.12.)");
console.log(fehler ? fehler + " Fehler" : "Helden v4 – Teile: alles in Ordnung"); process.exit(fehler ? 1 : 0);
