// App-Fassung des Clients für die WebView über Godot: webansicht/app.zip (Rolle Godot-Brücke).
// Voraussetzung: der Client ist gebaut (cd realtime && npm ci && node build.mjs → echtzeit/). Aufruf aus probe/godot:  node webansicht/bauen_app.mjs
// Inhalt: ALLE Seiten des Spiels unverändert (Anmeldung, Willkommen, Heldeneditor, Spiel, Datenschutz, Impressum, Kontakt), ihre Skripte,
// Schriften, vendor, verbindung.js (nur der öffentliche Publishable Key), die Weltdaten der Spiellogik (echtzeit/welt) und die 2D-Bilder,
// die Seiten und Skripte nennen. KEINE 3D-Modelle (.glb, welt3d/): die Welt zeichnet Godot. Dazu die Brücke (bruecke_app.js) in jeder Seite.
import { build } from "../../../realtime/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, statSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve } from "node:path";
import { nachgeladen } from "./nachgeladen.mjs";

/* CLIENT_WURZEL: Wurzel eines Checkouts mit dem gebauten Client (echtzeit/) und den Bildern (Standard: dieses Repo). Der Workflow holt den Client
   aus dem Zweig mit dem Darsteller (claude/darsteller) – dort ist die Spiellogik, die Godot ansteuert. */
const hier = dirname(fileURLToPath(import.meta.url)), repo = process.env.CLIENT_WURZEL ? resolve(process.env.CLIENT_WURZEL) : join(hier, "../../.."), quelle = join(repo, "echtzeit"), aus = join(hier, "app");
if (!existsSync(join(quelle, "spiel.js"))) { console.error("echtzeit/spiel.js fehlt – erst realtime bauen (node build.mjs)"); process.exit(1); }
rmSync(aus, { recursive: true, force: true }); mkdirSync(join(aus, "echtzeit"), { recursive: true });

const SEITEN = ["index.html", "anmelden.html", "willkommen.html", "held.html", "datenschutz.html", "impressum.html", "kontakt.html"];
const DATEIEN = ["spiel.js", "quer.js", "seitensprache.js", "held.js", "server-ziel.js", "meshopt-worker.js", "start.css", "start-passen.js", "neuigkeiten.json"];
const kopie = (von, nach) => { mkdirSync(dirname(nach), { recursive: true }); copyFileSync(von, nach); };
const baum = (von, nach, filter = () => true) => { if (!existsSync(von)) return; for (const n of readdirSync(von)) { const f = join(von, n); if (statSync(f).isDirectory()) baum(f, join(nach, n), filter); else if (filter(f)) kopie(f, join(nach, n)); } };

/* Brücke: Trefferflächen, Welt-Tipps an Godot, GodotDarsteller bereit (window.__godotDarsteller) */
await build({ entryPoints: [join(hier, "seite/bruecke_app.ts")], nodePaths: [join(hier, "../../../realtime/node_modules"), join(repo, "realtime/node_modules")], bundle: true, minify: true, format: "iife", target: "es2020", outfile: join(aus, "echtzeit/bruecke_app.js"), legalComments: "none", logLevel: "warning" });

