// Stufe jeder Gegnerart (shared/config.ts stufeVon) -> welt/gegnerstufen.json
import { createRequire as _cr } from "node:module"; import { RT } from "../pfade.mjs";
const { build } = _cr(RT + "/package.json")("esbuild");
import fs from "fs"; import path from "path"; import os from "os";
const tmp = path.join(os.tmpdir(), "stufen_b.mjs");
fs.writeFileSync(tmp + ".ts", `
import { MONSTER, stufeVon } from "/home/user/Mythara/realtime/shared/config";
const aus: Record<string, number> = {};
for (const k of Object.keys(MONSTER)) { try { aus[k] = stufeVon(k); } catch { /* ohne Werte */ } }
process.stdout.write(JSON.stringify(aus));
`);
await build({ entryPoints: [tmp + ".ts"], bundle: true, platform: "node", format: "esm", outfile: tmp, loader: { ".json": "json" }, logLevel: "error" });
const { execFileSync } = await import("child_process");
fs.writeFileSync(process.argv[2], execFileSync("node", [tmp], { maxBuffer: 1 << 28 }));
