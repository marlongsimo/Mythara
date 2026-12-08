import * as R from "./rec.mjs"; import { createRequire } from "node:module";
const require = createRequire("/home/user/Mythara/realtime/package.json"), WebSocket = require("ws");
const X0 = 5952, Y0 = 4960;
export function bot(i, region, wx, wy) { return new Promise((fertig) => { const tok = "tok_" + R.BOTS[i].slice(-4) + "_" + "x".repeat(30);
  const welt = new WebSocket("ws://localhost:8886/?welt=1&ort=" + region, { origin: "http://localhost:8765" }), b = { w: [] };
  welt.on("open", () => welt.send(JSON.stringify({ t: "anmeldung", token: tok, geraet: "bot" + i })));
  setTimeout(() => { const ws = new WebSocket(`ws://localhost:8886/?kampf=welt&ort=welt&lx=${(wx - X0).toFixed(2)}&ly=${(wy - Y0).toFixed(2)}&held=schildwaechter&mit=`, { origin: "http://localhost:8765" }); b.ws = ws;
    b.sende = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
    b.lauf = (x, y) => b.sende({ t: "lauf", x: x - X0, y: y - Y0 }); b.ziel = (id) => b.sende({ t: "ziel", id });
    ws.on("message", (r) => { try { const m = JSON.parse(String(r)); if (m.t === "hallo" && !b.da) { b.da = 1; fertig(b); } } catch {} });
    ws.on("open", () => b.sende({ t: "anmeldung", token: tok, geraet: "bot" + i, angelegt: R.HELD[R.BOTS[i]].inventar.angelegt }));
    setTimeout(() => { if (!b.da) { console.error("bot", i, "kein hallo"); fertig(b); } }, 8000); }, 400); }); }

