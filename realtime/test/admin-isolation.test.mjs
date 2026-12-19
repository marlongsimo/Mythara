/** Echter dedizierter Adminprozess, ausschließlich mit protokollierender Loopback-Datenbank.
 * Aufruf nach dem Serverbau aus realtime: node test/admin-isolation.test.mjs */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { setTimeout as pause } from "node:timers/promises";
import WebSocket from "ws";
import { serverBereit } from "./server-bereit.mjs";

const origin = "http://localhost:8765";
const welt = "welt=1&ort=waldmark", admin = welt + "&weltid=admin";
const kampf = "kampf=welt_osthang&ort=welt_osthang&lx=24&ly=142"; // Testplatz nahe der Moorleiche
const ids = new Map(["anna", "ben", "gast", "rolle", "fremd", "ausfall", "defekt"]
  .map((name, i) => [name, "00000000-0000-0000-0000-00000000a00" + i]));
const token = name => name ? "test_anmeldung_lokal_" + name : "";
const log = [], verboten = [], verbindungen = new Set();
const db = createServer(async (req, res) => {
  let text = "";
  for await (const teil of req) text += teil;
  const url = new URL(req.url, "http://localhost");
  const id = url.searchParams.get("user_id")?.replace(/^eq\./, "");
  const pfad = url.pathname;
  const eintrag = { pfad, methode: req.method, id, text };
  log.push(eintrag);
  function antwort(status, daten) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(daten));
  }
  if (req.method === "GET") {
    if (pfad === "/auth/v1/user") {
      const konto = [...ids].find(([name]) => req.headers.authorization === "Bearer " + token(name));
      return konto ? antwort(200, { id: konto[1], is_anonymous: konto[0] === "gast" }) : antwort(401, {});
    }
    if (pfad === "/rest/v1/rpg_admins") {
      if (id === ids.get("rolle")) return antwort(503, {});
      if (id === ids.get("ben")) return antwort(200, []);
      return antwort(200, [{ user_id: id === ids.get("fremd") ? ids.get("anna") : id }]);
    }
    if (pfad === "/rest/v1/rpg_admin_stand") {
      if (id === ids.get("ausfall")) return antwort(503, {});
      if (id === ids.get("defekt")) return antwort(200, [{ stand: { v: 1 } }]);
      if (id === ids.get("anna")) return antwort(200, []);
    }
    if (pfad === "/rest/v1/rpg_profiles" && id === ids.get("anna")) return antwort(200, [{ handle: "Anna" }]);
  }
  if (req.method === "POST" && req.url === "/rest/v1/rpg_admin_stand?on_conflict=user_id"
      && JSON.parse(text).user_id === ids.get("anna")) return antwort(201, {});
  // Jede reguläre Spielstandabfrage, RPC, Kontolöschung und jeder andere Schreibweg ist ein Fehler.
  verboten.push(eintrag);
  antwort(403, {});
});
db.listen(0, "127.0.0.1");
await once(db, "listening");
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
await new Promise(resolve => probe.close(resolve));
const host = "127.0.0.1:" + port;
const srv = spawn(process.execPath, ["server/dist/server.js"], {
  env: { PORT: String(port), WELT: "admin", WELT_NAME: "admin", GAESTE: "an",
    SUPABASE_URL: "http://127.0.0.1:" + db.address().port, SUPABASE_SERVICE_KEY: "sb_secret_test",
    ERLAUBTE_HERKUNFT: origin }, stdio: ["ignore", "pipe", "pipe"]
});
let diagnose = "";
for (const strom of [srv.stdout, srv.stderr]) strom.on("data", d => { diagnose += d; });

