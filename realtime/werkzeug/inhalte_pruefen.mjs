// node werkzeug/inhalte_pruefen.mjs /tmp/entwurf.json
// Ein Entwurf enthält vollständige Tabellen unter Repo-Pfaden. Nur der feste
// Einstieg unten wird ausgeführt. Entwurfsdaten gelangen ausschließlich als JSON
// in den Speicher, niemals als Modulpfad oder ausführbarer Quelltext.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { build } from "esbuild";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const tabellen = [
  "angriffsclips", "bossangriffe", "faehigkeiten", "gegenstaende_angebote", "gegenstaende_archetypen",
  "gegenstaende_neu", "gegnerki", "handwerk_balance", "kampfbalance", "produktion_balance", "quest_ablaeufe",
  "quest_inhalte", "quest_stand", "quest_waldland", "quest_zusatz", "sammel_balance", "spezialangriffe", "welt_zusatz",
];
const pfad = name => "realtime/shared/" + name + ".json";
const server = ["spielschalter", "spielschalter.beispiel", "zeitaufgaben"].map(name => "realtime/server/" + name + ".json");
const erlaubt = new Set([...tabellen.map(pfad), ...server]);
const objekt = x => x !== null && typeof x === "object" && !Array.isArray(x);
const text = s => typeof s === "string" && s.trim();
function pruefe(ok, fehler) { if (!ok) throw Error(fehler); }
function lese(datei) {
  return JSON.parse(readFileSync(datei, "utf8"), (k, v) => {
    pruefe(!["__proto__", "constructor", "prototype"].includes(k), "Reservierter Schlüssel " + k);
    pruefe(typeof v !== "number" || Number.isFinite(v), "Ungültige Zahl " + k);
    return v;
  });
}
function gleicheSchluessel(a, b, ort) {
  pruefe(objekt(a), ort + ": Objekt erwartet");
  for (const k of Object.keys(b)) pruefe(Object.hasOwn(a,k), ort + ": fehlend " + k);
  for (const k of Object.keys(a)) pruefe(Object.hasOwn(b,k), ort + ": unbekannt " + k);
}

async function spiel(entwurf) {
  const ersatz = new Map(Object.entries(entwurf).filter(([p]) => !server.includes(p)).map(([p,v]) => [join(repo,p), v]));
  const geladen = new Set();
  const { outputFiles } = await build({
    stdin: { resolveDir: join(repo,"realtime"), contents: `
      export { GEGENSTAENDE } from "./shared/gegenstaende";
      export { LAEDEN } from "./shared/laeden";
      export { MONSTER } from "./shared/config";
      export { BOSSE, INSTANZEN } from "./shared/bosse";
      export { BERUFE } from "./shared/berufe";
      export { REZEPTE } from "./shared/handwerk";
      export { QUESTS } from "./shared/quests";
      export { questAblauf } from "./shared/quest_ablauf";
      export { ANGRIFFSCLIPS } from "./shared/angriffsclips";
      export { FAEHIGKEITEN } from "./shared/faehigkeiten";
      export { KAMPFBALANCE } from "./shared/kampfbalance";
      export { SPEZIAL } from "./shared/spezial";
      export { aufgabenPruefen } from "./server/src/zeitaufgaben";
      export { spielschalterPruefen } from "./server/src/spielschalter";
      import "./shared/karten";
      import "./shared/splitternetz";
      import "./shared/holz";
      import "./shared/bergbau";
      export { SELTENE_FAENGE } from "./shared/fischen";
    ` },
    platform: "node", format: "cjs", bundle: true, write: false, logLevel: "silent",
    plugins: [{ name: "entwurf", setup(b) {
      b.onLoad({filter: /\.json$/}, ({path}) => {
        if (!ersatz.has(path)) return;
        geladen.add(path);
        return {contents: JSON.stringify(ersatz.get(path)), loader: "json"};
      });
    }}],
  });
  for (const p of ersatz.keys()) pruefe(geladen.has(p), "Tabelle nicht geladen: " + p.slice(repo.length));
  const m = {exports:{}};
  new Function("module","exports","require",outputFiles[0].text)(m, m.exports, createRequire(import.meta.url));
  return m.exports;
}

function lohn(b, id, m) {
  const positiv = n => pruefe(Number.isSafeInteger(n) && n > 0, id + ": ungültige Belohnungsmenge");
  const gruppen = { xp: ["geschick","staerke","fernkampf","magie","lp","defense"], berufe: m.BERUFE.map(b => b.id), ladungen: ["wegstein"] };
  pruefe(objekt(b), id + ": ungültige Belohnung");
  for (const [k,v] of Object.entries(b)) {
    if (k === "splitter" || k === "jagdmarken") positiv(v);
    else if (Object.hasOwn(gruppen,k)) {
      pruefe(objekt(v), id + ": ungültige " + k);
      for (const [art,n] of Object.entries(v)) {
        pruefe(gruppen[k].includes(art), id + ": unbekannt " + art);
        positiv(n);
      }
    } else {
      pruefe(["gegenstaende","wahl"].includes(k) && Array.isArray(v) && v.length, id + ": ungültig " + k);
      for (const x of v.flatMap(w => [w, ...(w.mit || [])])) {
        pruefe(text(x.g) && Object.hasOwn(m.GEGENSTAENDE,x.g), id + ": unbekannter Gegenstand " + x.g);
        if (x.n !== undefined) positiv(x.n);
      }
    }
  }
}

