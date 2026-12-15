/*
 * Riftmere – Kollision an Stationen (Entscheidung des Nutzers, nach Build 104): im Gehraster des Servers (karten.ts weltRaster, die eine Kampfwelt)
 * sind die Felder unter Werkstätten, Kochstellen, Bankschaltern und Bankkisten gesperrt – wie in der App (godot/skripte/skilling.gd station_sperren).
 * Geprüft:
 *  · Rechnung wie die App: Werkbank 1,9 × 0,78 m (nur bodennahe Kästen) → 3 Felder; Station ohne Modell (Esse) → Kasten 0,9 × 0,9; Feuer = Lagerfeuer
 *  · jede Werkstatt, jeder Schalter, jede Bankkiste: ihre Felder sind im Weltraster gesperrt
 *  · der Stehplatz (Punkt „nutzer“ bzw. „kunde“ des Modells) bleibt von der eigenen Station frei (die App sperrt ihn bei krummen Stellen mit – der Server nie mehr als die App)
 *  · eine Meldung nach dem Bau des Rasters gilt sofort
 * Aufruf (im Ordner realtime): node test/stationen-kollision.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { readFileSync, unlinkSync } from "node:fs";
const R = new URL("..", import.meta.url).pathname;
let f = 0; const check = (ok, t, e = []) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) { f++; for (const z of e.slice(0, 8)) console.log("    " + z); } };
const datei = join(tmpdir(), `riftmere-stationen-kollision-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/karten"; export * from "./shared/handwerk"; export * from "./shared/bank"; export * from "./shared/stationen_kollision";', resolveDir: R, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
const schl = (l) => l.map(([x, y]) => x + "|" + y).sort().join(" ");

check(schl(M.stationsFelder("werkbank", 6530.5, 6426.5)) === "6529|6426 6530|6426 6531|6426", `Werkbank bei 6530,5|6426,5: ${schl(M.stationsFelder("werkbank", 6530.5, 6426.5))} (wie die App)`);
check(schl(M.stationsFelder("esse", 6500.5, 6400.5)) === "6500|6400" && M.stationsFelder("esse", 6500, 6400).length === 4, "Station ohne Modell (Esse): Kasten 0,9 × 0,9");
check(schl(M.stationsFelder("feuer", 6442, 6687.25)) === schl(M.stationsFelder("lagerfeuer", 6442, 6687.25)), "Feuer nimmt die Maße des Lagerfeuers");

const Ra = M.weltRaster(), gesperrt = (x, y) => Ra.fels[(y - M.WELT_Y0) * Ra.b + (x - M.WELT_X0)] === 1;
const imRaster = (x, y) => x >= M.WELT_X0 && y >= M.WELT_Y0 && x < M.WELT_X0 + Ra.b && y < M.WELT_Y0 + Ra.h;
const offen = [];
for (const w of M.WERKSTAETTEN) for (const [x, y] of M.stationsFelder(w.station, w.x, w.y)) if (imRaster(x, y) && !gesperrt(x, y)) offen.push(`${w.id}: ${x}|${y}`);
for (const b of M.BANKSCHALTER) for (const [x, y] of M.stationsFelder("bankschalter", b.x, b.y + M.SCHALTER_VERSATZ)) if (imRaster(x, y) && !gesperrt(x, y)) offen.push(`${b.id}: ${x}|${y}`);
for (const k of M.BANKKISTEN) for (const [x, y] of M.stationsFelder("bankkiste", k.x, k.y)) if (imRaster(x, y) && !gesperrt(x, y)) offen.push(`${k.id}: ${x}|${y}`);
check(offen.length === 0, `${M.WERKSTAETTEN.length} Werkstätten, ${M.BANKSCHALTER.length} Schalter, ${M.BANKKISTEN.length} Bankkisten: alle Felder darunter gesperrt`, offen);

/* Stehplatz (Punkt „nutzer“, +z = Süden = +y) bleibt von der eigenen Station frei */
const MOD = JSON.parse(readFileSync(join(R, "../img/objekte3d/stationen_modelle.json"), "utf8")).modelle;
const nutzer = (st) => { for (const [n, m] of Object.entries(MOD)) if (n === (st === "feuer" ? "lagerfeuer" : st) || (m.stationen || []).includes(st)) return m.punkte && (m.punkte.nutzer || m.punkte.kunde); return null; };
const zu = [];
const alle = [...M.WERKSTAETTEN, ...M.BANKSCHALTER.map((b) => ({ ...b, y: b.y + M.SCHALTER_VERSATZ, station: "bankschalter" })), ...M.BANKKISTEN.map((k) => ({ ...k, station: "bankkiste" }))];
for (const w of alle) { const p = nutzer(w.station); if (!p) continue; const sx = Math.floor(w.x + p[0]), sy = Math.floor(w.y + p[2]);
  if (M.stationsFelder(w.station, w.x, w.y).some(([x, y]) => x === sx && y === sy)) zu.push(`${w.id}: Stehplatz ${sx}|${sy}`); }
check(zu.length === 0, `${alle.length} Stationen: der Stehplatz (Punkt nutzer/kunde) liegt nicht unter der eigenen Station`, zu);

/* Bankschalter: das Modell steht ein Feld nördlich des Stehplatzes (App #530), der Stehplatz x/y selbst ist von keinem Schalter gesperrt */
{ const belegt = new Set(M.BANKSCHALTER.flatMap((b) => M.stationsFelder("bankschalter", b.x, b.y + M.SCHALTER_VERSATZ)).map(([x, y]) => x + "|" + y)), zu = M.BANKSCHALTER.filter((b) => belegt.has(Math.floor(b.x) + "|" + Math.floor(b.y)));
  check(M.SCHALTER_VERSATZ === -1 && zu.length === 0, "Bankschalter: Modell bei y − 1, der Stehplatz x/y bleibt frei", zu.map((b) => b.id)); }
/* späte Meldung gilt sofort */
const fx = M.WELT_X0 + 5, fy = M.WELT_Y0 + 5, vorher = Ra.fels[5 * Ra.b + 5]; Ra.fels[5 * Ra.b + 5] = 0;
M.weltFelderSperren([[fx, fy]]); check(gesperrt(fx, fy), "Meldung nach dem Bau des Rasters: Feld sofort gesperrt"); Ra.fels[5 * Ra.b + 5] = vorher;
console.log(f ? `\nStationen-Kollision: ${f} FEHLER` : "\nStationen-Kollision: alles in Ordnung"); process.exit(f ? 1 : 0);