function anmelden(query, name) {
  const ws = new WebSocket("ws://" + host + "/?" + query, { origin });
  verbindungen.add(ws);
  const x = { ws, nachrichten: [] };
  ws.on("open", () => ws.send(JSON.stringify({ t: "anmeldung", token: token(name), geraet: "probe-" + name })));
  ws.on("message", roh => x.nachrichten.push(JSON.parse(String(roh))));
  ws.on("close", code => { x.code = code; verbindungen.delete(ws); });
  ws.on("error", err => { x.fehler = err; });
  return x;
}
async function bis(test, fall) {
  for (let i = 0; i < 250; i++) {
    if (test()) return;
    await pause(25);
  }
  assert.fail("Zeitüberschreitung: " + fall);
}
async function ablehnen(query, name, code) {
  const x = anmelden(query, name);
  await bis(() => x.code, query + " " + name);
  assert.ifError(x.fehler);
  assert.equal(x.code, code, query + " " + name);
  assert(!x.nachrichten.some(m => ["ich", "weltid", "inventar", "z", "admin_stand"].includes(m.t)));
}
function post(pfad, name) {
  return fetch("http://" + host + pfad, { method: "POST", headers: { origin, authorization: "Bearer " + token(name),
    "content-type": "application/json" }, body: JSON.stringify({ passwort: "nur-test", absagen: true }),
    signal: AbortSignal.timeout(5000) });
}
try {
  await serverBereit(srv, port);
  for (const wahl of ["", "&weltid=beta", "&weltid=admin&weltid=beta"]) await ablehnen(welt + wahl, "anna", 4403);
  await ablehnen(admin, "", 4403);
  for (const name of ["ben", "rolle", "fremd"]) await ablehnen(admin, name, 4403);
  for (const name of ["gast", "unbekannt"]) await ablehnen(admin, name, 4401);
  assert(!log.some(e => e.pfad.includes("rpg_admin_stand")));
  for (const name of ["ausfall", "defekt"]) await ablehnen(admin, name, 1011);
  await ablehnen(kampf, "anna", 4403);
  await ablehnen(kampf, "ben", 4403);
  await ablehnen("warte=1&raum=ABCD", "anna", 4403);
  assert.equal((await (await post("/konto/welten", "ben")).json()).welten.length, 0);
  assert.deepEqual((await (await post("/konto/welten", "anna")).json()).welten.map(w => w.id), ["admin"]);
  assert.equal((await post("/konto/belegt", "ben")).status, 403);
  for (const pfad of ["/konto/loeschen", "/update", "/herkunft", "/werkstatt/werte"]) {
    assert.equal((await post(pfad, "anna")).status, 403, pfad);
  }
  assert(!log.some(e => e.methode !== "GET"));
  assert.deepEqual(verboten, []);
  // Positivkontrolle: Anmeldung, echter Kampf und echte Speicherung dürfen nicht pauschal blockiert sein.
  const a = anmelden(admin, "anna");
  await bis(() => a.nachrichten.some(m => m.t === "weltid" && m.id === "admin"), "Adminwelt");
  const k = anmelden(kampf, "anna");
  await bis(() => k.nachrichten.some(m => m.t === "z"), "Kampf");
  const aufstehen = () => k.nachrichten.filter(m => m.t === "z").flatMap(m => (m.z || m).ev || []).filter(e => e.fx === "aufstehen");
  await bis(() => aufstehen().length > 0, "Aufstehen am Osthang");
  await pause(1200);
  const impulse = aufstehen();
  assert(impulse.every(e => e.a === "flackern" && e.b === "Rise"));
  assert.equal(new Set(impulse.map(e => e.id)).size, impulse.length);
  console.log("Osthang: Rise für", impulse.length, "Moorleichen, keine Wiederholung");
  a.ws.send(JSON.stringify({ t: "admin_stand", tat: "skill", skill: "magie", level: 55 }));
  await bis(() => a.nachrichten.some(m => m.t === "admin_stand" && m.ok && m.stand.skills.magie === 55), "Admin-Skill");
  a.ws.close();
  await bis(() => k.code, "Kampfende nach Weltabmeldung");
  assert.equal(k.code, 4403);
  await bis(() => log.some(e => e.methode === "POST" && JSON.parse(e.text).stand?.v === 1), "Adminstand speichern");
  assert.deepEqual(verboten, []);
  console.log("Admin-Isolation: Zugang, Ausfälle, Konto, Kampf und persistenter Schreibweg geprüft");
} catch (fehler) {
  console.error(diagnose, log.map(e => e.methode + " " + e.pfad));
  throw fehler;
} finally {
  for (const ws of verbindungen) ws.terminate();
  srv.kill();
  db.close();
  db.closeAllConnections();
}
