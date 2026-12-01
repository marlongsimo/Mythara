/*
 * Riftmere – Waffenrezepte (#210, Entscheidung des Nutzers 30.11.; shared/handwerk.ts FAMILIEN), alle Stufen Gewöhnlich bis Mythisch:
 * Nahkampf und Schild nur aus Barren (Dolch 2, Einhandschwert 3, Speer 3, Streitkolben 4, Zweihänder 5, Schild 4 – am Amboss),
 * Fernkampf nur aus Stämmen + Sehne (Kurzbogen 2, Langbogen 3, Armbrust 3), Magie nur aus Stämmen (Stab 4). Rüstungen und Werkzeuge unverändert.
 * Aufruf (im Ordner realtime): node test/rezepte-waffen.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const DATEI = join(tmpdir(), `riftmere-rezepte-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../shared/handwerk.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: DATEI, logLevel: "error" });
const { REZEPTE } = await import(DATEI); unlinkSync(DATEI);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const art = (g) => /^barren_/.test(g) ? "B" : /^stamm_/.test(g) ? "S" : g === "bogensehne" ? "N" : /^leder_/.test(g) ? "L" : g === "garn" ? "G" : /^stoff_/.test(g) ? "T" : /_ungespannt$|^ungespannt_|^schaft_/.test(g) ? "teil" : g;
/** Zutaten eines Endprodukts an seiner Werkstatt (#221: Bogen und Armbrust an der Werkbank in einem Schritt; der Weg im Rucksack wird unten geprüft) */
function zutaten(gruppe) { const l = REZEPTE.filter((r) => r.gruppe === gruppe && r.stufe >= 1 && r.station !== "hand"), out = {};
  for (const t of [1, 2, 3, 4, 5]) { const z = {}, st = new Set(); for (const r of l.filter((x) => x.stufe === t)) { st.add(r.station); for (const x of r.zutaten) { const a = art(x.g[0]); if (a !== "teil") z[a] = (z[a] || 0) + x.n; } }
    if (l.some((x) => x.stufe === t)) out[t] = { z: Object.entries(z).sort().map(([a, n]) => a + n).join(" "), st: [...st].filter((s) => s !== "hand").join() }; }
  return out; }
const SOLL = { Dolch: ["B2", "amboss"], Einhandschwert: ["B3", "amboss"], Speer: ["B3", "amboss"], Streitkolben: ["B4", "amboss"], "Zweihänder": ["B5", "amboss"], Schild: ["B4", "amboss"],
  Kurzbogen: ["N1 S2", "werkbank"], Langbogen: ["N1 S3", "werkbank"], Armbrust: ["N1 S3", "werkbank"], Stab: ["S4", "werkbank"] };
for (const [g, [z, st]] of Object.entries(SOLL)) { const r = zutaten(g), stufen = Object.keys(r);
  check(stufen.length >= 4 && stufen.every((t) => r[t].z === z && r[t].st === st), `${g}: ${z} an ${st === "amboss" ? "Amboss" : "Werkbank"} – Stufen ${stufen.join(", ")}${stufen.some((t) => r[t].z !== z || r[t].st !== st) ? " (ist: " + stufen.map((t) => r[t].z + "@" + r[t].st).join(" | ") + ")" : ""}`); }
{ const r = zutaten("Brustpanzer"), w = zutaten("Robe (Stoff)"), h = zutaten("Holzbeil");
  check(Object.values(r).every((x) => x.z === "B5 L1") && Object.values(w).every((x) => x.z === "G1 T4") && Object.values(h).every((x) => x.z === "B1 S1"), "Rüstungen und Werkzeuge unverändert (Brustpanzer B5 L1, Robe T4 G1, Holzbeil B1 S1)"); }
{ /* XP wie bisher aus dem Materialwert: 0,5 × Wert der Zutaten (Barren: Erz-XP × Erz je Barren, Stamm: Holz-XP) – mehr Barren, mehr XP */
  const xp = (g, t) => REZEPTE.filter((r) => r.gruppe === g && r.stufe === t).reduce((s, r) => s + r.xp, 0);
  check([1, 2, 3, 4, 5].every((t) => xp("Zweihänder", t) > xp("Streitkolben", t) && xp("Streitkolben", t) > xp("Einhandschwert", t) && xp("Einhandschwert", t) > xp("Dolch", t)), "XP steigen mit der Barrenzahl (Dolch < Schwert < Streitkolben < Zweihänder)");
  check([1, 2, 3, 4, 5].every((t) => xp("Schild", t) === xp("Streitkolben", t)), "Schild (4 Barren) = Streitkolben (4 Barren) an XP"); }
{ /* #221 (Nutzer 1.12.): im Rucksack Messer + Stamm → Teil, Teil + Sehne → Waffe; je 2 Ticks; XP zusammen wie an der Werkbank, gleiche Zutaten */
  const fern = REZEPTE.filter((r) => ["Kurzbogen", "Langbogen", "Armbrust"].includes(r.gruppe) && r.stufe >= 1 && r.station === "werkbank"); let ok = fern.length >= 15, fehl = "";
  for (const w of fern) { const teil = REZEPTE.find((r) => r.station === "hand" && r.ergebnis !== w.ergebnis && r.gruppe === w.gruppe && r.stufe === w.stufe && r.werkzeug === "messer"),
      spannen = teil && REZEPTE.find((r) => r.station === "hand" && r.ergebnis === w.ergebnis && r.zutaten.some((z) => z.g.includes(teil.ergebnis)));
    const stamm = (r) => r.zutaten.filter((z) => /^stamm_/.test(z.g[0])).map((z) => z.g[0] + z.n).join(), sehne = (r) => r.zutaten.filter((z) => z.g[0] === "bogensehne").reduce((s, z) => s + z.n, 0);
    const gut = teil && spannen && teil.ticks === 2 && spannen.ticks === 2 && teil.xp + spannen.xp === w.xp && stamm(teil) === stamm(w) && sehne(spannen) === 1 && sehne(w) === 1 && !spannen.werkzeug && teil.level === w.level && spannen.level === w.level;
    if (!gut) { ok = false; fehl += " " + w.ergebnis; } }
  check(ok, `Bogen und Armbrust: Werkbank in einem Schritt (Stamm + Sehne, volle XP); im Rucksack Messer + Stamm → Teil, + Sehne → Waffe (je 2 Ticks, XP zusammen gleich) – ${fern.length} Waffen${fehl ? ", falsch:" + fehl : ""}`);
  check(!REZEPTE.some((r) => r.station === "werkbank" && /^ungespannt_|^schaft_/.test(r.ergebnis)), "an der Werkbank keine Zwischenstufe mehr (ungespannt / Schaft)"); }
console.log(f ? `Waffenrezepte (#210): ${f} FEHLER` : "Waffenrezepte (#210): alles in Ordnung"); process.exit(f ? 1 : 0);
