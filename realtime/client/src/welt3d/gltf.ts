/*
 * Mythara – ein gemeinsamer Lader für alle 3D-Modelle (.glb). Die Modelle im Spiel sind mit Meshopt komprimiert
 * (werkzeug/modelle_komprimieren.mjs, etwa 55–77 % kleiner, gleiches Aussehen) – dafür braucht der Lader den Meshopt-Entpacker.
 * Jede Stelle, die ein Modell lädt, nimmt deshalb gltfLader() statt new GLTFLoader().
 * Ladezeit 01.12.: Das Entpacken (Meshopt) läuft in Web Workern (eigene Datei echtzeit/meshopt-worker.js), nicht im Hauptstrang – so ruckelt das Spiel nicht,
 * wenn im Hintergrund Modelle nachkommen. Die Bilder (Texturen) entpackt der Browser schon außerhalb (GLTFLoader nimmt createImageBitmap).
 */
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

let lader: GLTFLoader | null = null;
/* Entpacken in Web Workern (echtzeit/meshopt-worker.js, neben der Seite): ein kleiner Verbund, je Auftrag der am wenigsten beschäftigte.
   Geht kein Worker (Datei fehlt, Browser verbietet es), entpackt der Hauptstrang wie bisher. */
const ARBEITER = typeof Worker !== "undefined" ? Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)) : 0;
let verbund: { w: Worker; offen: number }[] | null = null, naechste = 1, kaputt = false; const warten = new Map<number, { ok: (d: Uint8Array) => void; nein: (e: unknown) => void; ersatz: () => Promise<Uint8Array> }>();
function arbeiter() { if (verbund) return verbund; verbund = [];
  for (let i = 0; i < ARBEITER; i++) { try { const w = new Worker("meshopt-worker.js"), e = { w, offen: 0 };
    w.onmessage = (ev) => { const m = ev.data as { id: number; data?: Uint8Array; fehler?: string }, a = warten.get(m.id); if (!a) return; warten.delete(m.id); e.offen--; if (m.data) a.ok(m.data); else a.ersatz().then(a.ok, a.nein); };
    w.onerror = () => { kaputt = true; for (const [id, a] of warten) { warten.delete(id); a.ersatz().then(a.ok, a.nein); } }; verbund.push(e); } catch { kaputt = true; } }
  return verbund; }
const hauptstrang = (count: number, size: number, source: Uint8Array, mode: string, filter?: string): Promise<Uint8Array> => MeshoptDecoder.ready.then(() => { const z = new Uint8Array(count * size); MeshoptDecoder.decodeGltfBuffer(z, count, size, source, mode, filter); return z; });
const ENTPACKER = { supported: MeshoptDecoder.supported, ready: MeshoptDecoder.ready, decodeGltfBuffer: MeshoptDecoder.decodeGltfBuffer,
  decodeGltfBufferAsync(count: number, size: number, source: Uint8Array, mode: string, filter?: string): Promise<Uint8Array> {
    const v = ARBEITER && !kaputt ? arbeiter() : []; if (!v.length || kaputt) return hauptstrang(count, size, source, mode, filter);
    const e = v.reduce((a, b) => (b.offen < a.offen ? b : a)), id = naechste++, kopie = source.slice(); e.offen++;
    return new Promise<Uint8Array>((ok, nein) => { warten.set(id, { ok, nein, ersatz: () => hauptstrang(count, size, source, mode, filter) }); e.w.postMessage({ id, count, size, source: kopie, mode, filter }, [kopie.buffer]); }); } };
export function gltfLader(): GLTFLoader { if (!lader) { lader = new GLTFLoader(); lader.setMeshoptDecoder(ENTPACKER as unknown as typeof MeshoptDecoder); } return lader; }
