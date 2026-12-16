/*
 * Riftmere – Sicherheitsprüfung 16.12.: mitten im Kampf nicht per Gebietswechsel entkommen. Eine neue Kampfverbindung in ein ANDERES Gebiet, während der
 * Held noch kämpft, wird abgelehnt (4409 „noch im kampf“), der alte Held bleibt; ohne Kampf geht der Wechsel wie bisher. Echter Spielserver (localhost:8874),
 * nachgebildete Supabase (localhost:8879), Kampf mit einem Mooshocker am Moosrain.
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/kampf-gebietswechsel.test.mjs
 */
import { starte, roh, gebietBei } from "./questwelt.mjs";
import { createRequire } from "node:module"; const WebSocket = createRequire(import.meta.url)("ws");
const kai = { ...roh(), inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [], v: 2 } };
const W = await starte({ sb: 8879, srv: 8874, helden: { kai } });
const { check, spieler, schlaf, warte, kampf } = W;
const s = await spieler("kai", "waldmark"); await warte(s, (m) => m.t === "inventar");
const G2 = gebietBei(6448, 6438), T = "tok_kaix_" + "x".repeat(30);
const verbinde = () => new Promise((ok) => { const ws = new WebSocket(`ws://localhost:8874/?kampf=${G2.karte}&ort=${G2.karte}&lx=${6448 - G2.x0}&ly=${6438 - G2.y0}`, { origin: "http://localhost:8765" }), r = { ws, zu: null, z: 0 };
  ws.on("message", (m) => { if (JSON.parse(String(m)).t === "z") r.z++; }); ws.on("close", (c, g) => { r.zu = [c, String(g)]; });
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token: T, geraet: "test-" + T.slice(4, 12).replace(/[^A-Za-z0-9]/g, "x") })); setTimeout(() => ok(r), 2000); }); });
/* ohne Kampf: der Gebietswechsel geht wie bisher */
{ const z0 = await kampf("kai", 6576, 6418); await schlaf(2500); const r = await verbinde();
  check(!r.zu && r.z > 0, `ohne Kampf: Wechsel ins andere Gebiet geht (${r.zu ? r.zu.join(" ") : r.z + " Bilder"})`); r.ws.close(); z0.ws.close(); await schlaf(2500); }
const z = await kampf("kai", 6576, 6418);
const ich = () => z.w.find((w) => w[1] === 1), moos = () => z.w.filter((w) => w[2] === "mooshocker" && !w[10]).sort((a, b) => Math.hypot(a[4] - ich()[4], a[5] - ich()[5]) - Math.hypot(b[4] - ich()[4], b[5] - ich()[5]))[0];
let imKampf = false;
for (let i = 0; i < 100 && !imKampf; i++) { const m = moos(); if (m) z.ws.send(JSON.stringify({ t: "ziel", id: m[0] })); await schlaf(200); imKampf = z.ev.some((e) => e.a === "hieb" || e.a === "schaden"); }
check(imKampf, "Kampf mit einem Mooshocker begonnen");
/* neue Verbindung in ein anderes Gebiet (Waldmark), wie ein veränderter Client */
const anders = await verbinde();
check(anders.zu && anders.zu[0] === 4409 && /noch im kampf/.test(anders.zu[1]), `anderes Gebiet im Kampf: abgelehnt (${anders.zu && anders.zu.join(" ")})`);
await schlaf(500); check(z.ws.readyState === 1 && z.w.some((w) => w[1] === 1 && !w[10]), "der Held bleibt im Kampf");
z.ws.close(); s.ws.close(); await schlaf(300);
W.ende("Gebietswechsel im Kampf");
