/* Riftmere – Attrappe von Supabase nur für Lasttests (nie für echte Spieler).
 * Als CommonJS-Datei (läuft neben dem Spielserver im selben Prozess). Startet auf 127.0.0.1:PORT (Standard 8961). Jede Kennung "tok_bot_<n>" ist ein gültiger Testspieler mit eigener Kennung.
 * Schreibzugriffe werden angenommen und verworfen. Keine Verbindung zur echten Datenbank, keine Schlüssel. */
const { createServer } = require("node:http");
const PORT = Number(process.env.ATTRAPPE_PORT) || 8961;
const id = (n) => "00000000-0000-0000-0000-" + String(n).padStart(12, "0");
const nr = (t) => { const m = /^tok_bot_(\d+)$/.exec(t); return m ? Number(m[1]) : null; };
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const held = { geschlecht: "frau", frisur: "zopf", bart: "ohne", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert", inventar: null, quests: {}, questpunkte: 0, skill_geschick: 0, skill_staerke: 0, skill_fernkampf: 0, skill_magie: 0, skill_lp: 0, skill_defense: 0, created_at: "2026-01-01T00:00:00Z" };
createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
  const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(o === null ? "" : JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const n = nr((req.headers.authorization || "").replace("Bearer ", "")); return n !== null ? send(200, { id: id(n), is_anonymous: false, created_at: "2026-01-01T00:00:00Z" }) : send(401, {}); }
  if (req.method !== "GET" && !req.url.startsWith("/rest/v1/rpc/")) { res.writeHead(201); return res.end(); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Bot" + Number((wer(req.url) || "0").slice(-12)) }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [held]);
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(200, []); }); }).listen(PORT, "127.0.0.1", () => console.log("Attrappe läuft auf 127.0.0.1:" + PORT));
