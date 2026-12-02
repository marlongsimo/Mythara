/* Riftmere – #233: Hautstellen an Rüstungsteilen (Materialien „…_Skin“, z. B. Löwenwacht/Gladiator) tragen die Hautfarbe des Helden.
   Für jede Teil-Datei (img/figuren-echt3d/held4{mann,frau}.teile/*.glb) mit _Skin-Material: mit teilAnhaengen an die Grundfigur hängen,
   hautTeilFaerben (dieselbe Funktion wie held3d.ts und darsteller.ts) mit jeder Hautfarbe – Farbe ≈ linear(HAUTFARBEN[haut]) / 0,8,
   die geteilte Vorlage bleibt unverändert (Klon je Figur), andere Materialien bleiben, wie sie sind.
   Aufruf: node test/haut-teile.test.mjs */
import { createRequire } from "node:module"; import { readFileSync, readdirSync } from "node:fs"; import { join } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), { buildSync } = require("esbuild");
const R = process.cwd(), W = join(R, ".."), T = join(R, "node_modules", "three"), D = join(W, "img", "figuren-echt3d");
const code = buildSync({ stdin: { contents: 'export * from "./client/src/welt3d/teilanhaengen.ts"; export { HAUTFARBEN } from "./shared/aussehen.ts";', resolveDir: R, loader: "ts" }, bundle: true, format: "esm", write: false, external: ["three"] }).outputFiles[0].text;
const liste = ["mann", "frau"].flatMap((g) => readdirSync(join(D, `held4${g}.teile`)).filter((n) => n.endsWith(".glb")).map((n) => [g, n]));
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const br = await chromium.launch(), p = await br.newPage();
await p.route("http://x/**", (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname);
  if (u === "/") return r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>` });
  if (u === "/teil.js") return r.fulfill({ contentType: "text/javascript", body: code });
  const q = u.startsWith("/three/") ? join(T, u.slice(7)) : join(D, u.slice(1)); r.fulfill({ body: readFileSync(q), contentType: q.endsWith(".js") ? "text/javascript" : "model/gltf-binary" }); });
p.on("console", (m) => { if (m.type() === "error") console.log("Seite:", m.text()); });
await p.goto("http://x/");
const erg = await p.evaluate(async (liste) => { const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"), { MeshoptDecoder } = await import("three/addons/libs/meshopt_decoder.module.js"), M = await import("/teil.js");
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const basis = {}, aus = [], lin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const mats = (o) => { const l = []; o.traverse((x) => { if (x.isMesh) l.push(...(Array.isArray(x.material) ? x.material : [x.material])); }); return l; };
  for (const [g, n] of liste) { const q = (await L.loadAsync(`/held4${g}.teile/${n}`)).scene; if (!mats(q).some(M.istHautMaterial)) continue;
    basis[g] = basis[g] || (await L.loadAsync(`/held4${g}.glb`)).scene; const vorher = mats(q).map((m) => m.color.getHex());
    for (const [haut, H] of Object.entries(M.HAUTFARBEN)) { const t = M.teilAnhaengen(q, basis[g], "probe", n); if (!t) { aus.push({ f: n, g, haut, ok: false, grund: "passt nicht" }); continue; }
      const neu = M.hautTeilFaerben(t, H.rgb), soll = H.rgb.map((c) => lin(c) / M.HAUT_TEXTUR_HELL), hm = mats(t).filter(M.istHautMaterial), andere = mats(t).filter((m) => !M.istHautMaterial(m));
      const farbeOk = hm.length > 0 && hm.every((m) => Math.abs(m.color.r - soll[0]) < 1e-4 && Math.abs(m.color.g - soll[1]) < 1e-4 && Math.abs(m.color.b - soll[2]) < 1e-4 && m.userData.hautKlon);
      aus.push({ f: n, g, haut, ok: farbeOk && neu.length === hm.length && andere.every((m) => !m.userData.hautKlon), vorlage: mats(q).every((m, i) => m.color.getHex() === vorher[i]), zahl: hm.length }); t.removeFromParent(); } }
  return aus; }, liste);
await br.close();
const dateien = [...new Set(erg.map((e) => e.g + "/" + e.f))];
check(dateien.length >= 6 && ["mann", "frau"].every((g) => ["ruestung.brust.gladiator.glb", "ruestung.beine.gladiator.glb", "kopf.helm.gladiator.glb"].every((n) => dateien.includes(g + "/" + n))), `${dateien.length} Teil-Dateien mit Hautstellen, darunter Brust, Beine und Helm der Löwenwacht (Mann und Frau)`);
const falsch = erg.filter((e) => !e.ok); for (const e of falsch.slice(0, 10)) console.log(`  ✗ ${e.g}/${e.f} · ${e.haut}${e.grund ? " – " + e.grund : ""}`);
check(erg.length > 0 && !falsch.length, `Hautstellen in jeder Hautfarbe richtig gefärbt (${erg.length} Proben), andere Materialien unverändert`);
check(erg.every((e) => e.vorlage !== false), "die geteilte Teil-Vorlage bleibt unverändert (Klon je Figur)");
console.log(f ? `\n#233 Haut an Rüstungsteilen: ${f} FEHLER` : "\n#233 Haut an Rüstungsteilen: alles in Ordnung"); process.exit(f ? 1 : 0);
