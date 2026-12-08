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
  `export { GEGENSTAENDE, werteVon } from "./shared/gegenstaende";`, `export { WELTKAMPF } from "./shared/weltzonen";`, `export { K as KONFIG } from "./shared/config";`, `export * as CFG from "./shared/config";`, ...(existsSync(join(REAL, "shared/etappe1.ts")) ? [`export { ETAPPE1_AN } from "./shared/etappe1";`] : []), `export { gegnerWerte } from "./shared/kampfwerte";`, `export { REZEPTE } from "./shared/handwerk";`, `export { MONSTER } from "./shared/config";`,
  `export { QUESTS } from "./shared/quests";`, `export { BAEUME } from "./shared/holz";`, `export { ADERN } from "./shared/bergbau";`, `export { FISCHE } from "./shared/fischen";`, `export { INSTANZEN, BOSSE } from "./shared/bosse";`, `export { BOSS_BEUTE_ANTEIL } from "./shared/boss";`, `export { BERUFE } from "./shared/berufe";`, `export { LAEDEN } from "./shared/laeden";`].join("\n"),
  resolveDir: REAL, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node", logLevel: "error" })).outputFiles[0].text;
const mod = { exports: {} }; new Function("module", "exports", "require", code)(mod, mod.exports, require); const D = mod.exports;
const V = await import("./vorlagen.mjs");
const BASIS = process.argv[2] || WURZEL, ZIEL = join(BASIS, "wiki"), G = D.GEGENSTAENDE;
/* Etappe 1 (Ansage des Nutzers 07.12.): vor dem Live-Termin keine Spur im Wiki – Schmuck (Hals/Ring) kommt erst mit Etappe 1; die Quest „Für die Wacht“ blendet quests.ts schon selbst aus (JAGD_JETZT).
   WIKI_ETAPPE1=an zeigt sie trotzdem (Vorschau), sonst gilt ETAPPE1_AN. */
const ETAPPE1_WIKI = process.env.WIKI_ETAPPE1 === "an" || (process.env.WIKI_ETAPPE1 !== "aus" && Boolean(D.ETAPPE1_AN));
if (!ETAPPE1_WIKI) for (const [id, g] of Object.entries(G)) if (g && (g.platz === "hals" || g.platz === "ring" || id === "pet_splitterfuchs")) delete G[id]; /* Gründer-Pet (Splitterfuchs) ebenfalls Etappe 1 */
/* Nischenwaffen und die zwei neuen Bosse (Nutzer 07.12.) ebenfalls erst mit Etappe 1: keine Spur im Wiki, solange sie nicht live sind */
if (!ETAPPE1_WIKI) { for (const id of ["mondsichel", "wuestenwind", "arkanum", "eisenwacht_schildbogen"]) delete G[id]; for (const id of ["sandfuerst", "turmmeister"]) if (D.MONSTER[id]) D.MONSTER[id].unsichtbar = true; }
rmSync(ZIEL, { recursive: true, force: true }); for (const a of ["gegenstand", "beruf", "gegner", "quest", "laden", "levelguide", "ausruestung", "ort"]) mkdirSync(join(ZIEL, a), { recursive: true });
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
const ORT = (id) => { const t = id.split("_"), p = t[0] === "kraemer" ? t[1] : t[0]; /* Krämer der Hauptstädte: kraemer_<stadt> */
  return { troedler: "", zunft: "", haferstedt: "Haferstedt", netzbucht: "Netzbucht", sandquell: "Sandquell", graufurt: "Graufurt", steinhag: "Steinhag", rotlehm: "Rotlehm", fahleweiten: "Fahle Weiten",
    dornhag: "Dornhag", tafelrast: "Tafelrast", kielmund: "Kielmund", grauwacht: "Grauwacht", brunnenkreis: "Brunnenkreis", hochland: "Hochlande", weidenhain: "Weidenhain", kornspeicher: "Weidenhain", waldmark: "Waldmark",
    rabenmoor: "Rabenmoor", heidrast: "Heidrast", pechtann: "Pechtann", glutbrunn: "Glutbrunn", moewenbucht: "Möwenbucht", rotbucht: "Rotbucht", tonbrenn: "Tonbrenn", schneerast: "Schneerast",
    waffen: "Waldmark", ruestung: "Waldmark", handwerker: "Waldmark", baeckerei: "Waldmark", traenke: "Waldmark", imme: "Waldmark", obstwiesen: "Waldmark" }[p] ?? ""; };
