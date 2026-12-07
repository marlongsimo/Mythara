/*
 * Riftmere – Größe der Gegnermodelle (client/src/welt3d/held3d.ts, Integration 05.12.): bisher galt jedes Modell als ~1,8 hoch (Skalierung (mass || hoehe) / 1,8).
 * Neue Modelle in echter Größe: Standhöhe aus der json des Modells (hoehe, Figuren 05.12.) oder modellHoehe in GEGNER3D (geht vor) – dann ist MONSTER.hoehe
 * (bzw. mass) wirklich die Höhe im Spiel. Ohne Angabe bleibt alles wie bisher (1,8).
 * Aufruf: node test/gegner-hoehe.test.mjs
 */
import { readFileSync } from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const s = readFileSync(new URL("../client/src/welt3d/held3d.ts", import.meta.url), "utf8");
const m = /export const gegnerModellHoehe = \(g\?: \{ modellHoehe\?: number \} \| null, json\?: number \| null\): number =>\n\s*(\(.*\));/.exec(s);
check(Boolean(m), "gegnerModellHoehe vorhanden");
const hoehe = m ? new Function("g", "json", "return " + m[1]) : () => NaN, skala = (g, h, j) => ((g && g.mass) || h) / hoehe(g, j);
check(hoehe(undefined) === 1.8 && hoehe({}) === 1.8 && hoehe({ modellHoehe: 0 }) === 1.8, "ohne modellHoehe: 1,8 wie bisher");
check(Math.abs(skala({ modellHoehe: 3.22 }, 2.4) * 3.22 - 2.4) < 1e-9, "Tjark (Modell 3,22): steht in MONSTER.hoehe 2,4 im Spiel");
check(Math.abs(skala({ modellHoehe: 2.3, mass: 2.5 }, 2.0) * 2.3 - 2.5) < 1e-9, "mass gewinnt weiter vor hoehe");
check(Math.abs(skala({ datei: "x" }, 1.8) - 1) < 1e-9, "altes Modell (1,8): Skalierung unverändert");
check(Math.abs(skala({}, 2.4, 3.2) * 3.2 - 2.4) < 1e-9, "Höhe aus der json (Tjark 3,20): steht in MONSTER.hoehe im Spiel");
check(hoehe({ modellHoehe: 3.0 }, 3.2) === 3.0 && hoehe({}, null) === 1.8 && hoehe({}, 0) === 1.8, "modellHoehe geht vor der json; json ohne hoehe: 1,8");
check(/const s = \(\(this\.gegner && this\.gegner\.mass\) \|\| this\.hoehe\) \/ gegnerModellHoehe\(this\.gegner, this\.jsonHoehe\)/.test(s), "Held3D.fertigBauen nutzt sie");
check(/Promise\.all\(\[vorlage\(gegner \? gegner\.datei : ""\), gegner \? modellJson\(gegner\.datei\)/.test(s) && /typeof o\.hoehe === "number"/.test(s), "Gegner: json mit dem Modell geladen (einmal je Datei)");

/* Treffpunkt der Boss-Bewegungen (Integration 05.12., json aktionen.<name>.mehr.treffer – Bild bei rate) */
const fn = (name, args) => { const m = new RegExp("export (?:const|function) " + name + "[^=]*= \\(([^)]*)\\)[^=]*=>\\s*([\\s\\S]*?);\\n").exec(s); return m ? new Function(...args, "TREFFER_NACH", "return " + m[2]) : null; };
const ab = fn("angriffAb", ["treffer"]), tempo = fn("ansageTempo", ["treffer", "vorlauf"]), NACH = Number((/export const TREFFER_NACH = ([\d.]+)/.exec(s) || [])[1]);
check(ab && tempo && NACH > 0 && NACH < 0.3, `Startstelle und Tempo vorhanden (Treffer ${NACH} s nach dem Schaden)`);
check(Math.abs(ab(20 / 24, NACH) - (20 / 24 - NACH)) < 1e-9 && ab(0.05, NACH) === 0 && ab(undefined, NACH) === 0, "Angriff: Clip beginnt kurz vor dem Treffpunkt (rundumschlag Bild 20 → ab 0,71 s); ohne Angabe von vorn");
check(Math.abs(tempo(30 / 24, 3) - 30 / 24 / 3) < 1e-9 && tempo(undefined, 3) === 1 && tempo(1, 0) === 1 && tempo(10, 1) === 4 && tempo(0.01, 10) === 0.25, "Ansage: Treffpunkt am Ende des Vorlaufs (grabessturm Bild 30, Vorlauf 3 s → Tempo 0,42); begrenzt 0,25…4");
{ const m = /export function modellJsonLesen\(j: unknown\): ModellJson \{([\s\S]*?)\n  return \{ hoehe/.exec(s); check(Boolean(m), "modellJsonLesen vorhanden");
  const lesen = (j) => { const o = j, treffer = {}; for (const [n, a] of Object.entries(o.aktionen || {})) { const t = a && a.mehr && a.mehr.treffer; if (typeof t === "number" && t >= 0) treffer[n] = t / (a.rate && a.rate > 0 ? a.rate : 24); } return treffer; };
  const t = lesen({ hoehe: 3.3, aktionen: { grabessturm: { bilder: 49, rate: 24, mehr: { treffer: 30 } }, ruhe: { rate: 24 } } });
  check(Math.abs(t.grabessturm - 1.25) < 1e-9 && !("ruhe" in t) && /t \/ \(a\.rate && a\.rate > 0 \? a\.rate : 24\)/.test(s), "json: Treffpunkt in Sekunden (Bild / rate), Bewegungen ohne treffer fehlen"); }
check(/this\.spiele\(n, true, true, 1, angriffAb\(this\.treffer\[n\]\)\)/.test(s) && /this\.spiele\(name, true, true, ansageTempo\(this\.treffer\[name\], vorlauf\)\)/.test(s), "angriff() und bewegungEinmal() nutzen sie");
{ const k = readFileSync(new URL("../client/src/welt/kampf.ts", import.meta.url), "utf8"), k3 = readFileSync(new URL("../client/src/welt3d/kampf3d.ts", import.meta.url), "utf8");
  check(/this\.bewegung\(ev\.id, ev\.b \|\| "rundumschlag", ev\.t\)/.test(k) && /bewegungEinmal\(name, vorlauf\)/.test(k3), "Ansage reicht den Vorlauf durch (kampf.ts → kampf3d.ts → held3d)"); }
check(/modellHoehe\?: number; variante\?: string; teile\?: string\[\]; stile\?/.test(s) && /\/\*\* Höhe des Modells im glb[^*]*\*\/ modellHoehe\?: number;/.test(s), "Feld modellHoehe in GEGNER3D und im Konstruktor");
/* #240: sichtbare Teile je Variante (deserteur3d, wuestenkaempfer3d) */
{ const m = /export function gegnerTeileSichtbar\(g: \{ variante\?: string; teile\?: string\[\] \}, varianten: Record<string, string\[\]>\): Set<string> \| null \{\n  const l = (.*?); if \(!l\)/.exec(s);
  check(Boolean(m), "gegnerTeileSichtbar vorhanden");
  const teil = (id) => id.replace(/[.[\]:/]/g, ""), sicht = (g, v) => { const l = new Function("g", "varianten", "return " + m[1])(g, v); return l ? new Set(l.map(teil)) : null; };
  const V = { deserteur_schwert: ["schild.beute", "waffe.dolch"], deserteur_armbrust: ["waffe.armbrust"] };
  const a = sicht({ variante: "deserteur_schwert" }, V), b = sicht({ variante: "deserteur_armbrust" }, V);
  check(a.has("schildbeute") && a.has("waffedolch") && !a.has("waffearmbrust") && b.has("waffearmbrust") && b.size === 1, "Variante aus der json: nur ihre Teile (Knotennamen ohne Punkte wie bei three.js)");
  check(sicht({ teile: ["waffe.speer"], variante: "deserteur_schwert" }, V).has("waffespeer") && sicht({ teile: ["waffe.speer"] }, V).size === 1, "teile im Eintrag geht vor der Variante");
  check(sicht({}, V) === null && sicht({ variante: "gibtsnicht" }, V) === null, "ohne Angabe oder unbekannte Variante: alle Teile wie bisher");
  check(/varianten\[n\] = l\.filter/.test(s) && /this\.varianten = j \? j\.varianten : \{\}/.test(s), "json-Varianten werden mit dem Modell gelesen");
  check(/const sicht = gegnerTeileSichtbar\(this\.gegner, this\.varianten\); if \(sicht\) w\.traverse\(\(o\) => \{ if \(\/\^\(waffe\|schild\)\/\.test\(o\.name\) && !\(o\.parent && \/\^\(waffe\|schild\)\/\.test\(o\.parent\.name\)\)\) o\.visible = sicht\.has\(o\.name\)/.test(s), "fertigBauen: oberster Knoten je Teil an/aus");
  check(/variante\?: string; teile\?: string\[\];/.test(s), "Felder variante/teile in GEGNER3D"); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
