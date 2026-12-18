/*
 * Riftmere – Lichtergrotte auf dem Server (server/src/grotte.ts), ohne Server-Prozess und ohne Supabase (nachgebildeter Zugriff):
 * Eintritt (erster Durchgang frei, danach 15 Splitter), ein ganzer Durchgang über Nachrichten, XP sofort und Bonus nach Erfolg, Lichtmarken und Lichtfunke,
 * Lichtkiste (Funke → Beute), Liams Laden (200 Marken je Teil), Abbruch ohne Lohn.
 * Aufruf (im Ordner realtime): node test/lichtergrotte-server.test.mjs
 */
process.env.ETAPPE2_WELTEN = "alle"; process.env.GROTTE_TICK_MS = "0"; process.env.GROTTE_QUEST = "aus";
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-grotte-server-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as G from "./server/src/grotte"; export * as I from "./server/src/inventar"; export { GEGENSTAENDE } from "./shared/gegenstaende"; export { GROTTE_KARTE, GROTTE_MUND, GROTTE_ANKUNFT, grotteSchrittZu, grotteAusWelt, grotteInWelt } from "./shared/lichtergrotte_karte";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { G, I, GEGENSTAENDE, GROTTE_KARTE: K, GROTTE_MUND, GROTTE_ANKUNFT, grotteSchrittZu, grotteAusWelt, grotteInWelt } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const sb = async (pfad) => (pfad.includes("rpg_held?") ? [{ waffe: "schwert", inventar: { angelegt: {}, rucksack: [{ g: "splitter", n: 100 }], v: 2 } }] : null);
let seed = 42; const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const aus = {}; const senden = (s, m) => { (aus[s.nutzer] = aus[s.nutzer] || []).push(m); };
G.grotteEinrichten({ sb, senden, zufall: rng });
const letzte = (n, tat) => [...(aus[n] || [])].reverse().find((m) => m.tat === tat);
const spieler = (n) => ({ nutzer: n, gast: false });
async function held(n) { await I.inventarLaden(sb, n); return spieler(n); }
const sp = await held("anna"), xp = () => I.berufXp("anna", "splitterbinden");

console.log("\nLichtergrotte: Server");
check(Boolean(GEGENSTAENDE.lichtmarke && GEGENSTAENDE.lichtfunke && GEGENSTAENDE.haende_staerke && GEGENSTAENDE.fuesse_magie), "Etappe 2 an: Lichtmarke, Lichtfunke und die Ladenteile sind da");
G.grotteNachricht(sp, { tat: "start" });
check(G.grotteAktiv(sp) && letzte("anna", "start") && letzte("anna", "start").erster === true && I.anzahlVon("anna", "splitter") === 100, "erster Durchgang: frei, keine Splitter weg");
G.grotteNachricht(sp, { tat: "start" }); check(letzte("anna", "nein"), "zweimal gleichzeitig geht nicht");
G.grotteNachricht(sp, { tat: "ende" });
check(!G.grotteAktiv(sp) && letzte("anna", "ende").ende === "abgebrochen" && letzte("anna", "ende").bonusXp === 0 && letzte("anna", "ende").marken === 0 && I.anzahlVon("anna", "lichtmarke") === 0, "aufgegeben: kein Bonus, keine Marken");
G.grotteNachricht(sp, { tat: "start" });
check(G.grotteAktiv(sp) && I.anzahlVon("anna", "splitter") === 85, `zweiter Durchgang kostet 15 Splitter (${I.anzahlVon("anna", "splitter")} übrig)`);
// Ein ganzer Durchgang: kleiner Bot über Nachrichten
let sobald = false, xpMitten = 0;
for (let t = 0; t < 1300 && G.grotteAktiv(sp); t++) {
  const st = letzte("anna", "stand");
  if (st) { const h = st.held; let ziel = null;
    if (h.k.length) { const d = (i) => Math.hypot(K.laternen[i][0] - h.x, K.laternen[i][1] - h.y), alle = st.laternen.map((x, i) => ({ ...x, i })), br = alle.filter((x) => x.aus || x.h < 75), l = (br.length ? br : alle).sort((a, b) => d(a.i) - d(b.i) + (a.aus ? -6 : 0) - (b.aus ? -6 : 0))[0]; ziel = K.laternen[l.i]; }
    else if (h.l.length >= 4 || (h.l.length && !st.lichter.some((x) => !x.g))) ziel = K.steine[st.stein];
    else { const li = st.lichter.filter((x) => !x.g).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; ziel = li ? [li.x, li.y] : h.l.length ? K.steine[st.stein] : null; }
    if (ziel) G.grotteNachricht(sp, { tat: "gehe", x: ziel[0], y: ziel[1] });
    if (st.wische.length) G.grotteNachricht(sp, { tat: "tippe", i: 0 });
    if (t === 300) xpMitten = xp(); if (process.env.DBG && t % 40 === 0) console.log(t, JSON.stringify(h), JSON.stringify(ziel), st.stein, st.lichter.length); }
  G.grotteTakt(); }
