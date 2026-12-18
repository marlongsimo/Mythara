/*
 * Riftmere – Kaufen in den Hauptstädten (Live-Fehler 02.12., vom Nutzer: „In den Hauptstädten keinerlei Läden“). Der Server ließ Käufe nur zu, wenn der
 * Client „waldmark“ als Ort meldete (Regel vom 23.11., als es nur dort Händler gab) – in Kielmund, Steinhag, Grauwacht, Rotlehm … kam immer „Geh näher an den Stand“.
 * Ende zu Ende mit echtem Spielserver: je ein offener Laden außerhalb der Waldmark in mehreren Regionen – am Stand klappt der Kauf, 20 Felder weg nicht.
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/laeden-staedte-welt.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { starte, starkerHeld } from "./questwelt.mjs";
const datei = join(tmpdir(), `riftmere-laedenstaedte-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { LAEDEN, ladenOffen } from "./shared/laeden"; export { weltRegionBei } from "./shared/karten";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { LAEDEN, ladenOffen, weltRegionBei } = await import(datei);
/* je Region der erste immer offene Laden mit Waren (kein Trödler, keine Questfigur), außerhalb der Waldmark */
const proRegion = new Map(); for (const L of Object.values(LAEDEN)) { if (L.nurReden || L.troedler || L.questFigur || !L.waren.length || !ladenOffen(L, () => "", () => false)) continue;
  const r = weltRegionBei(L.x, L.y); if (r === "waldmark" || proRegion.has(r)) continue; proRegion.set(r, L); }
const W = await starte({ sb: 8961, srv: 8962, helden: { anna: starkerHeld({}) } });
const { check, schlaf, stelle, sende, warte } = W;
try {
  check(proRegion.size >= 4, `offene Läden außerhalb der Waldmark in ${proRegion.size} Regionen: ${[...proRegion].map(([r, L]) => `${L.haendler || L.id} (${r})`).join(", ")}`);
  const kauf = async (s, L) => { sende(s, { t: "kaufen", laden: L.id, g: L.waren[0].g }); const m = await warte(s, (m) => m.t === "gekauft" || (m.t === "chat" && m.kanal === "system"), 4000); return m && m.t === "gekauft" ? "gekauft" : m ? m.text : "keine Antwort"; };
  for (const [r, L] of [...proRegion].slice(0, 6)) { const s = await W.spieler("anna", r); await schlaf(300);
    await stelle(s, L.x + 1, L.y + 1); const nah = await kauf(s, L);
    await stelle(s, L.x + 20, L.y); const weit = await kauf(s, L);
    check(nah === "gekauft" && /näher/.test(weit), `${r}: am Stand von ${L.haendler || L.id} gekauft (${nah}), 20 Felder weg abgelehnt („${weit}“)`); s.ws.close(); await schlaf(800); }
} catch (e) { check(false, "Abbruch: " + (e && e.stack || e)); }
W.ende("Kaufen in den Hauptstädten");
