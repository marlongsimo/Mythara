// Ausrüstung: Gegenstand -> Figurenebenen (Teile), Seltenheit, Platz -> welt/ausruestung_quelle.json
// usage: node ausruestung_dump.mjs <Ausgabe.json>   (esbuild aus realtime/node_modules)
import { createRequire as _cr } from "node:module"; import { RT } from "../pfade.mjs";
const { build } = _cr(RT + "/package.json")("esbuild");
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const ein = `
import { GEGENSTAENDE } from "./shared/gegenstaende";
const aus: Record<string, unknown> = {};
for (const g of Object.values(GEGENSTAENDE) as any[]) if (g.ebenen && g.ebenen.length) aus[g.id] = { platz: g.platz || "", seltenheit: g.seltenheit || "", ebenen: g.ebenen };
process.stdout.write(JSON.stringify(aus));
`;
const { outputFiles } = await build({
  stdin: { contents: ein, resolveDir: RT, loader: "ts" },
  bundle: true, platform: "node", format: "esm", write: false, logLevel: "error"
});
const daten = execFileSync(process.execPath, ["--input-type=module"], {
  input: outputFiles[0].contents, maxBuffer: 1 << 28
});
fs.writeFileSync(process.argv[2], daten);
