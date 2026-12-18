/*
 * Riftmere – Positionen der Stationen aus realtime/welt/stationen_orte.json (Leitstelle 15.12., Werkstatt).
 * Jede Werkstatt, jeder Bankschalter (auch die der Bankhäuser), jede Bankkiste und der Friseur hat eine gültige Stelle; die Werte kommen im Spiel an;
 * keine Leichen in der Datei; welt/bedienstellen.json erzeugt die Pipeline nach dem Merge neu (welt-live.sh; von Hand: node werkzeug/welt/bedienstellen.mjs).
 * Aufruf (im Ordner realtime): node test/stationen-orte.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-stationen-orte-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { WERKSTAETTEN, STATIONEN } from "./shared/handwerk"; import "./shared/zunft"; export { KESSEL } from "./shared/kraeuter"; export { BANKSCHALTER, BANKGEBAEUDE, BANKKISTEN, nahAnBank } from "./shared/bank"; export { SPIEL_SYMBOLE, spielSymboleOhne, ladenArt } from "./shared/kartensymbole"; export { LADEN_LISTE } from "./shared/laeden"; export { SALON } from "./shared/salon"; import K from "./shared/kochstellen.json"; export const KOCH = K; export * from "./shared/stationen_orte";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const S = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const J = JSON.parse(readFileSync(new URL("../welt/stationen_orte.json", import.meta.url), "utf8"));
const inWelt = (o) => S.stelleGueltig(o) && o.x > 0 && o.y > 0 && o.x < 100000 && o.y < 100000;
const gleich = (a, o) => o && a.x === o.x && a.y === o.y;
const teil = (name, liste, tabelle) => {
  const ohne = liste.filter((x) => !inWelt(tabelle[x.id])), abw = liste.filter((x) => tabelle[x.id] && !gleich(x, tabelle[x.id])), ids = new Set(liste.map((x) => x.id)), leichen = Object.keys(tabelle).filter((id) => !ids.has(id) && tabelle[id] !== null && !id.startsWith("ws_")); /* null = gelöscht, ws_ = neu (test/stationen-neu) */
  check(liste.length > 0 && !ohne.length, `${name}: jede hat eine gültige Stelle (${liste.length}${ohne.length ? "; fehlt: " + ohne.map((x) => x.id).join(", ") : ""})`);
  check(!abw.length, `${name}: die Stellen kommen im Spiel an` + (abw.length ? ": " + abw.map((x) => x.id).join(", ") : ""));
  check(!leichen.length, `${name}: keine Einträge ohne Station` + (leichen.length ? ": " + leichen.join(", ") : "")); };

const anderswo = new Set([...S.KOCH.stellen.map((k) => k.id), ...S.KESSEL.map((k) => k.id)]); /* Kochstellen und Kräuterkessel haben ihre eigene Datei */
teil("Werkstätten", S.WERKSTAETTEN.filter((W) => !anderswo.has(W.id)), J.werkstaetten);
teil("Bankschalter", S.BANKSCHALTER, J.bankschalter); /* 15.12.: auch die Schalter der Bankhäuser stehen als Schalter in der Datei – die Bank ist der Schalter */
check(!("bankgebaeude" in J) && S.BANKGEBAEUDE.every((g) => !S.BANKSCHALTER.some((b) => b.id === g.id + "_bankschalter") || J.bankschalter[g.id + "_bankschalter"] !== undefined), "kein Bankgebäude mehr in der Datei – jedes Bankhaus hat seinen Schalter dort");
{ const J2 = Object.entries(J.bankschalter).filter(([id, o]) => o && id.endsWith("_bankschalter") && S.BANKGEBAEUDE.some((g) => g.id + "_bankschalter" === id)); check(J2.length === S.BANKGEBAEUDE.length && J2.every(([id, o]) => S.nahAnBank("waldmark", o.x, o.y)), "an jedem Schalter der Bankhäuser öffnet die Bank (dazu weiter beim Bankier)"); }
teil("Bankkisten", S.BANKKISTEN, J.bankkisten);
check(!J.salons.nia || inWelt(J.salons.nia) && gleich(S.SALON, J.salons.nia), "Friseur (Nias Salon): gültige Stelle, kommt im Spiel an");
check([["esse", "esse"], ["werkbank", "werkbank_osthof"], ["bindestein", "bindestein_linde"]].every(([st, id]) => !J.werkstaetten[id] || gleich(S.STATIONEN[st], J.werkstaetten[id])), "STATIONEN (Texte) folgen dem ersten Standort");
/* bedienstellen.json passt zur Datei (sonst: node werkzeug/welt/bedienstellen.mjs) */
{ const B = JSON.parse(readFileSync(new URL("../welt/bedienstellen.json", import.meta.url), "utf8")), liste = Array.isArray(B) ? B : B.stellen || B.stationen || [];
  const soll = { esse: J.werkstaetten.esse, amboss: J.werkstaetten.amboss, bindestein: J.werkstaetten.bindestein_linde, werkbank_osthof: J.werkstaetten.werkbank_osthof };
  const falsch = Object.entries(soll).filter(([, o]) => o).filter(([id, o]) => { const e = liste.find((x) => x.id === id); return !e || e.x !== o.x || e.y !== o.y; }).map(([id]) => id);
  check(liste.length > 0, "welt/bedienstellen.json ist da");
  /* veraltet ist kein Fehler: die Pipeline (welt-live.sh) erzeugt sie nach jedem Merge neu – die Werkstatt hat kein Node */
  console.log(falsch.length ? "ℹ welt/bedienstellen.json noch auf altem Stand (" + falsch.join(", ") + ") – die Pipeline erzeugt sie nach dem Merge neu (oder: node werkzeug/welt/bedienstellen.mjs)" : "✓ welt/bedienstellen.json passt zu stationen_orte.json"); }
