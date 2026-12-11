// Quest-Daten für die Welt (Marker "!"/"?" über Figuren, Questobjekte) aus shared/quests.ts + questbau.ts -> welt/quests_quelle.json
// Je Quest: Geber, Abgabe, Figuren (Name, Ort), Marker je Stand (Bits der erledigten Schritte) und Figur, Objekte mit Lage je Stand.
import { build } from "../../../realtime/node_modules/esbuild/lib/main.js";
import fs from "fs"; import path from "path"; import os from "os";
const tmp = path.join(os.tmpdir(), "quests_b.mjs");
fs.writeFileSync(tmp + ".ts", `
import { QUESTS } from "/home/user/Mythara/realtime/shared/quests";
import { zeichen, objektLage } from "/home/user/Mythara/realtime/shared/questbau";
const aus: any[] = [];
for (const q of QUESTS as any[]) {
  const n = (1 << q.schritte.length) - 1; if (q.schritte.length > 12) continue;
  const stand = (b: number) => b === n ? "auftrag_" + b : "auftrag_" + b;
  const marker: Record<string, string> = {}; /* je Figur: eine Zeichenkette, Stelle = Bits der erledigten Schritte: ' ' nichts, '!' oder '?' */
  for (const f of q.figuren) { let m = "", any = false; for (let b = 0; b <= n; b++) { const z = zeichen(q, stand(b), f.id); m += z || " "; if (z) any = true; } if (any) marker[f.id] = m; }
  const neu: Record<string, string> = {}; for (const f of q.figuren) { const z = zeichen(q, "", f.id); if (z) neu[f.id] = z; }
  const objekte = (q.objekte || []).map((o: any) => { let lage = ""; /* je Stand eine Ziffer: 1 weg + 2 heil + 4 leuchtet */
    for (let b = 0; b <= n; b++) { const L = objektLage(q, stand(b), o); lage += String((L.weg ? 1 : 0) + (L.heil ? 2 : 0) + (L.leuchtet ? 4 : 0)); } return { id: o.id, modell: o.modell, name: o.name || "", tat: o.tat || "", x: o.x, y: o.y, lage }; });
  aus.push({ id: q.id, geber: q.geber, abgabe: q.abgabe || q.geber, einsteiger: !!q.einsteiger, einfuehrung: !!q.einfuehrung, alle: n, figuren: q.figuren.map((f: any) => ({ id: f.id, name: f.name, modell: f.modell || "", x: f.x, y: f.y, blick: f.blick || [0, 1] })), marker, neu, objekte });
}
process.stdout.write(JSON.stringify(aus));
`);
await build({ entryPoints: [tmp + ".ts"], bundle: true, platform: "node", format: "esm", outfile: tmp, loader: { ".json": "json" }, logLevel: "error" });
const { execFileSync } = await import("child_process");
fs.writeFileSync(process.argv[2], execFileSync("node", [tmp], { maxBuffer: 1 << 28 }));
