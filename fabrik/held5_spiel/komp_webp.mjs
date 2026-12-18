// Meshopt + WebP für NPC-GLBs: node komp_webp.mjs <ein.glb> <aus.glb>
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt, textureCompress, dedup, prune } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
let sharp = null; try { sharp = (await import('sharp')).default; } catch (e) {}
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(process.argv[2]);
const schritte = [dedup(), prune()];
if (sharp) schritte.push(textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82 }));
schritte.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await doc.transform(...schritte); await io.write(process.argv[3], doc); console.log(sharp ? 'webp' : 'ohne-webp');
