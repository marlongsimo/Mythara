/*
 * Riftmere – welt/stationen_verweise.json erzeugen (Wort des Nutzers 15.12.: die Werkstatt setzt Stationen neu und löscht sie).
 * Für jede Station (Werkstätten, Kochstellen, Kräuterkessel, Bankschalter, Bankkisten, Salons) und jede Skilling-Stelle (Baum, Erzader, Seelenlicht, Kraut, Fanggrund): wo ihre Kennung fest gebraucht wird –
 * in Quests (shared/quest*.ts), Tests (test/) oder sonstigem Code (shared, server/src, client/src). Die Werkstatt warnt damit beim Löschen;
 * test/stationen-neu.test.mjs prüft, dass die Datei aktuell ist und keine gebrauchte Kennung gelöscht ist.
 * Kennungen, die zugleich eine Stationsart sind (esse, amboss …), stehen überall als Art im Code und in Quests – sie zählen nicht (Rezepte hängen an der Art).
 * Dazu „objekte“: welche Weltobjekte (eigenständige Modelle, keine Möbel in Gebäuden) zu einer Station gehören – Godot blendet sie aus, wenn die Station gelöscht ist.
 * Aufruf (im Ordner realtime): node werkzeug/welt/stationen_verweise.mjs   (schreibt welt/stationen_verweise.json)
 *                             node werkzeug/welt/stationen_verweise.mjs --pruefen   (nur vergleichen; Ausgang 1, wenn veraltet)
 */
