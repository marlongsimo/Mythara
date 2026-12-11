// Baut die Test-Seite für die WebView in Godot: webansicht/web.zip (liegt dann im Spielpaket, nichts kommt aus dem Netz).
// Aufruf aus probe/godot:  node webansicht/bauen_web.mjs   (braucht realtime/node_modules: cd realtime && npm ci)
// Markup und Stile: realtime/client/index.html UNVERÄNDERT, nur die Skripte des Spiels (Netz, Supabase, spiel.js) gehen raus,
// dafür kommt hud_test.js (Original-Module aus realtime/client/src + Brücke). Bilder und Schriften: alles, was Seite und Skript nennen.
import { build } from "../../../realtime/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, statSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const hier = dirname(fileURLToPath(import.meta.url)), repo = join(hier, "../../.."), aus = join(hier, "web"), seite = join(aus, "echtzeit");
rmSync(aus, { recursive: true, force: true }); mkdirSync(seite, { recursive: true });

await build({ entryPoints: [join(hier, "seite/hud_test.ts")], bundle: true, minify: true, format: "iife", target: "es2020", outfile: join(seite, "hud_test.js"), legalComments: "none",
  nodePaths: [join(repo, "realtime/node_modules")], define: { "__DATEN_BASIS__": '""', "process.env.NODE_ENV": '"production"' }, logLevel: "warning" });

let html = readFileSync(join(repo, "realtime/client/index.html"), "utf8").replaceAll("__V__", "1");
html = html.replace(/<script src="(server-ziel|download)\.js[^"]*"><\/script>/g, "")
  .replace(/<script src="\.\.\/vendor\/supabase[^"]*"><\/script>/, "").replace(/<script src="\.\.\/verbindung\.js"><\/script>/, "")
  .replace(/<link rel="manifest"[^>]*>/, "");
{ const i = html.lastIndexOf("<script>"), j = html.indexOf("</script>", i); html = html.slice(0, i) + '<script src="hud_test.js"></script>' + html.slice(j + 9); } /* Lader von spiel.js → Test-Skript */
/* durchsichtig: Godot zeichnet darunter (die Seite hat sonst einen dunklen Grund für die 3D-Leinwand) */
html = html.replace("</head>", "<style>html,body{background:transparent!important}#ez-feld{background:transparent!important}</style>\n</head>");
writeFileSync(join(seite, "hud.html"), html);

/* Dateien, die Seite und Skript nennen: ../img/…, ../fonts/… (feste Pfade) und ganze Ordner bei zusammengesetzten Pfaden */
const js = readFileSync(join(seite, "hud_test.js"), "utf8"), alles = html + js, noetig = new Set();
for (const m of alles.matchAll(/\.\.\/((?:img|fonts)\/[A-Za-z0-9_\-./]+\.(?:webp|png|jpg|svg|woff2))/g)) noetig.add(m[1]);
for (const ordner of ["img/echtzeit/leiste", "img/echtzeit/leiste-frei", "img/echtzeit/skills", "img/karte/symbole"]) /* auch zusammengesetzte Pfade (`img/echtzeit/skills/${id}.webp`) */ if (existsSync(join(repo, ordner))) for (const f of readdirSync(join(repo, ordner))) noetig.add(ordner + "/" + f);
for (const m of js.matchAll(/(img\/[A-Za-z0-9_\-./]+\.(?:webp|png|jpg|svg))/g)) noetig.add(m[1]); /* Bilder ohne „../“ (Gegenstände, Symbole: shared/gegenstaende.ts bild) */
let n = 0, fehlt = 0, bytes = 0;
for (const p of noetig) { const q = join(repo, p); if (!existsSync(q) || !statSync(q).isFile()) { fehlt++; continue; } mkdirSync(dirname(join(aus, p)), { recursive: true }); copyFileSync(q, join(aus, p)); n++; bytes += statSync(q).size; }
const zip = join(hier, "web.zip"); rmSync(zip, { force: true });
execFileSync("zip", ["-qr", "-X", zip, "."], { cwd: aus });
console.log(`web.zip: ${n} Dateien (${(bytes / 1e6).toFixed(1)} MB Bilder/Schriften, ${fehlt} genannte fehlen), Skript ${(js.length / 1e6).toFixed(2)} MB, gesamt ${(statSync(zip).size / 1e6).toFixed(1)} MB`);
