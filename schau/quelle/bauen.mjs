// Schau-Szenen bauen (Figuren & 3D): im Repo-Wurzelordner  node schau/quelle/bauen.mjs
// → schau/<szene>.html (je Szene) und schau/js/ (Code, ein gemeinsamer Teil für alle Szenen). Danach lokal: npx serve .  →  http://localhost:3000/schau/<szene>.html
import { build } from "../../realtime/node_modules/esbuild/lib/main.js";
import { readFileSync, writeFileSync, existsSync, rmSync } from "fs";
import { execSync } from "child_process";
const Q = new URL(".", import.meta.url).pathname, Z = new URL("..", import.meta.url).pathname;
export const SZENEN = {
  fern: ["Fernkampf an der Zielscheibe", "Eine Fernkämpferin in mythischer Sturmfeder-Rüstung schießt mit dem Seelenbogen auf die Zielscheibe der Waldmark: Bogen-Bewegung, Pfeilflug und Treffer im Takt des Spiels.", 20, "spiel"],
  holz: ["Holzfällen mit Aufstieg", "Ein Held in legendärer Waldläufer-Rüstung fällt eine Eibe in den Fahlen Weiten: Schläge im Takt des Spiels, Kernschlag, XP-Anzeige, „Holzfällerei Stufe 30“, die Eibe fällt.", 20, "spiel"],
  schmiede: ["Erz, Esse, Amboss", "Ein Held in epischem Plattenpanzer baut bei Lehmfurt Schwarzeisen ab, schmilzt es an der Esse und schmiedet am Amboss einen Eiddolch.", 29, "spiel"],
  grumhold: ["Grumhold in der Trollhalle", "Ein Held in der Löwenwacht mit dem mythischen Eidzweihänder gegen Grumhold: Stampf-Ring und Felsbrocken mit roten Ansagefeldern, Ausweichen, Grumhold fällt.", 30, "spiel"],
  rabe: ["Der Oberste Rabenpriester", "Eine Magierin im Frostschleier mit dem mythischen Sternenszepter gegen den Obersten Rabenpriester im Thronsaal.", 30, "spiel"],
  pet: ["Mit Steinbert unterwegs", "Ein Held in Sturmfeder-Rüstung geht eine Runde um den Marktplatz der Waldmark, Steinbert läuft hinterher.", 25, "spiel"],
  markt: ["Markt und Handel", "Spieler auf dem Markt der Waldmark mit Sprechblasen, zwei handeln im echten Handelsfenster.", 25, "spiel"],
  kreuzwald: ["Kampf im Kreuzwald", "Ein Held mit Eidschwert und Sternenschild auf der Lichtung der Banditen im Kreuzwald: Hiebe, Trefferzahlen, XP, der erste Bandit fällt, Beute aufheben, zwei weitere stürmen heran.", 27, "spiel"],
  kreuzwald_film: ["Kampf im Kreuzwald (Film)", "Filmische Fassung im Abendlicht: Nahaufnahme beim Erheben des Schwerts, Banditen stürmen heran, Zeitlupe und Funken beim tödlichen Hieb, Kranfahrt über die Lichtung.", 26, "film"],
  angeln: ["Angeln am Schilfsee", "Eine Anglerin am Steg des Schilfsees im Abendlicht: Auswerfen, Wellenkreise, das Wasser schäumt, drei Mühlbarsche, XP und „Fischen Stufe 20“. Filmische Shots und Spielansicht gemischt.", 25, "gemischt"],
  fischorte: ["Angeln an verschiedenen Orten", "Angel-Szene mit wählbarer Fangstelle und Fischart (?stelle=…&fisch=…&stufe=…), Abendlicht, echte Angel-Logik.", 25, "gemischt"],
  reise: ["Reise mit dem Wegstein", "Ein Magier an der Linde von Weidenhain nimmt den Wegstein, er leuchtet auf, die Lichtsäule trägt ihn fort – Ankunft am Wegstein von Kielmund, er läuft los zum Hafen.", 22, "gemischt"],
  welt: ["Die Welt im Abendlicht", "Ruhige Kamerafahrten im Abendlicht: über den Markt der Waldmark, Helden unterwegs, dann über die Dächer von Weidenhain bis zur Linde.", 25, "film"],
  fuchs_erscheinen: ["Splitterfuchs erscheint", "Nahaufnahme an der Linde von Weidenhain im Abendlicht: Splitter strömen zusammen, ein Blitz, der Gründer-Splitterfuchs erscheint neben dem Helden und freut sich.", 12, "film"],
  fuchs_abend: ["Mit dem Splitterfuchs durch Weidenhain", "Held und Splitterfuchs gehen im Abendlicht durch Weidenhain zur Linde, die Kamera läuft tief am Boden neben dem Fuchs.", 18, "film"],
  fuchs_stein: ["Splitterfuchs am Bindestein", "Der Splitterfuchs sitzt auf dem Bindestein im Steinring an der Linde, Kristalle funkeln, die Kamera kreist langsam.", 14, "film"],
  fuchs_kampf: ["Splitterfuchs schaut zu", "Der Splitterfuchs folgt dem Helden auf die Lichtung im Kreuzwald und schaut dem Kampf zu; als der Bandit fällt, freut er sich und läuft zum Helden.", 18, "gemischt"],
  fuchs_schluss: ["Gründer-Begleiter (Schlussbild)", "Held und Splitterfuchs von hinten vor der Weite der Glutsande-Steppe im Abendlicht, viel Himmel für Text („Gründer-Begleiter – nur bis 31.12.“).", 12, "film"],
  riss: ["Der Riss (Filmsequenz)", "Nacht in Weidenhain: der Held legt die Hände auf den Bindestein, die Kristalle leuchten, die Lichtsäule trägt ihn fort – Morgengrauen in der Steppe der Glutsande, Blick über die fremde Gegend. Ohne Einblendungen, sechs Einstellungen.", 34, "sequenz"],
  hinterhalt: ["Der Hinterhalt (Filmsequenz)", "Held und Splitterfuchs im Kreuzwald im Abendlicht: der Fuchs lauscht, drei Banditen brechen aus dem Waldrand, Kampf mit Zeitlupe und Funken, der letzte fällt, Beute glitzert, der Fuchs freut sich. Ohne Einblendungen, sieben Einstellungen.", 33, "sequenz"],
  aufbruch: ["Der Aufbruch (Filmsequenz)", "Morgengrauen über Weidenhain: der Held kommt zur Jagdtafel, Jagdmeisterin Runa reicht ihm einen Auftrag, der Splitterfuchs springt heran, beide gehen über die Brücke aus dem Dorf in die Weite. Ohne Einblendungen, sechs Einstellungen.", 36, "sequenz"],
  etappe1_waffen: ["Etappe 1: die Nischenwaffen (Trailer)", "Mondsichel, Wüstenwind, Arkanum und Eisenwacht-Schildbogen in der Hand des Helden, dazu Wirbelwind, Arkan-Siegel und Eisenschuss mit Effekten in Zeitlupe. Shots: sichel, speer, buch, bogen. Etappe-1-Inhalte nur lokal in der Schau (Trailer „Die Wacht ruft“).", 9, "film"],
  etappe1_bosse: ["Etappe 1: Sandfürst und Turmmeister (Trailer)", "Die zwei neuen Bosse: Sandfürst im Lager der Karawanenräuber (Sandsturm-Feld, Wirbelwind) und Turmmeister am Grünen Turm (wechselnder Schutz, geladener Zauber). Shots: sand_auftritt, sand_kampf, turm_auftritt, turm_kampf. Nur lokal in der Schau (Trailer „Die Wacht ruft“).", 9, "film"],
  etappe1_werbung: ["Etappe 1: TikTok-Werbung (mit Oberfläche)", "Sandfürst-Kampf mit Sandsturm-Feld, Wirbelwind, Boss fällt, Beute; Kill, seltene Beute, anlegen. Spielbild mit Oberfläche (?ui=1), Hochkant-Kameras. Shots: boss, beute. Nur lokal in der Schau (Etappe 1, ab 14.12.).", 17, "spiel"],
  tagebuch: ["Entwickler-Tagebuch: Modelle und Boss (Hochkant)", "Dolch-Bandit in der Kreisfahrt (Vorher/Nachher mit ?grafik=scharf bzw. fluessig), Grumhold als Drahtgitter und mit seinen Bewegungen. Shots: modell, boss_modell, boss_bewegung.", 9, "film"],
  tagebuch2: ["Entwickler-Tagebuch: Ankerholm und Splitterstadt (Plan)", "Einsteigerinsel Ankerholm mit Arvid, Hauke, Merle, Telse und dem Tod am Feuer; Splitterstadt als Modell-Zusammenstellung auf der geplanten Wiese (nicht in der Welt gebaut). Shots: i_strand, i_tod, i_arvid, i_hauke, i_merle, i_telse, s_kran, s_nah.", 9, "film"],
  nacht_boss: ["Bosskampf: Frostwitwe (Hochkant, mit Oberfläche)", "Held in Steinvogt-Rüstung mit Eidzweihänder gegen die Frostwitwe: Eisfeld, Frostnova, sie fällt, Beute leuchtet. Shot: boss.", 17, "spiel"],
  kochorte: ["Kochen an verschiedenen Feuerstellen (Hochkant)", "Die Köchin läuft zum Feuer und brät zweimal (echte Kochbewegung, Garpunkt, XP). ?ort=feuer_rabenmoor|feuer_ankerholm|feuer_moewenbucht|feuer_osthang|feuer_weidenhain, ?rezept=fisch_<name>_gebraten.", 14, "spiel"],
  modellschau: ["Modellschau (Tagebuch)", "Beliebiges glb in der Kreisfahrt auf der Wiese (?glb=medien/tmp/<datei>.glb), für Vorher/Nachher-Vergleiche.", 18, "film"],
  parade: ["Werbe-Clip: Zeig, was du trägst (Hochkant)", "Fünf Helden in unterschiedlichen Rüstungen und Waffen auf dem Marktplatz, Kamerafahrt entlang der Reihe, Kran am Ende (Mitspieler sehen die Ausrüstung).", 28, "film"],
  flugort: ["Überflug über einen Ort (Hochkant)", "Kreisfahrt, die sich zum Ort hin senkt: ?x=&z=&r=&h=. Für Tagebuch-Clips zum Welt-Umbau.", 9, "film"],
  holzorte: ["Holzfällen an verschiedenen Orten (Hochkant)", "Holzfäller-Szene mit wählbarer Baumart und Ort (?art=…&x=&y=&stufe=), echte Holzfäller-Logik, XP-Anzeige und Stufenbanner. Für Levelguide-Clips.", 20, "spiel"],
  hauptstaedte: ["Die drei Hauptstädte (07.12.)", "Überflug über Steinhag, Kielmund und Grauwacht mit geführter Kamera, je ein Ort in eigener Stimmung (Video „Was ist Riftmere?“, 07.12.).", 30, "film"],
  regionen: ["Regionen im Überflug (07.12.)", "Glutsande im Morgenlicht, Hochlande im Schneetreiben, Smaragdküste am Leuchtturm und Rabenmoor im Nebel – Kameraflug über die Regionen (Video „Was ist Riftmere?“, 07.12.).", 28, "film"],
  gruppenkampf: ["Gruppenkampf gegen Grumhold (07.12.)", "Krieger, Magierin und Bogenschützin gegen Grumhold in der Trollhalle: Zusammenspiel von Nah- und Fernkampf, Stampf-Ring und Felsbrocken mit Ansagefeldern, Ausweichen, Grumhold fällt (Video „Was ist Riftmere?“, 07.12.).", 30, "spiel"],
  kochen: ["Kräuter pflücken und Kochen (07.12.)", "Abend in Weidenhain: die Kräuterkundlerin pflückt Lindenblüten an der Linde (Tau-Moment, XP, Stufenaufstieg), geht zum Feuer und brät einen Hasenbraten mit Garpunkt (Video „Was ist Riftmere?“, 07.12.).", 24, "gemischt"],
  binden: ["Splitterbinden am Bindestein (07.12.)", "Nacht in Weidenhain: die Magierin legt am Bindestein im Steinring Splitter auf – Resonanz-Moment, Ladungen, der Stein glüht und funkelt (Video „Was ist Riftmere?“, 07.12.).", 24, "gemischt"],
  heldeneditor: ["Heldeneditor (07.12.)", "Der Held entsteht: Geschlecht, Frisur, Bart, Haar- und Hautfarbe, Startwaffe – echte 3D-Helden des Spiels im Morgenlicht auf dem Markt der Waldmark, daneben die Auswahlkarte des Editors; Kamera kreist (Video „Was ist Riftmere?“, 07.12.).", 24, "film"],
  levelup: ["Level-Up groß (07.12.)", "Die Magierin erreicht auf dem Markt der Waldmark eine neue Stufe: Szepter hoch, Lichtsäule, wandernde Ringe, Funken und Glanz, Kamera zieht aus der Untersicht nach oben; mit ui=1 das große Stufen-Banner (Video „Was ist Riftmere?“, 07.12.).", 20, "film"],
  bankdialog: ["Bank, Gespräch und Questbuch (07.12.)", "Weidenhain: der Held tritt an den Bankschalter, das echte Bankfenster mit Rucksack und Reitern öffnet sich; dann spricht er an der Linde mit der Questgeberin Agnes (Gesprächskasten des Spiels, Antwortwahl) und nimmt die Quest „Der Wegstein“ an – das Questbuch zeigt sie (Video „Was ist Riftmere?“, 07.12.).", 39, "gemischt"],
  montur: ["Held in voller Montur", "Ein Held in der Löwenwacht mit mythischem Eidschwert und Sternenschild auf dem Marktplatz der Waldmark.", 19, "spiel"],
};
if (existsSync(Z + "js")) rmSync(Z + "js", { recursive: true });
await build({ entryPoints: Object.keys(SZENEN).map((n) => Q + n + ".ts"), bundle: true, splitting: true, format: "esm", minify: true, target: "es2020", outdir: Z + "js", chunkNames: "gemeinsam-[hash]",
  nodePaths: [Z + "../realtime/node_modules"], loader: { ".json": "json" }, define: { "process.env.NODE_ENV": '"production"' }, legalComments: "none", logLevel: "warning",
  /* Gegenstandsbilder rechnet das Spiel relativ zur Seitenadresse; die Szenen setzen ihre Basis auf echtzeit/ – dort relativ zur Basis */
  plugins: [{ name: "basis", setup(p) { p.onLoad({ filter: /rahmen\.ts$/ }, (a) => ({ contents: readFileSync(a.path, "utf8").replace('new URL("../" + G.bild, location.href)', 'new URL("../" + G.bild, document.baseURI)'), loader: "ts" })); } }] });