async function pruefen(entwurf) {
  pruefe(objekt(entwurf), "Entwurf als Objekt erwartet");
  const basis = name => lese(join(repo,pfad(name)));
  const daten = name => Object.hasOwn(entwurf,pfad(name)) ? entwurf[pfad(name)] : basis(name);
  for (const [p,v] of Object.entries(entwurf)) {
    pruefe(erlaubt.has(p), "Nicht unterstützte Tabelle " + p);
    if (!server.includes(p) && p !== pfad("quest_zusatz")) pruefe(objekt(v), p + ": Objekt erwartet");
  }
  for (const k of ["quest_inhalte","quest_waldland","quest_ablaeufe","sammel_balance","produktion_balance","bossangriffe"]) {
    if (Object.hasOwn(entwurf,pfad(k))) gleicheSchluessel(daten(k),basis(k),k);
  }
  const stand = daten("quest_stand"), zusatz = daten("quest_zusatz");
  pruefe(Array.isArray(zusatz), "quest_zusatz: Liste erwartet");
  for (const [id,folge] of Object.entries(basis("quest_stand")))
    pruefe(JSON.stringify(stand[id]) === JSON.stringify(folge), id + ": bestehende Schrittfolge geschützt");
  const ablaeufe = daten("quest_ablaeufe");
  for (const id of Object.keys(stand)) pruefe(Object.hasOwn(ablaeufe,id) || zusatz.some(q => q.id === id), id + ": Quest fehlt");
  const m = await spiel(entwurf);
  for (const p of server) if (Object.hasOwn(entwurf,p)) {
    if (p === server[2]) m.aufgabenPruefen(entwurf[p]); else m.spielschalterPruefen(entwurf[p]);
  }
  const clips = daten("angriffsclips");
  for (const id of Object.keys(clips.waffen)) pruefe(m.GEGENSTAENDE[id]?.waffe, "Clip für unbekannte Waffe " + id);
  for (const id of Object.keys(clips.gegner)) pruefe(Object.hasOwn(m.MONSTER,id), "Clip für unbekannten Gegner " + id);
  for (const phase of Object.keys(clips.bossphasen)) {
    const [,id,n] = phase.match(/^(.+)_(\d+)$/);
    pruefe(m.BOSSE[id]?.phasen?.[Number(n)-1], "Unbekannte Bossphase " + phase);
  }
  for (const [phase, liste] of Object.entries(daten("bossangriffe"))) for (const a of liste)
    if (a.ruf) pruefe(Object.hasOwn(m.MONSTER,a.ruf.art), phase + ": unbekannter Diener " + a.ruf.art);
  for (const g of Object.values(m.GEGENSTAENDE))
    if (g.spezial) pruefe(Object.hasOwn(m.SPEZIAL,g.spezial), g.id + ": Spezialangriff fehlt");
  const rezepte = new Set(m.REZEPTE.map(r => r.id));
  const ressourcen = new Set([...Object.keys(daten("sammel_balance")), ...m.SELTENE_FAENGE.map(f => f.ziel)]);
  const vorlage = basis("quest_ablaeufe");
  const wellen = new Set(m.INSTANZEN.map(i => i.welle).filter(Boolean));
  function ziele(id, schritte) {
    for (const {id:schritt,ereignis:e} of schritte) {
      if (e.art === "herstellen") pruefe(rezepte.has(e.rezept),id + ": unbekanntes Rezept " + e.rezept);
      if (e.art === "aufheben") pruefe(Object.hasOwn(m.GEGENSTAENDE,e.g),id + ": unbekannter Gegenstand " + e.g);
      if (e.art === "sammeln") pruefe(ressourcen.has(e.ziel),id + ": unbekanntes Sammelziel " + e.ziel);
      // Inaktive Entwürfe können auf noch nicht angelegte Gegner warten (quest_entwuerfe.ts).
      if (e.art === "erlegen" && !wellen.has(e.typ) && (m.QUESTS.some(q => q.id === id) ||
          !vorlage[id]?.schritte.some(s => s.id === schritt && s.ereignis.typ === e.typ)))
        pruefe(Object.hasOwn(m.MONSTER,e.typ),id + ": unbekannter Gegner " + e.typ);
    }
  }
  const inhalte = {...daten("quest_inhalte"),...daten("quest_waldland")};
  for (const [id,inhalt] of Object.entries(inhalte)) {
    gleicheSchluessel(inhalt,{buch:true,schritte:true},id);
    const {buch,schritte} = inhalt;
    const pflicht = ["titel","ort","start","logNeu","logAbgabe","logFertig","belohnungText"];
    for (const k of pflicht) pruefe(text(buch[k]), id + ": Text fehlt " + k);
    for (const [k,v] of Object.entries(buch)) {
      if (k === "belohnung") lohn(v,id,m);
      else pruefe([...pflicht,"logAngeboten","abschlussTitel","glueckwunsch"].includes(k) && text(v),id + ": ungültiges Buchfeld " + k);
    }
    const a = m.questAblauf(id);
    ziele(id,a.schritte);
    gleicheSchluessel(schritte,Object.fromEntries(a.schritte.map(s => [s.id,true])),id);
    for (const s of a.schritte) {
      gleicheSchluessel(schritte[s.id], {text:true,log:true}, id+"."+s.id);
      for (const [,ziel] of s.log.matchAll(/\{n:([^}]+)\}/g))
        pruefe(a.schritte.some(x => x.id === ziel || x.gruppe === ziel), id + ": unbekannter Zähler " + ziel);
    }
  }
  for (const q of zusatz) {
    ziele(q.id,q.schritte);
    if (q.belohnung) lohn(q.belohnung,q.id,m);
  }
}

try {
  await pruefen(lese(process.argv[2]));
  console.log(JSON.stringify({ok:true}));
} catch (e) {
  console.log(JSON.stringify({ok:false,fehler:String(e.message || e).slice(0,1000)}));
  process.exitCode = 1;
}
