/*
 * Riftmere – Filmmodus für Admins (#212):
 *  1. Filmkamera (client/src/welt3d/film.ts) ohne Browser: gesperrt ohne Freigabe, freie Kamera mit Tasten (der Held bekommt sie nicht),
 *     Fahrt über Wegpunkte mit Ende-Ereignis, Kreisfahrt, Zeitlupe, Namensschilder, Ausblenden mit Rückgabe, Aus setzt alles zurück.
 *  2. Server: nur ein Konto in rpg_admins bekommt { t: "film", erlaubt: true }.
 * Aufruf: node test/film.test.mjs (nach node build.mjs)
 */
import { serverBereit } from "./server-bereit.mjs";
import { build } from "esbuild"; import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
/* 1. Filmkamera */
{ const aus = mkdtempSync(tmpdir() + "/film-") + "/film.mjs"; await build({ entryPoints: ["client/src/welt3d/film.ts"], bundle: true, platform: "node", format: "esm", outfile: aus, logLevel: "error" });
  globalThis.window = new EventTarget(); const { filmAnbinden } = await import(aus); const THREE = require("three");
  const M = { ziel: new THREE.Vector3(10, 1, 20), gieren: 0, neigen: 0.9, abstand: 26, held: { x: 10, z: 20 }, schilder: { style: {} }, zeitMal: 1, film: null };
  const F = filmAnbinden(M), R = window.RIFT_FILM, ev = []; window.addEventListener("ez-film", (e) => ev.push(e.detail));
  const taste = (key, an = true) => { let gestoppt = false; const e = new Event(an ? "keydown" : "keyup"); e.key = key; e.stopImmediatePropagation = () => { gestoppt = true; }; e.preventDefault = () => {}; window.dispatchEvent(e); return gestoppt; };
  R.an(); check(!F.an && M.film === F, "ohne Freigabe des Servers bleibt der Filmmodus aus");
  window.dispatchEvent(new CustomEvent("ez-film-erlaubt", { detail: { erlaubt: true } })); R.an(); check(F.an && ev.at(-1).an && ev.at(-1).erlaubt, "Freigabe (Admin) → an, Ereignis ez-film");
  check(!taste("w"), "Tasten gehen ohne freie Kamera weiter an den Helden");
  R.frei(true); check(taste("w") === true, "freie Kamera: W wird abgefangen (der Held läuft nicht)"); const z0 = M.ziel.z; F.schritt(1); check(M.ziel.z < z0 - 7 && F.schritt(0) === true, `W schiebt das Ziel nach vorn (${z0} → ${M.ziel.z.toFixed(1)})`); taste("w", false);
  taste("e"); const y0 = M.ziel.y; F.schritt(0.5); taste("e", false); check(M.ziel.y > y0, "E hebt die Kamera");
  check(F.grenzen().abstand[1] === 160 && F.grenzen().neigen[0] < 0.1, "im Filmmodus weitere Grenzen für Abstand und Neigung");
  const p = R.pose(); check(["x", "y", "z", "gieren", "neigen", "abstand"].every((k) => typeof p[k] === "number"), "pose() liefert x, y, z, gieren, neigen, abstand");
  const ziel = { x: p.x + 40, y: p.y + 10, z: p.z, gieren: p.gieren + 1, neigen: 0.5, abstand: 12 }; R.fahrt([p, ziel], 4); for (let i = 0; i < 20; i++) F.schritt(0.1);
  const mitte = M.ziel.x; for (let i = 0; i < 25; i++) F.schritt(0.1);
  check(mitte > p.x && mitte < ziel.x && Math.abs(M.ziel.x - ziel.x) < 1e-6 && Math.abs(M.abstand - 12) < 1e-6, `Fahrt: unterwegs dazwischen (${mitte.toFixed(1)}), am Ende genau am Ziel`);
  check(ev.some((d) => d.fahrt === "ende"), "Fahrt-Ende als ez-film { fahrt: \"ende\" }");
  R.frei(false); R.kreis({ tempo: 0.5 }); const g0 = M.gieren; check(F.schritt(1) === false && Math.abs(M.gieren - g0 - 0.5) < 1e-9, "Kreisfahrt: dreht um den Helden (das Ziel folgt weiter dem Helden)");
  R.zeitlupe(0.25); check(M.zeitMal === 0.25, "Zeitlupe setzt nur den Darstellungstakt (zeitMal)"); R.zeitlupe(0); check(M.zeitMal === 0.05, "Zeitlupe begrenzt (mindestens 0,05)");
  const a = R.ausblenden({ hud: true, namen: true }); check(a.hud && a.namen && !a.chat && M.schilder.style.visibility === "hidden" && ev.at(-1).aus.hud, "ausblenden gibt den Stand zurück und meldet ihn; Namensschilder aus");
  R.fahrt([{ x: NaN }], 3); check(!ev.at(-1).fahrt || ev.at(-1).fahrt === false, "ungültige Wegpunkte werden ignoriert");
  { const r = R.ausruestung({ waffe: "ritterschwert", kopf: "ritterschwert", brust: null }); check(r && r.waffe === "ritterschwert" && !("kopf" in r) && r.brust === null, "Ausrüstung zur Ansicht: nur passende Gegenstände je Platz (Schwert nicht auf dem Kopf), null = leer");
    check(R.ausruestung(null) === null, "Ausrüstung zur Ansicht zurücknehmen"); R.ausruestung({ waffe: "ritterschwert" }); }
  { const bef = []; globalThis.window.addEventListener("ez-film-befehl", (e) => bef.push(e.detail)); R.unverwundbar(true); R.angriff(true); R.angriff(false); check(bef.length === 3 && bef[0].t === "film_unverwundbar" && bef[0].an === true && bef[1].t === "film_angriff" && bef[2].an === false, "Film: unverwundbar(true) und angriff(true/false) schicken ihre Befehle an den Server"); }
  { check(R.pet("nagbert") === "nagbert" && R.pet("gibtsnicht") === "nagbert", "Film-Pet: nur echte Pet-Ids"); check(R.pet(null) === null, "Film-Pet: null = keins"); check(R.pet(undefined) === undefined, "Film-Pet: undefined = das echte"); }
  R.aus(); check(!F.an && !F.frei && M.zeitMal === 1 && M.schilder.style.visibility === "" && !taste("w"), "Aus: alles zurück (Zeit normal, Namen sichtbar, Tasten wieder beim Helden)");
  window.dispatchEvent(new CustomEvent("ez-film-erlaubt", { detail: { erlaubt: false } })); R.an(); check(!F.an, "Freigabe entzogen → bleibt aus"); }
