/*
 * Riftmere – Standbild des eigenen Helden aus der 3D-Figur (Helden v4, #204): Heldeneditor (Nahansicht, ganze Figur, Waffenwahl) und Profilbild.
 * Die Bilder von v3 (img/figuren-fabrik/held.<g>/editor) kennen die neuen Frisuren und Bärte nicht – deshalb rendert der Editor die echte Figur (welt3d/held3d.ts).
 * Ohne WebGL oder wenn das Modell nicht lädt, wirft es – dann zeichnet held.ts die alten Bilder (mit der nächsten alten Frisur).
 */
import * as THREE from "three";
import { Held3D } from "./held3d";
import { Held, STARTWAFFEN } from "../../../shared/aussehen";

let zeichner: THREE.WebGLRenderer | null = null;
const warten = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** den Helden in Richtung r (0 = Osten, 2 = Süden/vorn, im Uhrzeigersinn) in ziel zeichnen; ausschnitt „kopf“ (Nahansicht) oder „ganz“ */
export async function heldStandbild4(ziel: HTMLCanvasElement, held: Held, r: number, ausschnitt: "ganz" | "kopf", mitWaffe: boolean, teile?: string[]): Promise<void> {
  if (!zeichner) { zeichner = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); zeichner.setClearColor(0x000000, 0); zeichner.outputColorSpace = THREE.SRGBColorSpace; }
  const buehne = new THREE.Scene(); buehne.add(new THREE.HemisphereLight(0xfff1dc, 0x3a2e22, 1.7));
  const s1 = new THREE.DirectionalLight(0xffe2b8, 2.4); s1.position.set(-3, 6, 7); buehne.add(s1); const s2 = new THREE.DirectionalLight(0xa8c4ff, 0.9); s2.position.set(5, 4, -6); buehne.add(s2);
  const waffen = teile || (mitWaffe ? STARTWAFFEN[held.waffe].waffen : []), /* teile: was angelegt ist (Nias Salon: mit Rüstung) */ f = new Held3D(buehne, 1.8, { ...held, ich: true }, () => waffen);
  try {
    const bis = Date.now() + 30000; while (!f.vollstaendig) { if (Date.now() > bis) throw new Error("Figur lädt nicht"); await warten(40); }
    const a = (r * Math.PI) / 4; f.richten(Math.cos(a), Math.sin(a)); f.schritt(16, 0);
    const kopf = ausschnitt === "kopf", W = ziel.width, H = ziel.height, hoch = kopf ? 0.62 : 2.05, mitte = kopf ? 1.55 : 0.93;
    const cam = new THREE.OrthographicCamera(-hoch / 2 * W / H, hoch / 2 * W / H, hoch / 2, -hoch / 2, 0.1, 50), neig = kopf ? 0.08 : 0.25;
    cam.position.set(0, mitte + Math.sin(neig) * 10, Math.cos(neig) * 10); cam.lookAt(0, mitte, 0);
    zeichner.setSize(W, H, false); zeichner.render(buehne, cam); const x = ziel.getContext("2d")!; x.clearRect(0, 0, W, H); x.drawImage(zeichner.domElement, 0, 0, W, H);
  } finally { f.entfernen(buehne); }
}
