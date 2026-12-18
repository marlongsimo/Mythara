/*
 * Riftmere – eigener Spielstand der Admin-Welt (Migration 061, server/src/adminstand.ts): die Weiche.
 * Prüft mit einer mitschreibenden Ersatz-Datenbank: Kennungen „admin:<uuid>“ erreichen das echte Konto nie (weder lesen noch schreiben),
 * Spielstand-Zugriffe landen im Admin-Dokument, Unbekanntes wird blockiert, Wertung ohne Admin-Zeilen; gewöhnliche Zugriffe unverändert.
 * Aufruf (im Ordner realtime): node test/admin-stand.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-adminstand-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../server/src/adminstand.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const A = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const ECHT = "00000000-0000-0000-0000-00000000a001", AD = A.virtuell(ECHT), ANDERER = "00000000-0000-0000-0000-00000000b002";
const log = [], dbStand = new Map();
const echteDb = async (pfad, init = {}) => { log.push({ pfad, methode: init.method || "GET", body: init.body || "" });
  if (pfad.startsWith("/rest/v1/rpg_admin_stand?user_id")) { const s = dbStand.get(ECHT); return s ? [{ stand: s }] : []; }
  if (pfad.startsWith("/rest/v1/rpg_admin_stand?on_conflict")) { const o = JSON.parse(init.body); dbStand.set(o.user_id, o.stand); return null; }
  if (pfad.startsWith("/rest/v1/rpg_held?") && pfad.includes("select=geschlecht")) return [{ geschlecht: "frau", frisur: "zopf", bart: "ohne", haarfarbe: "grau", hautfarbe: "oliv", waffe: "bogen" }];
  if (pfad.startsWith("/rest/v1/rpg_profiles")) return [{ handle: "Anna" }];
  return [{ echt: true }]; };
const sb = A.weiche(echteDb);
/** Zugriffe auf das echte Konto: alles außer rpg_admin_stand, dem einmaligen Aussehen-Lesen und den harmlosen Lesezugriffen */
const insEchte = () => log.filter((l) => !l.pfad.startsWith("/rest/v1/rpg_admin_stand") && !(l.pfad.includes("select=geschlecht") && l.methode === "GET") && !(l.pfad.startsWith("/rest/v1/rpg_profiles") && l.methode === "GET"));
const schreibt = () => log.filter((l) => l.methode !== "GET" && !l.pfad.startsWith("/rest/v1/rpg_admin_stand"));

console.log("\nKennungen");
check(AD === "admin:" + ECHT && A.istVirtuell(AD) && !A.istVirtuell(ECHT) && A.echt(AD) === ECHT && A.virtuell(AD) === AD, "admin:<uuid> ↔ echte Kennung");

console.log("\nGewöhnliche Zugriffe (Riftmere 1): unverändert durchgereicht");
{ const r = await sb(`/rest/v1/rpg_held?user_id=eq.${ANDERER}&select=*`); check(r[0].echt === true && log.at(-1).pfad.includes(ANDERER), "rpg_held eines normalen Kontos: aus der echten Datenbank");
  await sb("/rest/v1/rpc/rpg_held_inventar_setzen", { method: "POST", body: JSON.stringify({ p_user: ANDERER, p_inventar: { angelegt: {}, rucksack: [] } }) }); check(log.at(-1).pfad.endsWith("rpg_held_inventar_setzen"), "Inventar eines normalen Kontos: in die echte Datenbank"); }
log.length = 0;

