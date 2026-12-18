/*
 * Riftmere – feste Lager in welt/lager.json (Nutzer 15.12.: „Code-Lager in die Lager-Datei umziehen“). Moosrain und Kuhgehege im Osthof, Zielscheiben der Waldmark,
 * Plünderer und Puppen auf Ankerholm und die Lager des Südens standen vorher als Listen in werkzeug/weltzonen.py. Jetzt stehen sie in lager.json mit dem Feld
 * „plaetze“ (Versatz jedes Gegners zur Mitte x/y, in der Reihenfolge von „g“), damit die Werkstatt sie wie alle Lager zeigt und mit Reglern einstellt.
 * Geprüft:
 *  · jeder Gegner steht genau auf seinem Platz, in der Region der Mitte (auch Ankerholm im Untergrund), ohne Ausweichen (nicht „gp“)
 *  · Werte der Region bleiben (Osthof Aggro 0, Ankerholm Leine 6), Krähen über dem Acker (S1) streifen nicht (wandern 0)
 *  · Probe: Lager verschieben verschiebt alle Gegner; „radius“ gesetzt → Ringe statt fester Plätze (Hinweis); „wandern“ je Lager kommt an
 * Die Probe schreibt in eigene Dateien – shared/weltzonen.ts bleibt unberührt.
 * Aufruf (im Ordner realtime): node test/lager-fest.test.mjs
 */
import { tmpdir } from "node:os"; import { join } from "node:path"; import { readFileSync, writeFileSync, unlinkSync } from "node:fs"; import { execFileSync } from "node:child_process";
const R = new URL("..", import.meta.url).pathname;
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const L = JSON.parse(readFileSync(join(R, "welt/lager.json"), "utf8"));
const FL = L.lager.filter((l) => l.plaetze);
const reihe = (l) => Object.entries(l.g).flatMap(([a, n]) => Array(n).fill(a));
const lauf = (lager, name) => {
  const ld = join(tmpdir(), `riftmere-lagerfest-${process.pid}-${name}.json`), aus = join(tmpdir(), `riftmere-lagerfest-${process.pid}-${name}.ts`);
  writeFileSync(ld, JSON.stringify(lager));
  const log = execFileSync("python3", [join(R, "werkzeug/weltzonen.py")], { cwd: R, env: { ...process.env, LAGER_DATEI: ld, WELTZONEN_AUS: aus }, encoding: "utf8" });
  const Z = readFileSync(aus, "utf8").split("\n").filter((z) => z.trim().startsWith('{"region"')).map((z) => JSON.parse(z.trim().replace(/,$/, "")));
  unlinkSync(ld); unlinkSync(aus);
  /* Gegner mit Weltfeldern */
  const G = Z.flatMap((z) => z.lager.map((g) => ({ ...g, region: z.region, wx: z.x0 + g.x * 2, wy: z.y0 + g.y * 2 })));
  return { log, Z, G };
};
const name = (n) => FL.find((l) => l.name === n);
check(FL.length >= 15 && ["Moosrain", "Kuhgehege", "Zielscheiben am Südturm", "Plünderer in der Bucht", "Übungspuppen am Leuchtfeuer", "Krähen über dem Acker"].every(name), `${FL.length} feste Lager in lager.json`);

const A = lauf(L, "echt");
/* jeder Gegner eines festen Lagers genau auf seinem Platz */
const fehlt = [];
for (const l of FL) reihe(l).forEach((art, k) => {
  const wx = l.x + l.plaetze[k][0], wy = l.y + l.plaetze[k][1];
  if (!A.G.some((g) => g.art === art && g.wx === wx && g.wy === wy && !g.gp)) fehlt.push(`${l.name}: ${art} ${wx}|${wy}`);
});
check(fehlt.length === 0, `alle Gegner der festen Lager auf ihrem Platz${fehlt.length ? " – fehlt: " + fehlt.slice(0, 4).join("; ") : ""}`);
const reg = (r) => A.Z.find((z) => z.region === r) || {};
check(A.G.filter((g) => g.region === "osthof" && g.art === "mooshocker").length === 10 && A.G.filter((g) => g.region === "osthof" && g.art === "kuh").length === 10, "Osthof: 10 Mooshocker am Moosrain, 10 Kühe im Gehege");
check(A.G.filter((g) => g.region === "ankerholm").length === 7 && A.G.filter((g) => g.region === "waldmark" && g.art === "zielscheibe").length === 2, "Ankerholm: 3 Plünderer, Ole, 3 Puppen; Waldmark: 2 Zielscheiben");
check(reg("osthof").aggro === 0 && reg("osthof").leine === 8 && reg("ankerholm").leine === 6 && reg("waldmark").leine === 1, "Werte der Regionen wie vorher (Osthof Aggro 0 / Leine 8, Ankerholm Leine 6, Waldmark Leine 1)");
{ const k = name("Krähen über dem Acker"); const kr = A.G.filter((g) => g.art === "kraehenschwarm" && k.plaetze.some((p) => g.wx === k.x + p[0] && g.wy === k.y + p[1]));
  check(kr.length === 2 && kr.every((g) => g.wandern === 0), "Krähen über dem Acker (S1): wandern 0"); }

/* Probe: Moosrain um 2 Felder verschoben, Kuhgehege mit radius, Zielscheiben mit eigenem Umherstreifen */
const P = structuredClone(L), pm = P.lager.find((l) => l.name === "Moosrain"), pk = P.lager.find((l) => l.name === "Kuhgehege"), pz = P.lager.find((l) => l.name === "Zielscheiben am Südturm");
pm.x += 2; pk.radius = 3; pz.wandern = 5;
const B = lauf(P, "probe");
{ const m = B.G.filter((g) => g.art === "mooshocker" && g.region === "osthof"), soll = pm.plaetze.map((p) => `${pm.x + p[0]}|${pm.y + p[1]}`);
  check(m.length >= 6 && m.every((g) => soll.includes(`${g.wx}|${g.wy}`)), `Moosrain verschoben: ${m.length} Mooshocker 2 Felder weiter (übrige ggf. nicht auf freiem Feld)`); }
{ const alt = new Set(pk.plaetze.map((p) => `${pk.x + p[0]}|${pk.y + p[1]}`)), kuehe = B.G.filter((g) => g.art === "kuh" && g.region === "osthof");
  check(/Kuhgehege: radius gesetzt – Aufstellung in Ringen/.test(B.log) && kuehe.some((g) => !alt.has(`${g.wx}|${g.wy}`)), "Kuhgehege mit radius: Ringe statt fester Plätze, mit Hinweis"); }
check(B.G.filter((g) => g.art === "zielscheibe").every((g) => g.wandern === 5), "Zielscheiben mit wandern 5: Wert je Lager kommt an");
console.log(f ? `\nFeste Lager: ${f} FEHLER` : "\nFeste Lager: alles in Ordnung"); process.exit(f ? 1 : 0);
