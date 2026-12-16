/*
 * Riftmere – Etappe 2: Abwehrschuhe (Drop Wiedergänger), Schuhe der Leichtigkeit (Lohn „Der Brief des Ratsherrn“, 10 % weniger Sprint-Verbrauch).
 * Gegenprobe: in Welten ohne Etappe 2 fällt nichts. Aufruf (im Ordner realtime): node test/etappe2-schuhe.test.mjs
 */
process.env.ETAPPE2_WELTEN = "admin";
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-e2-schuhe-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { GEGENSTAENDE } from "./shared/gegenstaende"; export { MONSTER } from "./shared/config"; export { Ausdauer } from "./shared/sprint"; export { kampfwerte } from "./shared/kampfwerte"; export { ETAPPE2_QUESTLOHN } from "./shared/etappe2"; export { bedingungErfuellt } from "./server/src/inventar"; export { QUESTS } from "./shared/quests";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { GEGENSTAENDE: G, MONSTER, Ausdauer, kampfwerte, ETAPPE2_QUESTLOHN, bedingungErfuellt, QUESTS } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
console.log("\nEtappe 2: Abwehrschuhe und Schuhe der Leichtigkeit");
check(G.fuesse_abwehr && G.fuesse_abwehr.platz === "fuesse" && G.fuesse_abwehr.abwehr.nah === 6 && G.fuesse_abwehr.anforderung.level === 20, "Abwehrschuhe: Defense 20, [6, 6, −1]");
check(G.fuesse_leichtigkeit && G.fuesse_leichtigkeit.platz === "fuesse" && !G.fuesse_leichtigkeit.abwehr && G.fuesse_leichtigkeit.sprintSpar === 0.1, "Schuhe der Leichtigkeit: keine Abwehr, 10 % weniger Ausdauer");
const wurf = MONSTER.wiedergaenger.drops.flatMap((d) => (d.nur === "etappe2" ? d.wurf : [])).find((w) => w.g === "fuesse_abwehr");
check(wurf && Math.abs(wurf.chance - 0.5) < 1e-9, "Wiedergänger: Abwehrschuhe 1 : 200, nur mit Bedingung „etappe2“");
check(bedingungErfuellt("admin:anna", "etappe2") && !bedingungErfuellt("beta-anna", "etappe2"), "Bedingung gilt in der Admin-Welt, nicht in der normalen Welt");
check((ETAPPE2_QUESTLOHN.kielmund_brief_des_ratsherrn || []).some((x) => x.g === "fuesse_leichtigkeit") && QUESTS.some((q) => q.id === "kielmund_brief_des_ratsherrn"), "Lohn der Quest „Der Brief des Ratsherrn“ hängt an Etappe 2 (die Quest selbst bleibt unverändert)");
const verbrauch = (mal) => { const a = new Ausdauer(); a.verbrauchMal = mal; a.an = true; for (let i = 0; i < 20; i++) a.schritt(0.5, true, 1); return 10000 - a.einheiten; };
check(Math.abs(verbrauch(0.9) / verbrauch(1) - 0.9) < 1e-6, "Sprint verbraucht mit den Schuhen 10 % weniger");
const x = { lp: 0, staerke: 0, defense: 0, fernkampf: 0, magie: 0, geschick: 0 };
check(kampfwerte(x, { fuesse: "fuesse_leichtigkeit" }).sprintSpar === 0.1 && kampfwerte(x, {}).sprintSpar === undefined, "Kampfwerte tragen die Ersparnis (Server rechnet den Sprint im Kampfgebiet damit)");
console.log(f ? `\nEtappe 2 Schuhe: ${f} FEHLER` : "\nEtappe 2 Schuhe: alles in Ordnung"); process.exit(f ? 1 : 0);