const sichtbar = (q) => !q.einsteiger;

/* Wer was verkauft, welche Gegner was werfen, welche Quests was belohnen – einmal sammeln, dann je Gegenstand nachschlagen */
const imLaden = {}; for (const L of Object.values(D.LAEDEN)) for (const w of L.waren || []) (imLaden[w.g] ??= []).push({ name: L.name, ort: ORT(L.id), preis: w.preis, id: L.id });
/* Beute in höchstens drei Würfen gilt in allen Welten (Freigabe des Nutzers 08.12.; config.ts: dropsDrei = dreiWuerfe(drops)) – das Wiki zeigt dieselben Tabellen.
   Etappe-1-Stücke („nur: etappe1“, fallen nur, wo Etappe 1 an ist – server/inventar.ts) bleiben bis dahin draußen: ihr Anteil zählt als „Nichts“. */
const beuteVon = (M) => (M.dropsDrei || M.drops || []).map((R) => ETAPPE1_WIKI ? R : (R.nur === "etappe1" ? null : { ...R, wurf: R.wurf.filter((w) => w.nur !== "etappe1" && (w.g[0] === "@" || G[w.g])) })).filter((R) => R && R.wurf.length);
const vonGegner = {}; for (const [mid, M] of Object.entries(D.MONSTER)) if (!M.unsichtbar) for (const d of beuteVon(M)) for (const w of d.wurf) if (G[w.g])
  (vonGegner[w.g] ??= []).push({ gegner: { id: mid, name: M.name, bild: gbild(mid), art: "gegner" }, chance: w.chance, anzahl: w.anzahl, nur: d.stark ? "nur in der starken Fassung" : d.nur ? "nur während einer Quest" : "" });

/* ───── Orte (Wunsch des Nutzers 02.12.): realtime/wiki/orte.json von Systeme (werkzeug/wiki-reisewege.mjs) – Wege, Bank, Läden; fehlt die Datei, keine Ortsseiten ───── */
const ORTE_DATEI = join(HIER, "orte.json"), ORTE = existsSync(ORTE_DATEI) && typeof V.ort === "function" ? JSON.parse(readFileSync(ORTE_DATEI, "utf8")).orte || [] : [];
/* Gebiete (Wunsch des Nutzers 06.12.): jede Region mit Namen bekommt eine Ortsseite (Städte aus orte.json behalten ihre), Kartenausschnitt aus img/wiki/orte/<slug>.webp
   (realtime/werkzeug/wiki_karten.py – slug muss dort gleich sein) */
