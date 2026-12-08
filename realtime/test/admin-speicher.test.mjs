/*
 * Riftmere – eigener Spielstand der Admin-Welt im Browser (client/src/adminspeicher.ts, Migration 061).
 * Prüft mit einem nachgebauten Speicher: In der Admin-Welt landen alle Spielstand-Schlüssel („ez_…“) in „adm:ez_…“, Riftmere 1 auf dem Gerät bleibt unberührt;
 * Geräte-Einstellungen, Verwaltungsschlüssel und die Weltwahl selbst bleiben gemeinsam; andere Speicher (sessionStorage) unverändert.
 * Aufruf (im Ordner realtime): node test/admin-speicher.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-adminspeicher-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../client/src/adminspeicher.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
class FakeStorage { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
const lokal = new FakeStorage(), sitzung = new FakeStorage();
/* Riftmere 1 auf dem Gerät: Inventar, Stelle, Zoom */
lokal.setItem("ez_inventar", '{"welt":"riftmere1"}'); lokal.setItem("ez_welt_pos", "6500,6400"); lokal.setItem("ez_zoom", "1.2"); lokal.setItem("rift_welt", "admin");
const A = await import(datei);
check(!A.adminSpeicherAn(), "ohne Browser-Speicher beim Laden: aus (Node)");
check(A.spielSchluessel("ez_inventar") && A.spielSchluessel("ez_ort_weidenhain") && !A.spielSchluessel("ez__offen") && !A.spielSchluessel("ez_zoom") && !A.spielSchluessel("rift_welt") && !A.spielSchluessel("ezhud_klappe"), "Spielstand-Schlüssel: ez_…, nicht ez__…, nicht Gerät, nicht Weltwahl");
A.adminSpeicherStarten(FakeStorage, lokal);
check(A.adminSpeicherAn(), "Admin-Welt: Namensraum an");
check(lokal.getItem("ez_inventar") === null, "Admin-Welt sieht das Inventar von Riftmere 1 nicht (frischer eigener Stand)");
lokal.setItem("ez_inventar", '{"welt":"admin"}'); lokal.setItem("ez_quest_verfolgt", "b1"); lokal.removeItem("ez_welt_pos");
check(lokal.getItem("ez_inventar") === '{"welt":"admin"}' && lokal.m.get("adm:ez_inventar") === '{"welt":"admin"}', "Admin-Welt schreibt und liest unter adm:ez_inventar");
check(lokal.m.get("ez_inventar") === '{"welt":"riftmere1"}' && lokal.m.get("ez_welt_pos") === "6500,6400" && !lokal.m.has("ez_quest_verfolgt"), "Gegenprobe: Riftmere 1 auf dem Gerät unberührt (Inventar, Stelle; kein neuer Schlüssel)");
check(lokal.getItem("ez_zoom") === "1.2" && lokal.getItem("rift_welt") === "admin", "Geräte-Einstellung und Weltwahl: gemeinsam");
sitzung.setItem("ez_inventar", "s"); check(sitzung.m.get("ez_inventar") === "s" && !sitzung.m.has("adm:ez_inventar"), "sessionStorage: unverändert");
A.adminSpeicherStarten(FakeStorage, lokal); lokal.setItem("ez_held", "x"); check(lokal.m.get("adm:ez_held") === "x" && !lokal.m.has("adm:adm:ez_held"), "zweimal gestartet: keine doppelte Abbildung");
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
