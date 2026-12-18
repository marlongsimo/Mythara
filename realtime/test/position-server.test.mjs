/*
 * Riftmere – Position nur vom Server (Nutzer 16.12.): Die Weltstelle eines Spielers kommt aus der Server-Simulation, die Meldung der App („pos“) zählt nicht.
 * Der Startpunkt beim Betreten der Kampfwelt gilt nur nah an der letzten Serverstelle oder am Ziel einer Tür, an der der Held stand.
 * Echter Spielserver (localhost:8878), nachgebildete Supabase (localhost:8877), OHNE den Testschalter POSITION_APP.
 * Geprüft: Bank nur, wenn der Held wirklich am Schalter steht (Laufen über die Simulation geht, Melden nicht); Neuverbinden an der eigenen Stelle geht,
 * ein ferner Startpunkt wird verworfen; durch eine echte Tür geht es, ein Sprung ohne Tür nicht.
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/position-server.test.mjs
 */
import { starte, roh } from "./questwelt.mjs";
import { KARTEN } from "./sim.gebaut.mjs";
import { createRequire } from "node:module"; const WebSocket = createRequire(import.meta.url)("ws");
const kai = { ...roh(), inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [{ g: "splitter", n: 100 }], v: 2 } };
const W = await starte({ sb: 8877, srv: 8878, helden: { kai }, env: { POSITION_APP: "0" } });
const { check, spieler, sende, schlaf, warte } = W;
/* wie die App: die eine Kampfwelt „welt“, Startpunkt lx/ly relativ zu ihrem Ursprung */
const [UX, UY] = KARTEN.welt.ursprung, TOKEN = "tok_kaix_" + "x".repeat(30);
const kampf = (_n, wx, wy) => new Promise((ok) => { const ws = new WebSocket(`ws://localhost:8878/?kampf=welt&ort=welt&lx=${wx - UX}&ly=${wy - UY}`, { origin: "http://localhost:8765" }), Z = { ws, w: [], G: { x0: UX, y0: UY } };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); if (m.t === "z") Z.w = m.z.w; }); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token: TOKEN, geraet: "test-" + TOKEN.slice(4, 12).replace(/[^A-Za-z0-9]/g, "x") })); setTimeout(() => ok(Z), 1500); }); });
const SCHALTER = [6457.6, 6427.1], TUER = [6435.2, 6416.4], TUER_ZIEL = [10381.3, 9618.5];
const s = await spieler("kai", "waldmark"); await warte(s, (m) => m.t === "inventar");
/* wo steht der Held (Weltfelder)? */
const stelle = (z) => { const i = z.w.find((w) => w[1] === 1); return i ? [z.G.x0 + i[4], z.G.y0 + i[5]] : null; };
const ab = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : Infinity);
const bankEin = async () => { s.chat = []; sende(s, { t: "bank", tat: "ein", g: "splitter", menge: 1 }); await schlaf(400); return s.chat.slice(); };

/* 1. Erstes Betreten mit einem Startpunkt der App weit weg (keine Serverstelle bekannt): verworfen */
let z = await kampf("kai", 6470, 6440); await schlaf(500);
const start = stelle(z);
check(start && W.log().includes("Startpunkt der App verworfen"), `ohne Serverstelle: Startpunkt der App verworfen (Held bei ${start && start.map((v) => v.toFixed(1))})`);
/* 2. Melden reicht nicht: „pos“ am Bankschalter, der Held steht woanders */
sende(s, { t: "pos", x: 0, y: 0, wx: SCHALTER[0], wy: SCHALTER[1] }); await schlaf(200);
check((await bankEin()).some((t) => /näher/.test(t)), "„pos“ am Schalter gemeldet, Held woanders: „Geh näher an einen Bankschalter.“");
/* 3. Hinlaufen über die Simulation: dann geht die Bank */
const lauf = async (ziel, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { z.ws.send(JSON.stringify({ t: "lauf", x: ziel[0] - z.G.x0, y: ziel[1] - z.G.y0 })); await schlaf(600); if (ab(stelle(z), ziel) < 1.5) return true; } return false; };
const da = await lauf([SCHALTER[0], SCHALTER[1]]); /* auf den Stehplatz selbst: eine Zeile tiefer ist die Südwand der Bank (seit #572 zählt die Sicht) */
check(da, `zum Schalter gelaufen (${stelle(z) && stelle(z).map((v) => v.toFixed(1))})`);
const r = await bankEin(); check(!r.some((t) => /näher/.test(t)) && s.inv.bank && s.inv.bank.some(([g]) => g === "splitter"), "am Schalter (über die Simulation): Bank geht" + (r.length ? " – " + r.join(" | ") : ""));
/* 4. Neuverbinden an der eigenen Stelle: gilt */
let hier = stelle(z); z.ws.close(); await schlaf(2500);
z = await kampf("kai", hier[0], hier[1]); await schlaf(500);
check(ab(stelle(z), hier) < 2, "Neuverbinden an der eigenen Stelle: der Held steht dort");
/* 5. Neuverbinden mit fernem Startpunkt: verworfen, der Held bleibt an der Serverstelle */
hier = stelle(z); z.ws.send(JSON.stringify({ t: "abreise", tp: false })); await schlaf(300); z.ws.close(); await schlaf(1500);
z = await kampf("kai", 6560, 6420); await schlaf(500);
check(ab(stelle(z), hier) < 3 && ab(stelle(z), [6560, 6420]) > 20, `ferner Startpunkt (Osthof): verworfen, Held an der Serverstelle (${stelle(z) && stelle(z).map((v) => v.toFixed(1))})`);
/* 6. Durch eine echte Tür: erst hinlaufen, dann am Ziel der Tür eintreten */
check(await lauf(TUER), "zur Tür gelaufen");
z.ws.send(JSON.stringify({ t: "abreise", tp: false })); await schlaf(300); z.ws.close(); await schlaf(1500);
z = await kampf("kai", TUER_ZIEL[0], TUER_ZIEL[1]); await schlaf(500);
check(ab(stelle(z), TUER_ZIEL) < 3, `durch die Tür: Held am Ziel (${stelle(z) && stelle(z).map((v) => v.toFixed(1))})`);
/* 7. Ohne Tür woandershin springen: verworfen */
hier = stelle(z); z.ws.send(JSON.stringify({ t: "abreise", tp: false })); await schlaf(300); z.ws.close(); await schlaf(1500);
z = await kampf("kai", SCHALTER[0], SCHALTER[1] + 1); await schlaf(500);
check(ab(stelle(z), hier) < 3, "Sprung ohne Tür zurück an den Schalter: verworfen");
z.ws.close(); s.ws.close(); await schlaf(300);
W.ende("Position nur vom Server");
