// Banken: Bankmitarbeiter, Schalter und Bankkisten (shared/bank.ts; Kisten und neue Schalter setzt die Werkstatt, ws_…) -> welt/bank_quelle.json
import { createRequire as _cr } from "node:module"; import { RT } from "../pfade.mjs";
const { build } = _cr(RT + "/package.json")("esbuild");
import fs from "fs"; import path from "path"; import os from "os";
const tmp = path.join(os.tmpdir(), "bank_b.mjs");
fs.writeFileSync(tmp + ".ts", `
import * as B from "${RT}/shared/bank";
process.stdout.write(JSON.stringify({ bankiers: B.BANKIERS, schalter: B.BANKSCHALTER, kisten: (B as any).BANKKISTEN || [] }));
`);
await build({ entryPoints: [tmp + ".ts"], bundle: true, platform: "node", format: "esm", outfile: tmp, loader: { ".json": "json" }, logLevel: "error" });
const { execFileSync } = await import("child_process");
fs.writeFileSync(process.argv[2], execFileSync("node", [tmp], { maxBuffer: 1 << 28 }));
