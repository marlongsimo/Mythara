/*
 * Riftmere – Anpassungs-Schicht für die Werkstatt-Editoren (Leitstelle/Welt & Werkstatt 18.12.): Gegner-, Beute- und Ladenwerte feinjustieren,
 * ohne den TS-Code anzufassen. TS = Grundwerte, shared/anpassung/{gegner,beute,laeden}.json = nur Abweichungen. Der Server legt sie beim Start darüber.
 * Jeder Eintrag ist { wert, ts }: ts ist der TS-Wert, gegen den die Abweichung geschrieben wurde. Regeln (Leitstelle):
 *  · jede Id und jedes Feld muss es geben (sonst „verwaist“), Werte im erlaubten Rahmen,
 *  · wert = TS-Wert ist verboten (wiederholt nur den Grundwert),
 *  · hat sich der TS-Wert seither geändert (ts ≠ heutiger TS-Wert): Warnung „die Anpassung überdeckt eine TS-Änderung“.
 * Formate (Pfad = JSON-Pfad, z. B. „wolf.v2.staerke“):
 *  gegner.json { "<art>": { lp?, tempo?, v2?: { geschick?, staerke?, fernkampf?, magie?, defense?, angriffBonus?, staerkeBonus?, ticks?, abwehr?: { nah?, fern?, magie? } }, widerstand?: { nah?, fern?, magie? } } }
 *  beute.json  { "<art>": { "<gegenstand>": { chance?, anzahl? } } }   (ändert vorhandene Würfe; chance in Prozent 0–100, anzahl [min, max])
 *  laeden.json { "<ladenId>": { "<gegenstand>": { preis? } } }          (ändert vorhandene Waren)
 *  regeln.json { "<bereich>": { "<feld>": … } }                          (Spielregel-Zahlen aus shared/regeln.ts, je Bereich eigene Felder, z. B. jagd.neuKosten)
 * Werkzeug zum Übernehmen in die TS-Daten: werkzeug/anpassung_uebernehmen.mjs.
 */
export type AnpassungsDatei = "gegner" | "beute" | "laeden" | "regeln";
export interface AnpassungsMeldung { pfad: string; text: string }
export interface AnpassungsEintrag { pfad: string[]; wert: unknown; ts: unknown }
type Rahmen = { min: number; max: number; ganz?: boolean; paar?: boolean };

const R = (min: number, max: number, ganz = false): Rahmen => ({ min, max, ganz });
const ABWEHR = { nah: R(-200, 2000), fern: R(-200, 2000), magie: R(-200, 2000) }, WIDER = { nah: R(0, 10), fern: R(0, 10), magie: R(0, 10) };
/** Erlaubte Felder je Datei (verschachtelt wie im JSON) */
export const ANPASSUNG_FELDER: Record<AnpassungsDatei, Record<string, unknown>> = {
  gegner: { lp: R(1, 1e6, true), tempo: R(0.1, 20), v2: { geschick: R(0, 1000, true), staerke: R(0, 1000, true), fernkampf: R(0, 1000, true), magie: R(0, 1000, true), defense: R(0, 1000, true),
    angriffBonus: R(-200, 1000, true), staerkeBonus: R(-200, 1000, true), ticks: R(1, 40, true), abwehr: ABWEHR }, widerstand: WIDER },
  beute: { chance: R(0.000001, 100) /* Prozent, wie im Spiel (Sim: zf() × 100 < chance) */, anzahl: { min: 1, max: 1e6, ganz: true, paar: true } as Rahmen },
  laeden: { preis: R(0, 1e9, true) },
  /** 19.12. Spielregeln (shared/regeln.ts): hier stehen die Bereiche selbst – jeder hat eigene Felder */
  regeln: { jagd: { neuKosten: R(0, 1e6, true) } } };
