// Baut den Client (nach ../echtzeit, wird von GitHub Pages ausgeliefert) und den Server (nach server/dist).
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url"; /* Windows: .pathname ergäbe „/D:/…“ (App & Desktop 02.12.) */
const v = Date.now().toString(36), aus = fileURLToPath(new URL("../echtzeit/", import.meta.url));
/* Namen der Gegenstände aus den Datenblättern der Figuren-Fabrik (fabrik/assets/…/datenblatt.json): eine Quelle für die Anzeigenamen.
   Fehlt der Ordner (z. B. auf einem Server ohne Fabrik), bleibt die zuletzt erzeugte Datei shared/gegenstand_namen.ts. */
{ const { readdirSync, existsSync, statSync } = await import("node:fs"), wurzel = fileURLToPath(new URL("../fabrik/assets/", import.meta.url)), namen = {};
  const suche = (d) => { for (const n of readdirSync(d)) { const f = d + "/" + n; if (statSync(f).isDirectory()) suche(f); else if (n === "datenblatt.json") { try { const j = JSON.parse(readFileSync(f, "utf8")); if (j.gegenstand && j.name) namen[j.gegenstand] = j.name; } catch { /* kaputtes Datenblatt: überspringen */ } } } };
  if (existsSync(wurzel)) { suche(wurzel.replace(/\/$/, "")); const sortiert = Object.fromEntries(Object.entries(namen).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync("shared/gegenstand_namen.ts", "/* Erzeugt von build.mjs aus fabrik/assets/…/datenblatt.json – nicht von Hand ändern. Anzeigenamen je Gegenstand-ID. */\nexport const NAMEN_AUS_DATENBLAETTERN: Record<string, string> = " + JSON.stringify(sortiert, null, 1) + ";\n"); } }
mkdirSync(aus, { recursive: true });
await build({ entryPoints: ["client/src/main.ts"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: aus + "spiel.js", legalComments: "none", define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || ""), "process.env.NODE_ENV": '"production"' } });
writeFileSync(aus + "server-ziel.js", readFileSync("client/server-ziel.js", "utf8")); /* Ziel des Spielservers, eine Stelle für den Serverwechsel */
writeFileSync(aus + "index.html", readFileSync("client/index.html", "utf8").replaceAll("__V__", v));
/* Login-Fenster und Landing-Page (seit 24.11.2026) mit gemeinsamer Gestaltung und den Neuigkeiten */
writeFileSync(aus + "anmelden.html", readFileSync("client/anmelden.html", "utf8").replaceAll("__V__", v));
writeFileSync(aus + "willkommen.html", readFileSync("client/willkommen.html", "utf8").replaceAll("__V__", v));
writeFileSync(aus + "datenschutz.html", readFileSync("client/datenschutz.html", "utf8").replaceAll("__V__", v)); /* Datenschutzerklärung Riftmere */
writeFileSync(aus + "impressum.html", readFileSync("client/impressum.html", "utf8").replaceAll("__V__", v)); /* Impressum Riftmere */
writeFileSync(aus + "nutzungsbedingungen.html", readFileSync("client/nutzungsbedingungen.html", "utf8").replaceAll("__V__", v)); /* Nutzungsbedingungen Riftmere (Freigabe des Nutzers 16.12.) */
writeFileSync(aus + "kontakt.html", readFileSync("client/kontakt.html", "utf8").replaceAll("__V__", v)); /* Kontaktformular (Migration 062) */
writeFileSync(aus + "download.html", readFileSync("client/download.html", "utf8").replaceAll("__V__", v)); /* Desktop-App laden (Mac/Windows, Links auf das neueste GitHub-Release) */
writeFileSync(aus + "bestenliste.html", readFileSync("client/bestenliste.html", "utf8").replaceAll("__V__", v)); /* Bestenliste (öffentlich, von der Startseite verlinkt) */
writeFileSync(aus + "wache-9gv41g35qkwx.html", readFileSync("client/wache-9gv41g35qkwx.html", "utf8").replaceAll("__V__", v)); /* Admin-Seite (nicht verlinkt) */
writeFileSync(aus + "start.css", readFileSync("client/start.css", "utf8"));
writeFileSync(aus + "start-passen.js", readFileSync("client/start-passen.js", "utf8"));
writeFileSync(aus + "mythara.webmanifest", readFileSync("client/mythara.webmanifest", "utf8")); /* Web-App vom Home-Bildschirm: Querformat, Vollbild */
/* Querformat schon ab dem Login (client/src/quer.ts): hochkant „Bitte dreh dein Gerät“, auf Android Vollbild + Querformat-Sperre beim ersten Tippen */
await build({ stdin: { contents: 'import { querformat } from "./client/src/quer"; querformat();', resolveDir: ".", loader: "ts" }, bundle: true, define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || "") }, minify: true, format: "iife", target: "es2020", outfile: aus + "quer.js", legalComments: "none" });
/* Sprachwahl auf dem Startbildschirm (client/src/seitensprache.ts): Deutsch | English vor dem Betreten der Welt */
await build({ entryPoints: ["client/src/seitensprache.ts"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: aus + "seitensprache.js", legalComments: "none" });
writeFileSync(aus + "neuigkeiten.json", readFileSync("client/neuigkeiten.json", "utf8"));
/* Heldeneditor: nach der Registrierung und beim ersten Spielstart ohne Helden */
await build({ entryPoints: ["client/src/heldeneditor.ts"], bundle: true, define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || "") }, minify: true, format: "iife", target: "es2020", outfile: aus + "held.js", legalComments: "none" });
writeFileSync(aus + "held.html", readFileSync("client/held.html", "utf8").replaceAll("__V__", v));
/* Echtzeit-3D-Figuren (Versuch, ?figur3d=1): three.js in eigener Datei, wird nur bei Bedarf geladen */
await build({ entryPoints: ["client/src/echt3d/darsteller.ts"], bundle: true, define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || "") }, minify: true, format: "iife", target: "es2020", outfile: aus + "figur3d.js", legalComments: "none" });
/* Modulare 3D-Figuren (getrennt vom Spiel): isolierte Testszene und die Vorschau der Figuren-Pipeline */
await build({ entryPoints: ["client/src/figurentest.ts"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: aus + "figurentest.js", legalComments: "none", define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || ""), "process.env.NODE_ENV": '"production"' } });
writeFileSync(aus + "figurentest.html", readFileSync("client/figurentest.html", "utf8").replace("__V__", v));
/* 3D-Prototyp der Welt (eigene Seite, nicht Teil des Spiels) */
await build({ entryPoints: ["client/src/welt3d/main.ts"], bundle: true, define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || "") }, minify: true, format: "iife", target: "es2020", outfile: aus + "welt3d.js", legalComments: "none" });
await build({ entryPoints: ["client/src/welt3d/spiel.ts"], bundle: true, define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || "") }, minify: true, format: "iife", target: "es2020", outfile: aus + "welt3d-spiel.js", legalComments: "none" });
writeFileSync(aus + "welt3d.html", readFileSync("client/welt3d.html", "utf8").replace("__V__", v));
writeFileSync(aus + "figurenvorschau.html", readFileSync("character-pipeline/preview/index.html", "utf8").replace(/<head>/i, '<head>\n<meta name="robots" content="noindex, nofollow">')); /* #218: interne Vorschau nicht in die Suche */
/* Animations-Testseite (nicht verlinkt): alle 3D-Figuren mit Bewegungen, Teilen, ausgelagerten Teilen und deren Seltenheitsstufen */
{ const ORD = fileURLToPath(new URL("../img/figuren-echt3d/", import.meta.url)), STUFEN = ["training", "gewoehnlich", "selten", "episch", "legendaer", "mythisch"], figuren = [];
  for (const f of readdirSync(ORD).filter((d) => d.endsWith(".json")).sort()) { const id = f.slice(0, -5); if (!existsSync(ORD + id + ".glb")) continue;
    const d = JSON.parse(readFileSync(ORD + f, "utf8")), teile = d.teile || {}, stufen = {}, dateien = existsSync(ORD + id + ".teile") ? readdirSync(ORD + id + ".teile") : [];
    for (const t of Object.keys(teile)) { const s = STUFEN.filter((st) => dateien.includes(`${t}.${st}.glb`)); if (s.length) stufen[t] = s; }
    const haut = existsSync(ORD + "haut") ? readdirSync(ORD + "haut").filter((h) => h.startsWith(id + ".")).map((h) => h.slice(id.length + 1, -5)) : [];
    figuren.push({ id, teile, aktionen: d.aktionen || {}, stufen, haut }); }
  writeFileSync(aus + "animationen-liste.json", JSON.stringify({ figuren }));
  writeFileSync(aus + "animationen.html", readFileSync("client/animationen.html", "utf8").replace(/__V__/g, v)); }