import { createRequire } from "node:module"; import { readFileSync, writeFileSync, readdirSync, statSync, unlinkSync, existsSync } from "node:fs"; import { join, relative } from "node:path"; import { tmpdir } from "node:os";
const REALTIME = new URL("../..", import.meta.url).pathname, ZIEL = join(REALTIME, "welt", "stationen_verweise.json");
const { build } = createRequire(join(REALTIME, "package.json"))("esbuild");
const datei = join(tmpdir(), `riftmere-verweise-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { WERKSTAETTEN, STATIONEN } from "./shared/handwerk"; import "./shared/zunft"; export { KESSEL } from "./shared/kraeuter"; export { BANKSCHALTER, BANKKISTEN } from "./shared/bank"; export { SALONS } from "./shared/salon"; export { LICHTUNGEN } from "./shared/holz"; export { SENKEN } from "./shared/bergbau"; export { SEELENLICHTER } from "./shared/splitterbinden"; export { KRAUTSTELLEN } from "./shared/kraeuter"; export { FANGGRUENDE } from "./shared/fischen";', resolveDir: REALTIME, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const S = await import(datei); unlinkSync(datei);
export const ARTEN = new Set([...Object.keys(S.STATIONEN), "feuer", "herd", "backofen", "kessel", "raeucherhuette", "brunnen"]);
/* Skilling (15.12.): Bäume, Erzadern, Seelenlichter, Kräuter und Fanggründe – die Werkstatt setzt und löscht sie ebenso */
export const SKILL_IDS = new Set([...S.LICHTUNGEN.flatMap((l) => l.baeume), ...S.SENKEN.flatMap((k) => k.adern), ...S.SEELENLICHTER, ...S.KRAUTSTELLEN, ...S.FANGGRUENDE].map((x) => x.id));
const ids = new Set([...[...S.WERKSTAETTEN, ...S.KESSEL, ...S.BANKSCHALTER, ...S.BANKKISTEN, ...S.SALONS].map((x) => x.id), ...SKILL_IDS]);
/* Dateien, die Stationen nur festlegen (nicht brauchen) */
const FESTLEGEND = new Set(["shared/handwerk.ts", "shared/bank.ts", "shared/zunft.ts", "shared/salon.ts", "shared/kraeuter.ts", "shared/kochstellen.json", "shared/stationen_orte.ts", "shared/kartensymbole.ts", "shared/holz.ts", "shared/bergbau.ts", "shared/splitterbinden.ts", "shared/fischen.ts",
  "welt/stationen_orte.json", "welt/kraeuter_standorte.json", "welt/stationen_verweise.json", "welt/bedienstellen.json", "test/stationen-orte.test.mjs", "test/stationen-neu.test.mjs"]);
const dateien = []; const lauf = (d) => { for (const n of readdirSync(d)) { const p = join(d, n), r = relative(REALTIME, p); if (n === "node_modules" || n === "dist" || n === "sprache" || n.startsWith(".")) continue;
  if (statSync(p).isDirectory()) lauf(p); else if (/\.(ts|mjs|cjs|js)$/.test(n) && !/\.gebaut\./.test(n) && !FESTLEGEND.has(r) && r !== "shared/weltzonen.ts") dateien.push(r); } };
for (const d of ["shared", "server/src", "client/src", "test"]) lauf(join(REALTIME, d));
const art = (r) => (/^shared\/quest/.test(r) ? "quest" : r.startsWith("test/") ? "test" : "code");
const verweise = {};
for (const r of dateien.sort()) { const t = readFileSync(join(REALTIME, r), "utf8");
  for (const id of ids) { if (ARTEN.has(id)) continue; if (!t.includes(id)) continue;
    if (new RegExp(`["'\`]${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]`).test(t)) (verweise[id] ||= []).push(`${art(r)} ${r}`); } }
/* Weltobjekte je Station: das nächste passende eigenständige Modell in 2,5 Feldern */
const MODELLE = { bindestein: ["wz_bindestein"], brunnen: ["dorf_brunnen_01"], feuer: ["dorf_festfeuer_01", "moor_feuerkorb_01"], herd: ["hand_herd_01"], kessel: ["hand_kessel_01"], kraeuterkessel: ["hand_kessel_01"],
  raeucherhuette: ["kueste_raeucherhuette", "kueste_raeucherhuette_01"], bankkiste: ["steinhag_bankkiste"], esse: ["steinhag_schmelzofen"], werkbank: ["hand_werkbank_01"] };
const { region } = await import(join(REALTIME, "werkzeug/welt/laden.mjs")); const obj = [];
for (const n of readdirSync(join(REALTIME, "welt/regionen")).sort()) { if (!existsSync(join(REALTIME, "welt/regionen", n, "region.json"))) continue; let r; try { r = region(n); } catch { continue; } if (!r.region || !r.objekte) continue;
  const X = r.region.ursprung[0] * 32, Y = r.region.ursprung[1] * 32; for (const o of r.objekte) if (Object.values(MODELLE).some((l) => l.includes(o.objekt))) obj.push({ region: n, id: o.id, objekt: o.objekt, x: X + o.x, y: Y + o.y }); }
const objekte = {};
for (const st of [...S.WERKSTAETTEN.map((w) => ({ id: w.id, x: w.x, y: w.y, art: w.station })), ...S.KESSEL.map((k) => ({ id: k.id, x: k.x, y: k.y, art: "kraeuterkessel" })), ...S.BANKKISTEN.map((k) => ({ id: k.id, x: k.x, y: k.y, art: "bankkiste" }))]) {
  const l = MODELLE[st.art]; if (!l) continue; const o = obj.filter((o) => l.includes(o.objekt) && Math.hypot(o.x - st.x, o.y - st.y) < 2.5).sort((a, b) => Math.hypot(a.x - st.x, a.y - st.y) - Math.hypot(b.x - st.x, b.y - st.y))[0];
  if (o) objekte[st.id] = { region: o.region, id: o.id, objekt: o.objekt }; }
/* gelöscht (Godot-Lead 15.12.): Stationen, die beim letzten Lauf ein Weltmodell hatten und jetzt fehlen (null in stationen_orte.json, aus kochstellen.json
   oder kraeuter_standorte.json genommen). Ihr Eintrag in „objekte“ bleibt stehen, damit Godot das Modell ausblenden kann; die Liste wächst nur. */
const alt = (() => { try { return JSON.parse(readFileSync(ZIEL, "utf8")); } catch { return {}; } })();
const geloescht = new Set((alt.geloescht || []).filter((id) => !ids.has(id)));
for (const [id, o] of Object.entries(alt.objekte || {})) if (!ids.has(id)) { geloescht.add(id); objekte[id] ||= o; }
const sortiert = Object.fromEntries(Object.keys(verweise).sort().map((k) => [k, verweise[k]]));
const text = "{\n" + ` "hinweis": "Erzeugt von werkzeug/welt/stationen_verweise.mjs (nicht von Hand ändern). Je Stations-Kennung, wo sie fest gebraucht wird (quest/test/code). objekte: das Weltmodell (Region, Objekt-id) einer Station; Möbel in Gebäuden stehen hier nicht. geloescht: Stationen, die es nicht mehr gibt – ihr Modell aus objekte nicht zeigen. Vor dem Löschen einer Station hier nachsehen: steht sie hier, bitte erst die Verweise ändern lassen. Kennungen, die zugleich Stationsart sind (esse, amboss …), fehlen hier: Rezepte und Quests hängen an der Art, nicht an der einzelnen Station.",\n "verweise": {\n` +
  Object.entries(sortiert).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n },\n \"objekte\": {\n" +
  Object.keys(objekte).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(objekte[k])}`).join(",\n") + "\n },\n \"geloescht\": " + JSON.stringify([...geloescht].sort()) + "\n}\n";
/* Skilling (Werkstatt 15.12.): welt/skilling_verweise.json – je Kennung oder Gruppenname (Lichtung, Senke), was nicht weg darf:
   die Skilling-Kennungen aus „verweise“ oben und die Quest-Stellen aus welt/skilling_auswahl.json („quest“: Holz/Erz am Gruppennamen, Fisch/Kraut an der Kennung) */
const SK_ZIEL = join(REALTIME, "welt", "skilling_verweise.json"), AUSWAHL = JSON.parse(readFileSync(join(REALTIME, "welt", "skilling_auswahl.json"), "utf8"));
const sk = {}; for (const [id, v] of Object.entries(sortiert)) if (SKILL_IDS.has(id)) sk[id] = [...v];
for (const [art, l] of Object.entries(AUSWAHL.quest || {})) for (const n of l) (sk[n] ||= []).push(`quest welt/skilling_auswahl.json (${art})`);
const skText = "{\n" + ` "hinweis": "Erzeugt von werkzeug/welt/stationen_verweise.mjs (nicht von Hand ändern). Skilling-Stellen, die nicht weg dürfen: Kennung (Baum, Ader, Seelenlicht, Kraut, Fanggrund) oder Gruppenname (Lichtung, Senke) → wer sie braucht. Vor dem Löschen der Stelle bzw. der letzten Stelle einer Gruppe warnen.",\n "verweise": {\n` +
  Object.keys(sk).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(sk[k])}`).join(",\n") + "\n }\n}\n";
if (process.argv.includes("--pruefen")) { const skAlt = (() => { try { return readFileSync(SK_ZIEL, "utf8"); } catch { return ""; } })(); if (skAlt !== skText) { console.log("welt/skilling_verweise.json ist veraltet – node werkzeug/welt/stationen_verweise.mjs"); process.exit(1); } }
if (process.argv.includes("--pruefen")) { /* nur „verweise“: objekte und geloescht erneuert die Pipeline nach dem Merge (welt-live.sh) – die Werkstatt hat kein Node */ if (JSON.stringify(alt.verweise || null) !== JSON.stringify(sortiert)) { console.log("welt/stationen_verweise.json ist veraltet – node werkzeug/welt/stationen_verweise.mjs"); process.exit(1); } console.log("welt/stationen_verweise.json ist aktuell"); }
else { writeFileSync(SK_ZIEL, skText); console.log(`welt/skilling_verweise.json: ${Object.keys(sk).length} Kennungen und Gruppen`); writeFileSync(ZIEL, text); console.log(`welt/stationen_verweise.json: ${Object.keys(sortiert).length} Kennungen mit Verweisen (von ${ids.size})`); }
