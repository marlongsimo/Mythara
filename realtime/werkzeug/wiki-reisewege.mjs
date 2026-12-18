/*
 * Riftmere – Reisewege für die Ortsseiten im Wiki (Wunsch des Nutzers 02.12., Oberfläche baut die Seiten).
 * Schreibt realtime/wiki/orte.json: je Ort (Städte und Dörfer aus welt/ortsnamen.json, dazu jeder Ort mit Bank oder Laden)
 *   teleports: direkte Ziele (Heimteleport, Wegstein, Splitternetz und Reise-Schmuck – die beiden letzten mit etappe1: true) samt Fußweg vom Ankunftsort,
 *   fusswege:  reiner Fußweg ab der Waldmark und von den zwei nächsten Orten.
 * Wege: echte Schritte im Gehraster der Kampfwelt (shared/karten.ts weltRaster, 1 Feld je Takt, schräg nur ohne Ecken zu schneiden wie shared/feld.ts),
 * Zeit: Gehen 2 Felder/s (GEHEN_TEMPO), Sprint 4 Felder/s (ohne Ausdauer-Grenze). Ziel eines Ortes ist sein Namenspunkt bzw. das nächste begehbare Feld.
 * Aufruf (im Ordner realtime/): node werkzeug/wiki-reisewege.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
const WURZEL = new URL("..", import.meta.url).pathname, datei = join(tmpdir(), `riftmere-reisewege-${process.pid}.mjs`);
await build({ stdin: { contents: `export { weltRaster, WELT_X0, WELT_Y0, weltRegionBei } from "./shared/karten"; export { WEGSTEIN_ZIELE, HEIM } from "./shared/wegstein";
  export { SPLITTERSTEINE } from "./shared/splitternetz"; export { REISE_SCHMUCK } from "./shared/schmuck"; export { GEGENSTAENDE } from "./shared/gegenstaende"; export { BANKGEBAEUDE, BANKSCHALTER, BANKKISTEN } from "./shared/bank";
  export { LADEN_LISTE } from "./shared/laeden"; export { QUESTS } from "./shared/quests"; export { GEHEN_TEMPO, SPRINT_TEMPO_FELDER } from "./shared/feld";`, resolveDir: WURZEL, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error", loader: { ".json": "json" } });
const M = await import(datei); unlinkSync(datei);
const R = M.weltRaster(), B = R.b, H = R.h, X0 = M.WELT_X0, Y0 = M.WELT_Y0, F = R.fels;
const frei = (i, j) => i >= 0 && j >= 0 && i < B && j < H && F[j * B + i] === 0;
/* das zusammenhängende Wegenetz der Welt (von der Waldmark aus erreichbar): Namenspunkte in Häusern oder hinter Zäunen kommen auf das nächste Feld darin */
let NETZ = null;
/** nächstes begehbares Feld im Wegenetz (Index) zu einer Weltstelle, höchstens 30 Felder weit; -1 = keins */
function feldBei(wx, wy) { const ci = Math.floor(wx - X0), cj = Math.floor(wy - Y0); let best = -1, bd = Infinity;
  for (let r = 0; r <= 30 && best < 0; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const i = ci + di, j = cj + dj; if (!frei(i, j) || (NETZ && !NETZ[j * B + i])) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; best = j * B + i; } }
  return best; }
/* Breitensuche in Schritten (Takten) über das ganze Raster; endet, wenn alle Ziele erreicht sind */
const DIST = new Int32Array(B * H), Q = new Int32Array(B * H);
function schritte(start, ziele, alles = false) { DIST.fill(-1); const offen = new Set(ziele.filter((z) => z >= 0)); const aus = new Map(); if (start < 0) return aus;
  let kopf = 0, ende = 0; DIST[start] = 0; Q[ende++] = start; if (offen.delete(start)) aus.set(start, 0);
  while (kopf < ende && (alles || offen.size)) { const p = Q[kopf++], i = p % B, j = (p - i) / B, d = DIST[p] + 1;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (!frei(ni, nj)) continue;
      if (di && dj && (!frei(i + di, j) || !frei(i, j + dj))) continue; /* schräg: keine Ecken schneiden */ const q = nj * B + ni; if (DIST[q] >= 0) continue; DIST[q] = d; Q[ende++] = q; if (offen.delete(q)) aus.set(q, d); } }
  return aus; }