/* 1b. Ausrüstung zur Ansicht und Statisten (Sim) */
{ const { Sim, KARTEN, FEIN, setzeKarte, kampfwerte, startAusruestung, NULL_XP, DT, STATISTEN_MAX } = await import("./sim.gebaut.mjs");
  setzeKarte(KARTEN.kreuzwald, FEIN); const s = Sim.welt(5, undefined, true); const h = s.nach(s.beitreten("schildwaechter", 0, { x: 112, y: 6 }, kampfwerte({ ...NULL_XP }, startAusruestung("schwert"), 0)));
  const ids = s.statisten("bandit_dolch", { x: h.x + 3, y: h.y }, 3); check(ids.length === 3 && ids.every((id) => s.nach(id).statist), "3 Statisten erscheinen beim Helden");
  check(s.statisten("bandit_dolch", h, 500).length + 3 <= STATISTEN_MAX && s.statisten("gibtsnicht", h, 1).length === 0, `höchstens ${STATISTEN_MAX} je Zone, unbekannte Art: keine`);
  s.ev.length = 0; for (let i = 0; i < Math.round(5 / DT); i++) s.schritt(); check(ids.every((id) => !s.nach(id).zielId), "Statisten greifen nicht von sich aus an (keine Aggro)");
  const z = s.nach(ids[0]), xp0 = JSON.stringify(h.xpNeu), b0 = s.besiegt; s.weltZeit = s.weltZeit || 1; s.ev.length = 0; s.zf = () => 0.999; h.kw.angriff.nah = 1e6; h.kw.waffe.schaden = [50, 50];
  for (let i = 0; i < 5 && !z.tot; i++) s.treffen(h, z, { grund: 1, art: "nah" });
  check(z.tot && s.besiegt === b0 && JSON.stringify(h.xpNeu) === xp0 && !s.ev.some((e) => ["beute", "erlegt", "beteiligt", "splitter", "ep", "boss"].includes(e.a)), "Statist besiegt: keine Beute, keine XP, kein Sieg, keine Splitter");
  for (let i = 0; i < Math.ceil(2 / s.dt); i++) s.schritt(); /* nach der Liegezeit (1,5 s, 17.12.) */ check(!s.nach(ids[0]), "besiegter Statist verschwindet (kehrt nicht wieder)");
  const st = s.nach(ids[1]); st.kw = undefined; h.lp = 1; delete s.zf; s.ev.length = 0; for (let i = 0; i < 10; i++) s.abziehen ? 0 : 0; s["abziehen"](h, 99, st); check(h.lp === 1 && !h.tot, "Statisten töten keinen Helden (bleibt bei 1 LP)");
  check(s.statistenWeg() >= 1 && (s.schritt(), !s.wesen.some((w) => w.statist && !w.tot)), "statistenWeg: alle weg"); }