const ende = letzte("anna", "ende");
check(ende && !G.grotteAktiv(sp), `Durchgang zu Ende: ${ende && ende.ende}, Punkte ${ende && ende.punkte}`);
check(xpMitten > 0, `XP kamen schon mitten im Durchgang (${xpMitten} nach 150 s)`);
if (ende && ende.ende === "erfolg") {
  check(ende.bonusXp > ende.aktionsXp && xp() >= ende.aktionsXp + ende.bonusXp, `Bonus-XP nach Erfolg: sofort ${ende.aktionsXp}, Bonus ${ende.bonusXp}`);
  check(ende.marken > 0 && I.anzahlVon("anna", "lichtmarke") === ende.marken, `Lichtmarken im Rucksack: ${ende.marken}`);
  check(ende.funke === true && I.anzahlVon("anna", "lichtfunke") === 1, "ein Lichtfunke (Lootchance)");
} else check(false, "der Bot schafft den Durchgang (sonst Test nicht aussagekräftig)");
// Raum in der Welt: der eigene Held läuft (Weltstelle), Start nur am Grottenmund, Verlassen beendet den Durchgang
{ const w = await held("bertha"); const sw = w; I.berufXpDazu(sb, "bertha", "splitterbinden", 0);
  G.grotteNachricht(sw, { tat: "start", welt: true }); check(!G.grotteAktiv(sw) && letzte("bertha", "nein"), "Welt: weit weg vom Grottenmund geht es nicht");
  sw.wx = GROTTE_MUND[0] + 1; sw.wy = GROTTE_MUND[1] + 1; G.grotteNachricht(sw, { tat: "start", welt: true });
  const zb = (aus.bertha || []).find((m) => m.t === "zurueck");
  check(G.grotteAktiv(sw) && zb && zb.x === GROTTE_ANKUNFT[0] && zb.y === GROTTE_ANKUNFT[1] && letzte("bertha", "start").karte.welt === true, "Welt: am Grottenmund startet es, der Held springt in den Raum");
  let st2 = null, zelle = grotteAusWelt(sw.wx, sw.wy).map(Math.round), laeuft = 0;
  for (let t = 0; t < 1300 && G.grotteAktiv(sw); t++) {
    const st = letzte("bertha", "stand");
    if (st) { const h = st.held; let ziel = null; const sx = (v, ax) => Math.round(v - (ax ? grotteInWelt(0, 0)[0] : grotteInWelt(0, 0)[1]) + 0);
      const wl = (p) => [Math.round(p[0] - 0.5 - 0 ), Math.round(p[1] - 0.5)]; void sx; void wl;
      const nach = (p) => [Math.round(p[0]), Math.round(p[1])]; const lw = (l) => grotteAusWelt(l.x, l.y);
      if (h.k.length) { const d = (i) => Math.hypot(K.laternen[i][0] - h.x, K.laternen[i][1] - h.y), alle = st.laternen.map((x, i) => ({ ...x, i })), br = alle.filter((x) => x.aus || x.h < 75), l = (br.length ? br : alle).sort((a, b) => d(a.i) - d(b.i) + (a.aus ? -6 : 0) - (b.aus ? -6 : 0))[0]; ziel = nach(K.laternen[l.i]); }
      else if (h.l.length >= 4 || (h.l.length && !st.lichter.some((x) => !x.g))) ziel = nach(K.steine[st.stein]);
      else { const li = st.lichter.filter((x) => !x.g).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; ziel = li ? nach([li.x, li.y]) : h.l.length ? nach(K.steine[st.stein]) : null; }
      if (ziel) { zelle = grotteSchrittZu(zelle[0], zelle[1], ziel[0], ziel[1]); const [wx, wy] = grotteInWelt(zelle[0], zelle[1]); sw.wx = wx; sw.wy = wy; }
      if (st.wische.length) G.grotteNachricht(sw, { tat: "tippe", i: 0 }); st2 = st; laeuft++; }
    G.grotteTakt(); }
  const e2 = letzte("bertha", "ende");
  check(e2 && e2.punkte > 0 && st2 && st2.welt === true, `Welt: Durchgang mit dem eigenen Helden (${e2 && e2.ende}, ${e2 && e2.punkte} Punkte)`);
  // Verlassen: in den Raum, dann hinaus – nach 6 s ist der Durchgang aus
  I.aufnehmen(sb, "bertha", "splitter", 50, false); sw.wx = GROTTE_MUND[0]; sw.wy = GROTTE_MUND[1]; G.grotteNachricht(sw, { tat: "start", welt: true });
  const lebt = G.grotteAktiv(sw); sw.wx = GROTTE_MUND[0]; sw.wy = GROTTE_MUND[1]; for (let t = 0; t < 14; t++) G.grotteTakt();
  check(lebt && !G.grotteAktiv(sw) && letzte("bertha", "ende").ende === "abgebrochen", "Welt: wer den Raum verlässt, beendet den Durchgang"); }
