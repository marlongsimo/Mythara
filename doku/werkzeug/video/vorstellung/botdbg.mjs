import * as R from "./rec.mjs"; import { bot } from "./szene_bot.mjs";
R.setzeStelle(0, 6562.5, 6724.5, "obstwiesen");
await R.starten();
const b = await bot(0, "obstwiesen", 6562.5, 6724.5);
const typen = {}; b.ws.on("message", (r) => { const m = JSON.parse(String(r)); typen[m.t] = (typen[m.t] || 0) + 1; if (typen[m.t] < 2 && m.t !== "z") console.log("msg", JSON.stringify(m).slice(0, 300)); });
b.ws.on("close", (c, r) => console.log("close", c, String(r)));
await new Promise((r) => setTimeout(r, 5000));
console.log("da", b.da, typen); console.log(R.serverLog().slice(-1000)); await R.ende(); process.exit(0);
