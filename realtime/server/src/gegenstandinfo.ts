/*
 * Riftmere – Gegenstand-Info (Auftrag des Nutzers 18.12.): Aktionsmenü „Info“ öffnet ein Server-Fenster mit Name, Seltenheit, Beschreibung und Werten.
 * Ohne Build änderbar: die App zeichnet nur die Bausteine (server/src/fenster.ts). Texte zweisprachig „Deutsch | English“.
 * Werte wie im Untersuchen-Fenster (werteVon in shared/gegenstaende.ts), dazu handelbar und Ladungen des Exemplars.
 */
import { GEGENSTAENDE, SELTENHEITEN, werteVon, handelbar, type Daten } from "../../shared/gegenstaende";
import { SPEZIAL } from "../../shared/spezial";
import type { FensterDef, Baustein } from "./fenster";

const SELTEN_EN: Record<string, string> = { anfaenger: "Training", gewoehnlich: "Common", set: "Set", selten: "Rare", episch: "Epic", legendaer: "Legendary", mythisch: "Mythic" };
/** Bezeichnungen der Wertezeilen (werteVon) auf Englisch; was fehlt, bleibt deutsch */
const LABEL_EN: Record<string, string> = { Kampfart: "Combat style", Geschick: "Accuracy", "Stärke": "Strength", "Fernkampf-Angriff": "Ranged attack", "Fernkampf-Stärke": "Ranged strength",
  "Magische Genauigkeit": "Magic accuracy", "Magie-Stärke": "Magic strength", Angriffstempo: "Attack speed", Reichweite: "Range", "Eigene Abwehr": "Own defence", "Hände": "Hands",
  Geladen: "Charged", Laden: "Charging", "Benötigt": "Requires", "Verteidigung Nahkampf": "Melee defence", "Verteidigung Fernkampf": "Ranged defence", "Verteidigung Magie": "Magic defence",
  Magieschaden: "Magic damage", Kampfwerte: "Combat stats", Verteidigung: "Defence" };
const WORT_EN: [RegExp, string][] = [[/\bNahkampf\b/g, "Melee"], [/\bFernkampf\b/g, "Ranged"], [/\bMagie\b/g, "Magic"], [/\bFelder\b/g, "tiles"], [/\bFeld\b/g, "tile"], [/zweihändig \(kein Schild\)/g, "two-handed (no shield)"],
  [/ je Treffer/g, " per hit"], [/\bTicks\b/g, "ticks"], [/\bNah\b/g, "Melee"], [/\bFern\b/g, "Ranged"], [/\bGeschick\b/g, "Accuracy"], [/\bStärke\b/g, "Strength"], [/\bDefense\b/g, "Defence"]];
const ART_EN: Record<string, string> = { Einhandschwert: "One-handed sword", Dolch: "Dagger", Zweihandschwert: "Two-handed sword", Speer: "Spear", Streitkolben: "Mace", Sense: "Scythe", Bogen: "Bow", Kurzbogen: "Short bow",
  Langbogen: "Longbow", Schildbogen: "Shield bow", Armbrust: "Crossbow", Stab: "Staff", Szepter: "Sceptre", Zepter: "Sceptre", Zauberbuch: "Spellbook", Schild: "Shield", "Schwere Rüstung": "Heavy armour",
  "Leichte Rüstung": "Light armour", "Stoffrüstung": "Cloth armour", Trank: "Potion", Ring: "Ring", Amulett: "Amulet", "Währung": "Currency", Rohstoff: "Material", Werkzeug: "Tool", Essen: "Food" };
const en = (t: string) => WORT_EN.reduce((s, [r, n]) => s.replace(r, n), t);
const zwei = (de: string, e: string) => (de === e ? de : `${de} | ${e}`);

/** Das Info-Fenster zu einem Gegenstand (d: Daten des Exemplars, falls bekannt). null: unbekannt */
export function gegenstandInfo(g: string, d?: Daten): FensterDef | null {
  const G = GEGENSTAENDE[g]; if (!G) return null;
  const S = SELTENHEITEN[G.seltenheit], teile: Baustein[] = [{ art: "bild", ding: g, hoehe: 96 }, { art: "text", text: zwei(`${S ? S.name : G.seltenheit} · ${G.art}`, `${SELTEN_EN[G.seltenheit] || G.seltenheit} · ${ART_EN[G.art] || G.art}`), stil: "klein" }];
  if (G.text) teile.push({ art: "text", text: G.text.slice(0, 400) });
  const zeilen = werteVon(G), eintraege: { id: string; text: string; rechts?: string }[] = zeilen.slice(0, 14).map(([k, v], i) => ({ id: "w" + i, text: zwei(k, LABEL_EN[k] || k), rechts: zwei(v, en(v)) }));
  if (G.spezial && SPEZIAL[G.spezial]) eintraege.push({ id: "spezial", text: "Spezialangriff | Special attack", rechts: `${SPEZIAL[G.spezial].name}` });
  if (G.waffe && (G.passiv || G.spezial)) eintraege.push({ id: "ladungen", text: "Ladungen | Charges", rechts: String((d && d.ladungen) || 0) });
  eintraege.push({ id: "handel", text: "Handelbar | Tradeable", rechts: handelbar(g, d) ? "ja | yes" : "nein | no" });
  if (eintraege.length) teile.push({ art: "trenner" }, { art: "liste", id: "werte", eintraege });
  teile.push({ art: "reihe", teile: [{ art: "knopf", id: "zu", text: "Schließen | Close", stil: "neben", zu: true }] });
  return { id: "info_" + g.slice(0, 30), titel: G.name, ...(S && /^#[0-9a-fA-F]{6}$/.test(S.farbe) ? { farbe: S.farbe } : {}), breite: "mittel", schliessbar: true, teile };
}
