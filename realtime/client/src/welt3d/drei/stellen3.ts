/*
 * Stellen der three-Darstellung (DreiDarsteller): Bäume, Erzadern, Kräuter, Fangstellen, Wurmäcker, Seelenlichter, Pflanzen – der three-Teil von sammeln3d.ts.
 *   · Modelle der Figuren-Fabrik (voll / leer bzw. Stumpf), Wind und pulsierende blaue Adern im Shader (wie echt3d/darsteller.ts), Krone wird durchsichtig, wenn der Held darunter steht.
 *   · Aktiver Moment (Kernschlag / Riss): die Adern glühen hell. Leer (gefällt / erschöpft) ist ein Zustand der Stelle, den die Spiellogik setzt (stelleZustand).
 *   · Wellenkreise (Fangstelle) und Erdhäufchen (Wurmacker) baut die Darstellung selbst.
 * Die Spiellogik (Nachrichten, Menü, Standplatz, Texte) steht in welt3d/sammeln3d.ts und kennt kein three mehr (Darsteller-Auftrag 11.12.).
 */
import * as THREE from "three";
import { gltfLader } from "../gltf";
import type { Welt3D } from "../motor";
import type { StelleOptionen } from "../darsteller";

interface Bild { id: string; modell: string; x: number; y: number; o: StelleOptionen; gruppe: THREE.Group; voll: THREE.Object3D | null; leer: THREE.Object3D | null; laedt: boolean; mats?: THREE.Material[]; deck?: number; ringe?: THREE.Mesh[];
  zLeer: boolean; zMoment: boolean; zAktiv: boolean;
  u: { uZeit: { value: number }; uPhase: { value: number }; uKern: { value: number }; uHoehe: { value: number }; uWind: { value: number }; /** Krone durchsichtig: Deckkraft oberhalb des Stamms (1 = fest) */ uDurch: { value: number } } }

const vorlagen = new Map<string, Promise<{ szene: THREE.Object3D; hoehe: number; laenge: number }>>();
function vorlage(url: string) { let p = vorlagen.get(url); if (!p) { p = gltfLader().loadAsync("../" + url).then((g) => { const box = new THREE.Box3().setFromObject(g.scene), s = box.getSize(new THREE.Vector3());
  return { szene: g.scene, hoehe: Math.max(0.01, s.y), laenge: Math.max(0.01, s.x, s.y, s.z) }; }); vorlagen.set(url, p); } return p; }
