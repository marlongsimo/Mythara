// Pfad-Modul für alle Node-Skripte (export/, netz/werkzeug/): Repo-Wurzel (Ordner mit CLAUDE.md und realtime/) von hier aus aufwärts suchen.
// Benutzung: import { WURZEL, RT, GODOT } from "../pfade.mjs";   (RT = realtime/, enthält node_modules mit esbuild)
import fs from "node:fs"; import path from "node:path"; import url from "node:url";
export const GODOT = path.dirname(url.fileURLToPath(import.meta.url));
let p = GODOT;
while (!(fs.existsSync(path.join(p, "CLAUDE.md")) && fs.existsSync(path.join(p, "realtime")))) {
  const eltern = path.dirname(p);
  if (eltern === p) throw new Error("Repo-Wurzel (CLAUDE.md + realtime/) über " + GODOT + " nicht gefunden");
  p = eltern;
}
export const WURZEL = p;
export const RT = path.join(WURZEL, "realtime");
