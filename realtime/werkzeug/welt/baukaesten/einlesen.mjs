/**
 * Mauer- und Brückenbaukasten (eigenes Werk des Entwicklers, riftmere_bau) → setzbare Objekte für Werkstatt und Spiel.
 *
 *   Braucht @gltf-transform/{core,extensions,functions} und meshoptimizer (z. B. aus `npx @gltf-transform/cli`): Skript neben dieses node_modules kopieren und
 *   RT=<Pfad zu realtime> node einlesen.mjs <Quellordner mit mauern/ und bruecken/>
 *
 * Je Einzelteil (Beispiel_* sind nur Vorlagen und bleiben draußen):
 *  - Kollisionsquader („…-convcolonly“) entfernen (das Spiel sperrt über die Bibliothek), meshopt packen → img/objekte3d/{mauern,bruecken}/<id>.glb (≤ 200 KB)
 *  - Eintrag in welt/bibliothek/objekte.json (vorhandene Einträge mit derselben id werden ersetzt): Name, Gruppe, Kollision, Lauffläche, Rasterlänge.
 * Konvention der Teile (LIESMICH_Mauern.md / LIESMICH_Bruecken.md): Strecke entlang x von −L/2 bis +L/2, Linie bzw. Brückenmitte auf y = 0,
 * Ursprung am Boden (Mauern) bzw. auf der Lauffläche (Brücken, z = 0 = Gelände). Knoten auf ganzen Metern.
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { getBounds, prune, dedup, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RT = process.env.RT || join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const REPO = join(RT, "..");
const QUELLE = process.argv[2];
if (!QUELLE) { console.error("Quellordner fehlt"); process.exit(1); }
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

const ART = {
  MauerQuader: ["mauer_quader", "Quadermauer", "stein"], MauerBruchstein: ["mauer_bruchstein", "Bruchsteinmauer", "stein"], MauerMarmor: ["mauer_marmor", "Marmormauer", "stein"],
  MauerLehm: ["mauer_lehm", "Lehmmauer", "lehm"], Palisade: ["palisade", "Palisade", "palisade"], Lattenzaun: ["zaun_latten", "Lattenzaun", "zaun"],
  Flechtzaun: ["zaun_flecht", "Flechtzaun", "zaun"], Koppelzaun: ["zaun_koppel", "Koppelzaun", "zaun"],
  BrueckeHolz: ["bruecke_holz", "Holzbrücke", "holz"], BrueckeMoor: ["bruecke_moor", "Moorbrücke", "holz"], BrueckeQuader: ["bruecke_quader", "Quaderbrücke", "steinbruecke"],
  BrueckeBruchstein: ["bruecke_bruchstein", "Bruchsteinbrücke", "steinbruecke"], Steg: ["steg", "Steg", "steg"], Wasser: ["wasser", "", "wasser"],
};
const m = (s) => s.replace(/(\d+)m/, "$1 m");
const TEIL = (t) => {
  const z = t.match(/(\d+)m/); const r = [
    [/^Mauer_/, "Stück " + (z && z[1]) + " m"], [/^Feld_/, "Feld " + (z && z[1]) + " m"], [/^Tor_/, "Tor " + (z && z[1]) + " m"], [/^Pforte_/, "Pforte " + (z && z[1]) + " m"],
    [/^Ecke$/, "Ecke"], [/^Turm$/, "Turm"], [/^Pfosten$/, "Pfosten"], [/^Kopf$/, "Brückenkopf"], [/^Joch$/, "Joch"], [/^Pfeiler$/, "Pfeiler"],
    [/^Mitte_\d+m_morsch$/, "Mittelstück " + (z && z[1]) + " m, morsch"], [/^Mitte_\d+m_loch$/, "Mittelstück " + (z && z[1]) + " m, Loch"], [/^Mitte_/, "Mittelstück " + (z && z[1]) + " m"],
    [/^Gelaender_\d+m_gebrochen$/, "Geländer " + (z && z[1]) + " m, gebrochen"], [/^Gelaender_Ende$/, "Geländer-Ende"], [/^Gelaender_/, "Geländer " + (z && z[1]) + " m"],
    [/^Bogen_/, "Bogen " + (z && z[1]) + " m"], [/^Bruestung_Ende$/, "Brüstung-Ende"], [/^Bruestung_/, "Brüstung " + (z && z[1]) + " m"],
    [/^Ende$/, "Stegkopf"], [/^Leiter$/, "Leiter"], [/^Poller$/, "Poller"],
    [/^Wehr_/, "Wehr " + (z && z[1]) + " m"], [/^Trittstein_(\d)$/, "Trittstein " + t.slice(-1)], [/^Faehre_Floss$/, "Fähre (Floß)"], [/^Faehrseil_/, "Fährseil " + (z && z[1]) + " m"], [/^Seilpfosten$/, "Seilpfosten"],
  ].find(([re]) => re.test(t)); return r ? r[1] : m(t.replace(/_/g, " ")); };
const r2 = (v) => Math.round(v * 100) / 100;

const bib = JSON.parse(readFileSync(join(RT, "welt/bibliothek/objekte.json"), "utf8"));
const neu = [];
for (const ordner of ["mauern", "bruecken"]) {
  const ziel = join(REPO, "img/objekte3d", ordner); mkdirSync(ziel, { recursive: true });
  for (const datei of readdirSync(join(QUELLE, ordner)).filter((f) => f.endsWith(".glb") && !f.startsWith("Beispiel_")).sort()) {
    const stamm = datei.replace(/\.glb$/, ""), teile = stamm.split("_"), [praefix, artName, familie] = ART[teile[0]] || [];
    if (!praefix) { console.error("unbekannte Art:", datei); process.exit(1); }
    let breite = null, rest = teile.slice(1);
    if (/^B\d$/.test(rest[0])) { breite = +rest[0].slice(1); rest = rest.slice(1); }
    const teil = rest.join("_");
    const restId = ordner === "mauern" ? teil.replace(/^(Mauer|Feld)_/, "") : teil;
    const id = [praefix, breite ? "b" + breite : null, restId].filter(Boolean).join("_").toLowerCase();
    const doc = await io.read(join(QUELLE, ordner, datei));
    for (const n of doc.getRoot().listNodes()) if (/colonly/.test(n.getName())) { const me = n.getMesh(); n.dispose(); if (me && !me.listParents().some((p) => p.propertyType === "Node")) me.dispose(); }
    const sz = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0], b = getBounds(sz);
    await doc.transform(prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
    const url = `img/objekte3d/${ordner}/${id}.glb`; writeFileSync(join(REPO, url), await io.writeBinary(doc));
    const kb = statSync(join(REPO, url)).size / 1024; if (kb > 200) { console.error(`${url}: ${kb.toFixed(0)} KB > 200`); process.exit(1); }
    /* Spielkoordinaten: x = glTF x, y (Süden) = glTF z */
    const x0 = r2(b.min[0]), x1 = r2(b.max[0]), y0 = r2(b.min[2]), y1 = r2(b.max[2]);
    const lm = teil.match(/(\d+)m/), L = lm ? +lm[1] : null;
    const name = (artName ? artName + (breite ? ` B${breite}` : "") + " – " : "") + TEIL(teil);
    let kollision = null, lauf, tiefe = "fuss";
    const kastenRings = (min = 0.4) => { const w = Math.max(x1 - x0, min), h = Math.max(y1 - y0, min); return { art: "rechteck", x: r2((x0 + x1) / 2 - w / 2), y: r2((y0 + y1) / 2 - h / 2), b: r2(w), h: r2(h) }; };
    if (ordner === "mauern") {
      if (/^(Mauer|Feld)_\d+m$/.test(teil)) { const d = familie === "stein" ? 1.2 : Math.max(0.8, y1 - y0); kollision = { art: "rechteck", x: -L / 2, y: r2(-d / 2), b: L, h: r2(d) }; }
      else if (/^(Ecke|Turm)$/.test(teil)) kollision = kastenRings();
      else if (teil === "Pfosten") kollision = { art: "kreis", r: 0.3 };
    } else {
      const B = breite || 0, deck = /^(Kopf|Mitte_\d+m(_morsch)?|Bogen_\d+m|Pfeiler)$/.test(teil) || (familie === "steg" && /^(Kopf|Mitte_\d+m|Ende)$/.test(teil));
      if (deck && B) { lauf = [L ? -L / 2 : x0, -B / 2, L ? L / 2 : x1, B / 2, 0]; tiefe = "boden"; }
      else if (/^(Trittstein_\d|Faehre_Floss)$/.test(teil)) { lauf = [x0, y0, x1, y1, 0]; tiefe = "boden"; }
      else if (teil === "Seilpfosten") kollision = { art: "kreis", r: 0.3 };
    }
    const bild = ordner === "mauern" ? { bild: "img/welt/gebaeude/dorf_palisade_01.webp", groesse: [96, 112], anker: [0.5, 0.9107] } : { bild: "img/welt/gebaeude/dorf_bruecke_01.webp", groesse: [367, 217], anker: [0.4414, 0.9263] };
    neu.push({ id, name, kategorie: ordner === "mauern" ? "bauteil" : "wasserbau", gruppe: ordner === "mauern" ? "Mauern & Zäune" : "Brücken & Wasser", ...bild, massstab: 1, kollision, tiefe, interaktion: null,
      ...(lauf ? { lauf } : {}), raster: { laenge: L || r2(x1 - x0), grenzen: [x0, y0, x1, y1] },
      herkunft: `${ordner === "mauern" ? "Mauer- und Zaunbaukasten" : "Brücken- und Wasserbaukasten"} (eigenes Werk des Entwicklers, riftmere_bau: ${datei}); Bild vorläufig`,
      modell3d: { url, wind: 0, fest: true, ursprung: 0 } });
    console.log(id.padEnd(40), kb.toFixed(0).padStart(4), "KB", name);
  }
}
const ids = new Set(neu.map((o) => o.id)); if (ids.size !== neu.length) { console.error("doppelte id"); process.exit(1); }
const alt = bib.objekte.filter((o) => ids.has(o.id) && !String(o.herkunft || "").includes("riftmere_bau")); if (alt.length) { console.error("id schon vergeben:", alt.map((o) => o.id)); process.exit(1); }
bib.objekte = bib.objekte.filter((o) => !ids.has(o.id)).concat(neu);
writeFileSync(join(RT, "welt/bibliothek/objekte.json"), JSON.stringify(bib, null, 1) + "\n");
console.log(`${neu.length} Teile → objekte.json`);
