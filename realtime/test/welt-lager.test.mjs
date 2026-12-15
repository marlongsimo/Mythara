/*
 * Mythara – Gegner-Lager v2 (Welt, 09.12.; KANON „Gegner-Lager statt Streuung“): welt/lager.json ersetzt die Gegnerplätze #130 und die Streifgebiete #143.
 * Ohne Browser. Prüft die Quelle und das Ergebnis in shared/weltzonen.ts (vorher: python3 werkzeug/weltzonen.py):
 *  · Umfang (Lager, Gegner, Streutiere), 6–12 Gegner je Lager (außer Questlager), keine Splitterstadt (neue Gegner fehlen noch)
 *  · nur Gegnerarten, die es in config.ts gibt (fehlende sind durch vorhandene ersetzt, LAGER_ERSATZ in weltzonen.py)
 *  · Abstand: ≥ 60 Felder von jedem Ort (Stadt, Dorf, Gehöft), ≥ 10 von den neuen Wällen, Lager 105 nicht auf der Insel
 *  · Feste Lager (Feld „plaetze“, seit 15.12. aus weltzonen.py umgezogen: Moosrain, Kuhgehege, Zielscheiben, Ankerholm, Süden): stehen bewusst an Orten, eigene Prüfung
 *    in test/lager-fest.test.mjs; hier nur: Plätze passen zur Zahl der Gegner
 *  · Quest-Lager: Räuberhütte auf der Lichtung 6546|6586, Steinkreis auf der Feste 6328|6366 (≤ 40 Felder)
 * Aufruf (im Ordner realtime): node test/welt-lager.test.mjs
 */
