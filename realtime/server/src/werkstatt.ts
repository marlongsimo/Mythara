/*
 * Riftmere – Werkstatt-Schnittstelle (Leitstelle/Welt & Werkstatt 18.12., „Server statt App“): nur lesend und rechnend, ohne Spielerdaten.
 *  GET  /werkstatt/daten?art=gegner|beute|laeden → die WIRKSAMEN Werte (TS + Anpassung), je angepasstem Pfad { ts, wert } (woher er kommt)
 *       und rahmen: { "<feldpfad ohne Id>": { min, max, ganz?, paar? } } (Eingabegrenzen)
 *  POST /werkstatt/pruefen  { datei: "gegner"|"beute"|"laeden", inhalt } → { ok, fehler: [{ pfad, text }], warnungen } (Werkstatt blockiert bei ok:false)
 * Zugang: Kopf „authorization: Bearer <WERKSTATT_SCHLUESSEL>“ (Umgebung des Servers; fehlt er dort, ist die Schnittstelle aus: 503).
 * Bremse: 60 Anfragen je Minute und Adresse, Body höchstens 256 KB. Texte „Deutsch | English“.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { MONSTER } from "../../shared/config";
import { LAEDEN } from "../../shared/laeden";
import { anpassungPruefen, ANPASSUNG_BASIS, ANPASSUNG_FELDER, type AnpassungsDatei } from "../../shared/anpassung";

const DATEIEN: AnpassungsDatei[] = ["gegner", "beute", "laeden"], BODY_MAX = 256 * 1024, JE_MINUTE = 60;
const quelle = (d: AnpassungsDatei) => (d === "laeden" ? LAEDEN : MONSTER) as unknown as Record<string, unknown>;
const zaehler = new Map<string, { n: number; bis: number }>();
function bremse(adresse: string): boolean { const j = Date.now(), z = zaehler.get(adresse); if (!z || z.bis < j) { zaehler.set(adresse, { n: 1, bis: j + 60_000 }); if (zaehler.size > 5000) zaehler.clear(); return true; } return ++z.n <= JE_MINUTE; }
function schluesselOk(req: IncomingMessage): boolean { const soll = process.env.WERKSTATT_SCHLUESSEL || "", ist = String(req.headers.authorization || "").replace(/^Bearer /, "");
  if (!soll || ist.length !== soll.length) return false; return timingSafeEqual(Buffer.from(ist), Buffer.from(soll)); }

/** Die wirksamen Werte einer Datei – und woher die angepassten kommen */
/** Erlaubter Rahmen je Feldpfad (ohne Id), z. B. "v2.staerke" → { min, max, ganz } – die Werkstatt zeigt ihn als Eingabegrenze */
export function werkstattRahmen(d: AnpassungsDatei): Record<string, { min: number; max: number; ganz?: boolean; paar?: boolean }> {
  const aus: Record<string, { min: number; max: number; ganz?: boolean; paar?: boolean }> = {}, geh = (o: Record<string, unknown>, p: string[]) => {
    for (const [k, v] of Object.entries(o)) { if (v && typeof v === "object" && "min" in v && "max" in v) aus[[...p, k].join(".")] = v as never; else if (v && typeof v === "object") geh(v as Record<string, unknown>, [...p, k]); } };
  geh(ANPASSUNG_FELDER[d], []); return aus; }
export function werkstattDaten(d: AnpassungsDatei): { art: AnpassungsDatei; werte: Record<string, unknown>; angepasst: Record<string, { ts: unknown; wert: unknown }>; rahmen: ReturnType<typeof werkstattRahmen> } {
  const werte: Record<string, unknown> = {};
  if (d === "gegner") for (const [k, M] of Object.entries(MONSTER)) werte[k] = { name: M.name, stufe: M.stufe, lp: M.lp, tempo: M.tempo, ...(M.v2 ? { v2: M.v2 } : {}), ...(M.widerstand ? { widerstand: M.widerstand } : {}) };
  else if (d === "beute") for (const [k, M] of Object.entries(MONSTER)) { if (!M.drops) continue; const je = new Map<string, { g: string; chance: number; anzahl: [number, number] }>();
    for (const D of M.drops) for (const w of D.wurf) if (!je.has(w.g)) je.set(w.g, { g: w.g, chance: w.chance, anzahl: w.anzahl || [1, 1] }); if (je.size) werte[k] = [...je.values()]; }
  else for (const [k, L] of Object.entries(LAEDEN)) if (L.waren && L.waren.length) werte[k] = L.waren.map((w) => ({ g: w.g, preis: w.preis }));
  const angepasst: Record<string, { ts: unknown; wert: unknown }> = {};
  for (const [p, ts] of ANPASSUNG_BASIS[d]) { const teile = p.split("."); let wert: unknown;
    if (d === "gegner") { wert = MONSTER[teile[0]] as unknown; for (const k of teile.slice(1)) wert = wert && (wert as Record<string, unknown>)[k]; }
    else { const L = (werte[teile[0]] || []) as Record<string, unknown>[], e = L.find((x) => x.g === teile[1]); wert = e && e[teile[2]]; }
    angepasst[p] = { ts, wert }; }
  return { art: d, werte, angepasst, rahmen: werkstattRahmen(d) }; }

/** Antwortet auf /werkstatt/…; false: nicht zuständig */
export function werkstattAnfrage(req: IncomingMessage, res: ServerResponse): boolean {
  const url = new URL(req.url || "/", "http://x"); if (!url.pathname.startsWith("/werkstatt/")) return false;
  const kopf = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, antwort = (code: number, o: object) => { res.writeHead(code, kopf); res.end(JSON.stringify(o)); };
  if (!process.env.WERKSTATT_SCHLUESSEL) { antwort(503, { ok: false, text: "Werkstatt-Schnittstelle ist aus. | Workshop interface is off." }); return true; }
  const adresse = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  if (!bremse(adresse)) { antwort(429, { ok: false, text: "Zu viele Anfragen. | Too many requests." }); return true; }
  if (!schluesselOk(req)) { antwort(403, { ok: false, text: "Schlüssel fehlt oder falsch. | Key missing or wrong." }); return true; }
  if (url.pathname === "/werkstatt/daten" && req.method === "GET") { const d = url.searchParams.get("art") as AnpassungsDatei;
    if (!DATEIEN.includes(d)) { antwort(400, { ok: false, text: "art = gegner | beute | laeden" }); return true; } antwort(200, { ok: true, ...werkstattDaten(d) }); return true; }
  if (url.pathname === "/werkstatt/pruefen" && req.method === "POST") { let b = "", zuGross = false;
    req.on("data", (c: Buffer) => { if (zuGross) return; b += c; if (b.length > BODY_MAX) { zuGross = true; antwort(413, { ok: false, text: "Zu groß. | Too large." }); req.destroy(); } });
    req.on("end", () => { if (zuGross) return; let e: { datei?: unknown; inhalt?: unknown }; try { e = JSON.parse(b || "{}"); } catch { antwort(400, { ok: false, text: "Kein gültiges JSON. | Invalid JSON." }); return; }
      const d = e.datei as AnpassungsDatei; if (!DATEIEN.includes(d)) { antwort(400, { ok: false, text: "datei = gegner | beute | laeden" }); return; }
      antwort(200, anpassungPruefen(d, e.inhalt, quelle(d))); });
    return true; }
  antwort(404, { ok: false, text: "Unbekannt. | Unknown." }); return true; }
