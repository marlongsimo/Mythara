// Schau-Szenen bauen (Figuren & 3D): im Repo-Wurzelordner  node schau/quelle/bauen.mjs
// → schau/<szene>.html (je Szene) und schau/js/ (Code, ein gemeinsamer Teil für alle Szenen). Danach lokal: npx serve .  →  http://localhost:3000/schau/<szene>.html
import { build } from "../../realtime/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, existsSync, rmSync } from "fs";
const Q = new URL(".", import.meta.url).pathname, Z = new URL("..", import.meta.url).pathname;
export const SZENEN = {
  fern: ["Fernkampf an der Zielscheibe", "Eine Fernkämpferin in mythischer Sturmfeder-Rüstung schießt mit dem Seelenbogen auf die Zielscheibe der Waldmark: Bogen-Bewegung, Pfeilflug und Treffer im Takt des Spiels."],
  holz: ["Holzfällen mit Aufstieg", "Ein Held in legendärer Waldläufer-Rüstung fällt eine Eibe in den Fahlen Weiten: Schläge im Takt des Spiels, Kernschlag, XP-Anzeige, „Holzfällerei Stufe 30“, die Eibe fällt."],
  schmiede: ["Erz, Esse, Amboss", "Ein Held in epischem Plattenpanzer baut bei Lehmfurt Schwarzeisen ab, schmilzt es an der Esse und schmiedet am Amboss einen Eiddolch."],
  grumhold: ["Grumhold in der Trollhalle", "Ein Held in der Löwenwacht mit dem mythischen Eidzweihänder gegen Grumhold: Stampf-Ring und Felsbrocken mit roten Ansagefeldern, Ausweichen, Grumhold fällt."],
  rabe: ["Der Oberste Rabenpriester", "Eine Magierin im Frostschleier mit dem mythischen Sternenszepter gegen den Obersten Rabenpriester im Thronsaal."],
  pet: ["Mit Steinbert unterwegs", "Ein Held in Sturmfeder-Rüstung geht eine Runde um den Marktplatz der Waldmark, Steinbert läuft hinterher."],
  markt: ["Markt und Handel", "Spieler auf dem Markt der Waldmark mit Sprechblasen, zwei handeln im echten Handelsfenster."],
  montur: ["Held in voller Montur", "Ein Held in der Löwenwacht mit mythischem Eidschwert und Sternenschild auf dem Marktplatz der Waldmark."],
};
if (existsSync(Z + "js")) rmSync(Z + "js", { recursive: true });
await build({ entryPoints: Object.keys(SZENEN).map((n) => Q + n + ".ts"), bundle: true, splitting: true, format: "esm", minify: true, target: "es2020", outdir: Z + "js", chunkNames: "gemeinsam-[hash]",
  nodePaths: [Z + "../realtime/node_modules"], loader: { ".json": "json" }, define: { "process.env.NODE_ENV": '"production"' }, legalComments: "none", logLevel: "warning",
  /* Gegenstandsbilder rechnet das Spiel relativ zur Seitenadresse; die Szenen setzen ihre Basis auf echtzeit/ – dort relativ zur Basis */
  plugins: [{ name: "basis", setup(p) { p.onLoad({ filter: /rahmen\.ts$/ }, (a) => ({ contents: readFileSync(a.path, "utf8").replace('new URL("../" + G.bild, location.href)', 'new URL("../" + G.bild, document.baseURI)'), loader: "ts" })); } }] });
const lies = (f) => (existsSync(Q + f) ? readFileSync(Q + f, "utf8") : "");
for (const [n, [titel, text]] of Object.entries(SZENEN)) {
  const html = readFileSync(Q + "seite.html", "utf8").replaceAll("__TITEL__", titel).replace("__TEXT__", text + " Läuft in Schleife.").replace("__STIL__", () => lies(n + ".css"))
    .replace("__ZEILEN__", () => lies(n + ".zeilen.html")).replace("__BUEHNE__", "").replace("__JS__", "../schau/js/" + n + ".js");
  writeFileSync(Z + n + ".html", html); }
console.log("schau:", Object.keys(SZENEN).length, "Szenen gebaut");