const zufall = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 10000) / 10000; };
/** Wind und pulsierende Adern im Shader (wie echt3d/darsteller.ts → BaumBild); uKern: aktiver Moment – die Adern glühen hell */
function shaderAn(o: THREE.Object3D, u: Bild["u"], mats?: THREE.Material[]) {
  o.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; const mat = (m.material as THREE.MeshStandardMaterial).clone(); m.material = mat; mats?.push(mat);
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox!, kroneH = { value: Math.max(1e-3, bb.max.y) }; /* Höhe im Modell selbst (das Modell wird skaliert) */
    mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u, { uModellH: kroneH });
      sh.vertexShader = "uniform float uZeit, uPhase, uWind, uHoehe, uModellH;\nvarying float vHb;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vHb = clamp(transformed.y / uModellH, 0.0, 1.0);
        { float hb = clamp(transformed.y / uHoehe, 0.0, 1.0), b = hb * hb * uWind; transformed.x += sin(uZeit * 1.6 + uPhase + transformed.y * 0.35) * b; transformed.z += cos(uZeit * 1.1 + uPhase * 1.3) * b * 0.6; }`);
      sh.fragmentShader = "uniform float uZeit, uPhase, uKern, uDurch;\nvarying float vHb;\nvec3 holzHsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x); }\n"
        + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        diffuseColor.a *= mix(1.0, uDurch, smoothstep(0.16, 0.24, vHb)); /* nur die Krone wird durchsichtig, der Stamm bleibt fest (26.11.2026) */`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { vec3 hsv = holzHsv(diffuseColor.rgb); float b = clamp((hsv.y - 0.45) / 0.2, 0., 1.) * clamp((hsv.z - 0.3) / 0.25, 0., 1.) * clamp(1. - abs(hsv.x * 360. - 210.) / 34., 0., 1.);
          totalEmissiveRadiance += diffuseColor.rgb * b * ((0.35 + 1.1 * (0.5 + 0.5 * sin(uZeit * 2.2 + uPhase))) + uKern * 3.5); }`); };
    mat.customProgramCacheKey = () => "sammelziel"; }); }

export class Stellen3 {
  private alle = new Map<string, Bild>(); private zeit = 0;
  constructor(private motor: Welt3D) {}

  stelle(id: string, modell: string, x: number, y: number, o: StelleOptionen = {}): void {
    if (this.alle.has(id)) this.stelleWeg(id);
    const g = new THREE.Group(); g.visible = false; this.motor.szene.add(g);
    this.alle.set(id, { id, modell, x, y, o, gruppe: g, voll: null, leer: null, laedt: false, zLeer: Boolean(o.leer), zMoment: false, zAktiv: false,
      u: { uZeit: { value: 0 }, uPhase: { value: zufall(id) * 6.28 }, uKern: { value: 0 }, uHoehe: { value: 6 }, uWind: { value: o.massArt === "hoehe" ? 0.1 : 0 }, uDurch: { value: 1 } } });
  }
  stelleZustand(id: string, z: { leer?: boolean; moment?: boolean; aktiv?: boolean }): void {
    const a = this.alle.get(id); if (!a) return; if (z.leer !== undefined) a.zLeer = z.leer; if (z.moment !== undefined) a.zMoment = z.moment; if (z.aktiv !== undefined) a.zAktiv = z.aktiv; this.sichtbarkeit(a); }
  stelleWeg(id: string): void { const a = this.alle.get(id); if (!a) return; this.motor.szene.remove(a.gruppe); a.gruppe.traverse((m) => { const me = m as THREE.Mesh; if (me.isMesh && a.ringe && a.ringe.includes(me)) { me.geometry.dispose(); (me.material as THREE.Material).dispose(); } }); this.alle.delete(id); }
  geladen(id: string): boolean { const a = this.alle.get(id); return Boolean(a && a.voll); }
  private sichtbarkeit(a: Bild): void { if (a.voll) a.voll.visible = !a.zLeer; if (a.leer) a.leer.visible = a.zLeer; }

  /** Selbst gebautes Bild: Wellenkreise (Fangstelle) oder Erdhäufchen (Wurmacker) – das Leere ist nichts */
  private bauen(a: Bild): void { const g = new THREE.Group(), leer = new THREE.Group();
    if (a.o.form === "wellen") { a.ringe = [];
      for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
        m.rotation.x = -Math.PI / 2; m.position.y = 0.04 + i * 0.002; m.renderOrder = 3; g.add(m); a.ringe.push(m); }
      const glanz = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.35, depthWrite: false })); glanz.rotation.x = -Math.PI / 2; glanz.position.y = 0.03; g.add(glanz); }
    else { const erde = new THREE.MeshStandardMaterial({ color: 0x5a3d24, roughness: 1 });
      for (let i = 0; i < 5; i++) { const r = 0.16 + zufall(a.id + i) * 0.12, m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6), erde); m.scale.y = 0.45; m.position.set((zufall(a.id + "x" + i) - 0.5) * 0.6, 0.02, (zufall(a.id + "y" + i) - 0.5) * 0.6); m.castShadow = true; g.add(m); }
      const wurm = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: 0xc98585 })); wurm.position.set(0.1, 0.1, 0.05); wurm.rotation.x = -1.1; g.add(wurm); }
    a.gruppe.add(g, leer); a.voll = g; a.leer = leer; this.sichtbarkeit(a); }
  private async laden(a: Bild) { a.laedt = true; const o = a.o; if (o.form) { this.bauen(a); return; }
    try { const [v, s] = await Promise.all([vorlage(o.url!), o.leerUrl ? vorlage(o.leerUrl) : Promise.resolve(null)]), f = o.nativ ? (o.mass ?? 1) : (o.mass || 1) / (o.massArt === "hoehe" ? v.hoehe : v.laenge), dreh = o.dreh ?? zufall(a.id + "d") * Math.PI * 2;
      const voll = v.szene.clone(true), leer = s ? s.szene.clone(true) : new THREE.Group() /* ohne Leer-Modell (Seelenlicht): verloschen = nichts */;
      for (const m of [voll, leer]) { m.scale.setScalar(f * (o.nativ ? 1 : 0.92 + 0.16 * zufall(a.id + "s"))); m.rotation.y = dreh; if (o.schweben) m.position.y = o.schweben; a.gruppe.add(m); }
      a.u.uHoehe.value = v.hoehe; a.mats = []; shaderAn(voll, a.u, o.durchsicht ? a.mats : undefined); shaderAn(leer, a.u); if (o.farbe !== undefined) for (const m of [voll, leer]) m.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh) (me.material as THREE.MeshStandardMaterial).color.multiply(new THREE.Color(o.farbe)); }); a.voll = voll; a.leer = leer; this.sichtbarkeit(a);
    } catch (e) { console.warn("Stelle: Modell fehlt", a.modell, e); } }
  /** Wasserspiegel wie motor.ts gelaende: knapp über dem höchsten Punkt ringsum (die Wellenkreise liegen auf dem Wasser, nicht auf dem Grund) */
  private spiegel(x: number, y: number): number { const M = this.motor; let m = -9; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m = Math.max(m, M.hoehe(x + dx * 0.5, y + dy * 0.5)); return m + 0.08; }

  /** je Bild (nach der Logik): Stellen in der Nähe laden und zeichnen, Wind, Adern, Wellen, durchsichtige Krone */
  schritt(dt: number): void { this.zeit += dt; const M = this.motor, o = { x: M.held.x, y: M.held.z }, jetzt = performance.now();
    for (const a of this.alle.values()) { const nah = Math.hypot(a.x - o.x, a.y - o.y) < 55; a.gruppe.visible = nah; if (!nah) continue;
      if (!a.laedt) void this.laden(a); a.gruppe.position.set(a.x, a.ringe ? this.spiegel(a.x, a.y) : a.o.wasser ? M.wasserHoehe(a.x, a.y) : M.hoehe(a.x, a.y), a.y); a.u.uZeit.value = this.zeit;
      a.u.uKern.value = a.zMoment ? 0.6 + 0.4 * Math.sin(jetzt / 70) : 0;
      if (a.ringe) { const mom = a.u.uKern.value > 0, tempo = mom ? 1.6 : 0.55; a.ringe.forEach((m, i) => { const ph = (this.zeit * tempo + i / 3 + a.u.uPhase.value) % 1; m.scale.setScalar(0.35 + ph * 1.5);
        const mat = m.material as THREE.MeshBasicMaterial; mat.opacity = (mom ? 0.95 : 0.6) * (1 - ph); mat.color.setHex(mom ? 0xfff2b0 : 0xeaf6ff); }); }
      /* Held unter der Krone: der Baum wird zu 80 % durchsichtig, damit man sich und das Beil sieht */
      if (a.mats && a.mats.length) { const ziel = Math.hypot(a.x - o.x, a.y - o.y) < 3.4 ? 0.2 : 1; a.deck = (a.deck ?? 1) + (ziel - (a.deck ?? 1)) * Math.min(1, dt * 6);
        const durch = a.deck < 0.99; a.u.uDurch.value = durch ? a.deck : 1; for (const m of a.mats) { if (m.transparent !== durch) { m.transparent = durch; m.needsUpdate = true; } } } } }

  /** #213: wie tief die Klinge in die Rinde reicht: Stammoberfläche in Richtung (px, py) vom Stamm bei (zx, zy) (Strahl in Hüfthöhe von außen), in Feldern ab der Stammachse; null: Stelle nicht geladen */
  stelleVersatz(id: string, px: number, py: number): number | null { const a = this.alle.get(id); if (!a || !a.voll) return null;
    const dx = px - a.x, dy = py - a.y, d = Math.hypot(dx, dy); if (d < 0.3) return null;
    const ux = dx / d, uy = dy / d, y = this.motor.hoehe(a.x, a.y) + 1.0, R = new THREE.Raycaster(new THREE.Vector3(a.x + ux * 4, y, a.y + uy * 4), new THREE.Vector3(-ux, 0, -uy), 0, 4);
    a.gruppe.updateMatrixWorld(true); const t = R.intersectObject(a.voll, true)[0]; return t ? 4 - t.distance : 0.5; }

  /** Späne bzw. Steinsplitter beim Schlag */
  spaene(x: number, y: number, hoch: number, farbe: number): void { const M = this.motor, y0 = M.hoehe(x, y) + hoch, mat = new THREE.MeshBasicMaterial({ color: farbe }), teile: { m: THREE.Mesh; v: THREE.Vector3 }[] = [];
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.08), mat); m.position.set(x + (Math.random() - 0.5) * 0.3, y0 + Math.random() * 0.3, y + (Math.random() - 0.5) * 0.3); M.szene.add(m); teile.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3) }); }
    let t = 0; const los = () => { t += 0.03; for (const p of teile) { p.v.y -= 9.8 * 0.03; p.m.position.addScaledVector(p.v, 0.03); p.m.rotation.x += 0.4; } if (t < 0.6) setTimeout(los, 30); else { for (const p of teile) { M.szene.remove(p.m); p.m.geometry.dispose(); } mat.dispose(); } }; setTimeout(los, 260); }
}
