import * as R from "./rec.mjs";
await R.starten();
const t0 = Date.now();
const p = await R.oeffnen([6475.5, 6501.4, "waldweg"]);
await R.laufe(p, 1);
await R.laufe(p, 2, { aus: "roh/test1" });
console.error("fehler:", p.fehler.slice(0, 5));
await p.screenshot({ path: "roh/test1.png" });
await R.ende();