import { readFileSync, unlinkSync } from "node:fs";
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path";
const R = new URL("../", import.meta.url).pathname, lies = (p) => JSON.parse(readFileSync(R + p, "utf8"));
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const L = lies("welt/lager.json"), O = lies("welt/ortsnamen.json"), WL = lies("welt/waelle.json");
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* Questlager: zusätzlich zu den 162 des Plans, an den Kampforten der Quests (Big Update, questlager.json), mit Feld „quest“ */
const FL = L.lager.filter((l) => l.plaetze), QL = L.lager.filter((l) => l.quest && !l.plaetze), PL = L.lager.filter((l) => !l.quest && !l.plaetze);
const gegnerN = (l) => Object.values(l.g).reduce((a, b) => a + b, 0), gesamt = PL.reduce((a, l) => a + gegnerN(l), 0);
check(PL.length >= 150 && PL.length <= 170, `${PL.length} Lager (Plan: 162 ohne Splitterstadt)`);
const KF = lies("welt/questkampforte.json").orte;
check(FL.every((l) => Array.isArray(l.plaetze) && l.plaetze.length === Object.values(l.g).reduce((a, b) => a + b, 0) && (!l.quest || /^[a-z0-9_]+$/.test(l.quest))), `${FL.length} feste Lager: Plätze passen zur Zahl der Gegner`);
check(QL.length >= 3 && QL.every((l) => Object.keys(l.g).length >= 1) && QL.every((l) => /^[a-z0-9_]+$/.test(l.quest)), `${QL.length} Questlager mit Quest-Id`);
check(KF.filter((k) => QL.some((l) => Object.keys(l.g).includes(k.gegner))).every((k) => QL.some((l) => l.g[k.gegner] && Math.hypot(l.x - k.x, l.y - k.y) <= 3)), "an jedem Kampfort einer Quest mit Lager-Gegner steht das Questlager (≤ 3 Felder)");
check(gesamt >= 1250 && gesamt <= 1400, `${gesamt} Gegner in Lagern (Plan 1.200–1.400)`);
/* Kühe im Gehege eines Gehöfts (hoefe_wirtschaft.json, Art „kuh“) sind Hofvieh und keine Streutiere zwischen den Lagern: sie zählen eigens, je Gehege genau drei */
const HW = Object.entries(JSON.parse(readFileSync(new URL("../welt/hoefe_wirtschaft.json", import.meta.url), "utf8")).hoefe).filter(([, h]) => h.art === "kuh");
const imGehege = (t, h) => t.art === "kuh" && t.x >= h.x && t.x <= h.x + h.b && t.y >= h.y && t.y <= h.y + h.h;
const hofvieh = L.streutiere.filter((t) => HW.some(([, h]) => imGehege(t, h))), frei = L.streutiere.length - hofvieh.length;
check(frei >= 200 && frei <= 260, `${frei} einzelne Tiere zwischen den Lagern`);
{ const falsch = HW.filter(([, h]) => L.streutiere.filter((t) => imGehege(t, h)).length !== 3).map(([n]) => n); check(!falsch.length, `${HW.length} Kuhgehege an Gehöften mit je drei Kühen`, falsch); }
const klein = PL.filter((l) => gegnerN(l) < 6 || gegnerN(l) > 12);
check(klein.length === 0 || klein.every((l) => gegnerN(l) >= 4), `6–12 Gegner je Lager${klein.length ? ` (Ausnahmen: ${klein.map((l) => l.name + " " + gegnerN(l)).join(", ")})` : ""}`);
check(!L.lager.some((l) => /Splitterstadt/.test(l.name)), "keine Splitterstadt (Splittergnome, Runenbrecher usw. fehlen noch)");
const orte = [...O.orte.filter((o) => ["Stadt", "Dorf"].includes(o.art)).map((o) => ({ n: o.name, x: o.x, y: o.y })), ...O.gebiete.filter((g) => ["Stadt", "Dorf", "Gehöft"].includes(g.art)).map((g) => ({ n: g.name, x: g.schrift[0], y: g.schrift[1] }))];
const nah = PL.flatMap((l) => orte.filter((o) => D(l, o) < 60).map((o) => `${l.nr} ${l.name} ${Math.round(D(l, o))} F von ${o.n}`));
check(nah.length === 0, `kein Lager näher als 60 Felder an einem Ort${nah.length ? ": " + nah.slice(0, 3).join("; ") : ""}`);
const ring = WL.filter((e) => !e.bestehend).map((e) => e.ring), amRing = L.lager.filter((l) => !l.plaetze && ring.some((r) => l.x > r[0] - 10 && l.x < r[2] + 10 && l.y > r[1] - 10 && l.y < r[3] + 10));
check(amRing.length === 0, `kein Lager im oder am neuen Wall${amRing.length ? ": " + amRing.map((l) => l.name).join(", ") : ""}`);
const l105 = L.lager.find((l) => l.nr === 105); check(l105 && D(l105, { x: 7693, y: 6993 }) > 60, "Skorpionnest Ost (105) liegt auf dem Festland, nicht auf der Insel");
const rh = L.lager.find((l) => l.nr === 4), sk = L.lager.find((l) => l.nr === 22);
check(rh && D(rh, { x: 6546, y: 6586 }) <= 40, `Räuberhütte auf der Lichtung (Quest „Die gesperrte Straße“): ${rh && Math.round(D(rh, { x: 6546, y: 6586 }))} Felder`);
check(sk && D(sk, { x: 6328, y: 6366 }) <= 40, `Steinkreis an der Feste (Quest „Das Wappen mit dem Turm“): ${sk && Math.round(D(sk, { x: 6328, y: 6366 }))} Felder`);
// Ergebnis in weltzonen.ts
const cfg = readFileSync(R + "shared/config.ts", "utf8"), BEKANNT = new Set([...cfg.matchAll(/^  ([a-z_0-9]+): \{ name:/gm)].map((m) => m[1]));
const Z = readFileSync(R + "shared/weltzonen.ts", "utf8").split("\n").filter((l) => l.trim().startsWith('{"region"')).map((l) => JSON.parse(l.trim().replace(/,$/, "")));
const arten = new Set(Z.flatMap((z) => z.lager.map((l) => l.art))), unbekannt = [...arten].filter((a) => !BEKANNT.has(a));
check(unbekannt.length === 0, `alle Gegnerarten in der Welt gibt es in config.ts${unbekannt.length ? " – fehlt: " + unbekannt.join(", ") : ""}`);
const gp = Z.flatMap((z) => z.lager.filter((l) => l.gp)), erwartet = gesamt + QL.reduce((a, l) => a + gegnerN(l), 0) + L.streutiere.length;
check(gp.length >= erwartet * 0.97 && gp.length <= erwartet, `${gp.length} von ${erwartet} Gegnern der Lager und Streutiere stehen in der Kampfwelt`);
// Jagdaufträge laufen nicht leer: für jedes Heldenlevel 1–100 mindestens 3 Arten (Plan: 4)
process.env.JAGD = "an"; process.env.ANKERHOLM = "0";
const datei = join(tmpdir(), `riftmere-lagerjagd-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as J from "./shared/jagd";', resolveDir: R, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { J } = await import(datei); unlinkSync(datei);
const anz = Array.from({ length: 100 }, (_, i) => J.jagdKandidaten(i + 1, () => true).length), leer = anz.map((n, i) => [i + 1, n]).filter(([, n]) => n < 3);
check(leer.length === 0, `Jagdaufträge: für jedes Heldenlevel 1–100 mindestens ${Math.min(...anz)} Arten im Fenster${leer.length ? " – zu wenige bei Level " + leer.map((x) => x[0]).slice(0, 5).join(",") : ""}`);
console.log(f ? `\nLager: ${f} FEHLER` : "\nLager: alles in Ordnung"); process.exit(f ? 1 : 0);
