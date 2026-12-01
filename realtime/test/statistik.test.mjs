/*
 * Riftmere – Spielerstatistik (#217), Logik ohne Server (server/src/statistik.ts): Zähler je Tag (Berliner Datum), Konten einmal je Tag, Gäste gebündelt,
 * Pseudonym nur mit Salz (64 Hex-Zeichen, ohne Konto-Kennung), Spielzeit aus Sitzungen, XP je Beruf, Ladezeit geprüft, Buchen gebündelt,
 * bei Fehlern bleibt alles im Speicher, Aufräumen einmal je Tag, Täter beim Tod.
 * Aufruf (im Ordner realtime): node test/statistik.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const DATEI = join(tmpdir(), `riftmere-statistik-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/statistik";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: DATEI, logLevel: "error" });
process.env.STAT_SALZ = "test-salz"; const S = await import(DATEI); unlinkSync(DATEI);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const T = Date.parse("2026-12-01T21:00:00Z"); /* 22:00 in Berlin: noch der 1.12. */
check(S.statTag(T) === "2026-12-01" && S.statTag(T + 7200e3) === "2026-12-02", "Tag nach Berliner Datum");
const A = "00000000-0000-0000-0000-00000000aaaa", p = S.pseudonym(A);
check(/^[0-9a-f]{64}$/.test(p) && !p.includes("aaaa") && p === S.pseudonym(A) && p !== S.pseudonym("anderer"), "Pseudonym: 64 Hex-Zeichen, stabil, ohne Konto-Kennung");
const ws1 = {}, ws2 = {}, gast = {};
S.statSitzung(ws1, A, T); S.statSitzung(ws2, A, T + 1000); S.statAktiv(null, T); S.statAktiv(null, T);
S.statZaehlen("sieg", "bandit3d", 0, 1, T); S.statZaehlen("sieg", "bandit3d", 0, 1, T); S.statZaehlen("boss_sieg", "waldgolem3d", 95, 1, T); S.statZaehlen("Kaputt!", "x", 0, 1, T);
S.statXp(A, "holz", 40, T); S.statXp(A, "holz", 10, T); S.statXp("", "bergbau", 5, T);
check(S.statLadezeit({ geraet: "handy", verbindung: 1300, figur: 7000, bereit: 9800 }, ws1, T) && !S.statLadezeit({ geraet: "toaster", figur: 1 }, null, T) && !S.statLadezeit({ geraet: "handy", figur: -1 }, null, T), "Ladezeit: nur handy/rechner und sinnvolle Werte");
S.statSitzungEnde(ws1, T + 1800e3); void gast;
const st = S.statStand(T + 1800e3), z = (art, k) => st.tag.find((x) => x.art === art && x.schluessel === k);
check(z("aktiv", "konto").anzahl === 1 && z("aktiv", "gast").anzahl === 2, "aktiv: ein Konto einmal je Tag (zwei Sitzungen), Gäste je Verbindung");
check(z("sieg", "bandit3d").anzahl === 2 && z("boss_sieg", "waldgolem3d").summe === 95 && !st.tag.some((x) => x.art === "Kaputt!"), "Siege und Boss-Dauer gezählt, unsinnige Art verworfen");
check(z("xp", "holz").summe === 50 && z("xp", "bergbau").summe === 5, "XP je Beruf gebündelt");
const zeile = st.spieler.find((x) => x.pseudo === p); if (process.env.DEBUG) console.log(JSON.stringify(st.spieler));
check(zeile && zeile.sekunden === 1800 + 1799 && zeile.xp.holz === 50 && zeile.geraet === "handy" && !JSON.stringify(st).includes(A), `Spielerzeile: Spielzeit beider Sitzungen (${zeile && zeile.sekunden} s), XP, Gerät – ohne Konto-Kennung`);
check(st.ladezeit.length === 1 && st.ladezeit[0].figur === 7000, "eine Ladezeit");
/* Buchen: erst schlägt es fehl (Migration fehlt), alles bleibt; dann klappt es, einmal aufräumen */
const aufrufe = []; let geht = false, WIDER = [];
const sb = async (pfad, init) => { if (pfad.endsWith("rpg_stat_widersprueche")) { if (!geht) throw new Error("404"); return WIDER; } aufrufe.push({ pfad, body: init && init.body ? JSON.parse(init.body) : null }); if (!geht) throw new Error("Supabase 404 PGRST202"); return true; };
check(!(await S.statBuchen(sb, T + 1800e3)), "Buchen schlägt fehl (Migration 055 fehlt)");
S.statZaehlen("sieg", "bandit3d", 0, 1, T + 1800e3); geht = true;
check(await S.statBuchen(sb, T + 1800e3), "zweiter Versuch klappt");
const gebucht = aufrufe.filter((a) => a.pfad === "/rest/v1/rpc/rpg_stat_buchen").pop().body.p;
check(gebucht.tag.find((x) => x.art === "sieg" && x.schluessel === "bandit3d").anzahl === 3 && gebucht.ladezeit.length === 1 && gebucht.spieler.length === 1, "nichts verloren: alte und neue Zähler zusammen gebucht");
check(aufrufe.filter((a) => a.pfad === "/rest/v1/rpc/rpg_stat_aufraeumen").length === 1, "Rohdaten aufräumen: einmal je Tag");
check(gebucht.namen && gebucht.namen.some((n) => n.art === "gegner" && n.boss && n.name) && gebucht.namen.some((n) => n.art === "quest" && n.name) && gebucht.namen.some((n) => n.art === "beruf" && n.schluessel === "staerke" && n.name === "Stärke") && gebucht.namen.some((n) => n.schluessel === "umgebung"), "Anzeigenamen (Gegner mit Boss, Quests, Berufe, Kampfskills) einmal mitgebucht");
aufrufe.length = 0; await S.statBuchen(sb, T + 1900e3); { const b = aufrufe[0] && aufrufe[0].body.p; check(aufrufe.length === 1 && b.tag.length === 0 && b.spieler.length === 1 && b.spieler[0].sekunden === 100, "danach: nur die Spielzeit der offenen Sitzung (100 s)"); }
S.statSitzungEnde(ws2, T + 1900e3); aufrufe.length = 0; check(await S.statBuchen(sb, T + 1950e3) && aufrufe.length === 0, "nichts Neues: kein Aufruf");
/* Widerspruch: Annas Zeilen löschen, abhaken, danach keine neuen */
WIDER = [{ user_id: A, erledigt: false }]; S.statXp(A, "holz", 5, T + 2000e3); aufrufe.length = 0; await S.statBuchen(sb, T + 2000e3);
{ const b = aufrufe.find((a) => a.pfad.endsWith("rpg_stat_buchen")).body.p; check(b.loeschen && b.loeschen[0] === p && b.erledigt[0] === A && b.spieler.length === 0 && b.tag.some((x) => x.art === "xp"), "Widerspruch: Zeilen löschen und abhaken, keine Spielerzeile mehr (gebündelte XP bleiben)"); }
WIDER = [{ user_id: A, erledigt: true }]; S.statXp(A, "holz", 5, T + 2100e3); aufrufe.length = 0; await S.statBuchen(sb, T + 2100e3);
{ const b = aufrufe.find((a) => a.pfad.endsWith("rpg_stat_buchen")).body.p; check(!b.loeschen && b.spieler.length === 0, "danach: weiterhin keine Spielerzeile, nichts mehr zu löschen"); }
/* Täter beim Tod */
const h = { id: 1, x: 0, y: 0 };
check(S.toeterVon(h, [{ typ: "bandit3d", x: 3, y: 0 }, { typ: "waldgolem3d", x: 8, y: 0, zielId: 1 }, { typ: "fuchs3d", x: 1, y: 0, tot: true }]) === "waldgolem3d", "Täter: wer ihn als Ziel hat");
check(S.toeterVon(h, [{ typ: "bandit3d", x: 3, y: 0 }]) === "bandit3d" && S.toeterVon(h, [{ typ: "bandit3d", x: 30, y: 0 }]) === "umgebung", "sonst der nächste in 6 Feldern, sonst „umgebung“");
/* ohne Salz: keine Spielerzeilen */
S.statZuruecksetzen(); process.env.STAT_SALZ = ""; S.statSitzung({}, A, T); S.statXp(A, "holz", 5, T);
check(S.pseudonym(A) === "" && S.statStand(T + 60e3).spieler.length === 0 && S.statStand(T + 60e3).tag.length === 2, "ohne STAT_SALZ nur gebündelte Zähler");
console.log(f ? `\nSpielerstatistik: ${f} FEHLER` : "\nSpielerstatistik: alles in Ordnung"); process.exit(f ? 1 : 0);