const lies = (f) => (existsSync(Q + f) ? readFileSync(Q + f, "utf8") : "");
/* Stile der Spiel-Fenster (Bank, Gespräch) aus dem Client übernehmen: oberste Regeln (auch @media) mit Klammerzählung, behalten wird, was #ez-konto oder #ez-gespraech nennt */
const spielCss = () => { const h = readFileSync(Z + "../realtime/client/index.html", "utf8"), m = /<style[^>]*>([\s\S]*?)<\/style>/g, aus = []; let q;
  while ((q = m.exec(h))) { const c = q[1]; let tief = 0, start = 0; for (let i = 0; i < c.length; i++) { if (c[i] === "{") tief++; else if (c[i] === "}") { tief--; if (tief === 0) { const regel = c.slice(start, i + 1); if (/#ez-konto|#ez-gespraech/.test(regel.slice(0, regel.indexOf("{")))) aus.push(regel.trim()); start = i + 1; } } } }
  return aus.join("\n"); };
for (const [n, [titel, text]] of Object.entries(SZENEN)) {
  const html = readFileSync(Q + "seite.html", "utf8").replaceAll("__TITEL__", titel).replace("__TEXT__", text + " Läuft in Schleife.").replace("__STIL__", () => lies(n + ".css") + (n === "bankdialog" ? spielCss() : ""))
    .replace("__ZEILEN__", () => lies(n + ".zeilen.html")).replace("__BUEHNE__", "").replace("__JS__", "../schau/js/" + n + ".js");
  writeFileSync(Z + n + ".html", html); }
/* Liste für die Wache (Tab „Filmszenen“, Integration): Titel, Beschreibung, Dauer, Datum (erstes Einchecken der Quelle, sonst heute), Art (spiel/film) und Aufnahme-Adressen */
/* Shots einer Szene aus ihrer Quelle lesen (shots: { name: { ab, dauer, …, inhalt } }): [{ id, ab_s, dauer_s, was, quer }] – für die Wache (aufklappbare Links) */
const shots = (n) => { const q = n === "kreuzwald" ? lies("kreuzwaldszene.ts") : lies(n + ".ts") /* die Spielfassung des Kreuzwalds hat ihre Shots im gemeinsamen Teil */, r = /\b(\w+): \{ ab: ([\d.]+), dauer: ([\d.]+),[^\n]*?inhalt: "([^"]*)"/g, out = []; let m;
  while ((m = r.exec(q))) out.push({ id: m[1], ab_s: Number(m[2]), dauer_s: Number(m[3]), was: m[4], quer: `${n}.html?auto=1&format=quer&shot=${m[1]}`, hoch: `${n}.html?auto=1&format=hoch&shot=${m[1]}` }); return out; };
/* Datum = letzte Änderung der Szene: ihre Quelle und die gemeinsamen Teile, die nur sie (und wenige) nutzen; nicht eingecheckte Änderungen zählen als heute */
const heute = new Date().toISOString().slice(0, 10);
const TEILE = (n) => [n + ".ts", ...(n.startsWith("kreuzwald") ? ["kreuzwaldszene.ts", "kampf.ts"] : []), ...(n.startsWith("fuchs_") ? ["fuchsszene.ts"] : []), ...(["hinterhalt", "grumhold", "rabe", "fuchs_kampf"].includes(n) ? ["kampf.ts"] : [])];
const datum = (n) => { let d = ""; for (const t of TEILE(n)) { const f = `schau/quelle/${t}`; try { const offen = execSync(`git status --porcelain -- ${f}`, { cwd: Z + "..", encoding: "utf8" }).trim(); const e = offen ? heute : execSync(`git log -1 --format=%cs -- ${f}`, { cwd: Z + "..", encoding: "utf8" }).trim(); if (e > d) d = e; } catch { /* ohne git */ } } return d || heute; };
writeFileSync(Z + "szenen.json", JSON.stringify({ hinweis: "Schau-Szenen zum Selbstfilmen (Figuren & 3D). Aufnahme: <datei>?auto=1&format=quer bzw. hoch (Einzelheiten in LIESMICH.md).",
  szenen: Object.entries(SZENEN).map(([n, [titel, text, dauer, art]]) => ({ id: n, datei: n + ".html", titel, beschreibung: text, dauer, art, datum: datum(n), quer: n + ".html?auto=1&format=quer", hoch: n + ".html?auto=1&format=hoch", shots: shots(n) })) }, null, 2) + "\n");
console.log("schau:", Object.keys(SZENEN).length, "Szenen gebaut");
