/*
 * Riftmere – der Live-Gang eines Updates (#209, Entscheidung des Nutzers 30.11., doku/konzepte/update-ablauf.md).
 * Ein Update geht zu einem vorher gesetzten Zeitpunkt live (fest 19:00 Uhr). Ablauf auf dem Server:
 *  – 15 Minuten vorher: Nachricht „update“ an alle (stufe „countdown“) und eine Chatzeile; Erinnerungen bei 10, 5 und 1 Minute (stufe „erinnerung“).
 *  – ab 10 Minuten vorher: keine neuen Instanzen (bosse.ts weltJeSpieler fragt instanzenGesperrt()). Laufende Kämpfe gehen weiter.
 *  – beim Zeitpunkt (liveGehen): angefangene Durchgänge erstatten (Eintritt zurück), offenen Handel abbrechen, alle Inventare sofort speichern,
 *    stufe „live“ an alle, dann alle Verbindungen mit Code 4503 schließen – der Browser geht auf die Willkommensseite (?grund=update).
 *    Bis der neue Stand läuft (höchstens ZU_MS), weist der alte Server neue Anmeldungen mit 4503 ab.
 * Der Zeitpunkt kommt über POST /update (Schlüssel UPDATE_SCHLUESSEL, nur als Umgebungsvariable) und steht zusätzlich in der Tabelle
 * rpg_update (Migration 054) – so übersteht er einen Neustart. Startet der Server nach dem Zeitpunkt neu (das ist der neue Stand), gilt der Plan als erledigt.
 */
export interface UpdatePlan { /** Zeitpunkt (ms seit 1970) */ um: number; /** was kommt (kurz, für Band und Chat) */ text: string }
export type UpdateStufe = "countdown" | "erinnerung" | "live" | "laeuft";
/** an die Oberfläche (welt.ts → „ez-update“): um, rest (ms), jetzt (Server-Uhr), stufe, text, minuten (bei Erinnerungen) */
export interface UpdateNachricht { t: "update"; stufe: UpdateStufe; um: number; rest: number; jetzt: number; text: string; minuten?: number; sperre: boolean }

export const COUNTDOWN_MIN = 15, ERINNERUNG_MIN = [10, 5, 1], SPERRE_MIN = 10, ZU_MS = 30 * 60 * 1000;
const MIN = 60 * 1000;

let plan: UpdatePlan | null = null, zuBis = 0; const gesendet = new Set<number>(); let live = false;

/** Plan setzen (null: absagen). Ein Zeitpunkt in der Vergangenheit wird nicht angenommen */
export function planSetzen(p: UpdatePlan | null, jetzt = Date.now()): string | null {
  if (p && !(p.um > jetzt)) return "Der Zeitpunkt liegt in der Vergangenheit.";
  if (p && p.um - jetzt > 14 * 24 * 60 * MIN) return "Der Zeitpunkt liegt mehr als 14 Tage in der Zukunft.";
  plan = p ? { um: Math.round(p.um), text: String(p.text || "").slice(0, 200) } : null; gesendet.clear(); live = false; return null; }
export const planVon = (): UpdatePlan | null => (plan ? { ...plan } : null);
/** Ab 10 Minuten vor dem Live-Gang (und danach, bis der neue Stand läuft): keine neuen Instanzen */
export const instanzenGesperrt = (jetzt = Date.now()): boolean => (plan !== null && plan.um - jetzt <= SPERRE_MIN * MIN) || jetzt < zuBis;
/** Nach dem Live-Gang, bis der neue Stand läuft: keine Anmeldungen */
export const anmeldungZu = (jetzt = Date.now()): boolean => jetzt < zuBis;
/** Stand für eine neue Verbindung (läuft der Countdown, bekommt sie ihn gleich) – oder null */
export function updateStand(jetzt = Date.now()): UpdateNachricht | null {
  if (anmeldungZu(jetzt)) return { t: "update", stufe: "laeuft", um: zuBis - ZU_MS, rest: 0, jetzt, text: "", sperre: true };
  if (!plan) return null; const rest = plan.um - jetzt; if (rest > COUNTDOWN_MIN * MIN) return null;
  return { t: "update", stufe: "countdown", um: plan.um, rest: Math.max(0, rest), jetzt, text: plan.text, sperre: instanzenGesperrt(jetzt) }; }
const uhrzeit = (um: number): string => new Date(um).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
export const chatText = (min: number, p: UpdatePlan): string => min >= COUNTDOWN_MIN
  ? `Update um ${uhrzeit(p.um)} Uhr – in ${min} Minuten wird Riftmere aktualisiert. Bring deine Sachen in Sicherheit.${p.text ? " Neu: " + p.text : ""}`
  : min === 1 ? "Update in 1 Minute – gleich wirst du abgemeldet. Deine Sachen sind gespeichert." : `Update in ${min} Minuten.${min <= SPERRE_MIN ? " Neue Instanzen und Durchgänge sind jetzt gesperrt." : ""}`;

