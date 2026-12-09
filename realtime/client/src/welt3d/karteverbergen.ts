/* Was beim Zeichnen der Minikarte (motor.ts karteZeichnen) ausgeblendet wird: die Figurenbilder (ShaderMaterial, renderOrder ≥ 10)
   und alles, was userData.ohneKarte trägt (Pets, eigene und fremde – Wunsch 08.12.). Gibt die ausgeblendeten Teile zurück, danach wieder einblenden. */
import * as THREE from "three";
export function karteVerbergen(szene: THREE.Object3D): THREE.Object3D[] {
  const weg: THREE.Object3D[] = [];
  szene.traverse((o) => { if (!o.visible) return;
    if (o.userData.ohneKarte || ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material instanceof THREE.ShaderMaterial && o.parent && o.parent.type === "Group" && o.renderOrder >= 10)) { weg.push(o); o.visible = false; } });
  return weg; }
