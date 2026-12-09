/* Entwickler-Tagebuch 3 und 4 (Hochkant). Shots (?shot=…):
   Ankerholm (Einsteigerinsel, Orte aus shared/quest_ankerholm.ts): i_strand, i_tod (Tod und Aufwachen am Feuer), i_arvid, i_hauke, i_merle, i_telse
   Splitterstadt (PLAN, nicht in der Welt gebaut): s_kran, s_nah – die 13 Gebäudeteile (img/objekte3d/splitterstadt) auf der geplanten Wiese in den Hochlanden (7765 | 5775), Splittergnome
   Die Stadt ist nur in dieser Schau zusammengestellt, nicht im Spiel. Ohne Einblendungen. */
import * as THREE from "three";
import { seite, Figur, Buehne } from "./kern";
import { stimmung, kamerafahrt, kreis, blende, ohneEinblendungen, type KPunkt } from "./film";
import { Npc3D } from "../../realtime/client/src/welt3d/npc3d";
import { Held3D } from "../../realtime/client/src/welt3d/held3d";
import { gltfLader } from "../../realtime/client/src/welt3d/gltf";

ohneEinblendungen();
const Q = new URLSearchParams(location.search);
const ORTE: Record<string, { x: number; y: number; npc?: string }> = { i_strand: { x: 12240, y: 9700 }, i_tod: { x: 12240, y: 9700 }, i_arvid: { x: 12273, y: 9676.5, npc: "npc.schmied" }, i_hauke: { x: 12247, y: 9633, npc: "npc.passwaechter" },
  i_merle: { x: 12248, y: 9702.5, npc: "npc.moewen_fischerin" }, i_telse: { x: 12237, y: 9703, npc: "npc.hafen_frau" }, s_kran: { x: 7765, y: 5775 }, s_nah: { x: 7765, y: 5775 } };
const SHOT = ORTE[Q.get("shot") || ""] ? Q.get("shot")! : "i_strand", O = ORTE[SHOT], STADT = SHOT.startsWith("s_");
const FEUER = { x: 12240, y: 9700 }, DUMMY: number[][] = [[0, 0.3, 0.3, 8]];
let hero: Figur, hero2: Figur, npc: Npc3D | null = null, telse: Npc3D | null = null, T = 0, bereit = false, schwarz: HTMLDivElement, gnome: Held3D[] = [], plan: { t: number; tun: () => void }[] = [], n = 0, geist = false;
const KLEIN = { g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" } as const;
/* Teile: [Datei, x, z, Drehung (Grad), Größe der längsten Seite in m] relativ zur Stadtmitte; Palisade 24 × 16 m, Tor nach Süden (+z) */
const TEILE: [string, number, number, number, number][] = [];
for (const x of [-10, -6, -2, 2, 6, 10]) TEILE.push(["palisade", x, -8, 0, 4]);
for (const x of [-10, -6, 6, 10]) TEILE.push(["palisade", x, 8, 0, 4]);
TEILE.push(["tor", 0, 8, 0, 8]);
for (const z of [-4, 0, 4]) { TEILE.push(["palisade", -12, z, 90, 4]); TEILE.push(["palisade", 12, z, 90, 4]); }
for (const [x, z] of [[-12, -8], [12, -8], [-12, 8], [12, 8]]) TEILE.push(["eckturm", x, z, 0, 3.2]);
TEILE.push(["huette_a", -7, -3, 20, 4.6], ["huette_b", -7, 3, 0, 4], ["huette_a", -2, -4.5, -10, 4.6], ["werkstatt", 4, -3, 180, 5], ["schmiede", 8.5, 2, 90, 5], ["grubeneingang", 9, -5.2, 0, 5.5],
  ["gehegezaun", -3, 4.5, 0, 4], ["gehegezaun", -1, 6, 90, 4], ["kristallhaufen", 0.5, 0, 0, 2.2], ["lore", 6.5, -6, 40, 1.8], ["kiste", 2.5, 3.5, 15, 1.1], ["kiste", 3.7, 3.9, -20, 0.9]);
async function stellen(b: Buehne, datei: string, x: number, z: number, dreh: number, groesse: number) { const q = await gltfLader().loadAsync(`../img/objekte3d/splitterstadt/${datei}.glb`), c = q.scene, bx = new THREE.Box3().setFromObject(c), sz = bx.getSize(new THREE.Vector3());
  const s = groesse / Math.max(sz.x, sz.z, 1e-6), g = new THREE.Group(); c.scale.setScalar(s); c.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(c), mid = b2.getCenter(new THREE.Vector3());
  c.position.set(-mid.x, -b2.min.y, -mid.z); c.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); g.add(c); const wx = O.x + x, wz = O.y + z; g.position.set(wx, b.motor.hoehe(wx, wz), wz); g.rotation.y = dreh * Math.PI / 180; b.motor.szene.add(g); }
