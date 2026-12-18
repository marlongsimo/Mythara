/*
 * Riftmere – Testhilfe: die Seiten von http://localhost:8765/ aus dem Projektordner ausliefern (Playwright-Route statt eines eigenen Webservers).
 * In der CI und in parallel.mjs läuft kein „python -m http.server 8765“ – ohne das kam ERR_CONNECTION_REFUSED (wache-ui, weltenwahl-ui, konto, sim).
 * Aufruf: import { ausliefern } from "./ausliefern.mjs"; await ausliefern(kontextOderSeite);
 */
import { readFileSync, existsSync, statSync } from "node:fs"; import { join, extname, resolve } from "node:path"; import { fileURLToPath } from "node:url";
const WURZEL = resolve(fileURLToPath(new URL("../../", import.meta.url)));
const TYP = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg",
  ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm" };
export async function ausliefern(ziel) {
  await ziel.route("http://localhost:8765/**", (r) => { let u = decodeURIComponent(new URL(r.request().url()).pathname); if (u.endsWith("/")) u += "index.html";
    const f = join(WURZEL, u); if (!f.startsWith(WURZEL) || !existsSync(f) || statSync(f).isDirectory()) return r.fulfill({ status: 404, body: "" });
    return r.fulfill({ status: 200, body: readFileSync(f), contentType: TYP[extname(f)] || "application/octet-stream" }); });
}
