/*
 * Mythara Fabrik – die Ladenteile der Lichtergrotte (Handschuhe und Schuhe für Stärke, Magie, Waldläufer = Fernkampf) aus den gelieferten
 * ArmorSet-GLBs ins Spielformat bringen: je Teil <name>.glb (volle Fassung, Texturen höchstens 1024 px) und <name>.mobil.glb
 * (vereinfacht, Texturen höchstens 512 px), beides WebP + Quantisierung + Meshopt wie alle anderen Teile in img/figuren-echt3d/held{mann,frau}.teile.
 *
 *   node fabrik/lichtergrotte/ladenteile.mjs <ordner-mit-entpackten-zips> <ziel-repo-wurzel> [--zaehlen]
 *   (Abhängigkeiten: @gltf-transform/core, extensions, functions, meshoptimizer, sharp – npm i in einem Hilfsordner, NODE_PATH setzen)
 *
 * Die Namen und Plätze stehen schon in img/figuren-echt3d/held4{mann,frau}.json (ruestung.haende.*, ruestung.fuesse.*); fehlten nur die Dateien.
 * Mann = ArmorSet_<Name>.glb, Frau = ArmorSet_<Name>_PlainFemale.glb. Skelett und Skin bleiben unverändert (gleiches Humanoid-Skelett wie die übrigen Teile).
 * Budget mobil: Handschuhe 500, Schuhe 600 Dreiecke (zwei Stück je Teil, am Handy aus Spielabstand winzig). Platz „haende“ / „fuesse“.
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { simplify, weld, quantize, meshopt, textureCompress, prune, dedup } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const [quelle, wurzel] = process.argv.slice(2), nurZaehlen = process.argv.includes("--zaehlen");
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

// [Ordner (relativ zu quelle), Dateiname-Stamm, id, platz, Dreiecke mobil]
const TEILE = [
  ["Einzelteile_Handschuhe_Helme_Huete/StaerkeHand", "StaerkeHand", "ruestung.haende.staerke", "haende", 500],
  ["MagieHand_Mann_Frau", "MagieHand", "ruestung.haende.magie", "haende", 500],
  ["Einzelteile_Handschuhe_Helme_Huete/Waldlaeufer", "Waldlaeufer", "ruestung.haende.waldlaeufer", "haende", 500],
  ["Einzelteile_Schuhe/Staerke", "Staerke", "ruestung.fuesse.staerke", "fuesse", 600],
  ["Einzelteile_Schuhe/Magie", "Magie", "ruestung.fuesse.magie", "fuesse", 600],
  ["Einzelteile_Schuhe/Fernkampf", "Fernkampf", "ruestung.fuesse.fernkampf", "fuesse", 600],
  // nicht für den Laden (Abwehr: Wiedergänger-Drop, Leichtigkeit: Kielmund-Quest), aber im Teile-Verzeichnis schon eingetragen und mitgeliefert
  ["Einzelteile_Schuhe/Abwehr", "Abwehr", "ruestung.fuesse.abwehr", "fuesse", 600],
  ["Einzelteile_Schuhe/Leichtigkeit", "Leichtigkeit", "ruestung.fuesse.leichtigkeit", "fuesse", 600],
];
const dreiecke = (d) => d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + (p.getIndices() ? p.getIndices().getCount() / 3 : 0), 0), 0);

async function bauen(pfad, id, platz, ziel, mobilZiel, budget) {
  for (const mobil of [false, true]) {
    const d = await io.read(pfad), vor = dreiecke(d);
    for (const m of d.getRoot().listMeshes()) m.setName(id);
    for (const n of d.getRoot().listNodes()) if (n.getMesh()) { n.setName(id); n.setExtras({ verdeckt: [platz], haar: true, bart: true }); }
    await d.transform(weld({ tolerance: 1e-5 }));
    if (mobil) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, budget / vor), error: 0.1, lockBorder: false }));
    await d.transform(prune(), dedup(),
      textureCompress({ encoder: sharp, targetFormat: "webp", resize: mobil ? [512, 512] : [1024, 1024], quality: mobil ? 80 : 85 }),
      quantize(), meshopt({ encoder: MeshoptEncoder, level: "high" }));
    const nach = dreiecke(d);
    if (!nurZaehlen) await io.write(mobil ? mobilZiel : ziel, d);
    console.log(`${id}${mobil ? " (mobil)" : ""}\t${vor} -> ${nach} Dreiecke`);
  }
}
for (const [ordner, stamm, id, platz, budget] of TEILE)
  for (const [geschlecht, suffix, teile] of [["mann", "", "held4mann.teile"], ["frau", "_PlainFemale", "held4frau.teile"]]) {
    const dir = join(wurzel, "img/figuren-echt3d", teile); if (!nurZaehlen) mkdirSync(dir, { recursive: true });
    await bauen(join(quelle, ordner, `ArmorSet_${stamm}${suffix}.glb`), id, platz, join(dir, id + ".glb"), join(dir, id + ".mobil.glb"), budget);
  }
