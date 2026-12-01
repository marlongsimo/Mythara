/*
 * Welt-Test „Wege frei“ (Issue #198, Meldung des Nutzers 28.11.): Kein Gebäude oder festes Objekt schneidet einen Weg ab.
 * Für jedes Objekt der Oberwelt (ohne Bewuchs), dessen Körper Wegfelder (Erdweg, Steinweg, Pflaster) sperrt, die im gebauten Gehraster (echtzeit/welt, „geh“)
 * gesperrt sind: Der Weg im Umkreis (±10 Felder) darf mit dem Objekt nicht in mehr Stücke zerfallen als ohne (4er-Nachbarschaft; Splitter unter 3 Feldern und
 * Reste, die ganz am Körper kleben – Weg zwischen Hauswänden –, zählen nicht). Dazu: kein Kleinort-Objekt (ko_) steht auf einem Weg.
 * Bewusste Ausnahmen (mit Grund) stehen in welt/wegfrei_ausnahmen.json. Gleiche Regel wie werkzeug/welt/wegfrei.py; behoben wird mit werkzeug/welt/wegumleitung.py.
 * Aufruf (im Ordner realtime, nach bauen.mjs): node test/welt-wegfrei.test.mjs
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { WELT } from "../werkzeug/welt/laden.mjs";

let ok = true; const check = (b, t, e = []) => { console.log(`  ${b ? "✓" : "✗"} ${t}`); if (!b) { ok = false; for (const z of e.slice(0, 20)) console.log("      " + z); } };
const C = 32, WEGZ = new Set(["e", "k", "p"]), EZ = join(WELT, "..", "..", "echtzeit", "welt"), lies = (...p) => JSON.parse(readFileSync(join(...p), "utf8"));
const BIB = Object.fromEntries(lies(WELT, "bibliothek", "objekte.json").objekte.map((o) => [o.id, o]));
const AUS = existsSync(join(WELT, "wegfrei_ausnahmen.json")) ? lies(WELT, "wegfrei_ausnahmen.json").ausnahmen : [];
const K = (x, y) => `${x},${y}`;

function koerper(o, ux, uy) {   /* wie wegumleitung.py: Kreis, Rechteck, Gebäude-Körper; gespiegelt und um 90° gedreht */
  const b = BIB[o.objekt] || {}, k = o.kollision || b.kollision || {}, s = o.s ?? 1, f = o.spiegeln ? -1 : 1, x = o.x + ux, y = o.y + uy;
  if (k.art === "kreis") return [[x - k.r * s, y - k.r * s, x + k.r * s, y + k.r * s]];
  const rs = k.art === "rechteck" ? [[k.x, k.y, k.x + k.b, k.y + k.h]] : (k.koerper || []).map((c) => [c.x0, c.y0, c.x1, c.y1]);
  return rs.map(([a, b_, c, d]) => { [a, c] = [a * f, c * f].sort((p, q) => p - q); if ((o.dreh || 0) % 180 === 90) [a, b_, c, d] = [b_, a, d, c]; return [x + a * s, y + b_ * s, x + c * s, y + d * s]; });
}
function zellen(rs) { const out = new Set(); for (const [a, b, c, d] of rs) for (let y = Math.floor(b); y < Math.ceil(d); y++) for (let x = Math.floor(a); x < Math.ceil(c); x++) out.add(K(x, y)); return out; }
function teile(z, nah) {
  z = new Set(z); let n = 0;
  for (const s of [...z]) { if (!z.has(s)) continue; z.delete(s); const st = [s]; let k = 1, weit = !nah.has(s);
    while (st.length) { const [x, y] = st.pop().split(",").map(Number); for (const q of [K(x + 1, y), K(x - 1, y), K(x, y + 1), K(x, y - 1)]) if (z.has(q)) { z.delete(q); st.push(q); k++; weit ||= !nah.has(q); } }
    if (k >= 3 && weit) n++; }
  return n;
}

/* Wegfelder, im Gehraster gesperrte Wegfelder, Objekte der Oberwelt */
const weg = new Set(), gesperrt = new Set(), objekte = []; const chunks = new Map();
const geh = (x, y) => { const k = `${Math.floor(x / C)}_${Math.floor(y / C)}`; if (!chunks.has(k)) { const f = join(EZ, k + ".json"); chunks.set(k, existsSync(f) ? lies(f).geh : null); } const g = chunks.get(k); return g ? g[((y % C) + C) % C][((x % C) + C) % C] : "."; };
for (const n of readdirSync(join(WELT, "regionen"))) { const rp = join(WELT, "regionen", n, "region.json"); if (!existsSync(rp)) continue; const r = lies(rp); if (r.ebene || r.entwurf) continue;
  const ux = r.ursprung[0] * C, uy = r.ursprung[1] * C;
  readFileSync(join(WELT, "regionen", n, "gelaende.txt"), "utf8").split("\n").forEach((z, j) => { for (let i = 0; i < z.length; i++) if (WEGZ.has(z[i])) { weg.add(K(ux + i, uy + j)); if (geh(ux + i, uy + j) !== ".") gesperrt.add(K(ux + i, uy + j)); } });
  for (const o of lies(WELT, "regionen", n, "objekte.json")) { if ((BIB[o.objekt] || {}).kategorie === "bewuchs") continue; const kz = zellen(koerper(o, ux, uy)); if (kz.size) objekte.push({ n, o, kz }); } }

const schneiden = [], kleinorte = []; let auf = 0;
for (const { n, o, kz } of objekte) {
  const f = [...kz].filter((q) => gesperrt.has(q)); if (!f.length) continue; auf++;
  if (String(o.id).startsWith("ko_")) kleinorte.push(`${n}/${o.id} (${o.objekt}) – ${f.length} Wegfelder bei ${f[0]}`);
  if (AUS.some((a) => a.id === o.id && (!a.region || a.region === n))) continue;
  const p = f.map((q) => q.split(",").map(Number)), x0 = Math.min(...p.map((v) => v[0])) - 10, x1 = Math.max(...p.map((v) => v[0])) + 10, y0 = Math.min(...p.map((v) => v[1])) - 10, y1 = Math.max(...p.map((v) => v[1])) + 10;
  const fs = new Set(f), fenster = [], andere = new Set();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = K(x, y); if (!weg.has(q)) continue; fenster.push(q); if (gesperrt.has(q) && !fs.has(q)) andere.add(q); }
  const nah = new Set(); for (const q of kz) { const [x, y] = q.split(",").map(Number); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) nah.add(K(x + i, y + j)); }
  const ohne = fenster.filter((q) => !andere.has(q)), mit = ohne.filter((q) => !fs.has(q));
  if (teile(mit, nah) > teile(ohne, nah)) schneiden.push(`${n}/${o.id} (${o.objekt}) – ${f.length} Wegfelder bei ${f[0]}`);
}
console.log(`\nWege frei: ${gesperrt.size} gesperrte Wegfelder, ${auf} Objekte darauf (meist Pflaster am Ortsrand), ${AUS.length} bewusste Ausnahmen (welt/wegfrei_ausnahmen.json)`);
check(!schneiden.length, `kein Objekt schneidet einen Weg ab (${schneiden.length})`, schneiden);
check(!kleinorte.length, `kein Kleinort-Objekt steht auf einem Weg (${kleinorte.length})`, kleinorte);
check(AUS.every((a) => a.grund && a.grund.length > 10), "jede Ausnahme hat einen Grund");
console.log(ok ? "\nWege frei: alles in Ordnung" : "\nWege frei: FEHLER"); process.exit(ok ? 0 : 1);