/** Für wen sich mitten im Countdown anmeldet: dieselbe Ankündigung als Chatzeile (die Minuten aufgerundet) – oder null */
export function ankuendigung(jetzt = Date.now()): string | null { const s = updateStand(jetzt); if (!s || s.stufe !== "countdown" || !plan) return null;
  const min = Math.max(1, Math.ceil(s.rest / MIN)); return `Update um ${uhrzeit(plan.um)} Uhr – in ${min === 1 ? "1 Minute" : min + " Minuten"} wird Riftmere aktualisiert. Bring deine Sachen in Sicherheit.${plan.text ? " Neu: " + plan.text : ""}${min <= SPERRE_MIN ? " Neue Instanzen und Durchgänge sind schon gesperrt." : ""}`; }
export interface UpdateHaken { /** an alle verbundenen Browser */ anAlle: (m: UpdateNachricht) => void; /** Chatzeile an alle */ chatAlle: (text: string) => void;
  /** der Live-Gang: erstatten, Handel abbrechen, speichern, trennen */ liveGehen: () => void }
/** Jede Sekunde: Countdown, Erinnerungen, Live-Gang. Zurück: was passiert ist (für Tests) */
export function updateTakt(h: UpdateHaken, jetzt = Date.now()): UpdateStufe | null {
  if (!plan || live) return null; const rest = plan.um - jetzt;
  if (rest <= 0) { live = true; const p = plan; h.chatAlle("Riftmere wird jetzt aktualisiert – bis gleich!");
    h.anAlle({ t: "update", stufe: "live", um: p.um, rest: 0, jetzt, text: p.text, sperre: true }); zuBis = jetzt + ZU_MS; plan = null; h.liveGehen(); return "live"; }
  for (const min of [...ERINNERUNG_MIN, COUNTDOWN_MIN].sort((a, b) => a - b)) if (rest <= min * MIN && !gesendet.has(min)) { /* die jüngste fällige Schwelle */
    for (const m of [COUNTDOWN_MIN, ...ERINNERUNG_MIN]) if (m >= min) gesendet.add(m); /* wer spät dazukommt (Neustart mitten im Countdown): nur die jüngste Meldung */
    const stufe: UpdateStufe = min === COUNTDOWN_MIN ? "countdown" : "erinnerung";
    h.chatAlle(chatText(min, plan)); h.anAlle({ t: "update", stufe, um: plan.um, rest, jetzt, text: plan.text, minuten: min, sperre: instanzenGesperrt(jetzt) }); return stufe; }
  return null; }
/** nur für Tests: alles zurück */
export function updateZuruecksetzen(): void { plan = null; zuBis = 0; gesendet.clear(); live = false; }

/* ───────── Plan in der Datenbank (Migration 054, Tabelle rpg_update – nur service_role) ───────── */
type Sb = (pfad: string, init?: { method?: string; body?: string; headers?: Record<string, string> }) => Promise<unknown>;
/** Beim Start: den gemerkten Plan laden. Liegt er in der Vergangenheit, läuft jetzt der neue Stand – der Plan ist erledigt */
export async function planLaden(sb: Sb, jetzt = Date.now()): Promise<void> {
  const z = (await sb("/rest/v1/rpg_update?id=eq.1&select=um,text")) as { um: string | null; text: string | null }[];
  const r = z && z[0]; const um = r && r.um ? Date.parse(r.um) : NaN;
  if (Number.isFinite(um) && um > jetzt) { planSetzen({ um, text: r.text || "" }, jetzt); console.log("Update geplant:", new Date(um).toISOString()); }
  else if (r && r.um) await planSpeichern(sb, null); }
/** Plan merken (null: löschen) */
export async function planSpeichern(sb: Sb, p: UpdatePlan | null): Promise<void> {
  await sb("/rest/v1/rpc/rpg_update_setzen", { method: "POST", body: JSON.stringify({ p_um: p ? new Date(p.um).toISOString() : null, p_text: p ? p.text : null }) }); }
/** Zeitpunkt aus der Anfrage: ISO-Zeit („2026-12-01T19:00:00+01:00“), ms, oder „19:00“ (heute bzw. morgen, Berliner Zeit) */
export function zeitpunktAus(roh: unknown, jetzt = Date.now()): number | null {
  if (typeof roh === "number" && Number.isFinite(roh)) return roh;
  if (typeof roh !== "string") return null; const m = /^(\d{1,2}):(\d{2})$/.exec(roh.trim());
  if (m) { const h = Number(m[1]), mi = Number(m[2]); if (h > 23 || mi > 59) return null;
    for (let tag = 0; tag < 2; tag++) { const d = new Date(jetzt + tag * 24 * 60 * MIN), teile = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
      const kandidat = berlin(teile, h, mi); if (kandidat > jetzt) return kandidat; } return null; }
  const t = Date.parse(roh); return Number.isFinite(t) ? t : null; }
/** „YYYY-MM-DD“, Stunde, Minute in Berliner Zeit → ms (Sommer- und Winterzeit) */
function berlin(datum: string, h: number, mi: number): number { const utc = Date.parse(`${datum}T${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}:00Z`);
  const off = (t: number) => { const s = new Date(t).toLocaleString("en-US", { timeZone: "Europe/Berlin", hourCycle: "h23" }); return Date.parse(s + " UTC") - Date.parse(new Date(t).toLocaleString("en-US", { timeZone: "UTC", hourCycle: "h23" }) + " UTC"); };
  return utc - off(utc - off(utc)); }