{ const h = feldBei(M.HEIM.x, M.HEIM.y); schritte(h, [], true); NETZ = new Uint8Array(B * H); for (let k = 0; k < DIST.length; k++) if (DIST[k] >= 0) NETZ[k] = 1; } /* ein voller Lauf ab dem Heimteleport */
/* ───── Orte ───── */
const ON = JSON.parse(readFileSync(join(WURZEL, "welt/ortsnamen.json"), "utf8"));
const id = (s) => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const kandidaten = [...ON.gebiete.filter((g) => ["Stadt", "Dorf"].includes(g.art)).map((g) => ({ name: g.name, art: g.art, x: g.schrift[0], y: g.schrift[1], grenze: g.grenze })),
  ...ON.orte.filter((o) => ["Stadt", "Dorf"].includes(o.art)).map((o) => ({ name: o.name, art: o.art, x: o.x, y: o.y }))];
const alleNamen = ON.orte.map((o) => ({ name: o.name, art: o.art, x: o.x, y: o.y }));
const dienste = [...M.BANKGEBAEUDE.map((b) => ({ art: "bank", x: b.x, y: b.y })), ...M.BANKSCHALTER.map((b) => ({ art: "bank", x: b.x, y: b.y })), ...M.LADEN_LISTE.map((l) => ({ art: "laden", x: l.x, y: l.y }))];
const nah = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) <= r;
const orte = [];
for (const k of kandidaten) if (!orte.some((o) => o.name === k.name || nah(o, k, 30))) orte.push({ ...k });
for (const d of dienste) { if (orte.some((o) => nah(o, d, 45))) continue; /* Bank oder Laden außerhalb der bekannten Orte: der nächste benannte Ort */
  const n = alleNamen.filter((o) => nah(o, d, 60)).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0]; if (n && !orte.some((o) => o.name === n.name)) orte.push({ ...n }); }
for (const o of orte) { o.id = id(o.name); o.region = M.weltRegionBei(o.x, o.y); o.bank = false; o.laeden = 0; o.feld = feldBei(o.x, o.y); }
const innen = (o, d) => Boolean(o.grenze) && d.x >= o.grenze[0] && d.y >= o.grenze[1] && d.x <= o.grenze[2] && d.y <= o.grenze[3];
const rang = (o, d) => (innen(o, d) ? 0 : ["Stadt", "Dorf"].includes(o.art) && nah(o, d, 120) ? 1e4 : 2e4) + Math.hypot(o.x - d.x, o.y - d.y);
for (const d of dienste) { const o = orte.filter((p) => innen(p, d) || nah(p, d, 150)).sort((a, b) => rang(a, d) - rang(b, d))[0]; if (!o) continue; /* jede Bank, jeder Laden gehört zu seinem Ort: in dessen Grenze, sonst die nächste Stadt bzw. das nächste Dorf, sonst der nächste Ort */
  if (d.art === "bank") o.bank = true; else o.laeden++; }
const ziele = orte.map((o) => o.feld);

