/*
 * Riftmere – deutsche Anzeigetexte aus den LAUFENDEN Spieldaten (nicht aus dem Quelltext): Gegenstände, Rohstoffe, Verbrauchsgüter, Sets, Gegner, Fähigkeiten, Läden …
 * Viele Namen und Texte werden erst beim Laden zusammengesetzt (M("id", "Name", …), Schleifen, „… aus Wachtstahl“) – die Quelltext-Suche sieht sie nicht.
 * Hier werden die Module gebündelt geladen und ihre exportierten Tabellen durchlaufen (Felder name, text, art, titel, hinweis, werte …).
 */
import { build } from "esbuild";
const FELDER = new Set(["name", "text", "art", "kurz", "hinweis", "beschreibung", "titel", "klasse", "rolle", "zusatz", "ort", "label", "bezeichnung"]);
const MODULE = ["shared/gegenstaende.ts", "shared/config.ts", "shared/laeden.ts", "shared/handwerk.ts", "shared/berufe.ts", "shared/kraeuter.ts", "shared/wirkungen.ts", "shared/spezial.ts", "shared/pets.ts", "shared/schmuck.ts", "shared/jagd.ts", "shared/bosse.ts", "shared/boss.ts", "shared/kampfwerte.ts", "shared/fischen.ts", "shared/zunft.ts", "shared/holz.ts", "shared/bergbau.ts", "shared/heilstellen.ts", "shared/wegstein.ts", "shared/tiere.ts", "shared/etappe1_gegner.ts"];
const text = (x) => typeof x === "string" && /[A-Za-zÄÖÜäöü]{2}/.test(x) && x.trim().length >= 2 && !/^[a-z0-9_.:\/#?&=%@+\-]+$/.test(x.trim());
export async function laufzeitTexte(wurzel) {
  const aus = new Map(), gesehen = new WeakSet();
  const rec = (o, k, quelle, tiefe) => {
    if (tiefe > 8) return;
    if (typeof o === "string") { if (FELDER.has(k) && text(o)) { const t = o.trim(); if (!aus.has(t)) aus.set(t, quelle); } return; }
    if (!o || typeof o !== "object" || gesehen.has(o) || o.nodeType) return; gesehen.add(o);
    if (Array.isArray(o)) { if (k === "werte") { for (const p of o) if (Array.isArray(p)) for (const x of p) if (text(x)) { const t = x.trim(); if (!aus.has(t)) aus.set(t, quelle + ".werte"); } } else for (const x of o) rec(x, k, quelle, tiefe + 1); return; }
    for (const [kk, v] of Object.entries(o)) rec(v, kk, quelle, tiefe + 1);
  };
  for (const m of MODULE) {
    let mod; try { const r = await build({ entryPoints: [wurzel + m], bundle: true, write: false, format: "esm", platform: "node", loader: { ".json": "json" }, logLevel: "silent" }); mod = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64")); } catch { continue; }
    for (const [n, v] of Object.entries(mod)) if (v && typeof v === "object" && /^[A-Z][A-Z0-9_]*$/.test(n)) rec(v, "", m + ":" + n, 0);
  }
  return aus;
}
