// Ausrüstung: Gegenstand -> Figurenebenen (Teile), Seltenheit, Platz -> welt/ausruestung_quelle.json
// usage: node ausruestung_dump.mjs <Ausgabe.json>   (esbuild aus realtime/node_modules)
import { createRequire as _cr } from "node:module"; import { RT } from "../pfade.mjs";
const { build } = _cr(RT + "/package.json")("esbuild");
import fs from "fs"; import path from "path"; import os from "os";
const tmp = path.join(os.tmpdir(), "ausr_b.mjs");
fs.writeFileSync(tmp + ".ts", `
import { GEGENSTAENDE } from "/home/user/Mythara/realtime/shared/gegenstaende";
const aus: Record<string, unknown> = {};
for (const g of Object.values(GEGENSTAENDE) as any[]) if (g.ebenen && g.ebenen.length) aus[g.id] = { platz: g.platz || "", seltenheit: g.seltenheit || "", ebenen: g.ebenen };
process.stdout.write(JSON.stringify(aus));
`);
await build({ entryPoints: [tmp + ".ts"], bundle: true, platform: "node", format: "esm", outfile: tmp, loader: { ".json": "json" }, logLevel: "error" });
const { execFileSync } = await import("child_process");
fs.writeFileSync(process.argv[2], execFileSync("node", [tmp], { maxBuffer: 1 << 28 }));