const P = (x: number, y: number, z: number) => [x, y, z] as [number, number, number];
function kameras(b: Buehne): KPunkt[][] { void b; const K = (pos: [number, number, number], ziel: [number, number, number], f: number, t = 0): KPunkt => ({ t, pos, ziel, fov: f });
  switch (SHOT) {
    case "s_kran": return [Array.from({ length: 9 }, (_, i) => K(P(O.x + Math.sin(3.0 + 1.6 * i / 8) * (36 - i * 1.8), 6 + i * 1.1, O.y + Math.cos(3.0 + 1.6 * i / 8) * (36 - i * 1.8)), P(O.x, 0.8, O.y), 52, i * 9 / 8))];
    case "s_nah": return [Array.from({ length: 9 }, (_, i) => K(P(O.x + Math.sin(2.5 + 1.2 * i / 8) * 15, 7.5, O.y + Math.cos(2.5 + 1.2 * i / 8) * 15), P(O.x, 0.4, O.y + 1), 50, i * 9 / 8))];
    case "i_tod": return [[K(P(FEUER.x + 2.4, 1.6, FEUER.y + 4.8), P(FEUER.x - 1.0, 1.0, FEUER.y + 0.4), 50), K(P(FEUER.x + 1.2, 1.3, FEUER.y + 3.8), P(FEUER.x - 1.0, 0.9, FEUER.y + 0.4), 46, 9)]];
    case "i_strand": return [[K(P(FEUER.x + 5, 3.0, FEUER.y + 8), P(FEUER.x - 2, 1.2, FEUER.y + 2), 54), K(P(FEUER.x - 3, 3.4, FEUER.y + 9), P(FEUER.x - 2, 1.4, FEUER.y + 2), 54, 9)]];
    default: return [[K(P(O.x + 1.6, 1.5, O.y + 5.0), P(O.x + 0.9, 1.3, O.y), 50), K(P(O.x + 0.2, 1.4, O.y + 4.2), P(O.x + 0.9, 1.3, O.y), 46, 9)]]; } }
const b = seite({ x: O.x, z: O.y, gieren: 0.4, neigen: 0.3, abstand: 9, dauer: 9,
  shots: Object.fromEntries(Object.keys(ORTE).map((k) => [k, { ab: 0, dauer: 9, kamera: DUMMY, inhalt: "Tagebuch: " + k }])),
  async aufbauen(b) { const m = b.motor; stimmung(b, STADT ? "abend" : "morgen"); schwarz = blende("#000");
    if (STADT) { await Promise.all(TEILE.map((t) => stellen(b, t[0], t[1], t[2], t[3], t[4])));
      for (const [x, z, r] of [[-1, 4, 3], [3, 6.5, -2.5], [8, 4.5, 2], [-5, -0.5, 1]]) { const f = new Held3D(m.szene, 1.4, null, null, { datei: "splittergnom3d", angriff: "angriff", ersatz: "gegner.bandit.v003" } as never); b.figuren.push(f as never); gnome.push(f); f.stelle(O.x + x, m.hoehe(O.x + x, O.y + z), O.y + z); f.blick(Math.sin(r), Math.cos(r)); } }
    else { hero = b.held({ ...KLEIN }, ["ruestung.brust.trainingsleder", "ruestung.beine.waldlaeufer.gewoehnlich"], "schwert"); hero2 = b.held({ ...KLEIN }, ["ruestung.brust.trainingsleder", "ruestung.beine.waldlaeufer.gewoehnlich"], "schwert");
      if (O.npc) { npc = new Npc3D(O.npc); m.szene.add(npc.gruppe); npc.gruppe.position.set(O.x, m.hoehe(O.x, O.y), O.y); }
      if (SHOT === "i_tod" || SHOT === "i_strand") { telse = new Npc3D("npc.hafen_frau"); m.szene.add(telse.gruppe); telse.gruppe.position.set(12237, m.hoehe(12237, 9703), 9703); telse.blick(1, -1); } }
    b.film = kamerafahrt(b, kameras(b)); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { n = 0; T = 0; geist = false; schwarz.style.opacity = "0"; plan = [];
    if (STADT) { for (const g of gnome) g.setze("ruhe"); return; }
    const hx = O.npc ? O.x + 1.6 : FEUER.x - 2, hy = O.npc ? O.y : FEUER.y + 0.8; for (const h of [hero, hero2]) { b.stelle(h, hx, hy); h.blick(O.x - hx, O.y - hy); h.setze("ruhe"); } hero2.sichtbar(false); hero.sichtbar(true);
    if (SHOT === "i_tod") { plan.push({ t: 1.0, tun: () => { (hero as unknown as { sterben(): number }).sterben(); } }); plan.push({ t: 3.0, tun: () => { geist = true; } }); plan.push({ t: 4.4, tun: () => { hero.sichtbar(false); hero2.sichtbar(true); hero2.blick(1, 0); geist = false; } }); } },
  schritt(b, dt, t) { if (!bereit) return; T = t; for (const g of gnome) (g as unknown as { schritt(ms: number, g: number): void }).schritt(dt * 1000, 1);
    if (npc) { npc.blick(-1, -1); npc.spiele("ruhe"); npc.schritt(dt); } if (telse) { telse.spiele("ruhe"); telse.schritt(dt); }
    if (SHOT === "i_tod") schwarz.style.opacity = t > 3.0 && t < 4.4 ? String(Math.min(1, (t - 3.0) / 0.5)) : t >= 4.4 && t < 5.4 ? String(Math.max(0, 1 - (t - 4.4) / 0.8)) : "0";
    b.blick = { x: O.x, z: O.y }; while (b.laeuft && n < plan.length && t >= plan[n].t) plan[n++].tun(); } });
void b; void T; void geist;