/* Erst-Download (Auftrag 01.12.): Service Worker und die kleine Steuerung für willkommen.html und index.html */
await build({ entryPoints: ["client/src/welt3d/meshopt-worker.ts"], bundle: true, define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || "") }, minify: true, format: "iife", target: "es2020", outfile: aus + "meshopt-worker.js", legalComments: "none" }); /* Ladezeit 01.12.: Modelle im Web Worker entpacken (welt3d/gltf.ts) */
await build({ entryPoints: ["client/src/sw.ts"], bundle: true, define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || "") }, minify: true, format: "iife", target: "es2020", outfile: aus + "sw.js", legalComments: "none" });
await build({ entryPoints: ["client/src/download.ts"], bundle: true, define: { "__DATEN_BASIS__": JSON.stringify(process.env.DATEN_BASIS || "") }, minify: true, format: "iife", target: "es2020", outfile: aus + "download.js", legalComments: "none" });
await build({ entryPoints: ["server/src/index.ts"], bundle: true, platform: "node", format: "cjs", target: "node20", outfile: "server/dist/server.js", external: ["bufferutil", "utf-8-validate"] });
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/config"; export * from "./shared/karte"; export * from "./shared/karten"; export * from "./shared/kampfwerte"; export { GEGENSTAENDE, startAusruestung } from "./shared/gegenstaende"; export * as QB from "./shared/questbau"; export { QUEST3 } from "./shared/quest03"; export { QUEST2 } from "./shared/quest02"; export { QUEST1 } from "./shared/quest01"; export { QUEST_A1 } from "./shared/quest_a1"; export { QUEST_A2 } from "./shared/quest_a2"; export { QUEST_A3 } from "./shared/quest_a3"; export { QUEST_B1 } from "./shared/quest_b1"; export { WEGSTEIN_ZIELE, wegZiel } from "./shared/wegstein"; export { SEELENLICHTER, LICHTER, LADUNG_MAX } from "./shared/splitterbinden"; export { wegzielFrei } from "./shared/quests"; export { LAEDEN, ladenOffen } from "./shared/laeden"; export { GEGENSTAENDE as GEG, VERBRAUCH } from "./shared/gegenstaende"; export { QUESTS } from "./shared/quests"; export { REZEPTE, WERKSTAETTEN, brennChance } from "./shared/handwerk"; export { FISCHE, FANGGRUENDE, FANGSTELLEN, WURMSTELLEN } from "./shared/fischen"; export { WIRKUNGEN, wirkungDazu, skillPlus, wirkungenPruefen } from "./shared/wirkungen"; export { BERUFE } from "./shared/berufe"; export * from "./shared/zdelta"; export * from "./shared/spielerdelta"; export * from "./shared/spezial"; export { BOSSE } from "./shared/bosse"; export { ETAPPE1_GEGNER } from "./shared/etappe1_gegner"; export { teilAn, etappeAn } from "./shared/etappen"; export { angriffFuer } from "./shared/gegenstaende"; export { TICK, DT } from "./shared/config";', resolveDir: ".", loader: "ts" }, bundle: true, platform: "node", format: "esm", target: "node20", outfile: "test/sim.gebaut.mjs" });
console.log("gebaut: echtzeit/ (Client), server/dist/server.js (Server)");
/* Versionsliste für den Erst-Download (zuletzt, wenn alles unter echtzeit/ steht): echtzeit/download-liste.json und download-stand.json */
{ const { listeSchreiben } = await import("./werkzeug/download-liste.mjs"); const k = listeSchreiben(); console.log(`download-liste: ${k.dateien} Dateien, Handy ${Math.round(k.handy / 1e6)} MB, Rechner ${Math.round(k.rechner / 1e6)} MB`); }
