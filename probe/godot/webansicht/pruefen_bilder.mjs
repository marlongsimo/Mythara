// Bau-Check der App-Fassung: Sind alle Bilder, die die Spieldaten nennen, im App-Paket? (Rolle Godot-Brücke)
// Liest die Daten aller realtime/shared/*.ts (Gegenstände, Berufe, Läden, Monster …), sucht darin jeden Text, der auf ein Bild zeigt
// (img/….webp|png|jpg|svg), dazu die zusammengesetzten Skill-Zeichen, und prüft jede Datei im Paket (webansicht/app/).
// Exit 1, wenn ein Bild fehlt, das im Repo VORHANDEN ist (also vom Paket vergessen wurde). Bilder, die schon im Repo fehlen, sind nur Hinweise (auch im Web „?“).
// Aufruf: node pruefen_bilder.mjs [Wurzel des Repos mit realtime/shared, Standard dieses Repo]
import { build } from "../../../realtime/node_modules/esbuild/lib/main.js";
import { existsSync, readdirSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join, resolve } from "node:path";
import { nachgeladen } from "./nachgeladen.mjs";
const hier = dirname(fileURLToPath(import.meta.url)), repo = process.argv[2] ? resolve(process.argv[2]) : (process.env.CLIENT_WURZEL ? resolve(process.env.CLIENT_WURZEL) : join(hier, "../../.."));
const app = join(hier, "app"), shared = join(repo, "realtime/shared"), tmp = join(hier, ".pruef");
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const BILD = /^(?:\.\.\/)?(img\/[^\s"'`]+\.(?:webp|png|jpg|jpeg|svg|gif))$/i;
const genannt = new Map(); /* Pfad → woher */
const tief = (v, woher, d = 0, gesehen = new Set()) => { if (d > 7 || v === null || typeof v === "function") return;
  if (typeof v === "string") { const m = BILD.exec(v); if (m) genannt.set(m[1], genannt.get(m[1]) || woher); return; }
  if (typeof v !== "object" || gesehen.has(v)) return; gesehen.add(v);
  for (const k of Array.isArray(v) ? v.keys() : Object.keys(v)) { let x; try { x = v[k]; } catch { continue; } tief(x, woher, d + 1, gesehen); } };
let module = 0, ausgelassen = 0, skills = [];
for (const f of readdirSync(shared).filter((n) => n.endsWith(".ts") && !n.endsWith(".d.ts"))) {
  const aus = join(tmp, f.replace(/\.ts$/, ".mjs"));
  try { await build({ entryPoints: [join(shared, f)], bundle: true, platform: "node", format: "esm", outfile: aus, logLevel: "silent", define: { "__DATEN_BASIS__": '""' } });
    const m = await import(pathToFileURL(aus).href); module++;
    for (const [k, v] of Object.entries(m)) tief(v, `${f}:${k}`);
    if (f === "kampfwerte.ts" && Array.isArray(m.SKILLS)) skills = m.SKILLS;
  } catch { ausgelassen++; } }
for (const k of skills) genannt.set(`img/echtzeit/skills/${k}.webp`, "client/src/skills.ts SKILL_ZEICHEN");
rmSync(tmp, { recursive: true, force: true });
let vergessen = [], imRepoFehlt = [];
for (const [p, woher] of genannt) { if (existsSync(join(app, p)) || nachgeladen(p)) continue; /* nachgeladen: kommt beim Bedarf von R2/Website */ (existsSync(join(repo, p)) ? vergessen : imRepoFehlt).push(`${p}   (${woher})`); }
console.log(`Bild-Check: ${genannt.size} Bilder aus ${module} Datenmodulen (${ausgelassen} ausgelassen), im Paket vergessen: ${vergessen.length}, schon im Repo fehlend: ${imRepoFehlt.length}`);
if (imRepoFehlt.length) console.log("Hinweis – fehlt auch im Repo (im Web ebenso „?“):\n  " + imRepoFehlt.slice(0, 25).join("\n  ") + (imRepoFehlt.length > 25 ? `\n  … und ${imRepoFehlt.length - 25} weitere` : ""));
if (vergessen.length) { console.error("FEHLT IM PAKET (aber im Repo vorhanden):\n  " + vergessen.join("\n  ")); process.exit(1); }
