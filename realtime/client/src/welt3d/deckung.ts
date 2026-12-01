/*
 * Riftmere – #201 Modularer Baukasten: was angelegte Teile am Helden verdecken.
 * Die Figuren-Fabrik schreibt an jedes Netz userData (glTF-extras):
 *  – Körper: koerper.<stelle> mit { stelle, haut_bezug }
 *  – Rüstungsteile und Helme: { verdeckt: [Stellen], haar: bool, bart: bool }
 * Ohne Angabe (Teile von vor dem Baukasten) gilt wie bisher: unter einem Helm keine Frisur, der Bart bleibt.
 * Ohne three.js, damit es sich ohne Browser prüfen lässt (test/deckung.test.mjs).
 */
export interface Deckung { verdeckt: string[]; haar: boolean; bart: boolean }
interface MitDaten { userData?: Record<string, unknown>; parent?: MitDaten | null }

/** userData eines Knotens oder seiner Eltern, die diesen Schlüssel tragen (three.js legt die glTF-extras an den Knoten) */
export function datenAn(o: MitDaten | null | undefined, schluessel: string): Record<string, unknown> | null {
  while (o) { if (o.userData && schluessel in o.userData) return o.userData; o = o.parent; } return null; }

export function deckungAn(o: MitDaten): Deckung | null { const d = datenAn(o, "verdeckt"); if (!d) return null;
  return { verdeckt: Array.isArray(d.verdeckt) ? d.verdeckt.filter((s): s is string => typeof s === "string") : [], haar: d.haar !== false, bart: d.bart !== false }; }

/** Deckung eines ganzen Teils aus allen seinen Netzen (ein Teil kann mehrere haben, welt3d/teilanhaengen.ts): Stellen vereint,
 *  Haar und Bart aus, sobald ein Netz sie verdeckt; null, wenn kein Netz etwas angibt */
export function deckungIn(quelle: { traverse(f: (o: MitDaten & { isMesh?: boolean }) => void): void }): Deckung | null {
  let alle: Deckung | null = null;
  quelle.traverse((o) => { if (!o.isMesh) return; const d = deckungAn(o); if (!d) return;
    if (!alle) alle = { verdeckt: [], haar: true, bart: true }; const a: Deckung = alle;
    for (const s of d.verdeckt) if (!a.verdeckt.includes(s)) a.verdeckt.push(s); a.haar = a.haar && d.haar; a.bart = a.bart && d.bart; });
  return alle; }

/** #202: die Grundfigur hat eine feste Hautfarbe (userData.haut_fest) – nicht umfärben */
export function hautFest(o: MitDaten): boolean { const d = datenAn(o, "haut_fest"); return Boolean(d && d.haut_fest === true); }

/** #202: wird dieses Körpernetz nach der Hautfarbe gefärbt? Nein nur bei userData.haut === false (Kleidung am Körper); ohne Angabe ja (alte Grundfiguren) */
export function hautStelle(o: MitDaten): boolean { const d = datenAn(o, "haut"); return !(d && d.haut === false); }

/** Bezugshelligkeit der Haut aus der Grundfigur (userData.haut_bezug), sonst null */
export function hautBezug(o: MitDaten): number | null { const d = datenAn(o, "haut_bezug"); return d && typeof d.haut_bezug === "number" && d.haut_bezug > 0 ? d.haut_bezug : null; }

/** Was die angelegten Teile (ids) verdecken. deckung: Knotenname → Deckung (nur für schon geladene Teile); name: id → Knotenname */
export function verdecktDurch(ids: string[], deckung: ReadonlyMap<string, Deckung>, name: (id: string) => string): { stellen: Set<string>; haarAus: boolean; bartAus: boolean } {
  const stellen = new Set<string>(); let haarAus = false, bartAus = false;
  for (const id of ids) { const d = deckung.get(name(id));
    if (!d) { if (id.startsWith("kopf.helm.")) haarAus = true; continue; } /* noch nicht geladen oder ohne Angabe: wie bisher */
    for (const s of d.verdeckt) stellen.add(s); if (!d.haar) haarAus = true; if (!d.bart) bartAus = true; }
  return { stellen, haarAus, bartAus }; }