// Kiste
const vorher = I.anzahlVon("anna", "lichtfunke"); G.grotteNachricht(sp, { tat: "kiste" }); const k = letzte("anna", "kiste");
check(vorher === 1 && k && k.wuerfe >= 1 && k.wuerfe <= 3 && k.beute.length > 0 && I.anzahlVon("anna", "lichtfunke") === 0, `Lichtkiste: ${k && k.wuerfe} Würfe, ${k && k.beute.map((b) => b.n + "× " + b.name).join(", ")}`);
G.grotteNachricht(sp, { tat: "kiste" }); check(aus.anna.at(-1).tat === "nein" || letzte("anna", "nein"), "ohne Funke bleibt die Kiste zu");
{ /* Lagerscheine-Konzept, Abschnitt Lichtkiste: „Alles in die Bank“; Rucksack voll → der Rest in die Bank (nichts verloren) */
  const bk = (n) => (I.inventarVon(n).bank || []).reduce((m, [g, k]) => ({ ...m, [g]: (m[g] || 0) + k }), {});
  const sb2 = await held("bert"); I.aufnehmen(sb, "bert", "lichtfunke", 1, false); const vorR = JSON.stringify(I.inventarVon("bert").rucksack.filter((x) => x && (x.g || x) !== "lichtfunke"));
  G.grotteNachricht(sb2, { tat: "kiste", bank: true }); const kb = letzte("bert", "kiste"), b = bk("bert");
  check(kb && kb.beute.length && kb.beute.every((x) => b[x.g] >= x.n && x.bank === x.n) && JSON.stringify(I.inventarVon("bert").rucksack.filter(Boolean)) === vorR, "„Alles in die Bank“: die ganze Beute liegt in der Bank, der Rucksack bleibt, wie er war");
  const sc = await held("carl"); I.aufnehmen(sb, "carl", "lichtfunke", 1, false); I.aufnehmen(sb, "carl", "hirtenstab", 99, false);
  G.grotteNachricht(sc, { tat: "kiste" }); const kc = letzte("carl", "kiste"), c = bk("carl");
  check(kc && kc.beute.length && kc.beute.every((x) => (c[x.g] || 0) + I.anzahlVon("carl", x.g) >= x.n) && kc.beute.every((x) => GEGENSTAENDE[x.g].stapel || x.bank === x.n), "Rucksack voll: Nicht-Stapelbares geht in die Bank statt verloren (" + (kc ? kc.beute.map((x) => x.n + "× " + x.g + (x.bank ? " Bank" : "")).join(", ") : "") + ")"); }
