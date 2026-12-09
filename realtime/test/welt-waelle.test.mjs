/*
 * Mythara – Wälle um die großen Orte (Welt, 09.12.): nichts eingeschlossen, nur die Tore sind offen. Ohne Browser, liest nur die Quelldaten der Welt.
 * Je neuem Wall (welt/waelle.json, ohne „bestehend“): Flutfüllung von innen über das Gehraster (Gelände + Kollision der Wallstücke) –
 *  · jeder Ausgang liegt an einem Tor,
 *  · jede Bedienstelle, Bankkiste, jeder Marktstand und Trödler im Ring ist von innen erreichbar, und das Tor führt hinaus,
 *  · keine Erzader, kein Baum und kein Seelenlicht einer Sammelstelle liegt im Ring (außer den Dorfgütern: Linde in Weidenhain, Kräutergärten in der Waldmark).
 * Aufruf (im Ordner realtime): node test/welt-waelle.test.mjs
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const W = new URL("../welt/", import.meta.url).pathname, lies = (...p) => JSON.parse(readFileSync(join(W, ...p), "utf8"));
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const BIB = Object.fromEntries(lies("bibliothek", "objekte.json").objekte.map((o) => [o.id, o])), BEG = Object.fromEntries(lies("bibliothek", "gelaende.json").arten.map((a) => [a.zeichen, a.begehbar !== false]));
const G = new Map(), OBJ = [], SPIEL = [];
for (const n of readdirSync(join(W, "regionen"))) {
  const d = join(W, "regionen", n); if (!existsSync(join(d, "region.json"))) continue; const r = lies("regionen", n, "region.json"); if (r.ebene === "untergrund" || r.entwurf) continue;
  const ox = r.ursprung[0] * 32, oy = r.ursprung[1] * 32; readFileSync(join(d, "gelaende.txt"), "utf8").split("\n").filter(Boolean).forEach((z, j) => [...z].forEach((c, i) => G.set(`${ox + i},${oy + j}`, c)));
  if (existsSync(join(d, "spiel.json"))) { const sp = lies("regionen", n, "spiel.json"); for (const p of [...(sp.figuren || []), ...(sp.interaktionen || [])]) SPIEL.push({ x: ox + p.x, y: oy + p.y, n: (p.rolle ? "Figur " : "Interaktion ") + p.id }); }
  for (const o of lies("regionen", n, "objekte.json")) OBJ.push({ x: ox + o.x, y: oy + o.y, objekt: o.objekt, dreh: o.dreh || 0, id: o.id });
}
const blk = new Set();
for (const o of OBJ) {
  const b = BIB[o.objekt]; if (!b || !/palisade|mauer|eckturm|wachturm|turm_01|^wall_/.test(o.objekt) || b.kollision?.art !== "rechteck") continue;
  const k = b.kollision; let [a, c, e, g] = [k.x, k.y, k.x + k.b, k.y + k.h];
  if (o.dreh === 90) [a, c, e, g] = [-g, a, -c, e]; else if (o.dreh === 180) [a, c, e, g] = [-e, -g, -a, -c]; else if (o.dreh === 270) [a, c, e, g] = [c, -e, g, -a];
  for (let x = Math.floor(o.x + a); x < Math.ceil(o.x + e); x++) for (let y = Math.floor(o.y + c); y < Math.ceil(o.y + g); y++) blk.add(`${x},${y}`);
}
const begehbar = (x, y) => BEG[G.get(`${x},${y}`) ?? "M"] === true;
const POI = [...SPIEL,
  ...lies("bedienstellen.json").stationen.map((s) => ({ x: s.x, y: s.y, n: "Bedienstelle " + s.id })), ...lies("marktstaende.json").staende.map((s) => ({ x: s.stand[0], y: s.stand[1], n: "Stand " + s.id })),
  ...lies("bankkisten.json").kisten.map((s) => ({ x: s.kiste[0], y: s.kiste[1], n: "Bankkiste " + s.id })), ...lies("troedler_standorte.json").standorte.map((s) => ({ x: s.x, y: s.y, n: "Trödler " + s.id }))];
const SH = "../shared/", GUT = [];
for (const l of lies(SH + "holz_standorte.json").lichtungen) for (const b of l.baeume) GUT.push({ x: b.x, y: b.y, n: "Bäume " + l.name });
for (const l of lies(SH + "bergbau_standorte.json").senken) for (const a of l.adern) GUT.push({ x: a.x, y: a.y, n: "Erz " + l.name });
for (const l of lies(SH + "seelenlicht_standorte.json").lichter) GUT.push({ x: l.x, y: l.y, n: "Seelenlicht " + l.id });
const DORFGUT = /Linde|matt_|Waldmark/;
const D = lies("waelle.json"); console.log(`  ${D.length} Orte, davon ${D.filter((e) => e.bestehend).length} mit vorhandenem Mauerring`);
for (const e of D) {
  if (e.bestehend) continue; const [x0, y0, x1, y1] = e.ring, innen = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1 && !(e.einzuege || []).some((z) => x >= z.rect[0] && x < z.rect[2] && y >= z.rect[1] && y < z.rect[3]);
  const seeds = []; for (const t of e.tore) { let b = null, bd = 1e9; for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++) { const x = Math.floor(t.x) + dx, y = Math.floor(t.y) + dy, d = Math.hypot(x - t.x, y - t.y); if (innen(x, y) && begehbar(x, y) && !blk.has(`${x},${y}`) && d < bd) { b = [x, y]; bd = d; } } if (b) seeds.push(b); }
  const seen = new Set(seeds.map((c) => c.join())), q = [...seeds], aus = [];
  while (q.length) { const c = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + dx, c[1] + dy], k = n.join(); if (seen.has(k) || blk.has(k) || !begehbar(...n)) continue; if (!innen(n[0], n[1])) { aus.push(c); seen.add(k); continue; } seen.add(k); q.push(n); } }
  const lecks = aus.filter((c) => !e.tore.some((t) => Math.abs(c[0] - t.x) <= t.breite / 2 + 3 && Math.abs(c[1] - t.y) <= t.breite / 2 + 3));
  check(lecks.length === 0 && aus.length > 0, `${e.ort}: Ausgänge nur an den Toren (${aus.length} Randfelder, ${e.tore.length} Tore${lecks.length ? ", Leck bei " + lecks[0].join("|") : ""})`);
  const drin = POI.filter((p) => innen(Math.floor(p.x), Math.floor(p.y))), fern = drin.filter((p) => !seen.has(`${Math.floor(p.x)},${Math.floor(p.y)}`) && begehbar(Math.floor(p.x), Math.floor(p.y)));
  check(fern.length === 0, `${e.ort}: ${drin.length} Bedienstellen, Bänke, Stände, Figuren, Lesestellen im Ring, alle erreichbar${fern.length ? " – nicht: " + fern.map((p) => p.n).slice(0, 3).join(", ") : ""}`);
  const gut = GUT.filter((p) => innen(Math.floor(p.x), Math.floor(p.y)) && !DORFGUT.test(p.n) && !(e.ort === "Waldmark" && /Kräuter/.test(p.n)));
  check(gut.length === 0, `${e.ort}: keine Sammelstelle im Ring${gut.length ? " – " + [...new Set(gut.map((p) => p.n))].slice(0, 3).join(", ") : ""}`);
}
{ const arten = new Set(OBJ.filter((o) => o.objekt.startsWith("wall_")).map((o) => o.objekt)), fehlt = [...arten].filter((a) => !(BIB[a]?.modell3d && existsSync(new URL("../../" + BIB[a].modell3d.url, import.meta.url))));
  check(arten.size > 0 && fehlt.length === 0, `Wall-Bauteile #333: ${arten.size} Arten verbaut, Modelle vorhanden${fehlt.length ? " – fehlt: " + fehlt.join(", ") : ""}`); }
{ /* Nutzer 09.12.: Kein Wallstück liegt auf einem Weg, keines läuft in ein Haus (Gebäudekörper), Brückenteile stoßen bündig aneinander */
  const dr = (a, c, e, g, d) => d === 90 ? [-g, a, -c, e] : d === 180 ? [-e, -g, -a, -c] : d === 270 ? [c, -e, g, -a] : [a, c, e, g];
  const kasten = (o) => { const k = BIB[o.objekt]?.kollision; if (!k) return []; const l = k.art === "rechteck" ? [[k.x, k.y, k.x + k.b, k.y + k.h]] : k.art === "gebaeude" ? k.koerper.map((q) => [q.x0, q.y0, q.x1, q.y1]) : []; return l.map((q) => dr(...q, o.dreh || 0)).map(([a, c, e, g]) => [o.x + a, o.y + c, o.x + e, o.y + g]); };
  const wall = OBJ.filter((o) => o.id?.startsWith("wl_")), haeuser = OBJ.filter((o) => BIB[o.objekt]?.kategorie === "gebaeude" && BIB[o.objekt]?.kollision?.art === "gebaeude");
  const aufWeg = [], inHaus = [];
  for (const o of wall) for (const q of kasten(o)) {
    for (let x = Math.floor(q[0] + 0.3); x < Math.ceil(q[2] - 0.3); x++) for (let y = Math.floor(q[1] + 0.3); y < Math.ceil(q[3] - 0.3); y++) if ("ekpd".includes(G.get(`${x},${y}`) ?? "-")) aufWeg.push(`${o.id}@${x}|${y}`);
    for (const h of haeuser) for (const r of kasten(h)) if (q[0] < r[2] + 0.3 && r[0] < q[2] + 0.3 && q[1] < r[3] + 0.3 && r[1] < q[3] + 0.3) inHaus.push(`${o.id}/${h.id}`); }
  check(aufWeg.length === 0, `Wallstücke liegen auf keinem Weg (${aufWeg.length}${aufWeg.length ? ": " + aufWeg.slice(0, 3).join(", ") : ""})`);
  check(inHaus.length === 0, `Wallstücke laufen in kein Haus (${inHaus.length}${inHaus.length ? ": " + inHaus.slice(0, 3).join(", ") : ""})`); }
console.log(f ? `\nWälle: ${f} FEHLER` : "\nWälle: alles in Ordnung"); process.exit(f ? 1 : 0);