const istRahmen = (x: unknown): x is Rahmen => !!x && typeof x === "object" && "min" in (x as object) && "max" in (x as object);
const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Die Einträge einer Datei flach (Pfad, Wert, ts) – und Formfehler */
export function anpassungFlach(datei: AnpassungsDatei, json: unknown): { eintraege: AnpassungsEintrag[]; fehler: AnpassungsMeldung[] } {
  const eintraege: AnpassungsEintrag[] = [], fehler: AnpassungsMeldung[] = [];
  if (!json || typeof json !== "object" || Array.isArray(json)) return { eintraege, fehler: [{ pfad: "", text: "Die Datei muss ein Objekt sein. | The file must be an object." }] };
  for (const [id, inhalt] of Object.entries(json as Record<string, unknown>)) {
    if (!inhalt || typeof inhalt !== "object" || Array.isArray(inhalt)) { fehler.push({ pfad: id, text: "Erwartet ein Objekt. | Expected an object." }); continue; }
    const geh = (o: Record<string, unknown>, felder: Record<string, unknown>, pfad: string[]) => {
      for (const [k, v] of Object.entries(o)) { const p = [...pfad, k];
        if ((datei === "beute" || datei === "laeden") && pfad.length === 1) { /* Beute/Läden: zweite Ebene ist der Gegenstand */
          if (!v || typeof v !== "object" || Array.isArray(v)) { fehler.push({ pfad: p.join("."), text: "Erwartet ein Objekt je Gegenstand. | Expected an object per item." }); continue; }
          geh(v as Record<string, unknown>, felder, p); continue; }
        const F = felder[k]; if (F === undefined) { fehler.push({ pfad: p.join("."), text: `Unbekanntes Feld „${k}“. | Unknown field "${k}".` }); continue; }
        if (istRahmen(F)) { const e = v as { wert?: unknown; ts?: unknown }; if (!e || typeof e !== "object" || !("wert" in e) || !("ts" in e)) { fehler.push({ pfad: p.join("."), text: "Erwartet { wert, ts }. | Expected { wert, ts }." }); continue; }
          eintraege.push({ pfad: p, wert: e.wert, ts: e.ts }); continue; }
        if (!v || typeof v !== "object" || Array.isArray(v)) { fehler.push({ pfad: p.join("."), text: "Erwartet ein Objekt. | Expected an object." }); continue; }
        geh(v as Record<string, unknown>, F as Record<string, unknown>, p); } };
    if (datei === "regeln") { const F = ANPASSUNG_FELDER.regeln[id]; if (!F) { fehler.push({ pfad: id, text: `Unbekannter Bereich „${id}“. | Unknown section "${id}".` }); continue; }
      geh(inhalt as Record<string, unknown>, F as Record<string, unknown>, [id]); continue; }
    geh(inhalt as Record<string, unknown>, ANPASSUNG_FELDER[datei], [id]); }
  return { eintraege, fehler }; }

/** Wo der Wert im Spiel liegt: lesen und schreiben (null: gibt es nicht) */
type Zugriff = { lesen: () => unknown; schreiben: (v: unknown) => void } | { fehler: string };
function zugriff(datei: AnpassungsDatei, quelle: Record<string, unknown>, pfad: string[]): Zugriff {
  const [id, ...rest] = pfad, O = quelle[id] as Record<string, unknown> | undefined;
  if (!O) return { fehler: `Unbekannte Id „${id}“ (verwaist). | Unknown id "${id}" (orphaned).` };
  if (datei === "regeln") { const k = rest[rest.length - 1]; if (rest.length !== 1 || !(k in O)) return { fehler: `„${id}“ hat kein Feld „${rest.join(".")}“. | "${id}" has no field "${rest.join(".")}".` };
    return { lesen: () => O[k], schreiben: (v) => { O[k] = v; } }; }
  if (datei === "gegner") { let o: Record<string, unknown> = O; for (const k of rest.slice(0, -1)) { const n = o[k]; if (!n || typeof n !== "object") return { fehler: `„${id}“ hat kein „${rest.slice(0, -1).join(".")}“. | "${id}" has no "${rest.slice(0, -1).join(".")}".` }; o = n as Record<string, unknown>; }
    const k = rest[rest.length - 1], vorgabe = rest[0] === "widerstand" ? 1 : rest[0] === "v2" ? 0 : undefined; /* fehlt: Widerstand 1, v2-Werte 0 */
    if (!(k in o) && vorgabe === undefined) return { fehler: `„${id}“ hat kein Feld „${rest.join(".")}“. | "${id}" has no field "${rest.join(".")}".` };
    if (rest[0] === "v2" && !O.v2) return { fehler: `„${id}“ hat keine Werte v2. | "${id}" has no v2 stats.` };
    return { lesen: () => (k in o ? o[k] : vorgabe), schreiben: (v) => { o[k] = v; } }; }
  const [g, feld] = rest;
  if (datei === "beute") { const W = ((O.drops || []) as { wurf: { g: string; chance: number; anzahl?: [number, number] }[] }[]).flatMap((d) => d.wurf).filter((w) => w.g === g);
    if (!W.length) return { fehler: `„${id}“ wirft „${g}“ nicht (verwaist). | "${id}" does not drop "${g}" (orphaned).` };
    if (W.some((w) => !gleich(w[feld as "chance"], W[0][feld as "chance"]))) return { fehler: `„${g}“ kommt bei „${id}“ mehrfach mit verschiedenen Werten vor. | "${g}" appears several times with different values.` };
    return { lesen: () => (feld === "anzahl" ? W[0].anzahl || [1, 1] : W[0].chance), schreiben: (v) => { for (const w of W) (w as Record<string, unknown>)[feld] = v; } }; }
  const Wa = ((O.waren || []) as { g: string; preis: number }[]).filter((w) => w.g === g);
  if (!Wa.length) return { fehler: `„${id}“ führt „${g}“ nicht (verwaist). | "${id}" does not sell "${g}" (orphaned).` };
  return { lesen: () => Wa[0].preis, schreiben: (v) => { for (const w of Wa) w.preis = v as number; } }; }

