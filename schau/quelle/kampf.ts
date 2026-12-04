/* Kampf-Anzeige für die Schau-Szenen: dieselben Bausteine wie im Spiel (kampf3d.ts) – Gegnerfigur (gegnerFigur3D), Geschosse (Geschosse3D),
   Hitsplats (.ez-splat, wie WeltKampf3D.splat), Lebensbalken (.ez-balken3d, schildAn). Die Kampfregeln rechnet sonst der Server; hier gibt die Szene vor, wer wann trifft. */
import * as THREE from "three";
import type { Buehne } from "./kern";
import { gegnerFigur3D } from "../../realtime/client/src/welt3d/held3d";
import { Geschosse3D, type GeschossArt } from "../../realtime/client/src/welt3d/geschosse3d";
import { schildAn } from "../../realtime/client/src/welt3d/mitspieler";
import { MONSTER } from "../../realtime/shared/config";

export const HOEHE = 2.0;
/** Größe eines Gegners wie kampf3d.ts neu(): HOEHE × hoehe / 96 */
export const gegnerHoehe = (typ: string) => HOEHE * (((MONSTER[typ] as { hoehe?: number } | undefined)?.hoehe) || 88) / 96;
/* Dolch-Bandit (bandit3d, Meshy-Modell): die Fingerpunkte hängen am Unterarm statt an der Hand (es gibt nur einen Handknochen). Dreht sich die Hand, werden die Finger
   zu langen „Fäden“ gezogen (Nahaufnahmen, Leitstelle 4.12.). Für die Schau-Szenen beim Laden umhängen: jeder Punkt jenseits des Handgelenks gehört ganz zur Hand.
   Das Spielmodell bleibt unverändert (der Fehler gehört ins Modell: Issue an Figuren). */
const HAENDE_UMHAENGEN = new Set(["bandit_dolch", "bandit_schlaeger"]);
function haendeUmhaengen(f: { schritt(ms: number, g: number): void } & Record<string, unknown>) { const alt = f.schritt.bind(f); let fertig = false;
  f.schritt = (ms: number, g: number) => { alt(ms, g); const w = f.wurzel as THREE.Object3D | undefined; if (fertig || !w) return; fertig = true;
    w.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const sk = m.skeleton, geo = m.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
      const bind = (i: number) => new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert());
      for (const seite of ["L", "R"]) { const h = sk.bones.findIndex((x) => x.name.replace(".", "") === "hand" + seite), u = sk.bones.findIndex((x) => x.name.replace(".", "") === "unterarm" + seite); if (h < 0 || u < 0) continue;
        const H = bind(h), U = bind(u), r = H.clone().sub(U), L = r.length(); r.normalize(); const v = new THREE.Vector3();
        for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k).applyMatrix4(m.bindMatrix); const d = v.clone().sub(H), vor = d.dot(r);
          const quer = d.clone().addScaledVector(r, -vor).length(); if (vor > 0.04 * L && vor < 0.75 * L && quer < 0.3 * L) {   /* nur um die Verlängerung des Unterarms (nicht der Rocksaum daneben) */ si.setXYZW(k, h, 0, 0, 0); sw.setXYZW(k, 1, 0, 0, 0); } } }
      si.needsUpdate = true; sw.needsUpdate = true; }); }; }
export function gegner(b: Buehne, typ: string) { const f = gegnerFigur3D(b.motor.szene, typ, "gegner.bandit.v003", gegnerHoehe(typ)); if (HAENDE_UMHAENGEN.has(typ)) haendeUmhaengen(f as never); b.figuren.push(f as never); return f; }
/** Lebensbalken über einer Figur (Gegner: rot) */
export class Balken { el = document.createElement("div"); constructor(feind: boolean) { this.el.className = "ez-balken3d" + (feind ? " feind" : ""); this.el.innerHTML = "<i></i>"; this.el.hidden = true; }
  zeigen(b: Buehne, x: number, z: number, h: number, anteil: number, an: boolean) { if (!an) { this.el.hidden = true; return; } const i = this.el.firstChild as HTMLElement; i.style.width = Math.round(Math.max(0, Math.min(1, anteil)) * 100) + "%";
    if (!this.el.classList.contains("feind")) i.className = anteil > 0.5 ? "" : anteil > 0.25 ? "mittel" : "wenig"; schildAn(this.el, b.motor, x, b.motor.hoehe(x, z) + h + 0.18, z); } }