/* 1c. Sim ohne Wertung (Admin-Welt) */
{ const { Sim, KARTEN, FEIN, setzeKarte, kampfwerte, startAusruestung, NULL_XP } = await import("./sim.gebaut.mjs");
  setzeKarte(KARTEN.kreuzwald, FEIN); const s = Sim.welt(6, undefined, true); s.ohneWertung = true; const h = s.nach(s.beitreten("schildwaechter", 0, { x: 112, y: 6 }, kampfwerte({ ...NULL_XP }, startAusruestung("schwert"), 0)));
  const g = s.wesen.find((w) => !w.held && /bandit/.test(w.typ)); g.x = h.x + 1; g.y = h.y; s.zf = () => 0.999; h.kw.angriff.nah = 1e6; h.kw.waffe.schaden = [50, 50]; s.ev.length = 0; const xp0 = JSON.stringify(h.xpNeu);
  for (let i = 0; i < 5 && !g.tot; i++) s.treffen(h, g, { grund: 1, art: "nah" });
  check(g.tot && JSON.stringify(h.xpNeu) === xp0 && !s.ev.some((e) => ["beute", "erlegt", "beteiligt", "splitter", "boss"].includes(e.a)), "Admin-Welt: Gegner besiegt – keine Beute, XP, Splitter oder Siege");
  check(s.wiederkehr.some((q) => q.w === g), "Admin-Welt: der Gegner kehrt wieder (die Welt bleibt belebt)");
  h.lp = 2; s["abziehen"](h, 50, g); check(h.lp === 1 && !h.tot, "Admin-Welt: Helden fallen nicht unter 1 LP (kein Tod, keine Todesstrafe)"); }