/** Grundwerte (TS) der angewendeten Pfade: Datei → Pfad → TS-Wert */
export const ANPASSUNG_BASIS: Record<AnpassungsDatei, Map<string, unknown>> = { gegner: new Map(), beute: new Map(), laeden: new Map(), regeln: new Map() };
const tsWert = (datei: AnpassungsDatei, z: { lesen: () => unknown }, pfad: string) => (ANPASSUNG_BASIS[datei].has(pfad) ? ANPASSUNG_BASIS[datei].get(pfad) : z.lesen());

/** Prüfen (Werkstatt beim Speichern, CI): Fehler blockieren, Warnungen nicht */
export function anpassungPruefen(datei: AnpassungsDatei, json: unknown, quelle: Record<string, unknown>): { ok: boolean; fehler: AnpassungsMeldung[]; warnungen: AnpassungsMeldung[] } {
  const { eintraege, fehler } = anpassungFlach(datei, json), warnungen: AnpassungsMeldung[] = [];
  for (const E of eintraege) { const p = E.pfad.join("."), z = zugriff(datei, quelle, E.pfad); if ("fehler" in z) { fehler.push({ pfad: p, text: z.fehler }); continue; }
    const F = (() => { let f: unknown = ANPASSUNG_FELDER[datei]; for (const k of datei === "gegner" ? E.pfad.slice(1) : datei === "regeln" ? E.pfad : E.pfad.slice(2)) f = (f as Record<string, unknown>)[k]; return f as Rahmen; })();
    const zahlOk = (x: unknown) => typeof x === "number" && Number.isFinite(x) && x >= F.min && x <= F.max && (!F.ganz || Number.isInteger(x));
    if (F.paar ? !(Array.isArray(E.wert) && E.wert.length === 2 && E.wert.every(zahlOk) && (E.wert[0] as number) <= (E.wert[1] as number)) : !zahlOk(E.wert)) {
      fehler.push({ pfad: p, text: F.paar ? `Erwartet [min, max] mit ganzen Zahlen ${F.min}–${F.max}. | Expected [min, max], integers ${F.min}–${F.max}.` : `Wert außerhalb ${F.min}–${F.max}${F.ganz ? " (ganze Zahl)" : ""}. | Value outside ${F.min}–${F.max}${F.ganz ? " (integer)" : ""}.` }); continue; }
    const ts = tsWert(datei, z, p);
    if (gleich(E.wert, ts)) fehler.push({ pfad: p, text: "Wiederholt nur den TS-Wert – bitte entfernen. | Only repeats the TS value – please remove." });
    else if (!gleich(E.ts, ts)) warnungen.push({ pfad: p, text: `Der TS-Wert ist jetzt ${JSON.stringify(ts)} (geschrieben gegen ${JSON.stringify(E.ts)}) – die Anpassung überdeckt diese Änderung. | The TS value is now ${JSON.stringify(ts)} (written against ${JSON.stringify(E.ts)}) – the adjustment overrides this change.` }); }
  return { ok: fehler.length === 0, fehler, warnungen }; }

/** Anwenden beim Start: nur gültige Einträge; merkt sich die TS-Werte. Zurück: die Meldungen (fürs Log) */
export function anpassungAnwenden(datei: AnpassungsDatei, json: unknown, quelle: Record<string, unknown>): AnpassungsMeldung[] {
  const P = anpassungPruefen(datei, json, quelle), schlecht = new Set(P.fehler.map((f) => f.pfad));
  for (const E of anpassungFlach(datei, json).eintraege) { const p = E.pfad.join("."); if (schlecht.has(p)) continue; const z = zugriff(datei, quelle, E.pfad); if ("fehler" in z) continue;
    if (!ANPASSUNG_BASIS[datei].has(p)) ANPASSUNG_BASIS[datei].set(p, z.lesen()); z.schreiben(Array.isArray(E.wert) ? [...E.wert] : E.wert); }
  return [...P.fehler, ...P.warnungen]; }
/** Rechnen mit einer Anpassung, ohne sie zu behalten (Werkstatt-Rechner): gültige Einträge setzen, f ausführen, alles zurück. Fehlerhafte Einträge bleiben weg. */
export function anpassungVersuch<T>(datei: AnpassungsDatei, json: unknown, quelle: Record<string, unknown>, f: () => T): T {
  const schlecht = new Set(anpassungPruefen(datei, json, quelle).fehler.map((x) => x.pfad)), zurueck: (() => void)[] = [];
  for (const E of anpassungFlach(datei, json).eintraege) { const p = E.pfad.join("."); if (schlecht.has(p)) continue; const z = zugriff(datei, quelle, E.pfad); if ("fehler" in z) continue;
    const alt = z.lesen(); z.schreiben(Array.isArray(E.wert) ? [...E.wert] : E.wert); zurueck.push(() => z.schreiben(alt)); }
  try { return f(); } finally { for (const r of zurueck.reverse()) r(); } }
