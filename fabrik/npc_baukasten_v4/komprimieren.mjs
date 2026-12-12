// Meshopt-Kompression für Spiel-GLBs: node komprimieren.mjs <ein.glb> <aus.glb>   (wie die übrigen Modelle unter img/; Animationen und Bilder bleiben)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(process.argv[2]); await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(process.argv[3], doc);