console.log("\nAdmin-Kennung: Spielstand im eigenen Dokument");
{ const H = (await sb(`/rest/v1/rpg_held?user_id=eq.${AD}&select=*`))[0];
  check(H && H.waffe === "bogen" && H.geschlecht === "frau" && H.skill_lp === 0 && H.inventar === null && Object.keys(H.quests).length === 0, "erster Zugriff: frischer Stand mit Aussehen und Startwaffe des echten Helden");
  const post = (fn, a) => sb("/rest/v1/rpc/" + fn, { method: "POST", body: JSON.stringify({ p_user: AD, ...a }) });
  await post("rpg_held_inventar_setzen", { p_inventar: { angelegt: { waffe: "waldsaebel" }, rucksack: ["splitter"], merker: ["splitterstein_kielmund"] } });
  await post("rpg_held_skill_gutschrift", { p_geschick: 400, p_staerke: 0, p_fernkampf: 0, p_magie: 0, p_lp: 9000, p_defense: 0 });
  await post("rpg_held_quest_setzen", { p_quest: "b1", p_stand: "laeuft" }); await post("rpg_held_quest_abschluss_v2", { p_quest: "b2", p_xp: { magie: 50 }, p_berufe: { bergbau: 10 }, p_punkte: 1 });
  await post("rpg_held_lp_setzen", { p_lp: 33 }); await post("rpg_echtzeit_position_setzen", { p_region: "osthof", p_x: 6500, p_y: 6400 }); await post("rpg_echtzeit_held_setzen", { p_held: "schildwaechter" });
  await post("rpg_echtzeit_gutschrift", { p_ep: { schildwaechter: 12 }, p_seelen: 3, p_kampf: "x" }); await post("rpg_echtzeit_sieg", { p_ort: "weidenhain", p_kampf: "muehle" });
  const b = await sb("/rest/v1/rpc/rpg_held_boss_sieg", { method: "POST", body: JSON.stringify({ p_user: AD, p_boss: "rotmantel", p_sekunden: 42.5 }) });
  const H2 = (await sb(`/rest/v1/rpg_held?user_id=eq.${AD}&select=quests`))[0], st = A.standVon(AD);
  check(H2.inventar.angelegt.waffe === "waldsaebel" && H2.inventar.merker[0] === "splitterstein_kielmund", "Inventar und Merker: im Admin-Stand");
  check(H2.skill_geschick === 400 && H2.skill_lp === 5000 && H2.skill_magie === 50, "Skill-Gutschrift (je Aufruf höchstens 5000 wie in der Datenbank) und Quest-XP");
  check(H2.quests.b1.s === "laeuft" && H2.quests.b2.s === "fertig" && H2.questpunkte === 1 && H2.inventar.berufe.bergbau === 10, "Quests, Questpunkte und Berufe-XP");
  check(H2.lp_stand.lp === 33 && st.position.region === "osthof" && st.aktiv === "schildwaechter" && st.ep.schildwaechter === 12 && st.siege.length === 1 && b.siege === 1 && b.bestzeit === 42.5, "LP, Stelle, aktiver Held, EP, Siege, Bosssieg: im Admin-Stand");
  check((await sb(`/rest/v1/rpg_echtzeit_position?user_id=eq.${AD}&select=region,x,y`))[0].x === 6500 && (await sb(`/rest/v1/rpg_echtzeit_aktiver_held?user_id=eq.${AD}&select=held`))[0].held === "schildwaechter", "Lesen von Stelle und aktivem Held aus dem Admin-Stand");
  check(insEchte().length === 0 && schreibt().length === 0, `kein einziger Zugriff aufs echte Konto (${insEchte().map((l) => l.pfad).join(", ") || "keiner"})`); }

console.log("\nHarmlos, blockiert, Wertung");
{ log.length = 0; const p = await sb(`/rest/v1/rpg_profiles?user_id=eq.${AD}&select=handle`); check(p[0].handle === "Anna" && log.at(-1).pfad.includes("eq." + ECHT) && !log.at(-1).pfad.includes("admin:"), "Profil-Name: mit der echten Kennung gelesen");
  log.length = 0; const vor = A.blockiert;
  const r1 = await sb("/rest/v1/rpc/rpg_irgendwas_neues", { method: "POST", body: JSON.stringify({ p_user: AD }) }), r2 = await sb(`/rest/v1/rpg_bank?user_id=eq.${AD}`), r3 = await sb(`/rest/v1/rpg_held?user_id=eq.${AD}`, { method: "PATCH", body: "{}" });
  check(r1 === null && Array.isArray(r2) && r2.length === 0 && r3 === null && A.blockiert === vor + 3 && log.length === 0, "unbekannte Funktion, unbekannte Tabelle, direktes Schreiben: blockiert, nichts erreicht die Datenbank");
  await sb("/rest/v1/rpc/rpg_stat_buchen", { method: "POST", body: JSON.stringify({ p: [{ nutzer: AD, x: 1 }, { nutzer: ANDERER, x: 2 }] }) });
  check(log.length === 1 && !log[0].body.includes("admin:") && log[0].body.includes(ANDERER), "Statistik: nur die normalen Zeilen gehen durch");
  log.length = 0; const r4 = await sb("/rest/v1/rpc/rpg_sammlung_buchen", { method: "POST", body: JSON.stringify({ p: [{ user_id: AD, art: "drop" }] }) }); check(r4 === null && log.length === 0, "Sammelbuch nur mit Admin-Zeilen: gar nichts gebucht"); }

console.log("\nSichern und wieder laden");
{ log.length = 0; await A.sichernAlle(); const s = dbStand.get(ECHT);
  check(s && s.v === 1 && s.held.inventar.angelegt.waffe === "waldsaebel" && log.every((l) => l.pfad.startsWith("/rest/v1/rpg_admin_stand")), "sichernAlle: ein Dokument in rpg_admin_stand (echte Kennung als Schlüssel), sonst nichts"); }

console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
