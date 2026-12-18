// Häfen/Schiffslinien (shared/schiffe.ts, haefen.json) und Fähren (shared/faehre.ts) -> welt/schiffe_quelle.json
import { createRequire as _cr } from "node:module"; import { RT } from "../pfade.mjs";
const { build } = _cr(RT + "/package.json")("esbuild");
import fs from "fs"; import path from "path"; import os from "os";
const tmp = path.join(os.tmpdir(), "schiffe_b.mjs");
fs.writeFileSync(tmp + ".ts", `
import { HAEFEN } from "/home/user/Mythara/realtime/shared/schiffe";
import { FAEHREN } from "/home/user/Mythara/realtime/shared/faehre";
process.stdout.write(JSON.stringify({ haefen: HAEFEN, faehren: FAEHREN }));
`);
await build({ entryPoints: [tmp + ".ts"], bundle: true, platform: "node", format: "esm", outfile: tmp, loader: { ".json": "json" }, logLevel: "error" });
const { execFileSync } = await import("child_process");
fs.writeFileSync(process.argv[2], execFileSync("node", [tmp], { maxBuffer: 1 << 28 }));
