/* Vorschau „NPCs: alt und neu“ (Auftrag Nutzer 7.12.: alle NPCs auf den neuen Baukasten): zwei Reihen auf einer schwebenden Bühne – (A) die 12 schon umgestellten NPCs mit ihrem
   alten Modell links und dem neuen rechts, dazu 3 neue ohne Vorgänger; (B) die 13 wichtigsten Questgeber, alt links und neu rechts. Echte Modelle, echte Bewegung (Npc3D),
   Namen und Dreieckszahlen darunter. Kamera fährt langsam an den Reihen entlang; ?ui=0 blendet die Beschriftung nicht aus (sie ist der Inhalt der Vorschau). */
import * as THREE from "three";
import { seite, Buehne } from "./kern";
import { stimmung, kamerafahrt, ohneEinblendungen, type KPunkt } from "./film";
import { Npc3D } from "../../realtime/client/src/welt3d/npc3d";
import T from "./npc_vergleich.json";

ohneEinblendungen();
const Tri = T as Record<string, number>;
type Paar = { name: string; alt?: string; neu: string };
const A: Paar[] = [["schmied", "Schmied"], ["marktfrau", "Marktfrau"], ["baeuerin", "Bäuerin"], ["wanderer", "Wanderer"], ["bankmitarbeiter", "Bankier"], ["kaufmann", "Kaufmann"], ["kauffrau", "Kauffrau"], ["haendler_sued", "Händler Süd"],
  ["marktschreier", "Marktschreier"], ["troedler", "Trödler"], ["troedlerin", "Trödlerin"], ["schmiedin", "Schmiedin"]].map(([k, n]) => ({ name: n, alt: "npcalt." + k, neu: "npc." + k }))
  .concat([{ name: "Händler (neu)", neu: "npc.haendler" }, { name: "Dorfwache (neu)", neu: "npc.wache_dorf" }, { name: "Bankierin (neu)", neu: "npc.bankmitarbeiterin" }] as Paar[]);
const B: Paar[] = [["agnes", "Agnes", "npc.agnes"], ["alma", "Alma Furtner", "npc.alma"], ["hedda", "Mutter Hedda", "npc.hedda"], ["kraeuterfrau", "Mira Kräuterlieb", "npc.kraeuterfrau"], ["merit", "Merit Stahl", "npc.merit"], ["ysolde", "Ysolde", "npc.ysolde"],
  ["gunhild", "Äbtissin Gunhild", "npcfrau3d"], ["bertold", "Bertold Krähe", "npc.bertold"], ["foerster", "Förster Hartwig", "npc.foerster"], ["gisbert", "Gisbert Ast", "npc.gisbert"], ["kord", "Kord Weller", "npc.kord"],
  ["othmar", "Othmar Rehn", "npc.alter_bauer"], ["stadtwache", "Stadtwache (Wigand Fels)", "stadtwache3d"]].map(([k, n, a]) => ({ name: n, alt: a, neu: "npcneu." + k }));
