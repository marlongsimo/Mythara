/*
 * Riftmere-Wiki – Vorschau-Generator (#225, Oberfläche): zieht echte Daten aus realtime/shared und schreibt ein paar Beispielseiten mit den Vorlagen
 * (vorlagen.mjs) nach <ziel>/wiki/ – Ausgangspunkt für den Generator der Integration. Gegnerbilder vorher mit wiki/gegnerbilder.mjs <ziel>/wiki/bilder/gegner.
 * Aufruf (im Ordner realtime): node wiki/vorschau.mjs <ziel>      Fundorte und Mechaniken beim Eisgolem sind Platzhalter.
 */
import { build } from "esbuild";
import { createRequire } from "node:module"; import { writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
const require = createRequire(import.meta.url), HIER = new URL(".", import.meta.url).pathname, REAL = new URL("..", import.meta.url).pathname;
const code = (await build({ stdin: { contents: `export { GEGENSTAENDE } from "./shared/gegenstaende"; export { REZEPTE } from "./shared/handwerk"; export { MONSTER } from "./shared/config"; export { QUESTS } from "./shared/quests"; export { BERUFE } from "./shared/berufe";`, resolveDir: REAL, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node", logLevel: "error" })).outputFiles[0].text;
const mod = { exports: {} }; new Function("module", "exports", "require", code)(mod, mod.exports, require); const D = mod.exports;
const V = await import("./vorlagen.mjs");
const OUT = process.argv[2]; if (!OUT) { console.log("Aufruf: node wiki/vorschau.mjs <ziel>"); process.exit(1); } const G = D.GEGENSTAENDE; const gbild = (id) => existsSync(`${OUT}/wiki/bilder/gegner/${id}.png`) ? `wiki/bilder/gegner/${id}.png` : "";
const POOL = { "@selten": "Zufälliger seltener Gegenstand", "@episch": "Zufälliger epischer Gegenstand", "@legendaer": "Zufälliger legendärer Gegenstand", "@mythisch": "Zufälliger mythischer Gegenstand" };
const vw = (g) => POOL[g] ? { id: g.slice(1), name: POOL[g], art: "gegenstand", seltenheit: g.slice(1) } : { id: g, name: G[g] ? G[g].name : g, bild: G[g] && G[g].bild, seltenheit: G[g] && G[g].seltenheit };
const berufName = Object.fromEntries(D.BERUFE.map((b) => [b.id, b.name]));
const stationBeruf = (st) => (D.BERUFE.find((b) => (b.stationen || []).includes(st)) || {}).name || "";
const dropsVon = (gid) => { const l = []; for (const [mid, M] of Object.entries(D.MONSTER)) for (const d of M.drops || []) for (const w of d.wurf) if (w.g === gid) l.push({ gegner: { id: mid, name: M.name, bild: gbild(mid) }, chance: w.chance, anzahl: w.anzahl, nur: d.stark ? "nur in der starken Fassung" : d.nur ? "nur während einer Quest" : "" }); return l; };
const rez = (r) => ({ station: r.station, level: r.level, beruf: berufName[r.beruf] || stationBeruf(r.station), zutaten: r.zutaten.map((z) => ({ ...vw(z.g[0]), n: z.n })) });
mkdirSync(OUT + "/wiki/gegenstand", { recursive: true }); mkdirSync(OUT + "/wiki/beruf", { recursive: true }); mkdirSync(OUT + "/wiki/gegner", { recursive: true }); mkdirSync(OUT + "/wiki/quest", { recursive: true });
/* Gegenstand: Ureisenerz (Drop) und Mondkurzbogen (Rezept) */
for (const gid of ["erz_ureisen", "mondkurzbogen_gewoehnlich", "bogensehne"]) { const g = G[gid];
  const werte = []; if (g.waffe) { const w = g.waffe; if (w.schaden) werte.push(["Schaden", Array.isArray(w.schaden) ? w.schaden.join("–") : String(w.schaden)]); if (w.takt) werte.push(["Takt", w.takt + " s"]); if (w.reich) werte.push(["Reichweite", String(w.reich)]); }
  writeFileSync(`${OUT}/wiki/gegenstand/${gid}.html`, V.gegenstand({ id: gid, name: g.name, bild: g.bild, art: g.art, seltenheit: g.seltenheit, text: g.text, platz: g.platz ? { waffe: "Waffe" }[g.platz] || g.platz : "", werte,
    herkunft: { rezepte: D.REZEPTE.filter((r) => r.ergebnis === gid).map(rez), drops: dropsVon(gid), laeden: gid === "bogensehne" ? [{ name: "Handwerker", ort: "Waldmark", preis: 12 }] : [] },
    verwendung: D.REZEPTE.filter((r) => r.zutaten.some((z) => z.g.includes(gid))).map((r) => ({ ergebnis: vw(r.ergebnis), station: r.station, level: r.level, beruf: berufName[r.beruf] || stationBeruf(r.station) })).slice(0, 12) })); }
/* Beruf Handwerk */
{ const B = D.BERUFE.find((b) => b.id === "holzkunst"); const rs = D.REZEPTE.filter((r) => (B.stationen || []).includes(r.station) && !r.quest);
  writeFileSync(`${OUT}/wiki/beruf/holzkunst.html`, V.beruf({ id: "holzkunst", name: B.name, symbol: B.symbolKlein || B.symbol, text: "Aus Stämmen, Leder, Garn und Sehnen entstehen an der Werkbank Bögen, Armbrüste, Stäbe und leichte Rüstung. Mit einem Messer schnitzt du Bögen auch unterwegs im Rucksack.",
    rezepte: rs.map((r) => ({ level: r.level, ergebnis: vw(r.ergebnis), zutaten: r.zutaten.map((z) => ({ ...vw(z.g[0]), n: z.n })), werkzeug: r.werkzeug ? vw(r.werkzeug) : undefined, station: r.station, xp: r.xp })) })); }
/* Gegner Eisgolem */
{ const M = D.MONSTER.eisgolem; const drops = []; for (const d of M.drops || []) for (const w of d.wurf) drops.push({ ding: vw(w.g), chance: w.chance, anzahl: w.anzahl, nur: d.stark ? "nur in der starken Fassung" : "" });
  writeFileSync(`${OUT}/wiki/gegner/eisgolem.html`, V.gegner({ id: "eisgolem", name: M.name, bild: gbild("eisgolem"), stufe: M.stufe, werte: [["Leben", String(M.lp)], ["Angriff", `${M.angriff.name} (${M.angriff.art})`], ["Schaden", M.angriff.schaden.join("–")], ["Abwehr Nah/Fern/Magie", `${M.abwehr.nah} / ${M.abwehr.fern} / ${M.abwehr.magie}`]],
    orte: [{ name: "Frostgipfel" }, { name: "Eispass" }], mechaniken: ["Langsam, aber hart: jeder Schlag holt sichtbar aus – rechtzeitig zurückweichen."], drops })); }
/* Quest */
{ const q = D.QUESTS[0]; writeFileSync(`${OUT}/wiki/quest/${q.id}.html`, V.quest({ id: q.id, titel: q.titel, ort: q.ort, geber: "Jori", start: q.start, punkte: q.punkte, belohnung: [q.belohnungText.replace(/^Belohnung:\s*/, "")], schritte: q.schritte.map((s) => s.text) })); }
/* Übersicht Gegner + Start */
writeFileSync(`${OUT}/wiki/gegner/index.html`, V.kategorie({ art: "gegner", titel: "Gegner & Bosse", eintraege: Object.entries(D.MONSTER).filter(([id]) => gbild(id)).sort((a, b) => (a[1].stufe || 0) - (b[1].stufe || 0)).map(([id, M]) => ({ id, name: M.name, bild: gbild(id), zeile: `Kampfstufe ${M.stufe ?? "?"}` })) }));
writeFileSync(`${OUT}/wiki/index.html`, V.start({ bereiche: [{ art: "gegenstand", titel: "Gegenstände", text: "Waffen, Rüstung, Rohstoffe", anzahl: Object.keys(G).length }, { art: "beruf", titel: "Berufe", text: "Rezepte nach Level", anzahl: D.BERUFE.length }, { art: "gegner", titel: "Gegner & Bosse", text: "Fundorte und Beute", anzahl: Object.keys(D.MONSTER).length }, { art: "quest", titel: "Quests", text: "Start, Belohnung, Lösungsweg", anzahl: D.QUESTS.length }] }));
writeFileSync(`${OUT}/wiki/suche.json`, JSON.stringify([...Object.entries(G).map(([id, g]) => ({ n: g.name, a: "Gegenstand", u: `/wiki/gegenstand/${id}.html`, b: g.bild ? "/" + g.bild : undefined })), ...Object.entries(D.MONSTER).map(([id, M]) => ({ n: M.name, a: "Gegner", u: `/wiki/gegner/${id}.html`, b: gbild(id) ? "/" + gbild(id) : undefined })), ...D.QUESTS.map((q) => ({ n: q.titel, a: "Quest", u: `/wiki/quest/${q.id}.html` }))]));
copyFileSync(HIER + "wiki.css", OUT + "/wiki/wiki.css"); copyFileSync(HIER + "suche.js", OUT + "/wiki/suche.js");
console.log("Vorschau nach " + OUT + "/wiki/");
