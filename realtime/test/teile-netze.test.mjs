/* Riftmere – ausgelagerte Ausrüstungsteile (img/figuren-echt3d/held4{mann,frau}.teile/*.glb – seit #204 Helden v4) kommen vollständig an die Figur:
   jedes Teil mit client/src/welt3d/teilanhaengen.ts (dieselbe Funktion wie held3d.ts und darsteller.ts) an die Grundfigur hängen
   und zählen – Netze im Spiel = Netze im glb. Früher kam bei Teilen mit mehreren Materialien (Umhänge, einige Waffen) nur das erste Netz an.
   Aufruf: node test/teile-netze.test.mjs */
import { createRequire } from "node:module"; import { readFileSync, readdirSync } from "node:fs"; import { join } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), { buildSync } = require("esbuild");
const R = process.cwd(), W = join(R, ".."), T = join(R, "node_modules", "three"), D = join(W, "img", "figuren-echt3d");
const code = buildSync({ entryPoints: [join(R, "client/src/welt3d/teilanhaengen.ts")], bundle: true, format: "esm", write: false, external: ["three"] }).outputFiles[0].text;
const liste = ["mann", "frau"].flatMap((g) => readdirSync(join(D, `held4${g}.teile`)).filter((n) => n.endsWith(".glb")).map((n) => [g, n]));
const br = await chromium.launch(), p = await br.newPage();
await p.route("http://x/**", (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname);
  if (u === "/") return r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>` });
  if (u === "/teil.js") return r.fulfill({ contentType: "text/javascript", body: code });
  const f = u.startsWith("/three/") ? join(T, u.slice(7)) : join(D, u.slice(1)); r.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "text/javascript" : "model/gltf-binary" }); });
p.on("console", (m) => { if (m.type() === "error") console.log("Seite:", m.text()); });
await p.goto("http://x/");
const erg = await p.evaluate(async (liste) => { const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"), { MeshoptDecoder } = await import("three/addons/libs/meshopt_decoder.module.js"), { teilAnhaengen } = await import("/teil.js");
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const basis = {}, aus = [];
  for (const [g, n] of liste) { try { basis[g] = basis[g] || (await L.loadAsync(`/held4${g}.glb`)).scene; const q = (await L.loadAsync(`/held4${g}.teile/${n}`)).scene;
      let starr = 0, haut = 0; q.traverse((o) => { if (o.isSkinnedMesh) haut++; else if (o.isMesh) starr++; }); const soll = starr || haut; /* Teile sind entweder starr oder Skin (so lädt sie das Spiel) */
      const t = teilAnhaengen(q, basis[g], "probe", n); let ist = 0; if (t) { t.traverse((o) => { if (o.isMesh) ist++; }); t.removeFromParent(); }
      aus.push({ f: `held4${g}.teile/${n}`, soll, ist, art: starr ? "starr" : "skin" }); } catch (e) { aus.push({ f: `held4${g}.teile/${n}`, soll: -1, ist: 0, fehler: String(e) }); } }
  return aus; }, liste);
await br.close();
const falsch = erg.filter((e) => e.ist !== e.soll), mehr = erg.filter((e) => e.soll > 1);
console.log(`${erg.length} Teile geprüft, davon ${mehr.length} mit mehreren Netzen (${mehr.filter((e) => e.art === "starr").length} starr, ${mehr.filter((e) => e.art === "skin").length} Skin)`);
for (const e of falsch) console.log(`✗ ${e.f}: ${e.ist} von ${e.soll} Netzen an der Figur${e.fehler ? " – " + e.fehler : ""}`);
console.log(falsch.length ? falsch.length + " Fehler" : "Teile-Netze: alles in Ordnung"); process.exit(falsch.length ? 1 : 0);
