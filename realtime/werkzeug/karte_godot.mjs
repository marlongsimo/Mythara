/*
 * Riftmere – Kartensymbole für den Godot-Client: godot/hud/daten/karte.json „symbole“ und „symbolNamen“ neu schreiben (Godot-Lead 15.12.).
 * Wie die Web-Karte (welt/anschluss.ts, ladensymbole.ts): gebackene Symbole der Welt (echtzeit/welt/welt.json: Handliste, Holz, Erz)
 * + Spielsymbole (shared/kartensymbole.ts SPIEL_SYMBOLE: Stationen, Kochstellen, Friseur, Fanggründe … – folgen welt/stationen_orte.json, neu und gelöscht)
 * + Läden und Banken (LADEN_LISTE nach ladenArt, BANKGEBAEUDE, BANKSCHALTER) – ohne Doppelte (gleiches Symbol in 4 Feldern, Banken 10).
 * Die übrigen Felder der Datei (gebiete, orte, ich, x0, y0) bleiben. Aufruf (im Ordner realtime): node werkzeug/karte_godot.mjs [--pruefen]
 */
import { createRequire } from "node:module"; import { readFileSync, writeFileSync, unlinkSync } from "node:fs"; import { join } from "node:path"; import { tmpdir } from "node:os";
const REALTIME = new URL("..", import.meta.url).pathname, ZIEL = join(REALTIME, "../godot/hud/daten/karte.json");
const { build } = createRequire(join(REALTIME, "package.json"))("esbuild");
const datei = join(tmpdir(), `riftmere-karte-godot-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { SPLITTERSTEINE, steinGesetzt } from "./shared/splitternetz"; export { SPIEL_SYMBOLE, SPIEL_SYMBOL_NAMEN, spielSymboleOhne, ladenArt, buendeln, BANK_BUENDEL, weltSymboleOhneSpiel } from "./shared/kartensymbole"; export { LADEN_LISTE } from "./shared/laeden"; export { BANKGEBAEUDE, BANKSCHALTER } from "./shared/bank";', resolveDir: REALTIME, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const S = await import(datei); unlinkSync(datei);
const W = JSON.parse(readFileSync(join(REALTIME, "../echtzeit/welt/welt.json"), "utf8")), HAND = JSON.parse(readFileSync(join(REALTIME, "welt/bibliothek/kartensymbole.json"), "utf8"));
const nahR = (q, l) => l.some((v) => v.s === q.s && Math.hypot(v.x - q.x, v.y - q.y) < (q.s === "bank" ? 10 : 4));
const handNah = (q) => HAND_PUNKTE.some((v) => v.s === q.s && Math.hypot(v.x - q.x, v.y - q.y) < 1);
const HAND_PUNKTE = Object.values(HAND.punkte || {}).flat();
const LEBEND = [...S.SPIEL_SYMBOLE, ...S.BANKSCHALTER.map((b) => ({ s: "bank", x: b.x, y: b.y }))];
/* gebackene Symbole von Stationen, die das Spiel selbst setzt (Amboss, Ofen, Werkbank, Friseur, Bank): nur, wenn die Station noch steht (gelöscht = weg, schon vor dem Neubacken) */
const SELBST = new Set(["amboss", "ofen", "werkbank", "friseur", "bank", "kochstelle"]);
const welt = Object.values(W.regionen).flatMap((r) => (r.symbole || []).map((q) => ({ s: q.s, x: q.x, y: q.y }))).filter((q) => !SELBST.has(q.s) || handNah(q) || nahR(q, LEBEND)).filter((q) => S.weltSymboleOhneSpiel([q]).length); /* Holz, Erz, Kräuter, Fanggründe: nur die des Spiels (gebündelt) */
const nah = (q, l, r) => l.some((v) => v.s === q.s && Math.hypot(v.x - q.x, v.y - q.y) < r);
const spiel = S.spielSymboleOhne(welt).map((q) => ({ s: q.s, x: q.x, y: q.y, ...(q.n ? { n: q.n } : {}) }));
const laeden = S.LADEN_LISTE.filter((L) => !L.nurReden && Number.isFinite(L.x) && Number.isFinite(L.y)).map((L) => ({ s: S.ladenArt(L), x: L.x, y: L.y, n: L.name })).filter((q) => !nah(q, [...welt, ...spiel], 4));
const banken = S.buendeln(S.BANKSCHALTER.map((b) => ({ s: "bank", x: b.x, y: b.y, n: b.bank || "Bank" })), S.BANK_BUENDEL).filter((b) => !nah(b, welt, 10)); /* die Bank ist der Schalter; mehrere Schalter eines Hauses (12 Felder) = ein Symbol in ihrer Mitte */
/* Etappe 1 Splitternetz (Leitstelle 16.12.: Legende zeigte „Splittersteine 0“): je gesetzter Stein ein Symbol wie im Web (client/src/splitternetz.ts, 2 Felder über dem Stein).
   Gebunden oder frei ist je Spieler verschieden – die Datei trägt das Grundsymbol und die Kennung; die App kann gebundene als „splitterstein_gebunden“ zeigen. */
const steine = S.SPLITTERSTEINE.filter(S.steinGesetzt).map((st) => ({ s: "splitterstein", x: st.x, y: st.y - 2, n: st.name, id: st.id }));
/* Kräuter und Seelenlichter nicht auf Karte und Minikarte der App (Nutzer 16.12., Build 112: erschienen als leere Symbole) */
const NICHT_IN_APP = new Set(["kraeuter", "seelenlicht"]);
const symbole = [...welt, ...spiel, ...laeden, ...banken, ...steine].filter((q) => !NICHT_IN_APP.has(q.s)).map((q) => ({ ...q, x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 }));
const K = JSON.parse(readFileSync(ZIEL, "utf8"));
const neu = { ...K, symbole, symbolNamen: { ...K.symbolNamen, splitterstein: "Splitterstein", splitterstein_gebunden: "Splitterstein (gebunden)", ...HAND.symbole, ...S.SPIEL_SYMBOL_NAMEN, essenhaendler: "Essen und Vorräte", troedler: "Trödler" } };
const text = JSON.stringify(neu);
if (process.argv.includes("--pruefen")) { if (readFileSync(ZIEL, "utf8").trim() !== text) { console.log("godot/hud/daten/karte.json ist veraltet – node werkzeug/karte_godot.mjs"); process.exit(1); } console.log("godot/hud/daten/karte.json ist aktuell"); }
else { writeFileSync(ZIEL, text); const z = {}; for (const q of symbole) z[q.s] = (z[q.s] || 0) + 1; console.log(`godot/hud/daten/karte.json: ${symbole.length} Symbole`, JSON.stringify(z)); }
