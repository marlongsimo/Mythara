/*
 * Riftmere – Questumbau nach der Questprüfung (09.12., shared/quest_umbau.ts, #307): Prüft die Umbau-Daten und rechnet alte Stände beispielhaft um.
 * 1. Daten: jede bleibende Quest gibt es, jede aufgelöste nicht mehr; jede alte Schritt-ID (A und B) findet sich in der neuen Quest wieder;
 *    die Schritte von A sind in der neuen Quest benannt; keine Voraussetzung zeigt noch auf eine aufgelöste Quest.
 * 2. Umrechnung (Bezugsrechnung über die Schritt-IDs, so wie #307 sie im Motor braucht): A fertig, A halb, beide fertig, B fertig und A offen, A fertig und B halb.
 * Aufruf: node test/questumbau.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os"; import { join } from "node:path"; import { writeFileSync } from "node:fs";
const datei = join(tmpdir(), "questumbau.gebaut.mjs");
const r = await build({ stdin: { contents: 'export * from "./shared/quests"; export * as QB from "./shared/questbau"; export * as U from "./shared/quest_umbau";', resolveDir: process.cwd(), loader: "ts" },
  bundle: true, format: "esm", platform: "node", write: false, logLevel: "error" });
writeFileSync(datei, r.outputFiles[0].text);
const { QUESTS, QB, U } = await import(datei);
let f = 0; const check = (ok, t) => { console.log(`${ok ? "✓" : "✗"} ${t}`); if (!ok) f++; };
const def = (id) => QUESTS.find((q) => q.id === id);

/* ── 1. Daten ── */
check(U.UMBAU.length === 8, `Acht Zusammenlegungen (${U.UMBAU.length})`);
for (const u of U.UMBAU) {
  const B = def(u.bleibt), ids = new Set((B ? B.schritte : []).map((s) => s.id));
  check(!!B, `${u.bleibt} bleibt`);
  if (!B) continue;
  const um = u.umbenannt || {};
  check(U.UMBAU_ALT[u.bleibt].schritte.every((s) => ids.has(um[s.id] || s.id)), `${u.bleibt}: alle alten Schritte da`);
  for (const a of u.nimmtAuf) {
    const uma = a.umbenannt || {};
    check(!def(a.id), `${a.id} ist aufgelöst`);
    check(!!U.UMBAU_ALT[a.id], `${a.id}: alter Stand festgehalten`);
    check(U.UMBAU_ALT[a.id].schritte.every((s) => ids.has(uma[s.id] || s.id) && a.schritte.includes(uma[s.id] || s.id)), `${a.id}: alle alten Schritte in ${u.bleibt} und dem Teil von A zugeordnet`);
    check(a.schritte.every((id) => ids.has(id)), `${a.id}: Teil-Schritte gibt es in ${u.bleibt}`);
    check(B.schritte.filter((s) => a.schritte.includes(s.id)).every((s) => !s.anzahl || U.UMBAU_ALT[a.id].schritte.some((o) => (uma[o.id] || o.id) === s.id && (o.anzahl || 0) <= s.anzahl) || !U.UMBAU_ALT[a.id].schritte.some((o) => (uma[o.id] || o.id) === s.id)), `${a.id}: Zähler passen`);
  }
}
const weg = new Set(U.AUFGELOEST);
const zeigt = (b) => !b || typeof b !== "object" ? [] : [...(b.quest ? [b.quest.id] : []), ...Object.values(b).flatMap((v) => (Array.isArray(v) ? v.flatMap(zeigt) : typeof v === "object" ? zeigt(v) : []))];
check(QUESTS.every((q) => (q.voraussetzungen || []).every((v) => zeigt(v.wenn).every((id) => !weg.has(id)))), "Keine Voraussetzung zeigt auf eine aufgelöste Quest");

/* ── 2. Bezugsrechnung ── */
function erledigt(q, s) { const l = QB.lage(q, s); const z = QB.lage(q, s).z; const zs = q.schritte.filter((x) => x.anzahl);
  const fertig = new Set(), zaehl = {}; q.schritte.forEach((x, i) => { if (l.bits & (1 << i)) fertig.add(x.id); });
  zs.forEach((x, i) => { zaehl[x.id] = z[i]; }); return { l, fertig, zaehl }; }
