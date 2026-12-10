// Mythara Fabrik – eine neue Bewegung aus fabrik/v4_bewegungen.py (nur=<name>) in die fertigen Spieldateien held4<g>[.mobil].glb einsetzen, ohne den ganzen v4-Lauf.
// Braucht @gltf-transform/core, @gltf-transform/extensions, meshoptimizer (npm i in einem Arbeitsordner).
// Bewegung(en) aus einer Quelldatei in eine Spieldatei einsetzen (Knoten nach Namen), Meshopt bleibt erhalten.
// node anim_einsetzen.mjs <ziel.glb> <quelle.glb> <name,...> <ausgabe.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [zielP, quelleP, namen, aus] = process.argv.slice(2);
const ziel = await io.read(zielP), quelle = await io.read(quelleP);
const zr = ziel.getRoot(), knoten = new Map(zr.listNodes().map((n) => [n.getName(), n]));
const buf = zr.listBuffers()[0];
for (const name of namen.split(',')) {
  for (const alt of zr.listAnimations().filter((a) => a.getName() === name)) alt.dispose();
  const qa = quelle.getRoot().listAnimations().find((a) => a.getName() === name); if (!qa) throw new Error('fehlt in Quelle: ' + name);
  const na = ziel.createAnimation(name); let n = 0, fehlt = new Set();
  const kopie = (acc) => ziel.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buf);
  for (const ch of qa.listChannels()) {
    const tn = ch.getTargetNode()?.getName(); const zk = knoten.get(tn); if (!zk) { fehlt.add(tn); continue; }
    const s = ch.getSampler(); const ns = ziel.createAnimationSampler().setInput(kopie(s.getInput())).setOutput(kopie(s.getOutput())).setInterpolation(s.getInterpolation());
    na.addSampler(ns).addChannel(ziel.createAnimationChannel().setTargetNode(zk).setTargetPath(ch.getTargetPath()).setSampler(ns)); n++;
  }
  console.log(name, n, 'Kanäle', fehlt.size ? 'ohne Ziel: ' + [...fehlt].join(',') : '');
}
await io.write(aus, ziel);
