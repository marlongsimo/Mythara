// Banken: Bankmitarbeiter und Schalter (shared/bank.ts) -> welt/bank_quelle.json
import { createRequire as _cr } from "node:module"; import { RT } from "../pfade.mjs";
const { build } = _cr(RT + "/package.json")("esbuild");
import fs from "fs"; import path from "path"; import os from "os";
const tmp = path.join(os.tmpdir(), "bank_b.mjs");
fs.writeFileSync(tmp + ".ts", `
import { BANKIERS, BANKSCHALTER } from "/home/user/Mythara/realtime/shared/bank";
process.stdout.write(JSON.stringify({ bankiers: BANKIERS, schalter: BANKSCHALTER }));
`);
await build({ entryPoints: [tmp + ".ts"], bundle: true, platform: "node", format: "esm", outfile: tmp, loader: { ".json": "json" }, logLevel: "error" });
const { execFileSync } = await import("child_process");
fs.writeFileSync(process.argv[2], execFileSync("node", [tmp], { maxBuffer: 1 << 28 }));
