/* Riftmere – Animationen der Weltobjekte (client/src/welt3d/weltglb.ts): ein glb mit Animation (Splitterstein gebunden: „kreisen“,
   der Kristallkranz dreht sich in 8 s einmal) läuft in der Welt in Schleife – nah am Helden, fern steht sie still; abgebaute Objekte fallen heraus.
   Ohne Animation (ungebunden): nichts läuft. Aufruf: node test/weltglb-anim.test.mjs
   „steht still“: unter 0,05 rad (die Viertelrunde nach 2 s sind 1,57 rad).
   Die Modelle liefert Figuren (img/objekte3d/wahrzeichen/splitterstein_gebunden.glb); fehlen sie noch im Stand, nimmt der Test sie aus Commit d13ba43f6. */
import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join } from "node:path"; import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), { buildSync } = require("esbuild");
const R = process.cwd(), W = join(R, ".."), T = join(R, "node_modules", "three");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const datei = (n) => { const p = join(W, "img/objekte3d/wahrzeichen", n); if (existsSync(p)) return readFileSync(p);
  try { return execFileSync("git", ["show", `d13ba43f6:img/objekte3d/wahrzeichen/${n}`], { cwd: W, maxBuffer: 1 << 26 }); } catch { return null; } };
const geb = datei("splitterstein_gebunden.glb"), unb = datei("splitterstein.glb");
if (!geb || !unb) { console.log("– Modelle des Splittersteins fehlen (weder im Stand noch in d13ba43f6) – übersprungen"); process.exit(0); }
const code = buildSync({ stdin: { contents: 'export * from "./client/src/welt3d/weltglb.ts";', resolveDir: R, loader: "ts" }, bundle: true, format: "esm", write: false, external: ["three", "three/*"] }).outputFiles[0].text.replace(/"three\/examples\/jsm\//g, '"three/addons/');
const br = await chromium.launch(), p = await br.newPage();
await p.route("http://x/**", (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname);
  if (u === "/") return r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>` });
  if (u === "/w.js") return r.fulfill({ contentType: "text/javascript", body: code });
  if (u === "/geb.glb") return r.fulfill({ body: geb, contentType: "model/gltf-binary" }); if (u === "/unb.glb") return r.fulfill({ body: unb, contentType: "model/gltf-binary" });
  if (!u.startsWith("/three/") || !existsSync(join(T, u.slice(7)))) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: readFileSync(join(T, u.slice(7))), contentType: "text/javascript" }); });
p.on("console", (m) => { if (m.type() === "error") console.log("Seite:", m.text()); });
await p.goto("http://x/");
const e = await p.evaluate(async () => { const THREE = await import("three"), M = await import("/w.js"), szene = new THREE.Scene(), liste = [];
  const g1 = M.glbSetzen(szene, liste, "geb.glb", 10, 0, 10, 1, 0, undefined, "/"), g2 = M.glbSetzen(szene, liste, "unb.glb", 14, 0, 10, 1, 0, undefined, "/"), g3 = M.glbSetzen(szene, liste, "geb.glb", 500, 0, 500, 1, 0, undefined, "/");
  for (let k = 0; k < 100 && !(g1.userData.geladen && g2.userData.geladen && g3.userData.geladen); k++) await new Promise((r) => setTimeout(r, 50));
  const kranz = (g) => { let k = null; g.traverse((o) => { if (!k && /kristallkranz/i.test(o.name)) k = o; }); return k; };
  const v = await M.glbVorlage("geb.glb", "/"), u = await M.glbVorlage("unb.glb", "/"), k1 = kranz(g1), k3 = kranz(g3), w = (o) => o ? o.quaternion.clone() : null;
  const a1 = w(k1), a3 = w(k3); M.weltglbSchritt(2, 10, 10); const b1 = w(k1), b3 = w(k3);
  M.weltglbSchritt(6, 10, 10); const c1 = w(k1); /* 8 s seit a1: eine volle Runde */
  szene.remove(g1); M.weltglbSchritt(1, 10, 10); const d1 = w(k1); M.weltglbSchritt(2, 10, 10); const d2 = w(k1);
  return { clip: v.clips.map((c) => c.name + ":" + c.duration.toFixed(2)).join(), keine: u.clips.length, kranz: Boolean(k1), dreht: a1 && b1 && a1.angleTo(b1) > 0.5, fern: a3 && b3 && a3.angleTo(b3) < 0.05,
    runde: a1 && c1 && a1.angleTo(c1) < 0.02, weg: d1 && d2 && d1.angleTo(d2) < 0.05 }; });
await br.close();
check(/kreisen:8\.00/.test(e.clip) && e.keine === 0 && e.kranz, `gebunden: Animation ${e.clip}, Knoten Kristallkranz da; ungebunden: keine Animation`);
check(e.dreht, "nah am Helden: der Kristallkranz dreht sich (nach 2 s ein Viertel)");
check(e.runde, "nach 8 s eine volle Runde, nahtlos in Schleife");
check(e.fern, "fern vom Helden (über 60 Felder): steht still, nichts wird gerechnet");
check(e.weg, "abgebautes Objekt (Chunk weg): läuft nicht weiter");
console.log(f ? `\nAnimationen der Weltobjekte: ${f} FEHLER` : "\nAnimationen der Weltobjekte: alles in Ordnung"); process.exit(f ? 1 : 0);