/* Kartensymbole (Leitstelle 15.12.): Stationen, Läden, Banken und Friseur setzt das Spiel selbst; von Hand (welt/bibliothek/kartensymbole.json) nur, was kein eigenes Objekt hat */
{ const H = JSON.parse(readFileSync(new URL("../welt/bibliothek/kartensymbole.json", import.meta.url), "utf8"));
  const W = JSON.parse(readFileSync(new URL("../../echtzeit/welt/welt.json", import.meta.url), "utf8")); /* gebackener Stand (bauen.mjs) */
  const auto = [...S.LADEN_LISTE.filter((L) => !L.nurReden).map((L) => ({ s: S.ladenArt(L), x: L.x, y: L.y })), ...[...S.BANKGEBAEUDE, ...S.BANKSCHALTER].map((b) => ({ s: "bank", x: b.x, y: b.y })), ...S.SPIEL_SYMBOLE];
  const nah = (q, l) => l.some((a) => a.s === q.s && Math.hypot(a.x - q.x, a.y - q.y) < (q.s === "bank" ? 10 : 4));
  const SELBST = new Set(["holzfaellerei", "mine"]); /* setzt bauen.mjs aus holz/bergbau_standorte.json */
  const gebacken = Object.entries(W.regionen).flatMap(([n, r]) => (r.symbole || []).filter((q) => !SELBST.has(q.s)).map((q) => ({ ...q, n })));
  const vonHand = (q) => Object.values(H.orte[q.n] || {}).includes(q.s) || (H.punkte[q.n] || []).some((p) => p.s === q.s && Math.hypot(p.x - q.x, p.y - q.y) < 1);
  const GRUPPE = { amboss: "werkstaetten", ofen: "werkstaetten", werkbank: "werkstaetten", friseur: "salons", bank: "bankschalter" }; /* gelöscht (null) in dieser Gruppe: das gebackene Symbol darf bis zum Neubacken fehlen */
  const geloescht = (s) => GRUPPE[s] && Object.values(J[GRUPPE[s]] || {}).some((v) => v === null);
  const verloren = gebacken.filter((q) => !vonHand(q) && !nah(q, auto) && !geloescht(q.s));
  check(!verloren.length, `die Karte verliert kein Symbol der Handliste (${gebacken.length} gebacken)` + (verloren.length ? ": " + verloren.map((q) => q.n + "/" + q.s).join(", ") : ""));
  const doppelt = gebacken.filter((q) => vonHand(q) && nah(q, auto));
  check(!doppelt.length, "die Handliste hat keine Symbole mehr, die das Spiel selbst setzt" + (doppelt.length ? ": " + doppelt.map((q) => q.n + "/" + q.s).join(", ") : ""));
  const ART = { amboss: "amboss", esse: "ofen", werkbank: "werkbank" }, nahB = (q, l) => l.some((a) => a.s === q.s && Math.hypot(a.x - q.x, a.y - q.y) < 6) /* dicht stehende teilen ein Symbol in ihrer Mitte (STATION_BUENDEL) */, ohne = S.WERKSTAETTEN.filter((X) => ART[X.station] && !nahB({ s: ART[X.station], x: X.x, y: X.y }, S.SPIEL_SYMBOLE));
  check(!ohne.length && nahB({ s: "friseur", x: S.SALON.x, y: S.SALON.y }, S.SPIEL_SYMBOLE), "jeder Amboss, Ofen, jede Werkbank und der Friseur hat ein Kartensymbol" + (ohne.length ? " – fehlt: " + ohne.map((X) => X.id).join(", ") : ""));
  const zwei = S.spielSymboleOhne(gebacken).filter((q) => nah(q, gebacken));
  check(!zwei.length && (S.spielSymboleOhne(gebacken).length < S.SPIEL_SYMBOLE.length || !gebacken.some((q) => nah(q, S.SPIEL_SYMBOLE))),   /* nach dem Neubacken gibt es nichts mehr auszublenden */
    "Minikarte/Weltkarte: kein Symbol doppelt neben einem gebackenen (bis die Welt neu backt)"); }
/* ungültige Einträge bleiben unbeachtet */
{ const z = { x: 1, y: 2 }; S.stelleSetzen(z, { x: "a", y: 3 }); S.stelleSetzen(z, undefined); check(z.x === 1 && z.y === 2, "ungültige Einträge bleiben unbeachtet"); }
console.log(f ? `\nStationen-Orte: ${f} FEHLER` : "\nStationen-Orte: alles in Ordnung"); process.exit(f ? 1 : 0);
