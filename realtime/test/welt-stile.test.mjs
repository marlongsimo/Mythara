/*
 * Mythara – Stil je Region (Design-Overhaul, Julian 14.12.), ohne Browser: welt/bibliothek/stile.json ist vollständig und stimmig.
 * Jede genutzte Bauplan-Familie hat einen Stil (oder ist ausdrücklich offen), jeder Stil hat Wand, Dach und gültige Farben,
 * jede zugeordnete Objektart gibt es in der Bibliothek, jedes Modell steht im Inventar der Pakete, und die häufigsten Objektarten sind zugeordnet.
 * Aufruf (im Ordner realtime): node test/welt-stile.test.mjs
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { WELT, REALTIME } from "../werkzeug/welt/laden.mjs";
let ok = true; const check = (b, t, e = []) => { console.log(`  ${b ? "✓" : "✗"} ${t}`); if (!b) { ok = false; for (const z of e.slice(0, 12)) console.log("      " + z); } };
const lies = (f) => JSON.parse(readFileSync(join(WELT, f), "utf8"));
const S = lies("bibliothek/stile.json"), P = lies("bibliothek/bauplaene.json").bauplaene, B = lies("bibliothek/objekte.json").objekte;
const plan = new Set(P.map((p) => p.id)), obj = new Set(B.map((o) => o.id));
const zahl = new Map();
for (const r of readdirSync(join(WELT, "regionen"))) { const f = join(WELT, "regionen", r, "objekte.json"); if (!existsSync(f)) continue; for (const o of JSON.parse(readFileSync(f, "utf8"))) zahl.set(o.objekt, (zahl.get(o.objekt) || 0) + 1); }
console.log("Stile je Region");
const genutzt = [...new Set([...zahl.keys()].filter((k) => plan.has(k)).map((k) => k.split("_")[0]))];
check(genutzt.every((f) => f in S.familien), "jede genutzte Bauplan-Familie steht in familien", genutzt.filter((f) => !(f in S.familien)));
check(Object.values(S.familien).every((s) => s === null || s in S.stile), "familien zeigen nur auf vorhandene Stile", Object.entries(S.familien).filter(([, s]) => s !== null && !(s in S.stile)).map(([f, s]) => `${f} -> ${s}`));
const DACH = new Set(["ziegel", "ziegel_braun", "schiefer", "schindel", "stroh", "flach"]), WAND = new Set(["fachwerk", "holz", "stein", "marmor", "putz", "backstein", "bretter"]), FARBE = new Set(S.inventar.farben || []);
const schlecht = Object.entries(S.stile).filter(([, s]) => !WAND.has(s.wand) || !DACH.has(s.dach) || !DACH.has(s.dach_klein) || !s.name).map(([k]) => k);
check(!schlecht.length, "jeder Stil hat Name, eine Wandart und eine Deckung der Gebäudepipeline", schlecht);
const ref = (m) => { const i = m.indexOf(":"), q = m.slice(0, i), n = m.slice(i + 1); return q !== "cg" && Array.isArray(S.inventar[q]) && S.inventar[q].includes(n); };   /* Castle Grounds (cg) ist nicht mehr erlaubt (Julian 15.12.) */
const zaeune = Object.entries(S.stile).filter(([, s]) => s.zaun && !ref(s.zaun)).map(([k, s]) => `${k}: ${s.zaun}`);
check(!zaeune.length, "Zäune der Stile stehen im Inventar", zaeune);
console.log("Objektarten");
const fehlt = Object.keys(S.objekte).filter((k) => !obj.has(k));
check(!fehlt.length, "jede zugeordnete Objektart gibt es in der Bibliothek", fehlt);
const falsch = Object.entries(S.objekte).filter(([, m]) => m !== "eigen" && !ref(m)).map(([k, m]) => `${k}: ${m}`);
check(!falsch.length, "jedes zugeordnete Modell steht im Inventar der Pakete", falsch);
const ohne = [...zahl.entries()].filter(([k, n]) => !plan.has(k) && n >= 30 && !(k in S.objekte)).map(([k, n]) => `${k} (${n}×)`);
check(!ohne.length, "jede Objektart, die mindestens 30-mal in der Welt steht, ist zugeordnet (Modell oder eigen)", ohne);
const sum = [...zahl.entries()].filter(([k]) => !plan.has(k)), alle = sum.reduce((a, [, n]) => a + n, 0), neu = sum.filter(([k]) => S.objekte[k] && S.objekte[k] !== "eigen").reduce((a, [, n]) => a + n, 0);
console.log(`  ℹ ${neu} von ${alle} Objekten (${Math.round((100 * neu) / alle)} %) bekommen ein Modell aus den Paketen`);
console.log("Pilot Grenzland: Häuser-Hüllen (img/objekte3d/stil)");
const STIL = join(REALTIME, "..", "img", "objekte3d", "stil"), HJ = JSON.parse(readFileSync(join(STIL, "huellen.json"), "utf8"));
const basis = (id) => id.split("@")[0], stilVon = (id) => id.split("@")[1];
check(HJ.plaene.every((id) => plan.has(basis(id))), "jede Hülle gehört zu einem Bauplan", HJ.plaene.filter((id) => !plan.has(basis(id))));
check(HJ.plaene.every((id) => !stilVon(id) || stilVon(id) in S.stile), "jede Regionsstil-Hülle (<plan>@<stil>) nennt einen bekannten Stil", HJ.plaene.filter((id) => stilVon(id) && !(stilVon(id) in S.stile)));
check(HJ.plaene.every((id) => existsSync(join(STIL, id + ".glb"))), "zu jedem Bauplan der Liste gibt es die Datei", HJ.plaene.filter((id) => !existsSync(join(STIL, id + ".glb"))));
check(HJ.gebiete.every((g) => (g.length === 4 || (g.length === 5 && g[4] in S.stile)) && g[0] < g[2] && g[1] < g[3]), "Pilotgebiete sind Rechtecke [x0, y0, x1, y1] (mit Stil als 5. Eintrag)");
const gross = HJ.plaene.filter((id) => readFileSync(join(STIL, id + ".glb")).length > 120000);
check(!gross.length, "jede Hülle ist höchstens 120 KB groß (Ladezeit)", gross);
console.log("Pilot Waldlande: Objekte (img/objekte3d/stil/obj)");
const OB = Object.entries(HJ.objekte || {});
const objDa = (id) => zahl.has(basis(id)) || basis(id) in S.objekte;
check(OB.every(([id]) => objDa(id)), "jede Objektart der Liste gibt es in der Welt (auch <art>@<stil>)", OB.filter(([id]) => !objDa(id)).map(([id]) => id));
check(OB.every(([id]) => !stilVon(id) || stilVon(id) in S.stile), "jede Regionsvariante (<art>@<stil>) nennt einen bekannten Stil", OB.filter(([id]) => stilVon(id) && !(stilVon(id) in S.stile)).map(([id]) => id));
check(OB.every(([id]) => existsSync(join(STIL, "obj", id + ".glb"))), "zu jeder Objektart der Liste gibt es die Datei", OB.filter(([id]) => !existsSync(join(STIL, "obj", id + ".glb"))).map(([id]) => id));
check(OB.every(([id]) => !plan.has(id)), "kein Bauplan steht in der Objektliste (Häuser laufen über die Hüllen)");
check(OB.every(([, e]) => !e.skala || (e.skala.length === 3 && e.skala.every((v) => v > 0.2 && v < 3))), "skala ist [x, y, z] mit vernünftigen Werten");
const grossO = OB.filter(([id]) => existsSync(join(STIL, "obj", id + ".glb")) && readFileSync(join(STIL, "obj", id + ".glb")).length > 200000).map(([id]) => id);
check(!grossO.length, "jedes Objektmodell ist höchstens 200 KB groß (Ladezeit)", grossO);
if (!ok) { console.log("FEHLGESCHLAGEN"); process.exit(1); } console.log("alles grün");