export function umrechnen(u, staende) {
  const B = def(u.bleibt), sB = staende[u.bleibt] || "";
  const lb = erledigt(U.UMBAU_ALT[u.bleibt], sB);
  if (lb.l.phase === "fertig") return sB;
  const um = u.umbenannt || {}, fertig = new Set(), zaehl = {}; let etwas = lb.l.phase === "laeuft";
  for (const id of lb.fertig) fertig.add(um[id] || id); for (const [id, n] of Object.entries(lb.zaehl)) zaehl[um[id] || id] = n;
  for (const a of u.nimmtAuf) { const la = erledigt(U.UMBAU_ALT[a.id], staende[a.id] || ""), uma = a.umbenannt || {};
    if (la.l.phase === "fertig") { a.schritte.forEach((id) => fertig.add(id)); etwas = true; }
    else if (la.l.phase === "laeuft") { etwas = true; for (const id of la.fertig) fertig.add(uma[id] || id); for (const [id, n] of Object.entries(la.zaehl)) zaehl[uma[id] || id] = n; } }
  if (!etwas) return sB;
  let bits = 0; B.schritte.forEach((x, i) => { if (fertig.has(x.id)) bits |= 1 << i; });
  const z = B.schritte.filter((x) => x.anzahl).map((x) => (fertig.has(x.id) ? x.anzahl : Math.min(zaehl[x.id] || 0, x.anzahl)));
  return QB.stand({ phase: "laeuft", bits, z, angeboten: true });
}
const alt = (id, schritte) => { const q = U.UMBAU_ALT[id]; let b = 0; const z = q.schritte.filter((x) => x.anzahl).map((x) => (schritte.includes(x.id) ? x.anzahl : 0));
  q.schritte.forEach((x, i) => { if (schritte.includes(x.id)) b |= 1 << i; }); return QB.stand({ phase: "laeuft", bits: b, z, angeboten: true }); };
for (const u of U.UMBAU) {
  const B = def(u.bleibt); if (!B) continue; const a = u.nimmtAuf[0], aAlt = U.UMBAU_ALT[a.id], bAlt = U.UMBAU_ALT[u.bleibt], um = u.umbenannt || {}, uma = a.umbenannt || {};
  const neu = (s) => erledigt(B, s);
  { const n = neu(umrechnen(u, { [a.id]: "fertig" })); check(n.l.phase === "laeuft" && a.schritte.every((id) => n.fertig.has(id)) && n.fertig.size === a.schritte.length, `${u.bleibt}: A fertig → A-Teil gesetzt, Rest offen`); }
  { const erst = aAlt.schritte[0].id, n = neu(umrechnen(u, { [a.id]: alt(a.id, [erst]) })); check(n.l.phase === "laeuft" && n.fertig.has(uma[erst] || erst) && n.fertig.size === 1, `${u.bleibt}: A halb → genau dieser Schritt`); }
  check(umrechnen(u, { [a.id]: "fertig", [u.bleibt]: "fertig" }) === "fertig", `${u.bleibt}: beide fertig → fertig`);
  check(umrechnen(u, { [u.bleibt]: "fertig" }) === "fertig", `${u.bleibt}: B fertig, A offen → fertig`);
  { const erst = bAlt.schritte[0].id, n = neu(umrechnen(u, { [a.id]: "fertig", [u.bleibt]: alt(u.bleibt, [erst]) }));
    check(n.l.phase === "laeuft" && n.fertig.has(um[erst] || erst) && a.schritte.every((id) => n.fertig.has(id)), `${u.bleibt}: A fertig, B halb → beides übernommen`); }
  check(umrechnen(u, {}) === "", `${u.bleibt}: nichts angefangen → bleibt leer`);
}
console.log(f ? `${f} Fehler` : "Questumbau: alles in Ordnung"); process.exit(f ? 1 : 0);
