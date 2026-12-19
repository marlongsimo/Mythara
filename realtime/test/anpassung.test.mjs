/*
 * Riftmere – Werkstatt-Anpassungen (shared/anpassung.ts, Leitstelle 18.12.): die drei Dateien shared/anpassung/*.json
 *  · eingecheckte Dateien: keine Fehler (verwaist, außerhalb des Rahmens, nur Wiederholung); Warnungen (TS geändert) werden gezeigt, blockieren aber nicht
 *  · leere Datei {} = unverändertes Spiel; eine Anpassung wirkt (auch auf Abgeleitetes wie die Stufe) und merkt sich den TS-Wert
 *  · Prüfregeln: unbekannte Id/Feld/Gegenstand, Wiederholung des TS-Werts, Rahmen, Drift (ts ≠ TS-Wert) als Warnung, JSON-Pfade
 *  · Schnittstelle über den Spielserver (localhost:8919): ohne Schlüssel 403, /werkstatt/daten (wirksame Werte), /werkstatt/pruefen
 * Aufruf (im Ordner realtime): node test/anpassung.test.mjs
 */
import { serverBereit } from "./server-bereit.mjs";
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs"; import { spawn } from "node:child_process";
const R = new URL("..", import.meta.url).pathname, datei = join(tmpdir(), `riftmere-anpassung-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/anpassung"; export { MONSTER, ANPASSUNG_MELDUNGEN, stufeVon } from "./shared/config"; export { LAEDEN, ANPASSUNG_MELDUNGEN_LAEDEN } from "./shared/laeden";', resolveDir: R, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const A = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const Q = { gegner: A.MONSTER, beute: A.MONSTER, laeden: A.LAEDEN };
console.log("\nEingecheckte Dateien");
for (const d of ["gegner", "beute", "laeden"]) { const J = JSON.parse(readFileSync(`${R}shared/anpassung/${d}.json`, "utf8")), P = A.anpassungPruefen(d, J, Q[d]);
  for (const w of P.warnungen) console.log(`    Warnung ${d}: ${w.pfad} – ${w.text.split(" | ")[0]}`);
  check(P.ok, `${d}.json: ${Object.keys(J).length} Einträge, keine Fehler${P.fehler.length ? " – " + P.fehler.map((x) => x.pfad + ": " + x.text.split(" | ")[0]).join("; ") : ""}`); }
check(A.ANPASSUNG_MELDUNGEN.every((m) => !/verwaist|außerhalb|Wiederholt/.test(m.text)) && A.ANPASSUNG_MELDUNGEN_LAEDEN.every((m) => !/verwaist|außerhalb|Wiederholt/.test(m.text)), "beim Start keine Fehler beim Anwenden");

console.log("\nRegeln");
const art = Object.keys(A.MONSTER).find((k) => A.MONSTER[k].v2 && A.MONSTER[k].drops && A.MONSTER[k].drops.some((d) => d.wurf.length) && !A.ANPASSUNG_BASIS.gegner.has(k + ".lp")), M = A.MONSTER[art];
const lp = M.lp, st = M.v2.staerke ?? 0, alleW = M.drops.flatMap((d) => d.wurf), w0 = alleW.find((w) => alleW.filter((x) => x.g === w.g).every((x) => x.chance === w.chance)) || alleW[0]; /* ein Gegenstand, der nicht mit verschiedenen Chancen vorkommt */
check(A.anpassungPruefen("gegner", {}, A.MONSTER).ok && A.anpassungAnwenden("gegner", {}, A.MONSTER).length === 0 && M.lp === lp, "leere Datei {}: ok, nichts geändert");
{ const P = A.anpassungPruefen("gegner", { [art]: { lp: { wert: lp, ts: lp } } }, A.MONSTER); check(!P.ok && /Wiederholt/.test(P.fehler[0].text) && P.fehler[0].pfad === art + ".lp", `Wert = TS-Wert: Fehler mit Pfad „${art}.lp“`); }
{ const P = A.anpassungPruefen("gegner", { gibtsnicht: { lp: { wert: 5, ts: 1 } }, [art]: { flugkraft: { wert: 1, ts: 0 }, v2: { staerke: { wert: -5, ts: st } } } }, A.MONSTER);
  check(!P.ok && P.fehler.some((x) => x.pfad === "gibtsnicht.lp" && /verwaist/.test(x.text)) && P.fehler.some((x) => x.pfad === art + ".flugkraft") && P.fehler.some((x) => x.pfad === art + ".v2.staerke" && /außerhalb/.test(x.text)), "unbekannte Id (verwaist), unbekanntes Feld, Wert außerhalb des Rahmens: Fehler mit JSON-Pfad"); }
{ const P = A.anpassungPruefen("gegner", { [art]: { lp: { wert: lp + 10, ts: lp - 1 } } }, A.MONSTER); check(P.ok && P.warnungen.length === 1 && /überdeckt/.test(P.warnungen[0].text), "TS-Wert hat sich seit dem Schreiben geändert: nur Warnung"); }
{ const vorher = A.stufeVon(art), m = A.anpassungAnwenden("gegner", { [art]: { lp: { wert: lp * 3, ts: lp } } }, A.MONSTER);
  check(m.length === 0 && M.lp === lp * 3 && A.ANPASSUNG_BASIS.gegner.get(art + ".lp") === lp, `Anpassung wirkt (LP ${lp} → ${M.lp}), TS-Wert gemerkt`);
  const P = A.anpassungPruefen("gegner", { [art]: { lp: { wert: lp, ts: lp } } }, A.MONSTER); check(!P.ok && /Wiederholt/.test(P.fehler[0].text), "nach dem Anwenden prüft die Werkstatt weiter gegen den TS-Wert, nicht gegen den angepassten");
  void vorher; }
{ const P = A.anpassungPruefen("beute", { [art]: { [w0.g]: { chance: { wert: 150, ts: w0.chance } }, gibtsnicht: { chance: { wert: 0.1, ts: 0.2 } } } }, A.MONSTER);
  check(!P.ok && P.fehler.some((x) => x.pfad === `${art}.${w0.g}.chance`) && P.fehler.some((x) => x.pfad === `${art}.gibtsnicht.chance` && /verwaist/.test(x.text)), "Beute: Chance über 100 % und nicht geworfener Gegenstand: Fehler");
  const neu = w0.chance === 50 ? 40 : 50, m = A.anpassungAnwenden("beute", { [art]: { [w0.g]: { chance: { wert: neu, ts: w0.chance } } } }, A.MONSTER);
  check(m.length === 0 && w0.chance === neu, `Beute: Chance von ${w0.g} angepasst`); }
{ const L = Object.values(A.LAEDEN).find((x) => x.waren && x.waren.length), w = L.waren[0], P = A.anpassungPruefen("laeden", { [L.id]: { [w.g]: { preis: { wert: w.preis + 1, ts: w.preis } }, gibtsnicht: { preis: { wert: 1, ts: 2 } } } }, A.LAEDEN);
  check(!P.ok && P.fehler.length === 1 && P.fehler[0].pfad === `${L.id}.gibtsnicht.preis`, "Läden: Preisänderung ok, nicht geführte Ware verwaist"); }
check(!A.anpassungPruefen("gegner", [], A.MONSTER).ok && !A.anpassungPruefen("gegner", { x: { lp: 5 } }, A.MONSTER).ok, "kaputte Form (Liste statt Objekt, Wert ohne { wert, ts }): Fehler");
console.log("\nSchnittstelle (Spielserver, localhost:8919, nach node build.mjs)");
{ const srv = spawn(process.execPath, ["server/dist/server.js"], { cwd: R, env: { ...process.env, PORT: "8919", WERKSTATT_SCHLUESSEL: "probe-schluessel-123" }, stdio: ["ignore", "pipe", "pipe"] });
  const warte = (ms) => new Promise((r) => setTimeout(r, ms)), U = "http://localhost:8919", S = { authorization: "Bearer probe-schluessel-123" }; let log = ""; srv.stderr.on("data", (c) => (log += c)); await serverBereit(srv, 8919);
  try {
    check((await fetch(U + "/werkstatt/daten?art=gegner")).status === 403 && (await fetch(U + "/werkstatt/daten?art=gegner", { headers: { authorization: "Bearer falsch-schluessel-12" } })).status === 403, "ohne oder mit falschem Schlüssel: 403");
    const g = await (await fetch(U + "/werkstatt/daten?art=gegner", { headers: S })).json(), b = await (await fetch(U + "/werkstatt/daten?art=beute", { headers: S })).json(), l = await (await fetch(U + "/werkstatt/daten?art=laeden", { headers: S })).json();
    const wo = Object.keys(g.werte).find((k) => typeof g.werte[k].lp === "number"); check(g.ok && wo && typeof g.werte[wo].lp === "number" && g.angepasst && b.ok && Object.values(b.werte).some((x) => x[0] && x[0].g) && l.ok && l.werte.waffen && l.werte.waffen[0].preis > 0 && g.rahmen["v2.staerke"] && g.rahmen["v2.staerke"].max === 1000 && g.rahmen["v2.abwehr.nah"] && b.rahmen.chance.max === 100 && l.rahmen.preis, `daten: gegner (${Object.keys(g.werte).length}), beute (${Object.keys(b.werte).length}), läden (${Object.keys(l.werte).length}) mit wirksamen Werten und „angepasst“`);
    const p = await (await fetch(U + "/werkstatt/pruefen", { method: "POST", headers: { ...S, "content-type": "application/json" }, body: JSON.stringify({ datei: "gegner", inhalt: { [wo]: { lp: { wert: g.werte[wo].lp, ts: g.werte[wo].lp } } } }) })).json();
    check(p.ok === false && p.fehler[0].pfad === wo + ".lp", `pruefen: Wiederholung des TS-Werts → ok:false mit Pfad ${wo}.lp`);
    const q = await (await fetch(U + "/werkstatt/pruefen", { method: "POST", headers: S, body: JSON.stringify({ datei: "gegner", inhalt: { [wo]: { lp: { wert: g.werte[wo].lp + 5, ts: g.werte[wo].lp } } } }) })).json();
    check(q.ok === true && q.fehler.length === 0, "pruefen: gültige Anpassung → ok:true (nichts wird gespeichert)");
    const post = async (pfad, body) => (await fetch(U + pfad, { method: "POST", headers: S, body: JSON.stringify(body) })).json();
    const wv = Object.keys(g.werte).find((k) => g.werte[k].v2), b0 = await post("/werkstatt/rechner/balance", { arten: [wv] }), z0 = b0.arten[wv].zeilen, lp0 = g.werte[wv].lp; /* Gegner mit Kampfwerten v2 (ohne: kein Rechenwert) */
    check(b0.ok && z0.length === 5 && z0.every((z) => ["gruen", "gelb", "orange", "rot"].includes(z.farbe) && z.siegSek > 0 && z.dpsHeld > 0) && z0[0].held === 10, `Balance ohne Anpassung: ${wv} je Heldenstufe (${z0.map((z) => z.held + ":" + z.farbe).join(" ")})`);
    const b1 = await post("/werkstatt/rechner/balance", { gegner: { [wv]: { lp: { wert: lp0 * 3, ts: lp0 } } } }), g2 = await (await fetch(U + "/werkstatt/daten?art=gegner", { headers: S })).json();
    check(b1.ok && b1.arten[wv].zeilen.every((z, i) => z.siegSek > z0[i].siegSek * 2.5) && g2.werte[wv].lp === lp0, "Balance mit Anpassung (LP ×3): Siegzeit ~×3; danach sind die wirksamen Werte unverändert (nur gerechnet)");
    const ba = Object.keys(b.werte)[0], e0 = b.werte[ba][0], r0 = await post("/werkstatt/rechner/beute", { arten: [ba] }), x0 = r0.arten[ba].eintraege.find((x) => x.g === e0.g);
    check(r0.ok && x0 && x0.proKill > 0 && (x0.medianKills === null || x0.medianKills >= 1) && typeof x0.je1000 === "number", `Beute ohne Anpassung: ${ba}/${e0.g} ${x0 && x0.je1000} je 1000 Siege, Median ${x0 && x0.medianKills}`);
    check((await post("/werkstatt/rechner/balance", {})).ok === false, "Rechner ohne Arten: ok:false mit Hinweis");
    check((await fetch(U + "/werkstatt/pruefen", { method: "POST", headers: S, body: "{kaputt" })).status === 400 && (await fetch(U + "/werkstatt/gibtsnicht", { headers: S })).status === 404, "kaputtes JSON 400, unbekannter Pfad 404");
  } finally { srv.kill(); } }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
