/*
 * Riftmere – Server-Fenster (Auftrag des Nutzers 17.12., Teil 1; Format von Godot-Spiel): der Server beschreibt, die App zeichnet.
 * Prüft ohne Server: Säubern der Beschreibung (nur bekannte Bausteine, Grenzen, Bilder nur aus Paketen), Antworten (Knopf, Werte nur der eigenen Felder,
 * Zahlen in Grenzen, Listenwahl nur aus den Einträgen), Schließen durch die App und durch den Server bei Abstand. Aufruf: node test/fenster.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import fs from "node:fs";
const datei = join(tmpdir(), `riftmere-fenster-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../server/src/fenster.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const F = await import(datei); fs.unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const def = { id: "probe", titel: "Probe | Test", breite: "mittel", teile: [
  { art: "text", text: "Hallo | Hello", stil: "titel" }, { art: "bild", ding: "ring_waage" }, { art: "bild", url: "https://boese.example/x.png" }, { art: "bild", url: "img/objekte3d/schmuck/symbole/ring_waage.webp" }, { art: "bild", url: "godot/hud/bilder/am_sym_1f3e6.png" },
  { art: "liste", id: "wahl", wahl: true, eintraege: [{ id: "a", text: "A" }, { id: "b", text: "B" }] }, { art: "eingabe", id: "menge", zahl: true, min: 1, max: 9 },
  { art: "unbekannt", text: "x" }, { art: "reihe", teile: [{ art: "knopf", id: "ok", text: "OK", stil: "haupt" }, { art: "knopf", id: "zu", text: "Zu", zu: true }, { art: "reihe", teile: [] }] }] };
console.log("\nBeschreibung prüfen");
{ const p = F.fensterPruefen(def), arten = p.teile.map((b) => b.art);
  check(typeof p === "object" && arten.join() === "text,bild,bild,liste,eingabe,reihe" && p.teile[5].teile.length === 2, `nur bekannte Bausteine, fremde und img/-Bild-Adressen (die App kennt nur godot/hud/bilder/) und Reihe in Reihe fallen weg (${arten.join(", ")})`);
  check(F.fensterPruefen({ id: "f", titel: "F", farbe: "#ff9a2e", teile: [{ art: "trenner" }] }).farbe === "#ff9a2e" && !("farbe" in F.fensterPruefen({ id: "f", titel: "F", farbe: "rot; boese", teile: [{ art: "trenner" }] })), "Titelfarbe nur als #rrggbb");
  check(F.fensterPruefen({ id: "x", titel: "leer", teile: [] }) === "Fenster ohne Inhalt" && F.fensterPruefen({ id: "böse id!", titel: "", teile: [{ art: "trenner" }] }) === "Fenster ohne gültige id", "ohne Inhalt oder mit kaputter id: abgelehnt");
  check(F.fensterPruefen({ id: "lang", titel: "", teile: Array.from({ length: 100 }, () => ({ art: "trenner" })) }).teile.length === F.FENSTER_GRENZEN.teile, `höchstens ${F.FENSTER_GRENZEN.teile} Bausteine`); }
console.log("\nAntworten und Schließen");
{ const gesendet = [], s = { wx: 10, wy: 10 }, H = F.fensterEinrichten({ senden: (x, m) => gesendet.push(m) }); let wahl = null, zu = 0;
  check(H.zeigen(s, def, { beiWahl: (w) => (wahl = w), beiZu: () => zu++, nahAn: { x: 10, y: 10, weit: 4 } }) === null && gesendet.at(-1).t === "fenster" && gesendet.at(-1).id === "probe", "zeigen: {t:\"fenster\", id, titel, teile}");
  H.antwort(s, { id: "probe", knopf: "ok", werte: { menge: 50, wahl: "b", fremd: "x" } });
  check(wahl && wahl.knopf === "ok" && wahl.werte.menge === 9 && wahl.werte.wahl === "b" && !("fremd" in wahl.werte) && H.offen(s, "probe"), "Knopf: Werte gesäubert (Zahl in Grenzen, nur eigene Felder), Fenster bleibt offen");
  wahl = null; H.antwort(s, { id: "probe", knopf: "gibtsnicht" }); H.antwort(s, { id: "anderes", knopf: "ok" }); check(wahl === null, "fremder Knopf oder fremdes Fenster: nichts");
  H.antwort(s, { id: "probe", knopf: "zu" }); check(wahl && wahl.knopf === "zu" && !H.offen(s, "probe"), "Knopf mit zu: Wahl und Fenster geschlossen");
  H.zeigen(s, def, { beiZu: () => zu++ }); H.antwort(s, { id: "probe", zu: true }); check(!H.offen(s, "probe") && zu === 1, "die App schließt: beiZu");
  H.zeigen(s, def, { beiZu: () => zu++, nahAn: { x: 10, y: 10, weit: 4 } }); s.wx = 20; H.takt();
  check(!H.offen(s, "probe") && zu === 2 && gesendet.at(-1).zu === true && gesendet.at(-1).id === "probe", "Spieler geht weg: der Server schließt mit {t:\"fenster\", id, zu:true}"); }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
