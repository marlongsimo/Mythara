/*
 * Riftmere – Schattenfleck unter Figuren am Handy (Leitstelle 02.12., Handy-Einstellungen): Echte Schatten sind am Handy aus (motor.ts shadowMap.enabled = !HANDY).
 * Damit Held, Mitspieler, Gegner und NPCs nicht schweben, liegt unter jeder 3D-Figur ein weicher dunkler Fleck – ein Kreis, kein Schattenbild (kostet fast nichts).
 */
import * as THREE from "three";

/** Gibt es am Handy keine echten Schatten (wie motor.ts)? Dann bekommen Figuren einen Fleck. */
export const FLECK_STATT_SCHATTEN = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
const GEO = new THREE.CircleGeometry(0.42, 20); GEO.userData.geteilt = true;
let MAT: THREE.MeshBasicMaterial | null = null;
function weich(): THREE.MeshBasicMaterial { if (MAT) return MAT; /* Mitte dunkel, Rand weich auslaufend */
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, v = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  v.addColorStop(0, "rgba(0,0,0,0.42)"); v.addColorStop(0.6, "rgba(0,0,0,0.26)"); v.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); MAT = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); return MAT; }
/** Fleck als Kind einer Figurengruppe (bewegt sich mit); groesse: Maßstab der Figur (1 = Mensch). Am Rechner (echte Schatten): null. */
export function schattenFleck(gruppe: THREE.Object3D, groesse = 1): THREE.Mesh | null {
  if (!FLECK_STATT_SCHATTEN) return null; const m = new THREE.Mesh(GEO, weich()); m.name = "schattenfleck"; m.rotation.x = -Math.PI / 2; m.position.y = 0.04;
  m.scale.setScalar(Math.max(0.5, groesse)); m.renderOrder = -1; gruppe.add(m); return m; }
