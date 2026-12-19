/*
 * Riftmere – Werkstatt-Anpassungen in die TS-Daten übernehmen (Leitstelle 18.12., z. B. vor jeder App-Version):
 * schreibt jeden Eintrag aus shared/anpassung/*.json, der sich eindeutig im Quelltext findet, als neuen Grundwert dorthin
 * und entfernt ihn aus der Datei. Was nicht eindeutig geht (berechnete Werte wie „100 / 300“, mehrdeutige Stellen), bleibt
 * in der Datei stehen und wird als „von Hand“ gemeldet.
 *  · gegner: lp, tempo, v2.*, v2.abwehr.*, widerstand.* im Eintrag der Art in shared/config.ts
 *  · beute:  chance/anzahl eines Wurfs { g: "<gegenstand>", chance: <zahl> } im Eintrag der Art in shared/config.ts
 *  · laeden: preis einer Ware { g: "<gegenstand>", preis: <zahl> } im Laden in shared/laeden.ts
 * Aufruf (im Ordner realtime): node werkzeug/anpassung_uebernehmen.mjs [--probe]   (--probe: nur anzeigen, nichts schreiben)
 */
import { readFileSync, writeFileSync } from "node:fs";
const R = new URL("..", import.meta.url).pathname, probe = process.argv.includes("--probe");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), zahl = (v) => (Array.isArray(v) ? `[${v.join(", ")}]` : String(v));
/** Der Quelltext-Abschnitt eines Eintrags „  <id>: {“ bis zum nächsten Eintrag derselben Einrückung */
function abschnitt(src, id) { const m = new RegExp(`^(\\s+)${esc(id)}: \\{`, "m").exec(src); if (!m) return null;
  const rest = src.slice(m.index + m[0].length), n = new RegExp(`^${m[1]}[a-z0-9_]+: \\{`, "m").exec(rest); return { von: m.index, bis: m.index + m[0].length + (n ? n.index : rest.length) }; }
/** Im Abschnitt genau eine Stelle ersetzen; null: nicht eindeutig */
function ersetzen(src, A, muster, neu) { const teil = src.slice(A.von, A.bis), treffer = [...teil.matchAll(muster)]; if (treffer.length !== 1) return null;
  const t = treffer[0]; return src.slice(0, A.von) + teil.slice(0, t.index) + neu(t) + teil.slice(t.index + t[0].length) + src.slice(A.bis); }
let geaendert = 0; const vonHand = [];
for (const [datei, quelle] of [["gegner", "shared/config.ts"], ["beute", "shared/config.ts"], ["laeden", "shared/laeden.ts"], ["regeln", "shared/regeln.ts"]]) {
  const jPfad = `${R}shared/anpassung/${datei}.json`, J = JSON.parse(readFileSync(jPfad, "utf8")); let src = readFileSync(R + quelle, "utf8"), uebrig = false;
  for (const [id, inhalt] of Object.entries(J)) { const A0 = abschnitt(src, id);
    const blaetter = []; const geh = (o, p) => { for (const [k, v] of Object.entries(o)) if (v && typeof v === "object" && "wert" in v && "ts" in v) blaetter.push([[...p, k], v]); else if (v && typeof v === "object") geh(v, [...p, k]); }; geh(inhalt, []);
    for (const [p, E] of blaetter) { const pfad = [id, ...p].join("."), A = A0 && abschnitt(src, id); let neu = null;
      if (A && datei === "gegner") { const feld = p[p.length - 1], vor = p.length > 1 ? `${esc(p[p.length - 2])}: \\{[^}]*?` : "";
        neu = ersetzen(src, A, new RegExp(`(${vor}\\b${esc(feld)}: )${esc(zahl(E.ts))}(?![0-9.])`, "g"), (t) => t[1] + zahl(E.wert)); }
      else if (A && datei === "beute") neu = ersetzen(src, A, new RegExp(`(g: "${esc(p[0])}"[^}]*?\\b${esc(p[1])}: )${esc(zahl(E.ts))}(?![0-9.])`, "g"), (t) => t[1] + zahl(E.wert));
      else if (A && datei === "regeln") neu = ersetzen(src, A, new RegExp(`(\\b${esc(p[0])}: )${esc(zahl(E.ts))}(?![0-9.])`, "g"), (t) => t[1] + zahl(E.wert));
      else if (A && datei === "laeden") neu = ersetzen(src, A, new RegExp(`(g: "${esc(p[0])}", preis: )${esc(zahl(E.ts))}(?![0-9.])`, "g"), (t) => t[1] + zahl(E.wert));
      if (neu === null) { vonHand.push(`${datei}: ${pfad} (${zahl(E.ts)} → ${zahl(E.wert)})`); uebrig = true; continue; }
      src = neu; geaendert++; console.log(`übernommen ${datei}: ${pfad} ${zahl(E.ts)} → ${zahl(E.wert)}`);
      let o = J[id]; for (const k of p.slice(0, -1)) o = o[k]; delete o[p[p.length - 1]]; }
    const leer = (o) => { for (const k of Object.keys(o)) if (o[k] && typeof o[k] === "object" && !("wert" in o[k]) && (leer(o[k]), !Object.keys(o[k]).length)) delete o[k]; }; leer(J[id]); if (!Object.keys(J[id]).length) delete J[id]; }
  if (!probe) { writeFileSync(R + quelle, src); writeFileSync(jPfad, JSON.stringify(J, null, 2) + "\n"); } void uebrig; }
console.log(`\n${geaendert} Werte übernommen${probe ? " (Probe, nichts geschrieben)" : ""}.`); if (vonHand.length) console.log("Von Hand (bleiben in der Datei):\n  " + vonHand.join("\n  "));