const X0 = 6420, Z0 = 6436, Y = 170, ABST = 2.7, SPALT = 0.7;      /* schwebende Bühne hoch über dem Gelände */
interface Fig { npc: Npc3D; x: number; z: number; el: HTMLDivElement }
let figs: Fig[] = [], bereit = false;
const ende = (n: number) => X0 + n * ABST;
const b = seite({ dauer: 60, x: 6447, z: 6436, gieren: 0.3, neigen: 0.3, abstand: 10,
  async aufbauen(b) { const m = b.motor, bu = document.getElementById("buehne")!;
    const boden = new THREE.Mesh(new THREE.PlaneGeometry(400, 60), new THREE.MeshStandardMaterial({ color: 0x8c9488, roughness: 1 })); boden.rotation.x = -Math.PI / 2; boden.position.set(X0 + 40, Y, Z0 + 4); boden.receiveShadow = true; m.szene.add(boden);
    const st = document.createElement("style"); st.textContent = ".nv{position:absolute;left:0;top:0;z-index:4;pointer-events:none;transform:translate(-50%,0);text-align:center;font:600 clamp(11px,2.5vmin,26px) Inter,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000;white-space:nowrap}.nv i{display:block;font-style:normal;font-weight:400;opacity:.8;font-size:.85em}.nv.alt b{color:#ffb8a0}.nv.neu b{color:#b8f0b0}.nk{position:absolute;left:0;right:0;top:4%;text-align:center;z-index:4;pointer-events:none;font:700 clamp(16px,3.4vmin,36px) Georgia,serif;color:#fff3cf;text-shadow:0 2px 8px #000;transition:opacity .5s}";
    document.head.appendChild(st); const kopf = document.createElement("div"); kopf.className = "nk"; kopf.id = "nvkopf"; bu.appendChild(kopf);
    const setze = (p: Paar, i: number, grp: number) => { const x0 = ende(i) + (grp ? 0 : 0), z = Z0 + grp * 0; void z;
      const mk = (datei: string, x: number, klasse: string, tri: number) => { const npc = new Npc3D(datei); m.szene.add(npc.gruppe); npc.blick(0, 1); npc.spiele("ruhe"); const el = document.createElement("div"); el.className = "nv " + klasse;
        el.innerHTML = `<b>${klasse === "alt" ? "alt" : "neu"}</b><i>${p.name}</i><i>${tri.toLocaleString("de-DE")} Dreiecke</i>`; bu.appendChild(el); figs.push({ npc, x, z: Z0, el }); };
      if (p.alt) { mk(p.alt, x0 - SPALT, "alt", Tri[p.alt.replace("npcalt.", "npcalt.")] || Tri[p.alt] || 0); mk(p.neu, x0 + SPALT, "neu", Tri[p.neu] || 0); } else mk(p.neu, x0, "neu", Tri[p.neu] || 0); };
    A.forEach((p, i) => setze(p, i, 0)); B.forEach((p, i) => setze(p, A.length + 1 + i, 0));
    stimmung(b, "morgen"); b.film = kamera(b); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { b.blick = { x: 6447, z: 6436 }; if (Math.hypot(b.motor.held.x - 6447, b.motor.held.z - 6436) > 30) b.motor.springen(6447, 6436); },
  schritt(b, dt, t) { if (!bereit) return; const cam = b.motor.kamera, r = b.motor.r.domElement, w = r.clientWidth, h = r.clientHeight;
    for (const f of figs) { f.npc.gruppe.position.set(f.x, Y, f.z); f.npc.schritt(dt); const v = new THREE.Vector3(f.x, Y - 0.15, f.z).project(cam); const sicht = v.z < 1 && Math.abs(v.x) < 1.05;
      f.el.style.display = sicht ? "block" : "none"; if (sicht) f.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px,${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,0)`; }
    const k = document.getElementById("nvkopf")!; k.textContent = t < 33 ? "Schon umgestellt – alt (rot) und neu (grün)" : "Wichtige Questgeber – alt und neu"; } });
function kamera(b: Buehne) { const Dz = 5.2, H = 1.0, n1 = ende(A.length - 0.5), n2 = ende(A.length + 1), n3 = ende(A.length + 1 + B.length);
  const f: KPunkt[][] = [[{ t: 0, pos: [ende(-0.5), Y + H, Z0 + Dz], ziel: [ende(-0.5) + 3, Y + 0.9, Z0], fov: 38 }, { t: 30, pos: [n1, Y + H, Z0 + Dz], ziel: [n1 + 3, Y + 0.9, Z0], fov: 38 }],
    [{ t: 30, pos: [n2 - 2, Y + H, Z0 + Dz], ziel: [n2 + 1, Y + 0.9, Z0], fov: 38 }, { t: 60, pos: [n3 - 2, Y + H, Z0 + Dz], ziel: [n3 + 1, Y + 0.9, Z0], fov: 38 }]];
  const k = kamerafahrt(b, f); return (t: number) => { const c = k(t); c.pos.y = Y + H; c.ziel.y = Y + 0.9; return c; }; }
void b;
