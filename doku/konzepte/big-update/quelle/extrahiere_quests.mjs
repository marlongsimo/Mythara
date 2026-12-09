import { buildSync } from "esbuild";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const R="/home/user/Mythara/realtime";
buildSync({ stdin: { contents: 'export { QUESTS } from "./shared/quests"; export {JAGD_TAFELN} from "./shared/jagd";', resolveDir: R, loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: "q.mjs", logLevel: "error" });
const m = await import(pathToFileURL("./q.mjs").href);
const out=[];
for (const q of m.QUESTS){ out.push({id:q.id,name:q.name||q.titel,stufe:q.stufe??q.empfohlen,region:q.region,figuren:(q.figuren||[]).map(f=>[f.id,f.name,f.x,f.y]),
 schritte:(q.schritte||[]).map(s=>({id:s.id,text:s.text,log:s.log,e:s.ereignis,n:s.anzahl,wo:s.wo}))});}
writeFileSync("quests.json",JSON.stringify(out));
console.log(out.length, Object.keys(m.QUESTS[5]).join(","));
console.log(JSON.stringify(m.JAGD_TAFELN).slice(0,1500));