/* ───── Teleports ───── */
const qTitel = (qid) => (M.QUESTS.find((q) => q.id === qid) || { titel: qid }).titel;
const tele = [{ name: "Heimteleport (Taste T)", bedingung: "kostenlos, alle 5 Minuten", x: M.HEIM.x, y: M.HEIM.y }];
for (const z of M.WEGSTEIN_ZIELE) tele.push({ name: `Wegstein: ${z.name}`, bedingung: `Quest „${qTitel(z.quest)}“, eine Ladung`, x: z.x, y: z.y });
for (const s of M.SPLITTERSTEINE) if (s.x !== undefined && !s.spaeter) tele.push({ name: `Splitterstein: ${s.name}`, bedingung: s.quest ? `Quest „${qTitel(s.quest.id)}“, eine Ladung` : "einmal binden (250 Splitter), eine Ladung", x: s.x, y: s.y, etappe1: true });
for (const [g, S] of Object.entries(M.REISE_SCHMUCK)) for (const z of S.ziele) tele.push({ name: `${M.GEGENSTAENDE[g] ? M.GEGENSTAENDE[g].name : g.split("_").map((w, i) => (i === 0 || w.length > 3 ? w[0].toUpperCase() + w.slice(1) : w)).join(" ").replace(/ae/g, "ä")}: ${z.name}`, bedingung: "eine Ladung des Schmucks", x: z.x, y: z.y, etappe1: true });

const GEH = M.GEHEN_TEMPO, SPR = M.SPRINT_TEMPO_FELDER, sek = (n) => Math.round(n / GEH), sekS = (n) => Math.round(n / SPR);
const t0 = Date.now(); let n = 0;
for (const T of tele) { T.feld = feldBei(T.x, T.y); T.weg = schritte(T.feld, ziele); n++; }
for (const o of orte) { o.weg = schritte(o.feld, ziele); n++; }
const aus = { stand: new Date().toISOString().slice(0, 10), hinweis: "Fußwege in Feldern (Schritte im Gehraster), Zeit beim Gehen (2 Felder/s) und mit Sprint (4 Felder/s, ohne Ausdauer-Grenze). etappe1: erst ab Etappe 1 (bis dahin ausblenden).", orte: [] };
/** nur Städte, Dörfer und Orte mit Bank oder Laden */
const behalten = (o) => ["Stadt", "Dorf"].includes(o.art) || o.bank || o.laeden > 0;
const waldmark = orte.find((o) => o.id === "die_waldmark" || o.id === "waldmark");
for (const o of orte) { if (o.feld < 0) continue; if (!behalten(o)) continue;
  const teleports = tele.map((T) => { const d = T.weg.get(o.feld); if (d === undefined) return null; return { name: T.name, bedingung: T.bedingung, ankunft: { x: T.x, y: T.y }, felder: d, sekunden: sek(d), sekundenSprint: sekS(d), ...(T.etappe1 ? { etappe1: true } : {}) }; })
    .filter(Boolean).sort((a, b) => a.felder - b.felder);
  const teleports2 = [...teleports.filter((t) => !t.etappe1).slice(0, 5), ...teleports.filter((t) => t.etappe1).slice(0, 3)].sort((a, b) => a.felder - b.felder); /* je 5 heute, 3 ab Etappe 1 */
  const fuss = orte.filter((p) => p !== o && behalten(p) && p.weg.get(o.feld) !== undefined).map((p) => ({ von: p.id, name: p.name, felder: p.weg.get(o.feld) }));
  const fusswege = [...(waldmark && waldmark !== o && waldmark.weg.get(o.feld) !== undefined ? [{ von: waldmark.id, name: waldmark.name, felder: waldmark.weg.get(o.feld) }] : []),
    ...fuss.filter((f) => !waldmark || f.von !== waldmark.id).sort((a, b) => a.felder - b.felder).slice(0, 2)].map((f) => ({ ...f, sekunden: sek(f.felder), sekundenSprint: sekS(f.felder) }));
  aus.orte.push({ id: o.id, name: o.name, art: o.art, region: o.region, x: o.x, y: o.y, ...(o.bank ? { bank: true } : {}), ...(o.laeden ? { laeden: o.laeden } : {}), teleports: teleports2, fusswege }); }
mkdirSync(join(WURZEL, "wiki"), { recursive: true }); writeFileSync(join(WURZEL, "wiki/orte.json"), JSON.stringify(aus, null, 1) + "\n");
console.log(`wiki/orte.json: ${aus.orte.length} Orte, ${tele.length} Teleport-Ziele, ${n} Suchen in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
for (const o of orte.filter((o) => o.feld < 0)) console.log("  ohne begehbares Feld:", o.name, o.x, o.y);
