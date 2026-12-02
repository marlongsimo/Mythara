/*
 * Riftmere-Wiki – Generator (#225, Integration). Baut bei jedem Livegang das ganze Wiki aus den echten Spieldaten (realtime/shared):
 * Gegenstände, Berufe mit Level-Tabellen, Gegner und Bosse mit Beute (genaue Chancen), Quests mit Lösungsweg, Läden mit Preisen,
 * Übersichten je Art, Startseite, Suchindex (suche.json) und eine eigene Sitemap (wiki/sitemap.xml, in robots.txt genannt).
 * Seitenvorlagen, Stil und Suche: Oberfläche (vorlagen.mjs, wiki.css, suche.js). Gegnerbilder: img/wiki/gegner/<id>.png (wiki/gegnerbilder.mjs, einmalig
 * gerendert und eingecheckt – die Pipeline hat keinen Browser); fehlt eins, steht die Seite ohne Bild.
 * Nur Spieldaten – keine Konten, keine Schlüssel. Aufruf (im Ordner realtime): node wiki/bauen.mjs [ziel]   (Standard: ../ → schreibt ../wiki/)
 */
import { build } from "esbuild";
import { createRequire } from "node:module";
import { writeFileSync, readFileSync, mkdirSync, existsSync, copyFileSync, rmSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(import.meta.url), HIER = new URL(".", import.meta.url).pathname, REAL = join(HIER, ".."), WURZEL = join(REAL, "..");
const code = (await build({ stdin: { contents: [
  `export { GEGENSTAENDE, werteVon } from "./shared/gegenstaende";`, `export { WELTKAMPF } from "./shared/weltzonen";`, `export { K as KONFIG } from "./shared/config";`, `export { gegnerWerte } from "./shared/kampfwerte";`, `export { REZEPTE } from "./shared/handwerk";`, `export { MONSTER } from "./shared/config";`,
  `export { QUESTS } from "./shared/quests";`, `export { BERUFE } from "./shared/berufe";`, `export { LAEDEN } from "./shared/laeden";`].join("\n"),
  resolveDir: REAL, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node", logLevel: "error" })).outputFiles[0].text;
const mod = { exports: {} }; new Function("module", "exports", "require", code)(mod, mod.exports, require); const D = mod.exports;
const V = await import("./vorlagen.mjs");
const BASIS = process.argv[2] || WURZEL, ZIEL = join(BASIS, "wiki"), G = D.GEGENSTAENDE;
rmSync(ZIEL, { recursive: true, force: true }); for (const a of ["gegenstand", "beruf", "gegner", "quest", "laden", "levelguide"]) mkdirSync(join(ZIEL, a), { recursive: true });
const seiten = []; const schreib = (pfad, html) => { writeFileSync(join(BASIS, pfad), html); seiten.push(pfad); };

/* ───── Hilfen ───── */
const gbild = (id) => (existsSync(join(WURZEL, `img/wiki/gegner/${id}.webp`)) ? `img/wiki/gegner/${id}.webp` : undefined);
const vw = (g, art = "gegenstand") => (G[g] ? { id: g, name: G[g].name, bild: G[g].bild, seltenheit: G[g].seltenheit, art } : { id: g, name: g, art });
/* Ergebnis eines Rezepts: meist ein Gegenstand; „ladung:<g>“ lädt einen Gegenstand (Wegstein), „ladung:@waffe“/„entladen:@waffe“ die angelegte Waffe (Splitterbinden) */
const BERUF_NAME = Object.fromEntries(D.BERUFE.map((b) => [b.id, b.name]));
const berufAn = (station) => (D.BERUFE.find((b) => (b.stationen || []).includes(station)) || {});
const erg = (r) => { const e = r.ergebnis, m = /^([a-z]+):(.+)$/.exec(e); if (!m) return vw(e);
  if (m[1] === "ladung" && G[m[2]]) return { ...vw(m[2]), name: `Ladung: ${G[m[2]].name}` };
  /* kein Gegenstand (Waffe laden/entladen, Merker wie „Splitterkern eingesetzt“): Verweis auf den Beruf des Rezepts */
  const B = BERUF_NAME[r.beruf] ? r.beruf : (berufAn(r.station).id || "handwerk");
  return { id: B, art: "beruf", name: m[2] === "@waffe" ? (m[1] === "entladen" ? "Angelegte Waffe entladen" : "Ladung für die angelegte Waffe") : (r.name || r.id.replace(/_/g, " ")) }; };
const STATION = { esse: "Esse", amboss: "Amboss", werkbank: "Werkbank", bindestein: "Bindestein", feuer: "Lagerfeuer", backofen: "Backofen", herd: "Herd", kessel: "Kessel", brunnen: "Brunnen", raeucherhuette: "Räucherhütte", hand: "im Rucksack" };
const rezeptBeruf = (r) => BERUF_NAME[r.beruf] || berufAn(r.station).name || (r.station === "hand" ? "Handwerk" : "");
const ORT = (id) => { const p = id.split("_")[0]; return { troedler: "", haferstedt: "Haferstedt", netzbucht: "Netzbucht", sandquell: "Sandquell", graufurt: "Graufurt", steinhag: "Steinhag", rotlehm: "Rotlehm", fahleweiten: "Fahle Weiten", dornhag: "Dornhag", tafelrast: "Tafelrast" }[p] ?? "Waldmark"; };
const sichtbar = (q) => !q.einsteiger;

/* Wer was verkauft, welche Gegner was werfen, welche Quests was belohnen – einmal sammeln, dann je Gegenstand nachschlagen */
const imLaden = {}; for (const L of Object.values(D.LAEDEN)) for (const w of L.waren || []) (imLaden[w.g] ??= []).push({ name: L.name, ort: ORT(L.id), preis: w.preis, id: L.id });
const vonGegner = {}; for (const [mid, M] of Object.entries(D.MONSTER)) for (const d of M.drops || []) for (const w of d.wurf) if (G[w.g])
  (vonGegner[w.g] ??= []).push({ gegner: { id: mid, name: M.name, bild: gbild(mid), art: "gegner" }, chance: w.chance, anzahl: w.anzahl, nur: d.stark ? "nur in der starken Fassung" : d.nur ? "nur während einer Quest" : "" });

/* ───── Gegenstände ───── */
const KAMPFSKILL = { geschick: "Geschick", staerke: "Stärke", fernkampf: "Fernkampf", magie: "Magie", defense: "Verteidigung", lp: "Lebenspunkte" };
const WERT = { schaden: "Schaden", takt: "Takt (s)", reich: "Reichweite", art: "Kampfstil" };
for (const [id, g] of Object.entries(G)) {
  /* Kampfwerte wie im Spiel beim Untersuchen (shared/gegenstaende.ts werteVon): Angriffs- und Stärkeboni, Tempo, Reichweite, Verteidigung je Angriffsart, Passiv/Ladung (Wunsch des Nutzers 02.12.) */
  const kampfwerte = (g.waffe || g.abwehr || g.bonus || g.passiv) ? D.werteVon(g).filter(([k]) => k !== "Benötigt") : [];
  const werte = []; if (g.werte) for (const [k, v] of Object.entries(g.werte)) if (typeof v === "number" && v) werte.push([k, String(v)]);
  const anf = g.anforderung ? [{ name: BERUF_NAME[g.anforderung.skill] || KAMPFSKILL[g.anforderung.skill] || g.anforderung.skill, level: g.anforderung.level }] : [];
  schreib(`wiki/gegenstand/${id}.html`, V.gegenstand({ id, name: g.name, bild: g.bild, art: g.art, seltenheit: g.seltenheit, text: g.text, platz: g.platz, werte, kampfwerte, anforderung: anf,
    herkunft: { laeden: (imLaden[id] || []).map(({ name, ort, preis }) => ({ name, ort, preis })),
      rezepte: D.REZEPTE.filter((r) => r.ergebnis === id && !r.quest).map((r) => ({ station: STATION[r.station] || r.station, level: r.level, beruf: rezeptBeruf(r), zutaten: r.zutaten.map((z) => ({ ...vw(z.g[0]), n: z.n })) })),
      drops: vonGegner[id] || [] },
    verwendung: D.REZEPTE.filter((r) => !r.quest && r.zutaten.some((z) => z.g.includes(id))).map((r) => ({ ergebnis: erg(r), station: STATION[r.station] || r.station, level: r.level, beruf: rezeptBeruf(r) })) })); }

/* ───── Berufe ───── */
for (const B of D.BERUFE) { const rs = D.REZEPTE.filter((r) => !r.quest && (r.beruf === B.id || (B.stationen || []).includes(r.station) || (r.station === "hand" && B.id === "handwerk"))).sort((a, b) => a.level - b.level);
  schreib(`wiki/beruf/${B.id}.html`, V.beruf({ id: B.id, name: B.name, symbol: B.symbolKlein || B.symbol, text: B.wofuer,
    rezepte: rs.map((r) => ({ level: r.level, ergebnis: erg(r), zutaten: r.zutaten.map((z) => ({ ...vw(z.g[0]), n: z.n })), werkzeug: r.werkzeug ? vw(r.werkzeug) : undefined, station: STATION[r.station] || r.station, xp: r.xp, ticks: r.ticks })) })); }

/* ───── Gegner und Bosse ───── */
for (const [id, M] of Object.entries(D.MONSTER)) { if (M.unsichtbar) continue;
  /* Kampfwerte (Wunsch des Nutzers 02.12.): Stufen und Boni aus v2, Verteidigung je Angriffsart, Schwäche, Verhalten, Wiederkehr, Fundorte (WELTKAMPF) */
  const ART = { nah: "Nahkampf", fern: "Fernkampf", magie: "Magie" }, v = M.v2 || {}, ab = v.abwehr || M.abwehr || null;
  const werte = [["Leben", String(M.lp)]]; if (M.angriff) werte.push(["Angriffsstil", ART[M.angriff.art] || M.angriff.art], ["Angriff", M.angriff.name], ["Max Hit", String(M.v2 && M.angriff ? D.gegnerWerte(M.v2, M.angriff.art).maxHit : M.angriff.schaden[1])], ["Angriffstempo", v.ticks ? `${v.ticks} Ticks (${String(v.ticks * 0.5).replace(".", ",")} s)` : M.angriff.takt + " s"], ["Reichweite", `${String(M.angriff.reich).replace(".", ",")} Felder`]);
  const stufen = M.v2 ? [["Geschick", v.geschick], ["Stärke", v.staerke], ["Verteidigung", v.defense], ["Fernkampf", v.fernkampf], ["Magie", v.magie]].filter(([, x]) => x != null) : [];
  const boni = M.v2 ? [["Angriffsbonus", v.angriffBonus], ["Stärkebonus", v.staerkeBonus]].filter(([, x]) => x) : [];
  const sortiert = ab ? Object.entries(ab).sort((a, b) => a[1] - b[1]) : [], schwach = sortiert.length === 3 && sortiert[1][1] - sortiert[0][1] >= 15 ? sortiert[0][0] : null;
  const orte = [...new Set((D.WELTKAMPF || []).filter((z) => (z.lager || []).some((l) => l.art === id)).map((z) => z.name))].map((name) => ({ name }));
  const verhalten = [M.aggressiv === false ? "greift nicht von selbst an" : "greift von selbst an", `erscheint nach ${M.wiederkehr || D.KONFIG.WELT_WIEDERKEHR} s wieder`];
  const drops = []; for (const d of M.drops || []) for (const w of d.wurf) drops.push({ ding: vw(w.g), chance: w.chance, anzahl: w.anzahl, nur: d.stark ? "nur in der starken Fassung" : d.nur ? "nur während einer Quest" : "" });
  schreib(`wiki/gegner/${id}.html`, V.gegner({ id, name: M.name, bild: gbild(id), stufe: M.stufe, boss: Boolean(M.boss || /boss/i.test(M.familie || "")), text: M.info, werte, stufen, boni, abwehr: ab, schwaeche: schwach, verhalten, orte, drops })); }

/* ───── Quests (Lösungsweg offen, Wunsch des Nutzers) ───── */
for (const q of D.QUESTS.filter(sichtbar)) { const geber = (q.figuren || []).find((f) => f.id === q.geber);
  schreib(`wiki/quest/${q.id}.html`, V.quest({ id: q.id, titel: q.titel, ort: q.ort, geber: geber && geber.name, start: q.start, voraussetzungen: (q.voraussetzungen || []).map((v) => v.text),
    belohnung: q.belohnungText ? [q.belohnungText.replace(/^Belohnung:\s*/, "")] : [], punkte: q.punkte, schritte: (q.schritte || []).map((s) => s.text) })); }

/* ───── Läden ───── */
for (const L of Object.values(D.LAEDEN)) schreib(`wiki/laden/${L.id}.html`, V.laden({ id: L.id, name: L.name, ort: ORT(L.id), haendler: L.haendler, text: L.spruch,
  waren: (L.waren || []).filter((w) => G[w.g]).map((w) => ({ ...vw(w.g), preis: w.preis })) }));

/* ───── Levelguides (Auftrag des Nutzers 02.12.): je Skill eine Seite aus realtime/wiki/levelguides.json (Daten von Systeme) ─────
   Fehlt die Datei oder die Vorlage V.levelguide (Oberfläche), entstehen keine Seiten. Erwartetes Format:
   { "stand": "…", "skills": [ { "id": "bergbau", "name": "Bergbau", "text": "…", "tipps": ["…"],
       "abschnitte": [ { "von": 1, "bis": 15, "methode": "Kupfererz abbauen", "g": "erz_kupfer",
                         "ort": { "name": "Mine am Osthof", "x": 6700.5, "y": 6400.5, "region": "osthof" },
                         "bank": { "name": "Bankkiste Osthof", "felder": 40 }, "teleport": "Wegstein: Osthof",
                         "xpDrop": 12000, "xpBank": 9000, "tipps": ["…"] } ] } ] }
   g (optional) verlinkt den Gegenstand; ort.x/y werden zum Kartenlink (wenn die Karte einen Ort-Parameter kennt). */
const LG_DATEI = join(HIER, "levelguides.json"), LG = existsSync(LG_DATEI) && typeof V.levelguide === "function" ? JSON.parse(readFileSync(LG_DATEI, "utf8")) : null;
if (LG) for (const S of LG.skills || []) schreib(`wiki/levelguide/${S.id}.html`, V.levelguide({ ...S, stand: LG.stand,
  abschnitte: (S.abschnitte || []).map((a) => ({ ...a, ding: a.g ? vw(a.g) : undefined, beruf: BERUF_NAME[S.id] || S.name })) }));

/* ───── Übersichten und Start ───── */
const kat = (art, titel, text, eintraege) => schreib(`wiki/${art}/index.html`, V.kategorie({ art, titel, text, eintraege }));
kat("gegenstand", "Gegenstände", "Alle Waffen, Rüstungen, Werkzeuge und Rohstoffe.", Object.entries(G).sort((a, b) => a[1].name.localeCompare(b[1].name, "de")).map(([id, g]) => ({ ...vw(id), zeile: [V.SELTEN[g.seltenheit], g.art].filter(Boolean).join(" · ") })));
kat("beruf", "Berufe", "Rezepte und Level-Tabellen aller Berufe.", D.BERUFE.map((b) => ({ id: b.id, name: b.name, bild: b.symbolKlein || b.symbol, art: "beruf", zeile: b.wofuer })));
kat("gegner", "Gegner & Bosse", "Alle Gegner mit Stufe, Werten und Beute.", Object.entries(D.MONSTER).filter(([, M]) => !M.unsichtbar).sort((a, b) => (a[1].stufe || 0) - (b[1].stufe || 0)).map(([id, M]) => ({ id, name: M.name, bild: gbild(id), art: "gegner", zeile: `Stufe ${M.stufe ?? "–"}` })));
kat("quest", "Quests", "Alle Quests mit Ort, Voraussetzungen, Belohnung und Lösungsweg.", D.QUESTS.filter(sichtbar).map((q) => ({ id: q.id, name: q.titel, art: "quest", zeile: q.ort })));
kat("laden", "Läden", "Alle Händler mit Waren und Preisen.", Object.values(D.LAEDEN).map((L) => ({ id: L.id, name: L.name, art: "laden", zeile: [ORT(L.id), L.haendler].filter(Boolean).join(" · ") })));
if (typeof V.levelguide === "function") kat("levelguide", "Levelguides", "Je Skill: Stufenbereiche, beste Methode, Ort, Bank, Teleport und XP pro Stunde.", ((LG && LG.skills) || []).map((S) => ({ id: S.id, name: "Levelguide " + S.name, art: "levelguide", zeile: S.text || "" })));  /* ohne Daten: leere Übersicht, damit der Menüpunkt nicht ins Leere führt */
schreib("wiki/index.html", V.start({ bereiche: [
  { art: "gegenstand", titel: "Gegenstände", text: "Waffen, Rüstung, Rohstoffe", anzahl: Object.keys(G).length },
  { art: "beruf", titel: "Berufe", text: "Rezepte und Level", anzahl: D.BERUFE.length },
  { art: "gegner", titel: "Gegner & Bosse", text: "Werte und Beute", anzahl: Object.values(D.MONSTER).filter((M) => !M.unsichtbar).length },
  { art: "quest", titel: "Quests", text: "Mit Lösungsweg", anzahl: D.QUESTS.filter(sichtbar).length },
  { art: "laden", titel: "Läden", text: "Waren und Preise", anzahl: Object.keys(D.LAEDEN).length },
  ...(LG ? [{ art: "levelguide", titel: "Levelguides", text: "Schnell leveln je Skill", anzahl: (LG.skills || []).length }] : [])] }));

/* ───── Suche, Stil, Sitemap ───── */
const suche = [
  ...Object.entries(G).map(([id, g]) => ({ n: g.name, a: "Gegenstand", u: V.adresse("gegenstand", id), b: g.bild ? "/" + g.bild : undefined, k: [V.SELTEN[g.seltenheit], g.art].filter(Boolean).join(" · ") })),
  ...D.BERUFE.map((b) => ({ n: b.name, a: "Beruf", u: V.adresse("beruf", b.id) })),
  ...Object.entries(D.MONSTER).filter(([, M]) => !M.unsichtbar).map(([id, M]) => ({ n: M.name, a: "Gegner", u: V.adresse("gegner", id), b: gbild(id) ? "/" + gbild(id) : undefined, k: `Stufe ${M.stufe ?? "–"}` })),
  ...D.QUESTS.filter(sichtbar).map((q) => ({ n: q.titel, a: "Quest", u: V.adresse("quest", q.id), k: q.ort })),
  ...Object.values(D.LAEDEN).map((L) => ({ n: L.name, a: "Laden", u: V.adresse("laden", L.id), k: ORT(L.id) })),
  ...(LG ? (LG.skills || []).map((S) => ({ n: "Levelguide " + S.name, a: "Levelguide", u: V.adresse("levelguide", S.id) })) : [])];
writeFileSync(join(ZIEL, "suche.json"), JSON.stringify(suche));
copyFileSync(join(HIER, "wiki.css"), join(ZIEL, "wiki.css")); copyFileSync(join(HIER, "suche.js"), join(ZIEL, "suche.js"));
const url = (p) => "https://riftmere.de/" + p.replace(/index\.html$/, "");
writeFileSync(join(ZIEL, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Riftmere-Wiki (#225), erzeugt von realtime/wiki/bauen.mjs -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + seiten.sort().map((p) => `  <url><loc>${url(p)}</loc></url>`).join("\n") + "\n</urlset>\n");
console.log(`Wiki: ${seiten.length} Seiten nach ${ZIEL} (Suche: ${suche.length} Einträge)`);
