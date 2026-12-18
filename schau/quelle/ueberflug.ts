/* Gemeinsamer Baustein für Überflug-Szenen (Video „Was ist Riftmere?“): Orte nacheinander, je mit geführter Kamera, eigener Stimmung und Wetter (Schnee, Nebel).
   Zwischen den Orten ein weicher Schnitt über eine Weißblende. Namensschild nur mit ?ui=1. Nutzt den Spielcode nur. */
import * as THREE from "three";
import { seite, Buehne } from "./kern";
import { stimmung, kamerafahrt, ohneEinblendungen, blende, vorladen, type KPunkt, type Stimmung } from "./film";

export interface Ort { name: string; x: number; z: number; von: number; bis: number; stim: Stimmung; wetter?: "schnee" | "nebel"; fahrt: KPunkt[]; /** Blick für den Motor */ blick?: { x: number; z: number } }
const FLOCKE = (() => { const c = document.createElement("canvas"); c.width = c.height = 16; const x = c.getContext("2d")!, g = x.createRadialGradient(8, 8, 0, 8, 8, 8); g.addColorStop(0, "#fff"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 16, 16); return new THREE.CanvasTexture(c); })();

export function ueberflug(opt: { dauer: number; orte: Ort[]; titel: string }): Buehne {
  ohneEinblendungen();
  let bereit = false, aktuell = -1, kameras: ((t: number) => { pos: THREE.Vector3; ziel: THREE.Vector3; fov: number })[] = [], weiss: HTMLDivElement, schild: HTMLDivElement, schnee: THREE.Points, sp: Float32Array, nebelStaerke = 0;
  const N = 1400, BX = 40, BY = 18, ui = new URLSearchParams(location.search).get("ui") === "1", O = opt.orte;
  const b = seite({ x: O[0].x, z: O[0].z, gieren: 0.5, neigen: 0.5, abstand: 14, dauer: opt.dauer,
    async aufbauen(b) { const m = b.motor; weiss = blende("#f4f1ea");
      schild = document.createElement("div"); schild.style.cssText = "position:absolute;left:0;right:0;bottom:9%;text-align:center;font:600 clamp(18px,4.2vmin,44px) Georgia,serif;color:#f6ead2;text-shadow:0 2px 10px #000;letter-spacing:.12em;opacity:0;transition:opacity .6s;pointer-events:none;z-index:4;display:" + (ui ? "block" : "none"); document.getElementById("buehne")!.appendChild(schild);
      sp = new Float32Array(N * 3); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(sp, 3));
      schnee = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, map: FLOCKE, size: 0.16, transparent: true, opacity: 0.85, depthWrite: false, fog: false })); schnee.frustumCulled = false; schnee.visible = false; m.szene.add(schnee);
      for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - 0.5) * BX; sp[i * 3 + 1] = Math.random() * BY; sp[i * 3 + 2] = (Math.random() - 0.5) * BX; }
      m.nachNebel = (_dt, fog) => { if (!fog || nebelStaerke <= 0) return; fog.color.lerp(new THREE.Color(0xc9d0cf), 0.8 * nebelStaerke); fog.near = THREE.MathUtils.lerp(fog.near, 2, nebelStaerke); fog.far = THREE.MathUtils.lerp(fog.far, 38, nebelStaerke); };
      for (const o of O) await vorladen(b, o.x, o.z);
      kameras = O.map((o) => kamerafahrt(b, [o.fahrt.map((p) => ({ ...p, pos: [o.x + p.pos[0], p.pos[1], o.z + p.pos[2]] as [number, number, number], ziel: [o.x + p.ziel[0], p.ziel[1], o.z + p.ziel[2]] as [number, number, number] }))]));
      b.film = (t) => { const i = ortBei(t); return kameras[i](Math.max(O[i].von, Math.min(O[i].bis, t))); }; bereit = true; this.zuruecksetzen(b); },
    zuruecksetzen(b) { aktuell = -1; b.blick = { x: O[0].x, z: O[0].z }; stimmung(b, O[0].stim); },
    schritt(b, dt, t) { if (!bereit) return; const i = ortBei(t), o = O[i], m = b.motor;
      if (i !== aktuell) { aktuell = i; b.marke("ort_" + o.name); stimmung(b, o.stim); b.blick = o.blick || { x: o.x, z: o.z }; m.springen(o.x, o.z); nebelStaerke = o.wetter === "nebel" ? 1 : 0; schnee.visible = o.wetter === "schnee"; schild.textContent = o.name; }
      const ein = Math.min(1, (t - o.von) / 0.7), aus = Math.min(1, (o.bis - t) / 0.7); weiss.style.opacity = String(Math.max(0, 1 - Math.min(ein, aus) * 1.0) * (i === 0 && t < o.von + 0.7 ? 0.0 : 1) * 0.85);
      schild.style.opacity = ui && t - o.von > 0.8 && o.bis - t > 0.5 ? "1" : "0";
      if (schnee.visible) { const k = b.film?.(t); if (k) { schnee.position.set(k.pos.x, k.pos.y - 3, k.pos.z); for (let n = 0; n < N; n++) { let y = sp[n * 3 + 1] - 1.6 * dt, x = sp[n * 3] + 2.2 * dt; if (y < 0) y += BY; if (x > BX / 2) x -= BX; sp[n * 3] = x; sp[n * 3 + 1] = y; } (schnee.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; } } } });
  function ortBei(t: number): number { let r = 0; for (let i = 0; i < O.length; i++) if (t >= O[i].von) r = i; return r; }
  return b; }
