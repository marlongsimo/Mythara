/* Handy-Fassungen der 3D-Modelle (img/…/<name>.mobil.glb, held3d.ts lädt sie bei Grafik „flüssig“) passen zu ihrer vollen Fassung <name>.glb:
   1. zu jeder .mobil.glb gibt es die volle Fassung daneben,
   2. beide tragen dieselben Knoten (Namen) und an jedem Knoten dieselben userData-Regeln (glTF „extras“, z. B. stelle/haut_bezug des Baukastens),
   3. die .mobil.glb ist laut git nicht älter als die volle Fassung (nur wenn die Geschichte da ist – in der CI mit flachem Klon entfällt das).
   Mit --gegen <ref> (z. B. origin/main) zusätzlich: liegt dort eine .mobil.glb, die dieser Stand nicht mehr liefert (die volle Fassung aber schon), ist sie veraltet – die Pipeline löscht auf main nichts
   (Anlass 29.11.: die alten basemann3d.mobil.glb/basefrau3d.mobil.glb blieben auf main liegen und zeigten am Handy den alten Helden).
   Nur Node, kein Browser. Aufruf aus realtime/: node test/modelle-mobil.test.mjs [--gegen origin/main] */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs"; import { join, relative } from "node:path"; import { execFileSync } from "node:child_process";
const W = join(process.cwd(), ".."), IMG = join(W, "img");
const alle = (d) => readdirSync(d).flatMap((n) => { const f = join(d, n); return statSync(f).isDirectory() ? alle(f) : n.endsWith(".glb") ? [relative(W, f)] : []; });
/** JSON-Teil einer GLB-Datei (Kopf 12 Byte, dann Block 0 = JSON) – Meshopt-Kompression betrifft nur die Puffer, nicht die Knoten */
const glbJson = (b) => { if (b.readUInt32LE(0) !== 0x46546c67) throw new Error("keine GLB-Datei"); const n = b.readUInt32LE(12); if (b.readUInt32LE(16) !== 0x4e4f534a) throw new Error("erster Block ist kein JSON"); return JSON.parse(b.subarray(20, 20 + n).toString("utf8")); };
const sortiert = (v) => (Array.isArray(v) ? v.map(sortiert) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortiert(v[k])])) : v);
const regeln = (j) => { const m = new Map(); for (const k of j.nodes || []) m.set(k.name ?? "", JSON.stringify(sortiert(k.extras ?? null))); return m; };
const git = (...a) => { try { return execFileSync("git", a, { cwd: W, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
const zeit = (f) => Number(git("log", "-1", "--format=%ct", "--", f)) || 0;
const flach = git("rev-parse", "--is-shallow-repository") !== "false";

const fehler = [], liste = alle(IMG), mobil = liste.filter((f) => f.endsWith(".mobil.glb"));
let geprueft = 0, zeitGeprueft = 0;
for (const m of mobil) {
  const v = m.replace(/\.mobil\.glb$/, ".glb");
  if (!existsSync(join(W, v))) { fehler.push(`${m}: volle Fassung ${v} fehlt`); continue; }
  let jm, jv; try { jm = glbJson(readFileSync(join(W, m))); jv = glbJson(readFileSync(join(W, v))); } catch (e) { fehler.push(`${m}: ${e.message}`); continue; }
  const rm = regeln(jm), rv = regeln(jv), nurV = [...rv.keys()].filter((k) => !rm.has(k)), nurM = [...rm.keys()].filter((k) => !rv.has(k));
  if (nurV.length || nurM.length) fehler.push(`${m}: andere Knoten als ${v}` + (nurV.length ? ` – fehlen: ${nurV.slice(0, 6).join(", ")}${nurV.length > 6 ? " …" : ""}` : "") + (nurM.length ? ` – zu viel: ${nurM.slice(0, 6).join(", ")}${nurM.length > 6 ? " …" : ""}` : ""));
  const anders = [...rv.keys()].filter((k) => rm.has(k) && rm.get(k) !== rv.get(k));
  if (anders.length) fehler.push(`${m}: userData weicht ab an ${anders.slice(0, 4).map((k) => `${k} (voll ${rv.get(k)}, mobil ${rm.get(k)})`).join("; ")}${anders.length > 4 ? " …" : ""}`);
  if (!flach) { const tm = zeit(m), tv = zeit(v); if (tm && tv) { zeitGeprueft++; if (tm < tv) fehler.push(`${m}: älter als ${v} (mobil ${new Date(tm * 1000).toISOString()}, voll ${new Date(tv * 1000).toISOString()})`); } }
  geprueft++;
}
const gi = process.argv.indexOf("--gegen"), gegen = gi > 0 ? process.argv[gi + 1] : "";
if (gegen) {
  const dort = git("ls-tree", "-r", "--name-only", gegen, "--", "img").split("\n").filter((f) => f.endsWith(".mobil.glb"));
  for (const m of dort) { if (existsSync(join(W, m))) continue; const v = m.replace(/\.mobil\.glb$/, ".glb");
    if (existsSync(join(W, v))) fehler.push(`${m}: liegt auf ${gegen}, kommt aber nicht mehr aus diesem Stand (hier nur ${v}) – Handys mit „flüssig“ laden dort die alte Fassung`); }
}
console.log(`${geprueft} Handy-Fassungen geprüft (von ${mobil.length})` + (flach ? ", Alter nicht geprüft (flacher Klon)" : `, Alter bei ${zeitGeprueft} geprüft`) + (gegen ? `, gegen ${gegen} verglichen` : ""));
for (const f of fehler) console.log("✗ " + f);
console.log(fehler.length ? fehler.length + " Fehler" : "Handy-Fassungen: alles in Ordnung"); process.exit(fehler.length ? 1 : 0);
