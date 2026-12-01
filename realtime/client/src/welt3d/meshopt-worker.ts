/*
 * Riftmere – Web Worker zum Entpacken der Meshopt-komprimierten Modelle (Ladezeit 01.12.), gebaut nach echtzeit/meshopt-worker.js.
 * Eigene Datei statt MeshoptDecoder.useWorkers: three.js baut seinen Worker aus Funktionstext, das übersteht das Verkleinern beim Bauen nicht.
 * Nachricht: { id, count, size, source (Uint8Array), mode, filter } → { id, data (Uint8Array) } oder { id, fehler }.
 */
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
const ich = self as unknown as { onmessage: ((e: MessageEvent) => void) | null; postMessage: (m: unknown, t?: Transferable[]) => void };
ich.onmessage = (e: MessageEvent) => { const m = e.data as { id: number; count: number; size: number; source: Uint8Array; mode: string; filter?: string };
  MeshoptDecoder.ready.then(() => { const ziel = new Uint8Array(m.count * m.size); MeshoptDecoder.decodeGltfBuffer(ziel, m.count, m.size, m.source, m.mode, m.filter); ich.postMessage({ id: m.id, data: ziel }, [ziel.buffer]); })
    .catch((f) => ich.postMessage({ id: m.id, fehler: String(f) })); };