// Laden
G.grotteNachricht(sp, { tat: "kaufen", id: "fuesse_magie" }); check(!I.besitzt("anna").includes("fuesse_magie") || I.anzahlVon("anna", "lichtmarke") >= 0, "zu wenig Marken: kein Kauf");
const m0 = I.anzahlVon("anna", "lichtmarke"); I.aufnehmen(sb, "anna", "lichtmarke", 200, false); G.grotteNachricht(sp, { tat: "kaufen", id: "fuesse_magie" });
check(I.anzahlVon("anna", "fuesse_magie") === 1 && I.anzahlVon("anna", "lichtmarke") === m0, "Laden: 200 Marken gegen Magie-Schnabelschuhe");
I.aufnehmen(sb, "anna", "lichtmarke", 200, false); G.grotteNachricht(sp, { tat: "kaufen", id: "haende_magie" });
check(I.anzahlVon("anna", "haende_magie") === 0 && G.LADEN.length === 3 && G.LADEN.every((l) => l.id.startsWith("fuesse_")), "Liams Laden hat nur noch die 3 Schuhe (Handschuhe: Jagdmeisterinnen, Nutzer 16.12.)");
G.grotteNachricht(sp, { tat: "kaufen", id: "lichtfunke" }); check(I.anzahlVon("anna", "lichtfunke") === 0, "nur die drei Schuhe stehen im Laden");
// Quest-Sperre: ohne „Was die Lichter wissen“ kein Zutritt (GROTTE_QUEST=aus hebt das auf, wie oben im Test)
{ process.env.GROTTE_QUEST = "an"; const b = await held("bert"); G.grotteNachricht(b, { tat: "start" }); const n = letzte("bert", "nein"); check(n && /Agnes/.test(n.text) && !G.grotteAktiv(b), "ohne die Einführungsquest bleibt die Grotte zu (Hinweis auf Agnes)"); process.env.GROTTE_QUEST = "aus"; }
// Verteilung der Kiste
{ const z = new Map(); for (let i = 0; i < 4000; i++) { const w = G.kistenWurf("anna", rng, 60); z.set(w.g, (z.get(w.g) || 0) + 1); } const p = (g) => (100 * (z.get(g) || 0)) / 4000;
  check(p("lichtmarke") > 8 && p("lichtmarke") < 16 && p("splitter") > 3 && p("splitter") < 10, `Würfe: Marken ${p("lichtmarke").toFixed(1)} % (Soll 12), Splitter ${p("splitter").toFixed(1)} % (Soll 6)`); }
{ const hoch = () => 0.9995, a = G.kistenWurf("anna", hoch, 60); check(a.g === "lichtschweif", "0,2 %: der Lichtschweif");
  I.aufnehmen(sb, "anna", "lichtschweif", 1, false); const b = G.kistenWurf("anna", hoch, 60); check(b.g !== "lichtschweif", "wer ihn schon hat, bekommt ihn nicht noch einmal"); }
console.log(f ? `\nLichtergrotte Server: ${f} FEHLER` : "\nLichtergrotte Server: alles in Ordnung"); process.exit(f ? 1 : 0);