/* Seiten: unverändert, nur die Brücke vorn in <head> (vor allen Skripten des Spiels) und der Service Worker aus (geht auf eigenem Schema nicht) */
let texte = "";
for (const s of SEITEN) { const p = join(quelle, s); if (!existsSync(p)) continue; let h = readFileSync(p, "utf8");
  h = h.replace(/<head>/i, '<head>\n<script src="bruecke_app.js"></script>');
  /* Spielseite: durchsichtig, Godot zeichnet darunter (nur mit Klasse „godot-welt“, die bruecke_app.js auf der Spielseite setzt) */
  /* Vorspann (Anmeldung, Willkommen): NUR wenn Godot den Vorspann freigibt (js "__rmVorspannFrei(true)", Klasse „frei“) – Seite durchsichtig, Hintergrundbild aus; sonst bleibt das normale Bild; das Logo steckt im Bild (die Höhe bleibt die der Seite: Logo-Platz wie im Web, die Tafel verschiebt sich nicht),
     deshalb zeigt die App stattdessen das freigestellte Riftmere-Logo (img/landing/riftmere-logo.webp, wie die Landing-Seite). Nur in der App; im Web bleibt das Bild. */
  if (s === "anmelden.html" || s === "willkommen.html") h = h.replace("</head>", "<style>html.vorspann.frei,html.vorspann.frei body{background:transparent!important}html.vorspann.frei .logo-text{display:none!important}html.vorspann.frei .logo-platz{width:min(560px,80vw);background:url(../img/landing/riftmere-logo.webp) center / contain no-repeat}</style>\n</head>");
  if (s === "index.html") h = h.replace("</head>", "<style>html.godot-welt,html.godot-welt body,html.godot-welt #ez-feld{background:transparent!important}html.godot-welt #ez-dunkel{display:none!important}html.godot-welt #ez-kartenrahmen .rund{background:transparent!important}/* Godot zeichnet die Karte darunter *//* Entscheidung des Nutzers 11.12.: keine Angriffs-Knöpfe (Aktionstasten, Waffenwechsel) – angegriffen wird durch Antippen des Gegners */html.godot-welt #ez-tasten,html.godot-welt #ez-tasten button,html.godot-welt #ez-modus{display:none!important}/* Seitenfenster (Rucksack, Skills, Ausrüstung …) enden an der Unterkante der Leisten; der Sicherheitsrand unten (iPhone quer 20 px) nahm ihnen 28 Bildpunkte Höhe (Rucksack ragte 2, Skills 15 px heraus): unten nur 8 px Abstand, innen weniger Polster */html.godot-welt #ez-leiste,html.godot-welt #ez-leiste-r{bottom:8px!important}html.godot-welt .seitentab{padding-top:8px!important;padding-bottom:8px!important}</style>\n</head>");
  h = h.replace(/<script src="download\.js[^"]*"><\/script>/, ""); /* Erst-Download/Service Worker: in der App liegt alles schon da */
  /* „Script error. (:0)“ ohne Angaben: WebKit meldet Fehler aus Skripten, die es nicht als gleiche Herkunft einstuft, ohne Text. Skripte der App-Seite laden
     deshalb mit crossorigin="anonymous" (der Schema-Handler antwortet mit Access-Control-Allow-Origin: *), dann sind Fehler lesbar. */
  h = h.replace(/<script (?![^>]*crossorigin)([^>]*\bsrc="(?!https?:)[^"]*")/g, '<script crossorigin="anonymous" $1');
  h = h.replace('s.async = false;', 's.crossOrigin = "anonymous"; s.async = false;'); /* Lader des Spiel-Skripts in index.html */
  h = h.replace(/<link rel="manifest"[^>]*>/, "");
  writeFileSync(join(aus, "echtzeit", s), h); texte += h; }
for (const f of DATEIEN) { const p = join(quelle, f); if (existsSync(p)) { kopie(p, join(aus, "echtzeit", f)); if (f.endsWith(".js") || f.endsWith(".css")) texte += readFileSync(p, "utf8"); } }
baum(join(quelle, "welt"), join(aus, "echtzeit/welt"), (f) => !nachgeladen("echtzeit/welt/" + f.split("/").pop()));  /* nur der Index (welt.json); Chunks und Karten kommen beim Bedarf von R2 (nachgeladen.mjs) */
baum(join(repo, "fonts"), join(aus, "fonts"), (f) => f.endsWith(".woff2"));
baum(join(repo, "vendor"), join(aus, "vendor"));
baum(join(repo, "UI"), join(aus, "UI"));                                              /* gemeinsames Aussehen (mythara-ui.css), von held.html u. a. */
/* Heldeneditor-Ebenen (img/figuren-fabrik) und 2D-Figuren (img/figuren) kommen beim Bedarf von der Website (nachgeladen.mjs) */
if (existsSync(join(repo, "verbindung.js"))) kopie(join(repo, "verbindung.js"), join(aus, "verbindung.js"));

/* 2D-Bilder: was Seiten, CSS und Skripte nennen (mit und ohne „../“), dazu Ordner mit zusammengesetzten Pfaden. Keine 3D-Modelle. */
const noetig = new Set();
for (const m of texte.matchAll(/(?:\.\.\/)?((?:img)\/[A-Za-z0-9_\-./]+\.(?:webp|png|jpg|jpeg|svg|gif))/g)) noetig.add(m[1]);
/* ganze 2D-Bildordner (Daten bauen Pfade aus Kennungen zusammen, z. B. S + "holzfaellerei.webp", skills/${id}.webp): ohne 3D-Modelle */
const KEINE3D = (f) => !/\.(glb|gltf|bin)$/i.test(f);
for (const o of ["img/echtzeit", "img/objekte3d", "img/symbole", "img/fx", "img/karte", "img/app", "img/mythara"]) baum(join(repo, o), join(aus, o), KEINE3D);
/* Helden-Grundfiguren (Porträt im HUD, Heldeneditor): Daten, Haut, mobile Fassung; die ausgelagerten Teile (.teile, je 44 MB) kommen später */
for (const g of ["mann", "frau"]) { const d = join(repo, "img/figuren-echt3d"); if (!existsSync(d)) continue;
  for (const f of readdirSync(d)) if (f === `held4${g}.json` || f === `held4${g}.mobil.glb` || (f.startsWith(`held4${g}.haut.`) && f.endsWith(".webp"))) kopie(join(d, f), join(aus, "img/figuren-echt3d", f)); }
let n = 0, fehlt = 0;
for (const p of noetig) { if (nachgeladen(p)) continue; /* kommt beim Bedarf nach */ const q = join(repo, p); if (!existsSync(q) || !statSync(q).isFile()) { fehlt++; continue; } kopie(q, join(aus, p)); n++; }
if (existsSync(join(repo, "img/favicon.png"))) kopie(join(repo, "img/favicon.png"), join(aus, "img/favicon.png"));

const zip = join(hier, "app.zip"); rmSync(zip, { force: true });
execFileSync("zip", ["-qr", "-X", zip, "."], { cwd: aus });
const groesse = (d) => { let s = 0; for (const n of readdirSync(d)) { const f = join(d, n); s += statSync(f).isDirectory() ? groesse(f) : statSync(f).size; } return s; };
console.log(`app.zip: ${(statSync(zip).size / 1e6).toFixed(1)} MB (entpackt ${(groesse(aus) / 1e6).toFixed(1)} MB), Bilder ${n} (${fehlt} genannte fehlen im Repo), Seiten ${SEITEN.length}, Startseite echtzeit/index.html`);
/* Bau-Check: alle Bilder, die die Spieldaten nennen, sind im Paket (sonst Exit 1 – der Bau bricht ab) */
execFileSync(process.execPath, [join(hier, "pruefen_bilder.mjs"), repo], { stdio: "inherit" });
void relative;
