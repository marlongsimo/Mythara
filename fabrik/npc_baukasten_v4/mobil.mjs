// Handy-Fassung eines NPC (aus einer schlanken Blender-Fassung, MOBIL=1): Bild höchstens 512 px (WebP), nur Drehungen und die Hüftverschiebung in den Bewegungen (kein Maßstab, keine anderen Verschiebungen, keine Fingerknochen),
// Kurven vereinfachen, Meshopt. Knoten und Namen bleiben gleich (test/modelle-mobil.test.mjs).   node mobil.mjs <voll.glb> <mobil.glb> [bildkante=512] [toleranz=0.004]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt, resample, prune, dedup } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { execFileSync } from 'node:child_process'; import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [ein, aus, kante = '512', tol = '0.004'] = process.argv.slice(2); const doc = await io.read(ein), root = doc.getRoot();
for (const a of root.listAnimations()) for (const c of a.listChannels()) { const p = c.getTargetPath(), n = c.getTargetNode()?.getName(); if (p === 'scale' || (p === 'translation' && n !== 'Hips') || /(Index|Middle|Ring|Little|Thumb)\d/.test(n || '')) c.dispose(); }
await doc.transform(resample({ tolerance: Number(tol) }), dedup(), prune());
const t0 = mkdtempSync(join(tmpdir(), 'npcm-'));
for (const t of root.listTextures()) { const f = join(t0, 'in.webp'), g = join(t0, 'out.webp'); writeFileSync(f, t.getImage());
  execFileSync('python3', ['-I', '-c', `from PIL import Image; im=Image.open(r"${f}").convert("RGB"); im=im.resize((${kante},${kante}), Image.LANCZOS); im.save(r"${g}","WEBP",quality=72,method=6)`]); t.setImage(new Uint8Array(readFileSync(g))); t.setMimeType('image/webp'); }
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(aus, doc);
