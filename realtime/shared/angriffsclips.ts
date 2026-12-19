import daten from "./angriffsclips.json";

/** Normale Hiebe. Beispiel: waffen.ritterschwert = {"modus":"folge","clips":["hieb1h","stich"]}.
 * bossphasen.rotmantel_2 gilt ab der zweiten Phase nur für diese Phase (Nummerierung wie bossangriffe.json).
 * Namen bezeichnen Clips im Modell, keine Ressourcenpfade. Fehlende Clips behandelt der Client. */
interface Auswahl { modus: "folge" | "zufall"; clips: readonly string[] }
const objekt = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const name = (s: unknown): s is string => typeof s === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(s);

function gruppe(v: unknown, art: string): Map<string, Auswahl> {
  if (!objekt(v)) throw Error("angriffsclips.json: fehlende oder ungültige Gruppe " + art);
  const liste = new Map<string, Auswahl>();
  for (const [id, wert] of Object.entries(v)) {
    if (!name(id) || (art === "bossphasen" && !/^.+_[1-9][0-9]{0,2}$/.test(id)) ||
        !objekt(wert) || Object.keys(wert).length !== 2 || (wert.modus !== "folge" && wert.modus !== "zufall") ||
        !Array.isArray(wert.clips) || wert.clips.length < 1 || wert.clips.length > 32 || !wert.clips.every(name)) {
      throw Error("angriffsclips.json: ungültige Auswahl bei " + art + "." + id);
    }
    liste.set(id, { modus: wert.modus, clips: [...wert.clips] });
  }
  return liste;
}

export function angriffsclips(v: unknown, zufall: () => number = Math.random) {
  if (!objekt(v) || Object.keys(v).length !== 3) throw Error("angriffsclips.json: waffen, gegner und bossphasen erwartet");
  const waffen = gruppe(v.waffen, "waffen"), gegner = gruppe(v.gegner, "gegner"), phasen = gruppe(v.bossphasen, "bossphasen");
  // Nur Kosmetik. Kein Verbrauch des Simulationszufalls, kein persistierter Spielzustand.
  const stand = new WeakMap<object, { auswahl: Auswahl; index: number }>();
  return {
    hatWaffe: (id: string) => waffen.has(id),
    waehle(angreifer: object, waffe: string | undefined, typ: string | undefined, phase?: number): string | undefined {
      const auswahl = waffe ? waffen.get(waffe) : typ ?
        (phase === undefined ? undefined : phasen.get(typ + "_" + (phase + 1))) ?? gegner.get(typ) : undefined;
      if (!auswahl) return undefined;
      const clips = auswahl.clips;
      if (auswahl.modus === "zufall") return clips[Math.floor(zufall() * clips.length)];
      const alt = stand.get(angreifer);
      const index = alt?.auswahl === auswahl ? alt.index : 0;
      stand.set(angreifer, { auswahl, index: (index + 1) % clips.length });
      return clips[index];
    },
  };
}

export const ANGRIFFSCLIPS = angriffsclips(daten);
