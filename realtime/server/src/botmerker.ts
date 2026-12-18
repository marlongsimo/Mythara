/*
 * Riftmere – einfache Bot-Markierung (Sicherheitsprüfung 16.12., Nutzer: „nur markieren, keine automatische Sperre“).
 * Der Server merkt sich je Konto die Zeitpunkte, zu denen Sammeln/Handwerk/Angriffe angestoßen werden. Sind die Abstände über viele Aktionen fast gleich
 * (Streuung unter BOT_STREUUNG des Mittelwerts) oder spielt ein Konto am Stück länger als BOT_STUNDEN, schreibt er eine Zeile ins Protokoll („Bot-Verdacht“).
 * Nichts wird gesperrt, nichts gespeichert; ein Mensch sieht sich die Zeilen an.
 */
export const BOT_FENSTER = 60;            // so viele Aktionen werden verglichen
export const BOT_STREUUNG = 0.04;         // Standardabweichung / Mittelwert der Abstände – darunter: verdächtig gleichförmig
export const BOT_STUNDEN = 12;            // so lange am Stück spielen
const MELDEN_ALLE_MS = 30 * 60 * 1000;    // je Konto und Grund höchstens alle 30 min eine Zeile

interface Spur { zeiten: number[]; gemeldet: Map<string, number>; seit: number }
const spuren = new Map<string, Spur>();
let melder: (zeile: string) => void = (z) => console.log(z);
/** Für Tests: wohin die Zeilen gehen */
export function botMelderSetzen(f: (zeile: string) => void): void { melder = f; }

function spur(nutzer: string, jetzt: number): Spur { let s = spuren.get(nutzer); if (!s) spuren.set(nutzer, (s = { zeiten: [], gemeldet: new Map(), seit: jetzt })); return s; }
function melden(nutzer: string, s: Spur, grund: string, text: string, jetzt: number): void {
  const zuletzt = s.gemeldet.get(grund); if (zuletzt !== undefined && jetzt - zuletzt < MELDEN_ALLE_MS) return; s.gemeldet.set(grund, jetzt); melder(`Bot-Verdacht: ${nutzer} – ${text}`); }

/** Eine Aktion des Kontos (Sammeln, Handwerk, Angriff anstoßen) */
export function botAktion(nutzer: string, jetzt = Date.now()): void {
  const s = spur(nutzer, jetzt); s.zeiten.push(jetzt); if (s.zeiten.length > BOT_FENSTER + 1) s.zeiten.shift();
  if (s.zeiten.length > BOT_FENSTER) { const d = s.zeiten.slice(1).map((t, i) => t - s.zeiten[i]), m = d.reduce((a, b) => a + b, 0) / d.length;
    if (m > 0) { const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length);
      if (sd / m < BOT_STREUUNG) melden(nutzer, s, "takt", `${BOT_FENSTER} Aktionen im fast gleichen Abstand (${Math.round(m)} ms ± ${Math.round(sd)} ms)`, jetzt); } }
  if (jetzt - s.seit > BOT_STUNDEN * 3600_000) melden(nutzer, s, "dauer", `seit ${Math.floor((jetzt - s.seit) / 3600_000)} h am Stück im Spiel`, jetzt); }
/** Anmelden (Beginn der Sitzung) und Abmelden: Spur neu bzw. weg */
export function botSitzung(nutzer: string, an: boolean, jetzt = Date.now()): void { if (an) spuren.set(nutzer, { zeiten: [], gemeldet: new Map(), seit: jetzt }); else spuren.delete(nutzer); }
