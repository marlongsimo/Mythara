/*
 * Riftmere – Werkstatt-Schnittstelle (Leitstelle/Welt & Werkstatt 18.12., „Server statt App“): nur lesend und rechnend, ohne Spielerdaten.
 *  GET  /werkstatt/daten?art=gegner|beute|laeden → die WIRKSAMEN Werte (TS + Anpassung), je angepasstem Pfad { ts, wert } (woher er kommt)
 *       und rahmen: { "<feldpfad ohne Id>": { min, max, ganz?, paar? } } (Eingabegrenzen)
 *  POST /werkstatt/pruefen  { datei: "gegner"|"beute"|"laeden", inhalt } → { ok, fehler: [{ pfad, text }], warnungen } (Werkstatt blockiert bei ok:false)
 *  POST /werkstatt/rechner/balance { gegner?: <wie gegner.json>, arten?: [..], held?: { stufen?: [..] } } → { ok, arten: { "<art>": { name, stufe, zeilen: [{ held, siegSek, todSek, verhaeltnis, farbe, dpsHeld, dpsGegner }] } } }
 *       Held je Stufe: alle Kampfskills und Defense = Stufe, LP = max(10, Stufe), Einhandschwert + Schild + Eisenwacht der passenden Seltenheit, Stil Akkurat
 *       (wie die Gefahrenanzeige: kampfSchaetzung). Ohne gegner: die wirksamen Werte (Vorher/Nachher = zwei Aufrufe). arten fehlt: die Arten aus gegner.
 *  POST /werkstatt/rechner/beute   { beute?: <wie beute.json>, arten: [..], drei?: boolean } → { ok, arten: { "<art>": { name, eintraege: [{ g, chance, proKill, je1000, medianKills, nur? }] } } }
 *       chance in Prozent je Wurf; proKill = erwartete Anzahl je Sieg; medianKills = Siege, bis er mit 50 % mindestens einmal gefallen ist; drei: Welten mit „höchstens drei Würfen“.
 * Zugang: Kopf „authorization: Bearer <WERKSTATT_SCHLUESSEL>“ (Umgebung des Servers; fehlt er dort, ist die Schnittstelle aus: 503).
 * Bremse: 60 Anfragen je Minute und Adresse, Body höchstens 256 KB. Texte „Deutsch | English“.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { MONSTER, stufeVon } from "../../shared/config";
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { kampfwerte, xpFuer } from "../../shared/kampfwerte";
import { kampfSchaetzung, gefahr } from "../../shared/gefahr";
import { LAEDEN } from "../../shared/laeden";
import { REGELN } from "../../shared/regeln";
import { anpassungPruefen, anpassungVersuch, ANPASSUNG_BASIS, ANPASSUNG_FELDER, type AnpassungsDatei } from "../../shared/anpassung";

const DATEIEN: AnpassungsDatei[] = ["gegner", "beute", "laeden", "regeln"], BODY_MAX = 256 * 1024, JE_MINUTE = 60;
const quelle = (d: AnpassungsDatei) => (d === "laeden" ? LAEDEN : d === "regeln" ? REGELN : MONSTER) as unknown as Record<string, unknown>;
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
  else if (d === "regeln") for (const [k, B] of Object.entries(REGELN)) werte[k] = { ...B };
  else for (const [k, L] of Object.entries(LAEDEN)) if (L.waren && L.waren.length) werte[k] = L.waren.map((w) => ({ g: w.g, preis: w.preis }));
  const angepasst: Record<string, { ts: unknown; wert: unknown }> = {};
  for (const [p, ts] of ANPASSUNG_BASIS[d]) { const teile = p.split("."); let wert: unknown;
    if (d === "regeln") wert = (REGELN as unknown as Record<string, Record<string, unknown>>)[teile[0]]?.[teile[1]];
    else if (d === "gegner") { wert = MONSTER[teile[0]] as unknown; for (const k of teile.slice(1)) wert = wert && (wert as Record<string, unknown>)[k]; }
    else { const L = (werte[teile[0]] || []) as Record<string, unknown>[], e = L.find((x) => x.g === teile[1]); wert = e && e[teile[2]]; }
    angepasst[p] = { ts, wert }; }
  return { art: d, werte, angepasst, rahmen: werkstattRahmen(d) }; }

const STUFEN = [10, 30, 50, 70, 90], ARTEN_MAX = 30, r1 = (v: number) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : null), r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Ausrüstung des Probehelden je Stufe (wie die Gefahrenanzeige ihn sieht) */
function probeHeld(L: number) { const s = L >= 65 ? "_mythisch" : L >= 45 ? "_legendaer" : L >= 35 ? "_episch" : L >= 20 ? "" : "_gewoehnlich", da = (id: string) => (GEGENSTAENDE[id] ? id : undefined);
  const xp = (n: number) => xpFuer(Math.max(1, Math.min(99, n))), X = { geschick: xp(L), staerke: xp(L), fernkampf: xp(L), magie: xp(L), defense: xp(L), lp: Math.max(0, xp(Math.max(10, L)) - xp(10)) };
  return kampfwerte(X, { waffe: da("eidschwert" + s), nebenhand: da("sternenschild" + s), kopf: da("eisenwachthelm" + s), brust: da("eisenwacht" + s), beine: da("eisenbeinschienen" + s) }, 0); }