const slug = (n) => String(n).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/^(die|der|das|den)\s+/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const RDIR = join(REAL, "welt/regionen"), REGION = {};
for (const r of (await import("node:fs")).readdirSync(RDIR)) { try { const j = JSON.parse(readFileSync(join(RDIR, r, "region.json"), "utf8")); if (j.name && r !== "beispiel") REGION[r] = j; } catch { /* keine Region */ } }
const GEBIETE = {}; for (const [r, j] of Object.entries(REGION)) (GEBIETE[j.name] ??= []).push(r);
const kartenBild = (name) => (existsSync(join(WURZEL, `img/wiki/orte/${slug(name)}.webp`)) ? `img/wiki/orte/${slug(name)}.webp` : undefined);
const ortNorm = (t) => String(t || "").toLowerCase().split(/[,(–·]/)[0].trim().replace(/^(die|der|das|den)\s+/, "");
const stadtVon = (name) => ORTE.find((o) => ortNorm(o.name) === ortNorm(name));
const GEBIET_SEITEN = Object.keys(GEBIETE).filter((n) => !stadtVon(n)).map((name) => ({ id: slug(name), name, regionen: GEBIETE[name] }));
if (typeof V.orteSetzen === "function") V.orteSetzen({ ...Object.fromEntries(GEBIET_SEITEN.map((g) => [g.name, g.id])), ...Object.fromEntries(ORTE.map((o) => [o.name, o.id])) });
const gebietVonRegion = (r) => (REGION[r] ? REGION[r].name : "");
/* Rohstoffe je Gebiet und je Gegenstand: Bäume (holz_standorte.json), Erzadern (bergbau_standorte.json), Fanggründe (fanggruende.json) */
const lies = (f) => { try { return JSON.parse(readFileSync(join(REAL, "shared", f), "utf8")); } catch { return {}; } };
const ROH = []; /* { g: Gegenstand, gebiet } */
for (const L of lies("holz_standorte.json").lichtungen || []) for (const b of L.baeume || []) if (D.BAEUME[b.art]) ROH.push({ g: D.BAEUME[b.art].ertrag, gebiet: gebietVonRegion(b.region) });
for (const S of lies("bergbau_standorte.json").senken || []) for (const a of S.adern || []) if (D.ADERN[a.art]) ROH.push({ g: D.ADERN[a.art].ertrag, gebiet: gebietVonRegion(a.region) });
for (const F of lies("fanggruende.json").gruende || []) if (D.FISCHE[F.art]) ROH.push({ g: D.FISCHE[F.art].ertrag, gebiet: gebietVonRegion(F.region) });
const fundorteVon = (g) => [...new Set(ROH.filter((x) => x.g === g && x.gebiet).map((x) => x.gebiet))].sort((a, b) => a.localeCompare(b, "de"));
const rohstoffeIn = (gebiete) => [...new Set(ROH.filter((x) => gebiete.includes(x.gebiet)).map((x) => x.g))].filter((g) => G[g]).map((g) => vw(g));
const regionName = (r) => { const f = join(REAL, "welt/regionen", r || "", "region.json"); try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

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
      drops: vonGegner[id] || [], fundorte: fundorteVon(id) },
    verwendung: D.REZEPTE.filter((r) => !r.quest && r.zutaten.some((z) => z.g.includes(id))).map((r) => ({ ergebnis: erg(r), station: STATION[r.station] || r.station, level: r.level, beruf: rezeptBeruf(r) })) })); }

/* ───── Berufe ───── */
for (const B of D.BERUFE) { const rs = D.REZEPTE.filter((r) => !r.quest && (r.beruf === B.id || (B.stationen || []).includes(r.station) || (r.station === "hand" && B.id === "handwerk"))).sort((a, b) => a.level - b.level);
  const QUELLE = { holzfaellerei: D.BAEUME, bergbau: D.ADERN, fischen: D.FISCHE }[B.id];
  const fundorte = QUELLE ? Object.values(QUELLE).filter((q) => G[q.ertrag]).sort((a, b) => a.level - b.level).map((q) => ({ level: q.level, ding: { ...vw(q.ertrag), name: q.name }, orte: fundorteVon(q.ertrag) })) : [];
  schreib(`wiki/beruf/${B.id}.html`, V.beruf({ id: B.id, name: B.name, symbol: B.symbolKlein || B.symbol, text: B.wofuer, fundorte,
    rezepte: rs.map((r) => ({ level: r.level, ergebnis: erg(r), zutaten: r.zutaten.map((z) => ({ ...vw(z.g[0]), n: z.n })), werkzeug: r.werkzeug ? vw(r.werkzeug) : undefined, station: STATION[r.station] || r.station, xp: r.xp, ticks: r.ticks })) })); }

