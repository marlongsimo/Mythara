/*
 * Riftmere – Handelskontor auf dem Server (server/src/markt.ts, shared/kontor.ts; Datenbank: Migration 067, eigener SQL-Test supabase/tests/067_rpg_markt_test.sql).
 * Ohne Server-Verbindung; die Datenbank-Funktionen ahmt ein kleines Modell hier nach (Abgleich zum älteren Preis, Ablage, 6 Plätze).
 * Geprüft: nur am Kontor (mit Wand-/Sichtprüfung), nur mit Konto, Schalter; Ware/Splitter werden beim Einstellen zurückgehalten und bei einem Fehler
 * der Datenbank zurückgegeben; Abholen in Rucksack (als Lagerschein) oder Bank, was nicht passt, bleibt in der Ablage; Meldungen an die Beteiligten;
 * Admin-Welt: echte Kennung, eigener Markt; nicht Handelbares abgelehnt; Bestand bleibt gleich.
 * Aufruf (im Ordner realtime): node test/markt.test.mjs
 */
process.env.ANKERHOLM = "0"; process.env.HANDELSKONTOR = "an"; process.env.LAGERSCHEIN = "an";
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import path from "node:path"; import fs from "node:fs";
const HIER = path.dirname(fileURLToPath(import.meta.url)), AUS = path.join(HIER, "markt.gebaut.mjs");
await build({ stdin: { contents: `export * as I from "../server/src/inventar.ts"; export * as M from "../server/src/markt.ts"; export * as K from "../shared/kontor.ts"; export { RUCKSACK_PLAETZE } from "../shared/gegenstaende.ts";`, resolveDir: HIER, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const { I, M, K, RUCKSACK_PLAETZE } = await import(AUS + "?" + Date.now()); fs.unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; return ok; };

/* ein Kontor zum Testen (die echten setzt die Werkstatt in welt/stationen_orte.json): am Stehplatz des linken Waldmark-Bankschalters (frei, in der Bank) */
K.KONTORE.push({ id: "test_kontor", name: "Testkontor", x: 6457.6, y: 6427.1 });
const AM = { wx: 6457.6, wy: 6427.1 }, WEIT = { wx: 6448, wy: 6438 }, HINTER_WAND = { wx: 6457.5, wy: 6423.5 };

/* Modell der Datenbank (wie Migration 067) */
const DB = {}, A = [], ABL = new Map(), MELD = []; let nid = 1, kaputt = false; const aufrufe = [];
const abl = (u, w, g, n) => { if (n <= 0) return; const k = u + "|" + w + "|" + g; ABL.set(k, (ABL.get(k) || 0) + n); };
const RPC = {
  rpg_markt_einstellen: ({ p_user, p_welt, p_art, p_g, p_menge, p_preis }) => {
    if (A.filter((a) => a.user === p_user && a.welt === p_welt && a.status === "offen").length >= 6) return { ok: false, fehler: "plaetze" };
    const a = { id: nid++, user: p_user, welt: p_welt, art: p_art, g: p_g, menge: p_menge, rest: p_menge, preis: p_preis, status: "offen" }; A.push(a); const geh = [], bet = [p_user];
    const gegen = A.filter((o) => o.status === "offen" && o.welt === p_welt && o.g === p_g && o.user !== p_user && o.art !== p_art && (p_art === "kauf" ? o.preis <= p_preis : o.preis >= p_preis))
      .sort((x, y) => (p_art === "kauf" ? x.preis - y.preis : y.preis - x.preis) || x.id - y.id);
    for (const o of gegen) { if (!a.rest) break; const k = Math.min(a.rest, o.rest);
      if (p_art === "kauf") { abl(p_user, p_welt, p_g, k); abl(p_user, p_welt, "splitter", (p_preis - o.preis) * k); abl(o.user, p_welt, "splitter", o.preis * k); }
      else { abl(o.user, p_welt, p_g, k); abl(p_user, p_welt, "splitter", o.preis * k); }
      o.rest -= k; if (!o.rest) o.status = "fertig"; a.rest -= k; MELD.push({ u: p_user, w: p_welt, art: p_art, g: p_g, menge: k, preis: o.preis }, { u: o.user, w: p_welt, art: o.art, g: p_g, menge: k, preis: o.preis });
      geh.push({ art: p_art, menge: k, preis: o.preis }); if (!bet.includes(o.user)) bet.push(o.user); }
    if (!a.rest) a.status = "fertig"; return { ok: true, id: a.id, rest: a.rest, gehandelt: geh, beteiligt: bet }; },
  rpg_markt_zurueckziehen: ({ p_user, p_welt, p_id }) => { const a = A.find((x) => x.id === p_id && x.user === p_user && x.welt === p_welt && x.status === "offen"); if (!a) return { ok: false, fehler: "unbekannt" };
    a.status = "zurueck"; if (a.art === "verkauf") abl(p_user, p_welt, a.g, a.rest); else abl(p_user, p_welt, "splitter", a.rest * a.preis); return { ok: true }; },
  rpg_markt_abholen: ({ p_user, p_welt, p_g, p_n }) => { const k = p_user + "|" + p_welt + "|" + p_g, hat = ABL.get(k) || 0, n = Math.min(hat, p_n); if (n >= hat) ABL.delete(k); else ABL.set(k, hat - n); return n; },
  rpg_markt_ablegen: ({ p_user, p_welt, p_g, p_n }) => { abl(p_user, p_welt, p_g, p_n); return null; },
  rpg_markt_stand: ({ p_user, p_welt }) => ({ auftraege: A.filter((a) => a.user === p_user && a.welt === p_welt && a.status === "offen").map(({ id, art, g, menge, rest, preis }) => ({ id, art, g, menge, rest, preis })),
    ablage: [...ABL].filter(([k]) => k.startsWith(p_user + "|" + p_welt + "|")).map(([k, n]) => ({ g: k.split("|")[2], n })) }),
  rpg_markt_buch: () => ({ verkauf: [], kauf: [], richtpreis: null, verlauf: [] }),
  rpg_markt_meldungen_holen: ({ p_user, p_welt }) => { const r = MELD.filter((m) => m.u === p_user && m.w === p_welt); for (const m of r) MELD.splice(MELD.indexOf(m), 1); return r.map(({ art, g, menge, preis }) => ({ art, g, menge, preis })); },
};
const sb = async (pfad, init) => {
  if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; }
  const m = /^\/rest\/v1\/rpc\/(rpg_markt_\w+)/.exec(pfad); if (m) { aufrufe.push([m[1], JSON.parse(init.body)]); if (kaputt && m[1] === "rpg_markt_einstellen") throw new Error("Datenbank weg"); return RPC[m[1]](JSON.parse(init.body)); }
  return null; };
const laden = async (u, rucksack, extra = {}) => { DB[u] = { waffe: "schwert", quests: { x: 1 }, inventar: { angelegt: {}, rucksack, v: 3, ...extra } }; return I.inventarLaden(sb, u); };
const R = (u) => I.inventarVon(u).rucksack;
const post = []; M.marktEinrichten({ senden: (s, m) => post.push([s.nutzer, m]), alleVon: (n) => SP.filter((s) => s.nutzer === n), imKampf: (n) => n === "kaempfer" });
const SP = []; const spieler = (nutzer, wo = AM, gast = false) => { const s = { nutzer, gast, ...wo }; SP.push(s); return s; };
const tu = async (s, e) => { post.length = 0; return M.marktNachricht(sb, s, { t: "markt", ...e }); };
const chats = (n) => post.filter(([u, m]) => u === n && m.t === "chat").map(([, m]) => m.text);
const zahl = (u, g) => R(u).reduce((n, x) => n + (x && (typeof x === "string" ? x === g : x.g === g) ? (typeof x === "string" ? 1 : x.n) : 0), 0);

console.log("\nKontor: wo und wer");
check(K.kontorBei(AM.wx, AM.wy)?.id === "test_kontor" && !K.kontorBei(WEIT.wx, WEIT.wy) && !K.kontorBei(HINTER_WAND.wx, HINTER_WAND.wy), "am Kontor ja; zu weit weg und hinter der Wand nein");
await laden("u-a", [{ g: "erz_eisen", n: 30, d: { schein: true } }, "erz_eisen", { g: "splitter", n: 500 }]);
await laden("u-b", [{ g: "splitter", n: 1000 }]);
const a = spieler("u-a"), b = spieler("u-b"), fern = spieler("u-b", WEIT);
check(/näher/.test(await tu(fern, { tat: "stand" })), "zu weit weg: „Geh näher an ein Handelskontor.“");
check(/Konto/.test(await tu(spieler("gast-1", AM, true), { tat: "stand" })), "Gast: nur mit Konto");
check(/Kampf/.test(await tu(spieler("kaempfer"), { tat: "stand" })), "im Kampf nicht");
check((await tu(a, { tat: "stand" })) === null && post.some(([, m]) => m.t === "markt" && m.tat === "stand" && m.plaetze === 6 && m.kontor.name === "Testkontor"), "Stand: Aufträge, Ablage, 6 Plätze, Name des Kontors");

console.log("\nEinstellen und Handel");
const vorA = zahl("u-a", "erz_eisen");
check((await tu(a, { tat: "einstellen", art: "verkauf", g: "erz_eisen", menge: 25, preis: 5 })) === null && zahl("u-a", "erz_eisen") === vorA - 25, "Verkauf 25 Erz zu 5: 25 Erz zurückgehalten (Lagerschein zuerst)");
check(R("u-a").some((x) => x && x.g === "erz_eisen" && x.d && x.d.schein && x.n === 5) && R("u-a").includes("erz_eisen"), "vom Schein bleiben 5, das echte Erz bleibt");
check(/So viel/.test(await tu(a, { tat: "einstellen", art: "verkauf", g: "erz_eisen", menge: 100, preis: 5 })), "mehr verkaufen als man hat: abgelehnt");
check(/nicht am Markt/.test(await tu(a, { tat: "einstellen", art: "verkauf", g: "splitter", menge: 1, preis: 1 })), "Splitter selbst: nicht handelbar");
check(/ganze Zahlen/.test(await tu(a, { tat: "einstellen", art: "verkauf", g: "erz_eisen", menge: 1.5, preis: 5 })) && /ganze Zahlen/.test(await tu(a, { tat: "einstellen", art: "kauf", g: "erz_eisen", menge: 1, preis: -3 })), "krumme oder negative Zahlen: abgelehnt");
const vorB = zahl("u-b", "splitter");
check((await tu(b, { tat: "einstellen", art: "kauf", g: "erz_eisen", menge: 10, preis: 7 })) === null && zahl("u-b", "splitter") === vorB - 70, "Kauf 10 zu 7: 70 Splitter zurückgehalten");
check(chats("u-b").some((t) => /10× Eisenerz gekauft zu je 5/.test(t)) && chats("u-a").some((t) => /10× Eisenerz verkauft zu je 5/.test(t)), "Meldung sofort an beide (zum Preis des älteren Auftrags)");
check(post.some(([u, m]) => u === "u-a" && m.t === "chat" && m.kanal === "markt"), "Meldungen im Kanal „markt“ (farbig)");

console.log("\nAbholen");
await tu(b, { tat: "abholen", g: "erz_eisen", ziel: "rucksack" });
check(R("u-b").some((x) => x && x.g === "erz_eisen" && x.n === 10 && x.d && x.d.schein), "10 Erz abgeholt – als ein Lagerschein");
await tu(b, { tat: "abholen", g: "splitter", ziel: "rucksack" });
check(zahl("u-b", "splitter") === vorB - 50, "20 zu viel Zurückgehaltenes zurück (2 × 10)");
await tu(a, { tat: "abholen", g: "splitter", ziel: "bank" });
check((I.inventarVon("u-a").bank || []).some(([g, n]) => g === "splitter" && n === 50), "Erlös 50 Splitter direkt in die Bank");
await laden("u-c", Array.from({ length: RUCKSACK_PLAETZE }, (_, i) => (i < 2 ? null : "hirtenstab")));
const c = spieler("u-c"); abl("u-c", "beta", "hirtenstab", 5); I.inventarVon("u-c");
await tu(c, { tat: "abholen", g: "hirtenstab", n: 5, ziel: "rucksack" });
check(zahl("u-c", "hirtenstab") >= RUCKSACK_PLAETZE - 2 + 1 && (ABL.get("u-c|beta|hirtenstab") || 0) + (zahl("u-c", "hirtenstab") - (RUCKSACK_PLAETZE - 2)) === 5, "Rucksack fast voll: was nicht passt, bleibt in der Ablage (nichts verloren)");

console.log("\nZurückziehen, Plätze, Fehler der Datenbank");
const offen = A.find((x) => x.user === "u-a" && x.status === "offen");
await tu(a, { tat: "zurueck", id: offen.id }); check(ABL.get("u-a|beta|erz_eisen") === 15, "Zurückziehen: die restlichen 15 Erz liegen in der Ablage");
check(/nicht \(mehr\)/.test(await tu(b, { tat: "zurueck", id: offen.id })), "fremden oder erledigten Auftrag zurückziehen: abgelehnt");
await laden("u-d", [{ g: "splitter", n: 100 }]); const d = spieler("u-d");
for (let i = 0; i < 6; i++) await tu(d, { tat: "einstellen", art: "kauf", g: "holzbeil_einfach", menge: 1, preis: 1 });
check(/6 offene/.test(await tu(d, { tat: "einstellen", art: "kauf", g: "holzbeil_einfach", menge: 1, preis: 1 })) && zahl("u-d", "splitter") === 94, "7. Auftrag: abgelehnt, die Splitter kommen zurück");
kaputt = true; const vorD = zahl("u-d", "splitter");
await tu(d, { tat: "zurueck", id: A.find((x) => x.user === "u-d" && x.status === "offen").id });
check(/nicht erreichbar/.test(await tu(d, { tat: "einstellen", art: "kauf", g: "holzbeil_einfach", menge: 2, preis: 3 })) && zahl("u-d", "splitter") === vorD, "Datenbank weg: Fehlermeldung, die Splitter sind wieder da"); kaputt = false;

console.log("\nAdmin-Welt und Anmelden");
await laden("admin:u-e", [{ g: "erz_eisen", n: 3, d: { schein: true } }]); const e = spieler("admin:u-e");
await tu(e, { tat: "einstellen", art: "verkauf", g: "erz_eisen", menge: 3, preis: 1 });
const letzte = aufrufe.filter(([n]) => n === "rpg_markt_einstellen").pop()[1];
check(letzte.p_user === "u-e" && letzte.p_welt === "admin", "Admin-Welt: echte Kennung, eigener Markt (welt „admin“)");
check(!A.some((x) => x.user === "u-e" && x.status !== "offen"), "Admin-Verkauf trifft keine Käufer aus Riftmere 1");
MELD.push({ u: "u-b", w: "beta", art: "kauf", g: "erz_eisen", menge: 1, preis: 9 }); post.length = 0;
await M.marktAnmelden(sb, "u-b"); check(chats("u-b").some((t) => /1× Eisenerz gekauft zu je 9/.test(t)) && !MELD.some((m) => m.u === "u-b"), "Anmelden: Meldungen seit dem letzten Mal, danach weg");
process.env.HANDELSKONTOR = "aus"; check(/geschlossen/.test(await tu(a, { tat: "stand" })), "Schalter aus: Kontor geschlossen"); process.env.HANDELSKONTOR = "an";

console.log(f ? `\nHandelskontor: ${f} FEHLER` : "\nHandelskontor: alles in Ordnung"); process.exit(f ? 1 : 0);
