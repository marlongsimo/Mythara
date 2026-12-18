// Erzeugt netz/kontore.json aus realtime/welt/stationen_orte.json (Gruppe „kontore“, setzt die Werkstatt; wie shared/kontor.ts KONTORE):
// Stehplatz am Tresen in Godot-Feldern (Weltfeld − 6400) – nicht von Hand ändern.
import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), U = 6400, r1 = (v) => Math.round(v * 100) / 100;
const orte = JSON.parse(fs.readFileSync(path.join(RT, "welt/stationen_orte.json"), "utf8"));
const kontore = Object.entries(orte.kontore || {}).filter(([, o]) => o && Number.isFinite(o.x) && Number.isFinite(o.y))
  .map(([id, o]) => ({ id, name: (typeof o.name === "string" && o.name) || "Handelskontor", x: r1(o.x - U), y: r1(o.y - U) }));
fs.writeFileSync(path.join(hier, "../kontore.json"), JSON.stringify({ weit: 3.5, kontore })); console.log("kontore.json:", kontore.length, "Kontore");
