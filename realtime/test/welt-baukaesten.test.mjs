/*
 * Mythara – Mauer- und Brückenbaukasten als setzbare Objekte (Julian 15.12.), ohne Browser.
 * Jedes Baukastenteil der Bibliothek hat ein gepacktes Modell (≤ 200 KB, ohne Kollisionsquader), eine Gruppe, eine ganze Rasterlänge,
 * Mauern und Zäune sperren ihre ganze Strecke, Tore lassen durch, Brückendecks und Trittsteine sind begehbar.
 * Aufruf (im Ordner realtime): node test/welt-baukaesten.test.mjs
 */
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { WELT, REALTIME } from "../werkzeug/welt/laden.mjs";
let ok = true; const check = (b, t, e = []) => { console.log(`  ${b ? "✓" : "✗"} ${t}`); if (!b) { ok = false; for (const z of e.slice(0, 12)) console.log("      " + z); } };
const B = JSON.parse(readFileSync(join(WELT, "bibliothek/objekte.json"), "utf8")).objekte;
const T = B.filter((o) => String(o.herkunft || "").includes("riftmere_bau"));
const REPO = join(REALTIME, "..");
console.log("Baukästen");
check(T.length >= 150, `alle Einzelteile sind in der Bibliothek (${T.length})`);
check(T.every((o) => o.gruppe === (o.kategorie === "bauteil" ? "Mauern & Zäune" : "Brücken & Wasser") && ["bauteil", "wasserbau"].includes(o.kategorie)), "Gruppe und Kategorie passen", T.filter((o) => !o.gruppe).map((o) => o.id));
const fehlt = T.filter((o) => !existsSync(join(REPO, o.modell3d.url)) || statSync(join(REPO, o.modell3d.url)).size > 200 * 1024).map((o) => o.id);
check(!fehlt.length, "jedes Teil hat ein Modell ≤ 200 KB", fehlt);
const kol = T.filter((o) => readFileSync(join(REPO, o.modell3d.url)).includes("colonly")).map((o) => o.id);
check(!kol.length, "Modelle enthalten keine Kollisionsquader mehr", kol);
const ras = T.filter((o) => /_\d+m(_|$)/.test(o.id) && !/(gelaender|bruestung)/.test(o.id) && o.raster.laenge !== +o.id.match(/_(\d+)m(_|$)/)[1]).map((o) => o.id);
check(!ras.length, "Rasterlänge entspricht der Länge im Namen", ras);
const zu = T.filter((o) => /^(mauer_[a-z]+_\d+m|palisade_\d+m|zaun_[a-z]+_\d+m)$/.test(o.id)).filter((o) => !o.kollision || o.kollision.b !== o.raster.laenge || o.kollision.x !== -o.raster.laenge / 2).map((o) => o.id);
check(!zu.length, "Mauer- und Zaunfelder sperren ihre ganze Strecke (lückenlos aneinander)", zu);
check(T.filter((o) => /_tor_|_pforte_/.test(o.id)).every((o) => o.kollision === null), "Tore und Pforten sperren nicht");
const deck = T.filter((o) => /^(bruecke_(holz|moor)_b\d_(kopf|mitte_\dm(_morsch)?)|bruecke_(quader|bruchstein)_b\d_(kopf|bogen_\dm|pfeiler)|steg_b\d_(kopf|mitte_\dm|ende)|wasser_(trittstein_\d|faehre_floss))$/.test(o.id)).filter((o) => !o.lauf).map((o) => o.id);
check(!deck.length, "Brückendecks, Stege, Trittsteine und Floß sind begehbar", deck);
if (!ok) process.exit(1);
