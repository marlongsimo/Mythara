/*
 * Riftmere – eigener Spielstand der Admin-Welt im Browser (Migration 061, Entscheidung des Nutzers 07.12.).
 * Der Browser legt viel vom Spielstand im lokalen Speicher ab (Schlüssel „ez_…“: Inventar, Quests, Stelle, Held …) und gleicht ihn mit dem Konto ab (konto.ts).
 * In „Riftmere Admin“ (localStorage „rift_welt“ = "admin", beim Laden der Seite) bekommen alle diese Schlüssel einen eigenen Namensraum („adm:ez_…“):
 * das Spiel merkt davon nichts, der Stand von Riftmere 1 auf dem Gerät bleibt unberührt, und konto.ts gleicht in der Admin-Welt nichts mit dem Konto ab.
 * Muss als Erstes geladen werden (main.ts), bevor irgendein Teil den Speicher liest.
 */
export const ADMIN_SPEICHER_VOR = "adm:";
/** Gehört zum Gerät, nicht zum Spielstand – bleibt in beiden Welten gleich (wie OHNE in konto.ts, dazu Grafik) */
const GERAET = new Set(["ez_zoom", "ez_grafik"]);
/** Schlüssel des Spielstands? („ez_…“, nicht die Verwaltungsschlüssel „ez__…“ und nicht die Geräte-Einstellungen) */
export const spielSchluessel = (k: string): boolean => k.startsWith("ez_") && !k.startsWith("ez__") && !GERAET.has(k);
/** Abbildung eines Schlüssels in der Admin-Welt */
export const adminSchluessel = (k: string): string => (spielSchluessel(k) ? ADMIN_SPEICHER_VOR + k : k);

let an = false;
/** Ist dieser Seitenaufruf in der Admin-Welt (eigener Namensraum aktiv)? */
export const adminSpeicherAn = (): boolean => an;
/** Namensraum einschalten (einmal je Seite; S = Speicher-Urbild, für Tests austauschbar) */
export function adminSpeicherStarten(S: { prototype: Storage } = Storage, speicher: Storage = localStorage): void {
  if (an) return; const P = S.prototype, G0 = P.getItem, S0 = P.setItem, R0 = P.removeItem; an = true;
  P.getItem = function (this: Storage, k: string) { return G0.call(this, this === speicher ? adminSchluessel(String(k)) : k); };
  P.setItem = function (this: Storage, k: string, v: string) { S0.call(this, this === speicher ? adminSchluessel(String(k)) : k, v); };
  P.removeItem = function (this: Storage, k: string) { R0.call(this, this === speicher ? adminSchluessel(String(k)) : k); };
}
/* beim Laden: in der Admin-Welt gleich einschalten (Weltenwahl: hud.ts/welt.ts, Schlüssel „rift_welt“ selbst bleibt ohne Namensraum) */
try { if (typeof localStorage !== "undefined" && localStorage.getItem("rift_welt") === "admin") adminSpeicherStarten(); } catch { /* privat: kein Speicher */ }