/* ───── Gegner und Bosse ───── */
for (const [id, M] of Object.entries(D.MONSTER)) { if (M.unsichtbar) continue;
  /* Kampfwerte (Wunsch des Nutzers 02.12.): Stufen und Boni aus v2, Verteidigung je Angriffsart, Schwäche, Verhalten, Wiederkehr, Fundorte (WELTKAMPF) */
  const ART = { nah: "Nahkampf", fern: "Fernkampf", magie: "Magie" }, v = M.v2 || {}, ab = v.abwehr || M.abwehr || null;
  const werte = [["Leben", String(M.lp)]]; if (M.angriff) werte.push(["Angriffsstil", ART[M.angriff.art] || M.angriff.art], ["Angriff", M.angriff.name], ["Max Hit", String(M.v2 && M.angriff ? D.gegnerWerte(M.v2, M.angriff.art).maxHit : M.angriff.schaden[1])], ["Angriffstempo", v.ticks ? `${v.ticks} Ticks (${String(v.ticks * 0.5).replace(".", ",")} s)` : M.angriff.takt + " s"], ["Reichweite", `${String(M.angriff.reich).replace(".", ",")} Felder`]);
  const stufen = M.v2 ? [["Geschick", v.geschick], ["Stärke", v.staerke], ["Verteidigung", v.defense], ["Fernkampf", v.fernkampf], ["Magie", v.magie]].filter(([, x]) => x != null) : [];
  const boni = M.v2 ? [["Angriffsbonus", v.angriffBonus], ["Stärkebonus", v.staerkeBonus]].filter(([, x]) => x) : [];
  const sortiert = ab ? Object.entries(ab).sort((a, b) => a[1] - b[1]) : [], schwach = sortiert.length === 3 && sortiert[1][1] - sortiert[0][1] >= 15 ? sortiert[0][0] : null;
  /* Fundorte: Kampfgebiete (WELTKAMPF) und Instanzen der Bosse (bosse.ts INSTANZEN – Name des Gebiets der Instanz) */
  const orte = [...new Set([...(D.WELTKAMPF || []).filter((z) => (z.lager || []).some((l) => l.art === id)).map((z) => z.name),
    ...(D.INSTANZEN || []).filter((I) => (I.gegner || []).some((x) => x.art === id)).map((I) => gebietVonRegion(I.id) || I.name)])].map((name) => ({ name }));
  /* Aggro wie in OSRS (Systeme, config.ts aggroBisStufe: 0 = nie, Infinity = immer); fehlt die Funktion noch, die alte Angabe */
  const bis = typeof D.CFG.aggroBisStufe === "function" ? D.CFG.aggroBisStufe(id) : null;
  const qN = M.aggressivNach && D.QUESTS.find((q) => JSON.stringify(q).includes(`"${M.aggressivNach.schalter}"`));
  const aggro = M.aggressivNach ? `Greift nicht von selbst an – nach der Quest${qN ? ` „${qN.titel}“` : ""} aber jeden in der Nähe.` : bis === null ? (M.aggressiv === false ? "Greift nicht von selbst an." : "Greift von selbst an.")
    : bis === Infinity ? "Greift immer an." : bis <= 0 ? "Greift nicht von selbst an." : `Greift von selbst an – bis Kampfstufe ${bis}.`;
  const verhalten = [aggro, `Erscheint nach ${M.wiederkehr || D.KONFIG.WELT_WIEDERKEHR} s wieder.`];
  /* Beute wie im Spiel (shared/sim.ts): jeder Wurf (M.drops[i]) wird bei jedem Sieg einmal gewürfelt, höchstens ein Eintrag fällt; Rest = nichts */
  const istBoss = Boolean(M.boss || (D.BOSSE && D.BOSSE[id]));
  const ORD = ["Primäre Tabelle", "Sekundäre Tabelle", "Tertiäre Tabelle", "Quartäre Tabelle"]; let nr = 0;
  const tabellen = beuteVon(M).map((d, ti) => { const summe = d.wurf.reduce((s, w) => s + w.chance, 0), immer = d.wurf.length === 1 && d.wurf[0].chance >= 100, jeder = Boolean(d.alle) && !immer; /* alle: jeder Eintrag wird für sich gewürfelt (dreiWuerfe: Primär = „Immer“) */
    const titel = immer || jeder ? "Immer" : (ORD[nr++] || `Tabelle ${nr}`);
    const wuerfel = [immer ? "Fällt bei jedem Sieg." : jeder ? "Jeder Eintrag wird bei jedem Sieg für sich gewürfelt – auch mehrere können fallen." : `Wird bei jedem Sieg einmal gewürfelt – höchstens ein Eintrag fällt (zusammen ${V.bruch(Math.min(100, summe))}).`, d.stark ? "Nur in der starken Fassung." : "", d.nur ? "Nur während einer Quest." : "", istBoss && ti === 0 ? `Beim Boss würfelt jeder für sich, der mindestens ${Math.round((D.BOSS_BEUTE_ANTEIL || 0.1) * 100)} % seines Lebens abgezogen hat.` : ""].filter(Boolean).join(" ");
    return { titel, wuerfel, eintraege: [...d.wurf].sort((a, b) => b.chance - a.chance).map((w) => ({ ding: vw(w.g), chance: w.chance, anzahl: w.anzahl })), nichts: jeder ? 0 : Math.max(0, 100 - summe) }; });
  const drops = tabellen.flatMap((T) => T.eintraege);
  schreib(`wiki/gegner/${id}.html`, V.gegner({ id, name: M.name, bild: gbild(id), stufe: M.stufe, boss: Boolean(M.boss || /boss/i.test(M.familie || "")), text: M.info, werte, stufen, boni, abwehr: ab, schwaeche: schwach, verhalten, orte, drops, tabellen })); }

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
/* Ortsseiten: Läden (über den Ortsnamen ihres Ladens), Quests (QuestDef.ort), Gegner der Region (WELTKAMPF), Wege (Teleports aus Etappe 1 erst mit ETAPPE1_AN) */
const ortGleich = (a, b) => { const n = (t) => String(t || "").toLowerCase().split(/[,(–·]/)[0].trim().replace(/^(die|der|das|den)\s+/, ""); return n(a) && n(a) === n(b); };
/* jeder Laden gehört zum nächsten Ort (höchstens 150 Felder, wie in werkzeug/wiki-reisewege.mjs) */
const naechsterOrt = (L) => { let b = null, bd = 150 * 150; for (const o of ORTE) { const d = (o.x - L.x) ** 2 + (o.y - L.y) ** 2; if (d < bd) { bd = d; b = o; } } return b; };
for (const o of ORTE) { const R = regionName(o.region);
  const laeden = Object.values(D.LAEDEN).filter((L) => !L.nurReden && L.x != null && naechsterOrt(L) === o).map((L) => ({ id: L.id, name: L.name, art: "laden", zeile: L.haendler || "" }));
  const quests = D.QUESTS.filter(sichtbar).filter((q) => ortGleich(q.ort, o.name)).map((q) => ({ id: q.id, name: q.titel, art: "quest" }));
  const gTypen = [...new Set((D.WELTKAMPF || []).filter((z) => z.region === o.region).flatMap((z) => (z.lager || []).map((l) => l.art)))].filter((t) => D.MONSTER[t] && !D.MONSTER[t].unsichtbar);
  const gegner = gTypen.map((t) => ({ id: t, name: D.MONSTER[t].name, bild: gbild(t), art: "gegner", stufe: D.MONSTER[t].stufe || 0, zeile: `Stufe ${D.MONSTER[t].stufe ?? "–"}` })).sort((a, b) => a.stufe - b.stufe);
  const wege = [...(o.teleports || []).filter((t) => !t.etappe1 || D.ETAPPE1_AN).map((t) => ({ art: "teleport", ...t })), ...(o.fusswege || []).map((f) => ({ art: "fuss", name: `Zu Fuß ab ${String(f.name).replace(/^(Die|Der|Das)\s+/, "")}`, felder: f.felder, sekunden: f.sekunden, sekundenSprint: f.sekundenSprint }))];
  const gName = R ? R.name : o.name, rohstoffe = rohstoffeIn([gName]);
  schreib(`wiki/ort/${o.id}.html`, V.ort({ ...o, bild: kartenBild(o.name) || kartenBild(gName), regionName: R && R.name !== o.name ? R.name : "", untertitel: R && R.name === o.name ? R.untertitel : "", laeden, quests, gegner, wege, rohstoffe })); }
/* Gebietsseiten: alle übrigen Regionsnamen (Wildnis, Höhlen, Instanzen) – Gegner aus WELTKAMPF (Region oder Gebietsname), Rohstoffe, Kartenausschnitt */
for (const g of GEBIET_SEITEN) { const R0 = REGION[g.regionen[0]] || {};
  const gTypen = [...new Set((D.WELTKAMPF || []).filter((z) => g.regionen.includes(z.region) || ortGleich(z.name, g.name)).flatMap((z) => (z.lager || []).map((l) => l.art)))].filter((t) => D.MONSTER[t] && !D.MONSTER[t].unsichtbar);
  const gegner = gTypen.map((t) => ({ id: t, name: D.MONSTER[t].name, bild: gbild(t), art: "gegner", stufe: D.MONSTER[t].stufe || 0, zeile: `Stufe ${D.MONSTER[t].stufe ?? "–"}` })).sort((a, b) => a.stufe - b.stufe);
  const quests = D.QUESTS.filter(sichtbar).filter((q) => ortGleich(q.ort, g.name)).map((q) => ({ id: q.id, name: q.titel, art: "quest" }));
  const teile = ORTE.filter((o) => g.regionen.includes(o.region)).map((o) => o.name);
  schreib(`wiki/ort/${g.id}.html`, V.ort({ id: g.id, name: g.name, art: "Gebiet", bild: kartenBild(g.name), untertitel: R0.untertitel || "", bank: false, laeden: [], quests, gegner, wege: [], rohstoffe: rohstoffeIn([g.name]), teile })); }
if (ORTE.length || GEBIET_SEITEN.length) kat("ort", "Orte", "Städte, Dörfer und Gebiete mit Karte, Läden, Bank, Quests, Gegnern und dem schnellsten Weg dorthin.", [...ORTE.map((o) => ({ id: o.id, name: o.name, art: "ort", bild: kartenBild(o.name), zeile: [o.art, o.bank ? "Bank" : "", o.laeden ? `${o.laeden} Läden` : ""].filter(Boolean).join(" · ") })),
  ...GEBIET_SEITEN.map((g) => ({ id: g.id, name: g.name, art: "ort", bild: kartenBild(g.name), zeile: ["Gebiet", (REGION[g.regionen[0]] || {}).untertitel].filter(Boolean).join(" · ") }))].sort((a, b) => a.name.localeCompare(b.name, "de")));

/* Ausrüstung vergleichen (Wunsch des Nutzers 02.12.): alle anlegbaren Gegenstände mit ihren Werten, nach Platz filter- und nach Wert sortierbar */
const AUSR = Object.entries(G).filter(([, g]) => g.platz && (g.waffe || g.abwehr || g.bonus)).map(([id, g]) => { const W = g.waffe || {}, B = g.bonus || {}, A = g.abwehr || {};
  const angriff = W.art === "fern" ? W.fernAngriff : W.art === "magie" ? W.genau : W.art === "nah" ? W.geschick : (B.geschick || B.fernAngriff || B.genau || 0);
  const staerke = W.art === "fern" ? W.fernStaerke : W.art === "magie" ? W.magieStaerke : W.art === "nah" ? W.staerke : (B.staerke || B.fernStaerke || 0);
  return { ...vw(id), platz: g.platz, stil: W.art || "", angriff: angriff || 0, staerke: staerke || 0, nah: A.nah || 0, fern: A.fern || 0, magie: A.magie || 0, tempo: W.ticks || 0,
    braucht: g.anforderung ? { name: BERUF_NAME[g.anforderung.skill] || KAMPFSKILL[g.anforderung.skill] || g.anforderung.skill, level: g.anforderung.level } : null }; });
if (typeof V.ausruestung === "function") schreib("wiki/ausruestung/index.html", V.ausruestung({ eintraege: AUSR }));
schreib("wiki/index.html", V.start({ bereiche: [
  { art: "gegenstand", titel: "Gegenstände", text: "Waffen, Rüstung, Rohstoffe", anzahl: Object.keys(G).length },
  { art: "beruf", titel: "Berufe", text: "Rezepte und Level", anzahl: D.BERUFE.length },
  { art: "gegner", titel: "Gegner & Bosse", text: "Werte und Beute", anzahl: Object.values(D.MONSTER).filter((M) => !M.unsichtbar).length },
  { art: "quest", titel: "Quests", text: "Mit Lösungsweg", anzahl: D.QUESTS.filter(sichtbar).length },
  { art: "laden", titel: "Läden", text: "Waren und Preise", anzahl: Object.keys(D.LAEDEN).length },
  ...(ORTE.length || GEBIET_SEITEN.length ? [{ art: "ort", titel: "Orte", text: "Städte und Gebiete mit Karte", anzahl: ORTE.length + GEBIET_SEITEN.length }] : []),
  ...(typeof V.ausruestung === "function" ? [{ art: "ausruestung", titel: "Ausrüstung vergleichen", text: "Alle Werte, sortierbar", anzahl: AUSR.length }] : []),
  ...(LG ? [{ art: "levelguide", titel: "Levelguides", text: "Schnell leveln je Skill", anzahl: (LG.skills || []).length }] : [])] }));

/* ───── Suche, Stil, Sitemap ───── */
const suche = [
  ...Object.entries(G).map(([id, g]) => ({ n: g.name, a: "Gegenstand", u: V.adresse("gegenstand", id), b: g.bild ? "/" + g.bild : undefined, k: [V.SELTEN[g.seltenheit], g.art].filter(Boolean).join(" · ") })),
  ...D.BERUFE.map((b) => ({ n: b.name, a: "Beruf", u: V.adresse("beruf", b.id) })),
  ...Object.entries(D.MONSTER).filter(([, M]) => !M.unsichtbar).map(([id, M]) => ({ n: M.name, a: "Gegner", u: V.adresse("gegner", id), b: gbild(id) ? "/" + gbild(id) : undefined, k: `Stufe ${M.stufe ?? "–"}` })),
  ...D.QUESTS.filter(sichtbar).map((q) => ({ n: q.titel, a: "Quest", u: V.adresse("quest", q.id), k: q.ort })),
  ...Object.values(D.LAEDEN).map((L) => ({ n: L.name, a: "Laden", u: V.adresse("laden", L.id), k: ORT(L.id) })),
  ...ORTE.map((o) => ({ n: o.name, a: "Ort", u: V.adresse("ort", o.id), k: o.art })), ...GEBIET_SEITEN.map((g) => ({ n: g.name, a: "Ort", u: V.adresse("ort", g.id), k: "Gebiet" })),
  ...(LG ? (LG.skills || []).map((S) => ({ n: "Levelguide " + S.name, a: "Levelguide", u: V.adresse("levelguide", S.id) })) : [])];
writeFileSync(join(ZIEL, "suche.json"), JSON.stringify(suche));
copyFileSync(join(HIER, "wiki.css"), join(ZIEL, "wiki.css")); copyFileSync(join(HIER, "suche.js"), join(ZIEL, "suche.js"));
const url = (p) => "https://riftmere.de/" + p.replace(/index\.html$/, "");
writeFileSync(join(ZIEL, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Riftmere-Wiki (#225), erzeugt von realtime/wiki/bauen.mjs -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + seiten.sort().map((p) => `  <url><loc>${url(p)}</loc></url>`).join("\n") + "\n</urlset>\n");
console.log(`Wiki: ${seiten.length} Seiten nach ${ZIEL} (Suche: ${suche.length} Einträge)`);
