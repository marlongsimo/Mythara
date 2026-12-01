/*
 * Riftmere – #229: Der Oberste Rabenpriester (Zwillingsklingen, Reichweite 2,2 – schlägt „über ein Feld hinweg“) greift an jeder begehbaren Stelle des Thronsaals an.
 * Früher: stand der Held schräg hinter einer Säulenecke (z. B. 10772|9605), prüfte die Sicht mitten im Schritt an der Säule vorbei, der Boss galt als
 * in Reichweite, blieb stehen, kehrte auf seine Feldmitte zurück (dort verdeckt) und lief wieder los – ewig, ohne zuzuschlagen („läuft auf der Stelle“).
 * Probe auf der echten Zonenkarte (welt_rabengrund_thronsaal, wie der Server), Quest-Fassung: der Held steht still auf jeder Stelle, der Boss muss in 30 s
 * mindestens dreimal zuschlagen (Hieb oder Ansage) und darf nicht hin und her pendeln.
 * Aufruf (im Ordner realtime, nach python3 werkzeug/weltzonen.py): node test/boss-saeulen.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-bosssaeulen-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/config"; export * from "./shared/karte"; export * from "./shared/karten"; export * from "./shared/kampfwerte"; export { INSTANZEN } from "./shared/bosse"; export { weltJeSpieler } from "./server/src/bosse";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { Sim, KARTEN, FEIN, setzeKarte, begehbar, kampfwerte, NULL_XP, xpFuer, INSTANZEN, weltJeSpieler } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const K = KARTEN.welt_rabengrund_thronsaal, D = INSTANZEN.find((d) => d.id === "thronsaal");
console.log("\nOberster Rabenpriester an den Säulen des Thronsaals (#229)");
check(Boolean(K && K.ursprung && D), "Zonenkarte welt_rabengrund_thronsaal und Instanz thronsaal vorhanden");
if (K && K.ursprung && D) {
  setzeKarte(K, FEIN); const U = K.ursprung, X = { ...NULL_XP }; for (const k of Object.keys(NULL_XP)) X[k] = xpFuer(40);
  const [x0, y0, x1, y1] = D.feld, schlecht = []; let stellen = 0;
  for (let hy = y0; hy <= y1; hy++) for (let hx = x0; hx <= x1; hx++) { if (!begehbar(hx - U[0], hy - U[1])) continue;
    const s = Sim.welt(16, undefined, true); s.ursprung = [U[0], U[1]]; s.wesen = s.wesen.filter((w) => w.held);
    const px = hx + 0.5 - U[0], py = hy + 0.5 - U[1], id = s.beitreten("schildwaechter", 0, { x: px, y: py }, kampfwerte(X, { waffe: "sternenszepter_episch" }, 1)), h = s.nach(id);
    h.schalterAn = ["becken_getruebt"]; h.max = h.lp = 1e6;
    weltJeSpieler(s, id, "probe", hx + 0.5, hy + 0.5, (x) => x === D.schalter, { hat: () => true, abgeben: () => true });
    const b = s.wesen.find((w) => w.typ === "oberster_rabenpriester" && w.instanz && w.instanz === h.instanz); if (!b) continue; stellen++;
    b.zielId = id; b.wach = true; s.eingabe({ t: "auto", an: false }, id); h.zielId = 0; /* nur der Boss handelt */
    let hiebe = 0, wenden = 0, vy = 0, vx = 0, ax = b.x, ay = b.y;
    for (let n = 0; n < 20 * 30; n++) { s.schritt(); h.x = px; h.y = py; h.pfad = [];
      for (const e of s.zustand().ev) if (e.id === b.id && (e.a === "hieb" || e.a === "ansage")) hiebe++;
      const dx = Math.sign(Math.round((b.x - ax) * 100)), dy = Math.sign(Math.round((b.y - ay) * 100)); if ((dx && vx && dx !== vx) || (dy && vy && dy !== vy)) wenden++; if (dx) vx = dx; if (dy) vy = dy; ax = b.x; ay = b.y; }
    if (hiebe < 3 || wenden > 10) schlecht.push(`Held ${hx}|${hy}: Boss bei ${(b.x + U[0]).toFixed(1)}|${(b.y + U[1]).toFixed(1)}, ${hiebe} Angriffe, ${wenden}× umgekehrt`); }
  check(stellen > 300 && !schlecht.length, `an allen ${stellen} Stellen greift er an, ohne auf der Stelle zu pendeln` + (schlecht.length ? `\n      ${schlecht.join("\n      ")}` : "")); }
console.log(f ? `\nBoss an den Säulen: ${f} FEHLER` : "\nBoss an den Säulen: alles in Ordnung"); process.exit(f ? 1 : 0);
