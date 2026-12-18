// Godot-Netz – Testaufbau ohne Hetzner (die Cloud lässt keine WebSockets nach außen): der ECHTE Spielserver läuft lokal
// (realtime/server, SPIELTAKT=an) gegen diese kleine Supabase-Attrappe. Anmelden/Registrieren macht der Godot-Client gegen das
// echte Supabase (nur Publishable Key); die Attrappe reicht nur die Token-Prüfung (/auth/v1/user) an das echte Supabase weiter.
// Start: node netz/test/supabase_attrappe.mjs [port=8799]   Danach Server: siehe netz/LIESMICH.md
import { createServer } from "node:http";
const SB = "https://jxtxatmydlfemzjeupri.supabase.co", KEY = "sb_publishable_5n9mj2rEONDIJC4oZXCrdw_FXi6JvJ_";
const port = Number(process.argv[2]) || 8799, AKTIV = {}, STELLE = {}, PROFIL = {};
const wer = (url) => (url.match(/user_id=eq\.([0-9a-f-]+)/) || [])[1];
createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", async () => {
  const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  try {
    if (req.url === "/auth/v1/user") { const r = await fetch(SB + "/auth/v1/user", { headers: { apikey: KEY, authorization: req.headers.authorization || "" } });
      const u = await r.json().catch(() => ({})); if (u && u.id && u.email) PROFIL[u.id] = PROFIL[u.id] || "Test" + u.id.slice(0, 5); return send(r.status, u); }
    if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, PROFIL[wer(req.url)] ? [{ handle: PROFIL[wer(req.url)] }] : []);
    if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held")) return send(200, AKTIV[wer(req.url)] ? [{ held: AKTIV[wer(req.url)] }] : []);
    if (req.url === "/rest/v1/rpc/rpg_echtzeit_held_setzen") { const a = JSON.parse(b); AKTIV[a.p_user] = a.p_held; return send(200, { ok: true, held: a.p_held }); }
    if (req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, STELLE[wer(req.url)] ? [STELLE[wer(req.url)]] : []);
    if (req.url === "/rest/v1/rpc/rpg_echtzeit_position_setzen") { const a = JSON.parse(b); STELLE[a.p_user] = { region: a.p_region, x: a.p_x, y: a.p_y }; return send(200, { ok: true }); }
    if (req.url.startsWith("/rest/v1/rpc/")) return send(200, { ok: true });
    if (req.method === "GET") return send(200, []);
    send(200, {});
  } catch (e) { send(500, { message: String(e) }); } }); }).listen(port, () => console.log("Supabase-Attrappe auf", port));