/** Hitsplat wie in OSRS: roter Fleck mit dem Schaden, blauer mit 0; mehrere zugleich leicht versetzt (wie WeltKampf3D.splat) */
const splats = new Map<string, number[]>();
export function splat(b: Buehne, wer: string, wo: () => { x: number; z: number; h: number }, n: number) { const m = b.motor, el = document.createElement("div"), jetzt = performance.now();
  el.className = "ez-splat " + (n > 0 ? "rot" : "blau"); el.innerHTML = `<b>${n > 0 ? n : 0}</b>`;
  const alt = (splats.get(wer) || []).filter((t) => jetzt - t < 1000), v = alt.length % 3; alt.push(jetzt); splats.set(wer, alt);
  const dx = [0, -0.35, 0.35][v], dy = [0, 0.3, 0.3][v];
  const lauf = () => { const a = (performance.now() - jetzt) / 1100; if (a >= 1) { el.remove(); return; } const p = wo(); el.style.opacity = a > 0.75 ? String(1 - (a - 0.75) / 0.25) : "1"; schildAn(el, m, p.x + dx, m.hoehe(p.x, p.z) + p.h * 0.62 + dy, p.z); requestAnimationFrame(lauf); }; lauf(); }
/** Geschosse: fliegen im Tempo des Servers (Felder je Sekunde) vom Schützen zum Ziel; beim Einschlag treffer() */
export class Schuesse { private g: Geschosse3D; private liste: { id: number; art: string; x: number; y: number; zx: number; zy: number; v: number; von: { x: number; y: number }; treffer: () => void }[] = []; private n = 1;
  constructor(private b: Buehne) { this.g = new Geschosse3D(b.motor.szene, (x, z) => b.motor.hoehe(x, z)); }
  schiessen(art: GeschossArt | "blitz", von: { x: number; y: number }, ziel: { x: number; y: number }, tempo: number, treffer: () => void) { this.liste.push({ id: this.n++, art, x: von.x, y: von.y, zx: ziel.x, zy: ziel.y, v: tempo, von, treffer }); }
  schritt(dt: number) { for (const s of [...this.liste]) { const dx = s.zx - s.x, dy = s.zy - s.y, d = Math.hypot(dx, dy), w = s.v * dt; if (d <= w + 0.4) { this.liste.splice(this.liste.indexOf(s), 1); s.treffer(); continue; } s.x += dx / d * w; s.y += dy / d * w; }
    const offen = this.liste; this.g.abgleich(offen.map((s) => [s.id, s.x, s.y, s.art] as [number, number, number, string]),
      (x, y, a) => { const s = offen.find((q) => Math.abs(q.x - x) < 1e-6 && Math.abs(q.y - y) < 1e-6); return { art: (a === "blitz" ? "zauber" : a) as GeschossArt, x: s ? s.von.x : x, y: s ? s.von.y : y, von: -1 }; }, () => null);
    this.g.schritt(dt); }
  alleWeg() { this.liste = []; this.g.alleWeg(); } }
export { THREE };
/** Ansage des Boss-Baukastens: rote Felder am Boden, kräftiger bis zum Schlag, dann weg (wie WeltKampf3D.ansageZeigen) */
export function ansageZeigen(b: Buehne, felder: [number, number][], t: number) { const M = b.motor, g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.3, depthWrite: false }), geo = new THREE.PlaneGeometry(0.92, 0.92);
  geo.rotateX(-Math.PI / 2); for (const [x, y] of felder) { const m = new THREE.Mesh(geo, mat); m.position.set(x, M.hoehe(x, y) + 0.06, y); m.renderOrder = 4; g.add(m); } M.szene.add(g);
  const von = performance.now(), bis = von + Math.max(150, t * 1000), lauf = () => { const jetzt = performance.now(); if (jetzt >= bis) { M.szene.remove(g); geo.dispose(); mat.dispose(); return; }
    mat.opacity = 0.3 + 0.5 * ((jetzt - von) / (bis - von)) + 0.1 * Math.sin(jetzt / 60); requestAnimationFrame(lauf); }; lauf(); }
/** Schwebender Text über einer Figur (Name der Ansage, „unterbrochen!“ …), wie WeltKampf3D.zahl */
export function zahl(b: Buehne, wo: { x: number; z: number; h: number }, t: string, farbe: string) { const m = b.motor, el = document.createElement("div"); el.className = "ez-zahl3d"; el.textContent = t; el.style.color = farbe;
  const y0 = m.hoehe(wo.x, wo.z) + wo.h, t0 = performance.now(), lauf = () => { const a = (performance.now() - t0) / 900; if (a >= 1) { el.remove(); return; } el.style.opacity = String(1 - a * a); schildAn(el, m, wo.x, y0 + a * 0.9, wo.z); requestAnimationFrame(lauf); }; lauf(); }
