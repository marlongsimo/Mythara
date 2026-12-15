/** Lage einer Werkstatt-Station aus welt/stationen_orte.json [x, y] – damit Tests mitgehen, wenn Welt bzw. die Werkstatt eine Station verschiebt. */
import { readFileSync } from "node:fs";
const W = JSON.parse(readFileSync(new URL("../welt/stationen_orte.json", import.meta.url), "utf8")).werkstaetten;
export function stationLage(id) { const s = W[id]; if (!s) throw new Error("Station fehlt in stationen_orte.json: " + id); return [s.x, s.y]; }
