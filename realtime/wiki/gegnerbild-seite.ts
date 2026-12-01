/* Riftmere-Wiki – Gegnerbild rendern (Teil von gegnerbilder.mjs): lädt ein Spielmodell (.glb, Meshopt) und malt es im Halbprofil vor durchsichtigem Grund. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
const W = 512, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, W); r.setClearColor(0x000000, 0); r.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(r.domElement);
const lader = new GLTFLoader(); lader.setMeshoptDecoder(MeshoptDecoder);
(window as unknown as { malen: (url: string) => Promise<string> }).malen = async (url: string) => {
  const g = await lader.loadAsync(url), s = new THREE.Scene(), m = g.scene; s.add(m);
  if (g.animations && g.animations.length) { const mx = new THREE.AnimationMixer(m), a = g.animations.find((x) => /stand|idle|ruhe|warte/i.test(x.name)) || g.animations[0]; mx.clipAction(a).play(); mx.update(0.3); }
  m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), gr = b.getSize(new THREE.Vector3()), mi = b.getCenter(new THREE.Vector3());
  s.add(new THREE.HemisphereLight(0xfff4e0, 0x30261c, 1.6)); const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(3, 5, 4); s.add(l); const l2 = new THREE.DirectionalLight(0x9fb8ff, 0.8); l2.position.set(-4, 2, -3); s.add(l2);
  const h = Math.max(gr.y, gr.x * 0.9, gr.z * 0.9), k = new THREE.PerspectiveCamera(28, 1, 0.01, 1000), d = (h / 2) / Math.tan((28 / 2) * Math.PI / 180) * 1.08;
  const rich = new THREE.Vector3(0.55, 0.18, 1).normalize(); k.position.copy(mi).addScaledVector(rich, d); k.lookAt(mi);
  r.render(s, k); return r.domElement.toDataURL("image/png"); };
