/*
 * Riftmere – Osthof, Werkbank im linken Haus (Nutzer, Build 118): Held lief zur Rückseite und öffnete das Menü durch die Wand.
 * Ursachen: (1) die Godot-Weltdaten (daten/welt/geh_server.bild) waren älter als das Werkstatt-Haus (#612): die Werkbank lag dort in der Nordwand;
 * (2) ein Ofen im Haus. Entscheidung des Nutzers: alle Möbel raus, nur die Werkbank bleibt.
 * Geprüft (Server-Raster, wie im Spiel):
 *  · das Haus (weidenhain_haus_holz_03w) hat keine Möbel (Bauplan und Kollision)
 *  · Weg von draußen vor der Tür über den Eingang bis zum Stehplatz vor der Werkbank (acht Richtungen, nicht um Ecken)
 *  · der Stehplatz liegt im Haus; von hinten (draußen an der Nordwand) ist die Werkbank nicht bedienbar, vorn im Haus schon
 * Aufruf (im Ordner realtime): node test/osthof-werkbank.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { readFileSync, unlinkSync } from "node:fs";
const R = new URL("..", import.meta.url).pathname;
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const datei = join(tmpdir(), `riftmere-osthof-werkbank-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/karten"; export * from "./shared/handwerk";', resolveDir: R, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const finde = (x) => (x && typeof x === "object" ? (x.id === "weidenhain_haus_holz_03w" ? x : Object.values(x).map(finde).find(Boolean)) : undefined);
const plan = finde(J("../welt/bibliothek/bauplaene.json")), obj = finde(J("../welt/bibliothek/objekte.json"));
check(plan && (plan.innen?.moebel || []).length === 0, "Bauplan des Werkstatt-Hauses: keine Möbel");
check(obj && !(obj.kollision?.moebel || []).length, "Kollision des Werkstatt-Hauses: keine Möbel");
const W = M.WERKSTAETTEN.find((w) => w.id === "werkbank_osthof");
check(Boolean(W), "Werkbank Osthof ist eine Station");
const Ra = M.weltRaster(), gesp = (x, y) => Ra.fels[(y - M.WELT_Y0) * Ra.b + (x - M.WELT_X0)] === 1;
const bfs = (von, nach) => { const q = [von], her = new Map([[von.join(), 1]]), n = new Map([[von.join(), 0]]);
  while (q.length) { const c = q.shift(); if (c[0] === nach[0] && c[1] === nach[1]) return n.get(c.join());
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const a = c[0] + dx, b = c[1] + dy, k = a + "," + b;
      if ((!dx && !dy) || her.has(k) || gesp(a, b) || Math.abs(a - nach[0]) > 12 || Math.abs(b - nach[1]) > 12 || (dx && dy && (gesp(c[0] + dx, c[1]) || gesp(c[0], c[1] + dy)))) continue; her.set(k, 1); n.set(k, n.get(c.join()) + 1); q.push([a, b]); } }
  return -1; };
const sx = Math.floor(W.x), sy = Math.floor(W.y + 1);
const lang = bfs([sx, sy + 6], [sx, sy]);
check(!gesp(sx, sy), `Stehplatz vor der Werkbank (${sx}|${sy}) ist frei`);
check(lang > 0 && lang < 16, `Weg von draußen (${sx}|${sy + 6}) über den Eingang bis zum Stehplatz: ${lang} Schritte`);
check(Math.abs(W.x - 6522.5) < 3 && sy > 6423 && sy < 6427, "Stehplatz liegt im Haus (zwischen Nord- und Südwand)");
check(!M.werkstattErreichbar(W.x, W.y - 2.0, W), "hinter dem Haus (Nordwand): Werkbank nicht bedienbar");
check(M.werkstattErreichbar(W.x, W.y + 1, W), "im Haus vor der Werkbank: bedienbar");
console.log(f ? `\nOsthof-Werkbank: ${f} FEHLER` : "\nOsthof-Werkbank: alles in Ordnung"); process.exit(f ? 1 : 0);
