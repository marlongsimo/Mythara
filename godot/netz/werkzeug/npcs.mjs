// Erzeugt netz/npcs.json aus realtime/shared (Händler aus laeden.ts, Figuren der Quests aus quests.ts) – nicht von Hand ändern.
// Feste Figuren ohne Bedingung; Figuren, die erst mit einem Queststand kommen („kommt“), tragen bedingt=true (die Welt kann sie auslassen).
// Start (aus godot): node netz/werkzeug/npcs.mjs   (braucht realtime/node_modules)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const { buildSync } = req("esbuild");
const lade = (f) => { const o = buildSync({ entryPoints: [path.join(rt, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const U = 6400, aus = {}, blick = (b) => (Array.isArray(b) ? Math.round(Math.atan2(b[1], b[0]) * 1000) / 1000 : 0);
for (const L of Object.values(lade("shared/laeden.ts").LAEDEN)) if (L.haendler && Number.isFinite(L.x) && !String(L.id).startsWith("kontor_"))   /* Kontor-Läden (Ring der Waage): die Schreiberin steht schon als Kontor-Figur da, Langdruck „Laden ansehen“ (figurenmenue.kontor_laden) */
  aus["laden_" + L.id] = { art: L.modell || "npc", name: L.haendler, laden: L.id, x: L.x - U, y: L.y - U, blick: blick(L.blick), richtung: L.blick || [0, 1] };
for (const Q of lade("shared/quests.ts").QUESTS) for (const f of Q.figuren || []) if (!aus[f.id] && Number.isFinite(f.x))
  aus[f.id] = { art: f.modell || "npc", name: f.name, quest: Q.id, x: f.x - U, y: f.y - U, blick: blick(f.blick), richtung: f.blick || [0, 1], bedingt: Boolean(f.kommt), wandert: Boolean(f.wandert) };
/* Nia am Salon (shared/salon.ts SALON_FIGUREN): Kennzeichen „salon“ (HUD salonrede.gd), kein laden/quest */
for (const F of lade("shared/salon.ts").SALON_FIGUREN || []) aus[F.id] = { art: F.modell, name: F.name, salon: F.salon, x: F.x - U, y: F.y - U, blick: blick(F.blick), richtung: F.blick };
/* Händler hinter dem Tresen der Kontore (welt/npc_orte.json, Gruppe „kontor_haendler“, Welt #596): Kennzeichen „kontor“ = Schalter aus stationen_orte.json (Antippen öffnet das Kontor) */
const orte = JSON.parse(fs.readFileSync(path.join(rt, "welt/npc_orte.json"), "utf8"));
for (const [id, k] of Object.entries(orte.kontor_haendler || {})) if (k && Number.isFinite(k.x) && Number.isFinite(k.y))
  aus["kontor_" + id] = { art: k.modell || "npc", name: k.name, rolle: k.rolle || "", kontor: k.kontor || "", vor: Array.isArray(k.vor) ? [k.vor[0] - U, k.vor[1] - U] : null,
    spruch: k.spruch && k.spruch_en ? `${k.spruch} | ${k.spruch_en}` : k.spruch || "", x: k.x - U, y: k.y - U, blick: blick(k.blick), richtung: k.blick || [0, 1] };
/* Jagdmeisterinnen neben den Jagdtafeln (welt/npc_orte.json, Gruppe „jagdmeisterinnen“, Welt #602): Kennzeichen „jagdtafel“ (Antippen öffnet den Jagdmarken-Laden).
   Gibt es die Figur schon aus den Quests (quest_jagd.ts, gleiche Kennung), bekommt sie nur die Felder dazu – keine doppelte Figur. */
const orteJ = JSON.parse(fs.readFileSync(path.join(rt, "welt/npc_orte.json"), "utf8"));
for (const [id, k] of Object.entries(orteJ.jagdmeisterinnen || {})) if (k && Number.isFinite(k.x) && Number.isFinite(k.y) && k.tafel && (k.oeffnet || "jagdmarken") === "jagdmarken") {
  const zus = { jagdtafel: k.tafel, vor: Array.isArray(k.vor) ? [k.vor[0] - U, k.vor[1] - U] : null, spruch: k.spruch && k.spruch_en ? `${k.spruch} | ${k.spruch_en}` : k.spruch || "" };
  if (aus[id]) Object.assign(aus[id], zus);
  else aus[id] = { art: k.modell || "npc", name: k.name, ...zus, x: k.x - U, y: k.y - U, blick: blick(k.blick), richtung: k.blick || [0, 1] }; }
/* Sätze für Figuren ohne eigenen Quest-Dialog (welt/npc_orte.json, Gruppe „sprueche“, Welt 16.12.): „Sprechen bringt immer etwas“ – Spruch als „DE | EN“; ein schon gesetzter Spruch (Kontor, Jagdmeisterin) bleibt */
for (const [id, k] of Object.entries(orteJ.sprueche || {})) if (aus[id] && k && k.spruch && !aus[id].spruch) aus[id].spruch = k.spruch_en ? `${k.spruch} | ${k.spruch_en}` : k.spruch;
/* Figuren, die erst der neue App-Build kann (Kontor-Händler, Jagdmeisterinnen, Liam der Grotte): eigene Datei netz/npcs_neu.json, die nur der neue Code liest.
   So zeigt eine ältere App (Build 114) sie nach dem Nachladen nicht – sie könnte mit ihnen nichts anfangen (Leitstelle/Nutzer 16.12.). */
const NUR_NEU = new Set(["lichterhueter_liam"]);
const neu = {};
for (const [id, n] of Object.entries(aus)) if (n.kontor || n.jagdtafel || NUR_NEU.has(id)) { neu[id] = n; delete aus[id]; }
fs.writeFileSync(path.join(hier, "../npcs_neu.json"), JSON.stringify(neu));
fs.writeFileSync(path.join(hier, "../npcs.json"), JSON.stringify(aus));
console.log("npcs.json:", Object.keys(aus).length, "Figuren, npcs_neu.json:", Object.keys(neu).length, "Figuren,", Object.values(aus).filter((n) => n.bedingt).length, "bedingt");
