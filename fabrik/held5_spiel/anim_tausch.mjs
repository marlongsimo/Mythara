// Bewegungen aus QUELLE (gleiches Skelett, Knoten nach Namen) in ZIEL übernehmen; alte Bewegungen des Ziels fallen weg.
// node anim_tausch.mjs <ziel.glb> <quelle.glb> <aus.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const [zielP, quelleP, ausP] = process.argv.slice(2);
const ziel = await io.read(zielP), quelle = await io.read(quelleP);
const zr = ziel.getRoot(), buf = zr.listBuffers()[0];
const knoten = Object.fromEntries(zr.listNodes().map(n => [n.getName(), n]));
for (const a of zr.listAnimations()) { for (const s of a.listSamplers()) { s.getInput()?.dispose(); s.getOutput()?.dispose(); } a.dispose(); }
let n = 0, fehlt = new Set();
const kopie = (acc) => ziel.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setNormalized(acc.getNormalized()).setBuffer(buf);
for (const qa of quelle.getRoot().listAnimations()) {
  const za = ziel.createAnimation(qa.getName()); const cache = new Map();
  for (const ch of qa.listChannels()) {
    const zn = knoten[ch.getTargetNode().getName()];
    if (!zn) { fehlt.add(ch.getTargetNode().getName()); continue; }
    const qs = ch.getSampler(); let zs = cache.get(qs);
    if (!zs) { zs = ziel.createAnimationSampler().setInterpolation(qs.getInterpolation()).setInput(kopie(qs.getInput())).setOutput(kopie(qs.getOutput())); za.addSampler(zs); cache.set(qs, zs); }
    za.addChannel(ziel.createAnimationChannel().setTargetNode(zn).setTargetPath(ch.getTargetPath()).setSampler(zs));
  }
  n++;
}
await io.write(ausP, ziel);
console.log('ANIMATIONEN', n, 'ohne Ziel:', [...fehlt].join(','));
