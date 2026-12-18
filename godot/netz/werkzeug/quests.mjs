// Erzeugt netz/quests.json (Quests für Marker und Questobjekte) und netz/reisen.json (Fähren, Häfen) aus realtime/shared – nicht von Hand ändern.
// Start (aus godot): node netz/werkzeug/quests.mjs   (braucht realtime/node_modules)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const lade = (f) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const U = 6400, liste = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
const bed = (b) => b && Object.fromEntries(Object.entries(b).filter(([k]) => ["phase", "angeboten", "erledigt", "offen", "alle", "zaehler"].includes(k)).concat(Object.keys(b).some((k) => !["phase", "angeboten", "erledigt", "offen", "alle", "zaehler"].includes(k)) ? [["mehr", true]] : []));
const quests = lade("shared/quests.ts").QUESTS.map((q) => ({ id: q.id, titel: q.titel, geber: q.geber, abgabe: q.abgabe || q.geber, einfuehrung: Boolean(q.einfuehrung), einsteiger: Boolean(q.einsteiger),
  figuren: (q.figuren || []).map((f) => f.id),
  schritte: q.schritte.map((s) => ({ id: s.id, bei: liste(s.bei), nach: s.nach || [], ...(s.anzahl ? { anzahl: s.anzahl } : {}), ...(s.ereignis && s.ereignis.art === "objekt" ? { objekt: s.ereignis.id } : {}) })),
  schalter: Object.fromEntries(Object.entries(q.schalter || {}).map(([k, B]) => [k, liste(B).map(bed)])), /* je Schalter: irgendeine Bedingung gilt → an (shared/quests.ts schalterAn) */
  objekte: (q.objekte || []).map((o) => ({ id: o.id, name: o.name, x: o.x - U, y: o.y - U, modell: o.modell, tat: o.tat, tatText: o.tatText || "", weit: o.weit || 0, heil: (o.heil || []).map(bed) })) }));
fs.writeFileSync(path.join(hier, "../quests.json"), JSON.stringify(quests));
const F = lade("shared/faehre.ts"), S = lade("shared/schiffe.ts");
const an = (a) => ({ name: a.name, region: a.region, x: a.x - U, y: a.y - U, ankunft: [a.ankunft[0] - U, a.ankunft[1] - U] });
const reisen = { faehre_dauer: F.FAEHRE_DAUER, faehre_nah: F.FAEHRE_NAH, kapitaen_nah: S.KAPITAEN_NAH,
  faehren: F.FAEHREN.map((f) => ({ id: f.id, dauer: f.dauer || F.FAEHRE_DAUER, a: an(f.a), b: an(f.b) })),
  haefen: (Array.isArray(S.HAEFEN) ? S.HAEFEN : Object.values(S.HAEFEN)).map((h) => ({ id: h.id, name: h.name, region: h.region, kapitaen: { name: h.kapitaen.name, x: h.kapitaen.x - U, y: h.kapitaen.y - U, blick: h.kapitaen.blick }, schiff: { x: h.schiff.x - U, y: h.schiff.y - U, dreh: h.schiff.dreh } })) };
fs.writeFileSync(path.join(hier, "../reisen.json"), JSON.stringify(reisen));
console.log("quests.json:", quests.length, "Quests,", quests.reduce((n, q) => n + q.objekte.length, 0), "Questobjekte · reisen.json:", reisen.faehren.length, "Fähren,", reisen.haefen.length, "Häfen");