export function rechnerBalance(e: { gegner?: unknown; arten?: unknown; held?: { stufen?: unknown } }): object {
  const anp = e.gegner && typeof e.gegner === "object" ? e.gegner : {}, arten = (Array.isArray(e.arten) ? e.arten.map(String) : Object.keys(anp)).filter((a) => MONSTER[a]).slice(0, ARTEN_MAX);
  if (!arten.length) return { ok: false, text: "arten angeben (oder gegner mit Einträgen). | Give arten (or gegner with entries)." };
  const st = Array.isArray(e.held?.stufen) ? (e.held!.stufen as unknown[]).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 100).slice(0, 10) : STUFEN, helden = (st.length ? st : STUFEN).map((L) => [L, probeHeld(L)] as const);
  return anpassungVersuch("gegner", anp, quelle("gegner"), () => ({ ok: true, arten: Object.fromEntries(arten.map((a) => [a, { name: MONSTER[a].name, stufe: stufeVon(a),
    zeilen: helden.map(([L, kw]) => { const S = kampfSchaetzung(kw, a); return S ? { held: L, siegSek: r1(S.sieg), todSek: r1(S.tod), verhaeltnis: r1(S.verhaeltnis * 100) === null ? null : Math.round(S.verhaeltnis * 100) / 100, farbe: gefahr(kw, a), dpsHeld: r1(S.held.dps), dpsGegner: r1(S.gegner.dps) } : { held: L, siegSek: null, todSek: null, verhaeltnis: null, farbe: null, dpsHeld: null, dpsGegner: null }; }) }])) })); }
export function rechnerBeute(e: { beute?: unknown; arten?: unknown; drei?: unknown }): object {
  const anp = e.beute && typeof e.beute === "object" ? e.beute : {}, arten = (Array.isArray(e.arten) ? e.arten.map(String) : Object.keys(anp)).filter((a) => MONSTER[a]).slice(0, ARTEN_MAX);
  if (!arten.length) return { ok: false, text: "arten angeben (oder beute mit Einträgen). | Give arten (or beute with entries)." };
  return anpassungVersuch("beute", anp, quelle("beute"), () => ({ ok: true, arten: Object.fromEntries(arten.map((a) => { const M = MONSTER[a], D = (e.drei === true && M.dropsDrei) || M.drops || [];
    const je = new Map<string, { g: string; chance: number; pro: number; nie: number; nur?: string }>();
    for (const R of D) for (const w of R.wurf) { const P = Math.min(1, w.chance / 100), [lo, hi] = w.anzahl || [1, 1], x = je.get(w.g) || { g: w.g, chance: 0, pro: 0, nie: 1, ...(R.nur || (w as { nur?: string }).nur ? { nur: R.nur || (w as { nur?: string }).nur } : {}) };
      x.chance += w.chance; x.pro += P * (lo + hi) / 2; x.nie *= 1 - P; je.set(w.g, x); }
    return [a, { name: M.name, eintraege: [...je.values()].map((x) => ({ g: x.g, chance: r3(x.chance), proKill: r3(x.pro), je1000: Math.round(x.pro * 1000 * 10) / 10, medianKills: x.nie < 1 ? Math.max(1, Math.ceil(Math.log(0.5) / Math.log(x.nie))) : null, ...(x.nur ? { nur: x.nur } : {}) })) }]; })) })); }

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
  if ((url.pathname === "/werkstatt/pruefen" || url.pathname === "/werkstatt/rechner/balance" || url.pathname === "/werkstatt/rechner/beute") && req.method === "POST") { let b = "", zuGross = false;
    req.on("data", (c: Buffer) => { if (zuGross) return; b += c; if (b.length > BODY_MAX) { zuGross = true; antwort(413, { ok: false, text: "Zu groß. | Too large." }); req.destroy(); } });
    req.on("end", () => { if (zuGross) return; let e: { datei?: unknown; inhalt?: unknown }; try { e = JSON.parse(b || "{}"); } catch { antwort(400, { ok: false, text: "Kein gültiges JSON. | Invalid JSON." }); return; }
      if (url.pathname === "/werkstatt/rechner/balance") { antwort(200, rechnerBalance(e as never)); return; }
      if (url.pathname === "/werkstatt/rechner/beute") { antwort(200, rechnerBeute(e as never)); return; }
      const d = e.datei as AnpassungsDatei; if (!DATEIEN.includes(d)) { antwort(400, { ok: false, text: "datei = gegner | beute | laeden" }); return; }
      antwort(200, anpassungPruefen(d, e.inhalt, quelle(d))); });
    return true; }
  antwort(404, { ok: false, text: "Unbekannt. | Unknown." }); return true; }