/* 2. Server: Freigabe nur für Admins */
{ const A = "00000000-0000-0000-0000-00000000a001", B = "00000000-0000-0000-0000-00000000b002", C = "00000000-0000-0000-0000-00000000c003", NUTZER = { ["tok_anna_" + "x".repeat(30)]: A, ["tok_ben__" + "x".repeat(30)]: B, ["tok_carl_" + "x".repeat(30)]: C }, NAME = { [A]: "Anna", [B]: "Ben", [C]: "Carla" };
  const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
  const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
    if (req.url.startsWith("/rest/v1/rpg_admins")) return send(200, wer(req.url) === A ? [{ user_id: A }] : []);
    if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, NAME[wer(req.url)] ? [{ handle: NAME[wer(req.url)] }] : []);
    if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [{ geschlecht: "mann", frisur: "kurz", bart: "ohne", haarfarbe: "braun", hautfarbe: "hell", waffe: "schwert", inventar: null, quests: {} }]);
    if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
    send(200, []); }); }).listen(8991);
  const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8992", SPIELTAKT_WELTEN: "admin", SUPABASE_URL: "http://localhost:8991", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
  await serverBereit(srv, 8992);
  const spieler = (token) => new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8992/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }), s = { ws, alle: [] };
    ws.on("message", (r) => s.alle.push(JSON.parse(String(r)))); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(s); }); });
  try { const a = await spieler("tok_anna_" + "x".repeat(30)), b = await spieler("tok_ben__" + "x".repeat(30)); await new Promise((r) => setTimeout(r, 2500));
    check(a.alle.some((m) => m.t === "ich") && a.alle.some((m) => m.t === "film" && m.erlaubt === true), "Admin (Anna, in rpg_admins) bekommt { t: \"film\", erlaubt: true }");
    check(b.alle.some((m) => m.t === "ich") && !b.alle.some((m) => m.t === "film"), "kein Admin (Ben): keine Freigabe");
    const zone = (token) => new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8992/?kampf=welt_osthof&ort=welt_osthof&lx=70.5&ly=14.5", { origin: "http://localhost:8765" }), Z = { ws, w: [] };
      ws.on("message", (r) => { const m = JSON.parse(String(r)); if (m.t === "z") Z.w = m.z.w; }); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(Z); }); });
    const za = await zone("tok_anna_" + "x".repeat(30)), zb = await zone("tok_ben__" + "x".repeat(30)); await new Promise((r) => setTimeout(r, 2500));
    const zahl = (Z) => Z.w.filter((e) => e[1] === 0 && e[2] === "bandit_dolch").length, a0 = zahl(za);
    check(za.w.filter((e) => e[1] === 1).length === 2, "Gegenprobe: in Riftmere 1 sehen sich Anna und Ben in derselben Kampfzone");
    zb.ws.send(JSON.stringify({ t: "film_statisten", art: "bandit_dolch", anzahl: 4 })); await new Promise((r) => setTimeout(r, 800)); check(zahl(za) === a0, "kein Admin (Ben): Statisten-Befehl wirkt nicht");
    za.ws.send(JSON.stringify({ t: "film_statisten", art: "bandit_dolch", anzahl: 4 })); await new Promise((r) => setTimeout(r, 800)); check(zahl(za) === a0 + 4, `Admin (Anna): 4 Statisten erscheinen (${a0} → ${zahl(za)})`);
    za.ws.send(JSON.stringify({ t: "film_statisten_weg" })); await new Promise((r) => setTimeout(r, 800)); check(zahl(za) === a0, "Admin: Statisten wieder weg");
    za.ws.close(); zb.ws.close(); a.ws.close(); b.ws.close(); await new Promise((r) => setTimeout(r, 1500));
    /* 3. Admin-Welt „Riftmere Admin“ */
    const weltSpieler = (token, wahl) => new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8992/?welt=1&ort=waldmark" + (wahl ? "&weltid=" + wahl : ""), { origin: "http://localhost:8765" }), x = { ws, alle: [] };
      ws.on("close", code => { x.code = code; });
      ws.on("message", (r) => x.alle.push(JSON.parse(String(r)))); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(x); }); });
    const A2 = await weltSpieler("tok_anna_" + "x".repeat(30), "admin"), abgewiesen = await weltSpieler("tok_ben__" + "x".repeat(30), "admin"), C2 = await weltSpieler("tok_carl_" + "x".repeat(30), ""); await new Promise((r) => setTimeout(r, 2500));
    const wid = (x) => (x.alle.find((m) => m.t === "weltid") || {}).id, ichId = (x) => (x.alle.find((m) => m.t === "ich") || {}).id;
    check(wid(A2) === "admin" && A2.alle.some((m) => m.t === "film" && m.studio === true), "Admin wählt Riftmere Admin: drin, Filmmodus gleich an (studio)");
    check(abgewiesen.code === 4403 && !wid(abgewiesen) && !ichId(abgewiesen), "kein Admin: Adminwahl abgewiesen, kein Wechsel nach Riftmere 1");
    const B2 = await weltSpieler("tok_ben__" + "x".repeat(30), "");
    await new Promise((r) => setTimeout(r, 1200));
    check(wid(B2) === "beta", "Ben kann Riftmere 1 weiterhin ausdrücklich betreten");
    for (const x of [A2, B2, C2]) x.ws.send(JSON.stringify({ t: "pos", x: 50, y: 50, wx: 6000, wy: 6000 })); await new Promise((r) => setTimeout(r, 2500));
    const sieht = (x, id) => x.alle.some((m) => m.t === "spieler" && (m.liste || []).some((o) => o && o.i === id));
    check(sieht(B2, ichId(C2)) && sieht(C2, ichId(B2)), "Gegenprobe: Ben und Carla (beide Riftmere 1) sehen sich");
    check(!sieht(B2, ichId(A2)) && !sieht(A2, ichId(B2)) && !sieht(C2, ichId(A2)), "Riftmere 1 und Riftmere Admin sehen sich nicht (gleiche Stelle)");
    const vor = A2.alle.length; A2.ws.send(JSON.stringify({ t: "holz", tat: "start", id: "x" })); A2.ws.send(JSON.stringify({ t: "berg", tat: "start", id: "x" })); A2.ws.send(JSON.stringify({ t: "aufheben", id: "x" })); await new Promise((r) => setTimeout(r, 800));
    check(A2.alle.slice(vor).filter((m) => m.t === "chat" && /Riftmere Admin geht das nicht/.test(m.text || "")).length === 0, "Admin-Welt: Holz, Erz und Bodenbeute erlaubt (Weltzustand je Welt, 07.12. – test/weltzustand.test.mjs prüft die Trennung)");
    { const v2 = A2.alle.length, vB = B2.alle.length; A2.ws.send(JSON.stringify({ t: "handel", tat: "anfrage", an: ichId(B2) })); await new Promise((r) => setTimeout(r, 800));
      check(!B2.alle.slice(vB).some((m) => m.t === "handel") && A2.alle.slice(v2).some((m) => m.t === "handel" && m.tat === "nein"), "Migration 061: Handel über die Weltgrenze (Admin → Riftmere 1) abgelehnt"); }
    /* 3b. Teleport-Menü (Wunsch des Nutzers 07.12.): nur Admins in der Admin-Welt */
    { const antwort = async (x, m, t) => { const vor = x.alle.length; x.ws.send(JSON.stringify(m)); await new Promise((r) => setTimeout(r, 700)); return x.alle.slice(vor).find((n) => n.t === t); };
      const L = await antwort(A2, { t: "admin_ziele" }, "admin_ziele"), kat = new Set(((L && L.liste) || []).map((z) => z.kategorie));
      check(L && L.ok && ["stadt", "region", "splitterstein", "boss"].every((k) => kat.has(k)) && L.liste.every((z) => z.x === undefined), `Admin in der Admin-Welt: Zielliste mit Städten, Regionen, Splittersteinen und Bossen (${L && L.liste ? L.liste.length : 0} Ziele, ohne Koordinaten)`);
      const boss = L && L.liste.find((z) => z.kategorie === "boss"), T = boss && await antwort(A2, { t: "admin_teleport", id: boss.id }, "admin_teleport");
      check(T && T.ok && typeof T.x === "number" && typeof T.y === "number" && T.name === boss.name, `Admin: Teleport zu ${boss && boss.name} – der Server setzt die Stelle (${T && T.x}, ${T && T.y})`);
      const U = await antwort(A2, { t: "admin_teleport", id: "boss:gibtsnicht" }, "admin_teleport"); check(U && !U.ok, "unbekanntes Ziel: abgelehnt");
      const NB = await antwort(B2, { t: "admin_teleport", id: boss ? boss.id : "x" }, "admin_teleport"), NC = await antwort(C2, { t: "admin_ziele" }, "admin_ziele");
      check(NB && !NB.ok && !("x" in NB) && NC && !NC.ok && !NC.liste, "kein Admin (Ben, Carla in Riftmere 1): weder Liste noch Teleport"); }
    const zone2 = (token) => new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8992/?kampf=welt_osthof&ort=welt_osthof&lx=70.5&ly=14.5", { origin: "http://localhost:8765" }), Z = { ws, w: [] };
      ws.on("message", (r) => { const m = JSON.parse(String(r)); if (m.t === "z") { Z.w = m.z.w; Z.n = (Z.n || 0) + 1; } }); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(Z); }); });
    const ZA = await zone2("tok_anna_" + "x".repeat(30)), ZB = await zone2("tok_ben__" + "x".repeat(30)); await new Promise((r) => setTimeout(r, 2500));
    const helden = (Z) => Z.w.filter((e) => e[1] === 1).length;
    { ZA.n = 0; ZB.n = 0; await new Promise((r) => setTimeout(r, 2000)); check(ZA.n >= 3 && ZA.n <= 6 && ZB.n >= 30, `SPIELTAKT_WELTEN=admin: Admin-Welt 2 Zustände/s (${ZA.n} in 2 s), Riftmere 1 unverändert 20/s (${ZB.n} in 2 s)`); }
    check(helden(ZA) === 1 && helden(ZB) === 1, `eigene Kampfzonen: an derselben Stelle sieht jeder nur sich (Admin ${helden(ZA)}, Ben ${helden(ZB)})`);
    for (const x of [ZA, ZB, A2, B2, C2]) x.ws.close(); await new Promise((r) => setTimeout(r, 1500));
    { const A3 = await weltSpieler("tok_anna_" + "x".repeat(30), ""); await new Promise((r) => setTimeout(r, 2500)); const vor = A3.alle.length; A3.ws.send(JSON.stringify({ t: "admin_teleport", id: "region:waldmark" })); A3.ws.send(JSON.stringify({ t: "admin_ziele" })); await new Promise((r) => setTimeout(r, 800));
      const neu = A3.alle.slice(vor).filter((m) => m.t === "admin_teleport" || m.t === "admin_ziele");
      check((A3.alle.find((m) => m.t === "weltid") || {}).id === "beta" && neu.length === 2 && neu.every((m) => !m.ok && !m.liste && !("x" in m)), "Admin (Anna) in Riftmere 1: kein Teleport-Menü (nur in der Admin-Welt)"); A3.ws.close(); } } finally { srv.kill(); sb.close(); } }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
