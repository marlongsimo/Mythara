/*
 * Riftmere – Teleport-Ziele für Admins in der Admin-Welt (Wunsch des Nutzers 07.12., Leitstelle; Bedienung: Oberfläche im Filmmenü).
 * Nur der Server rechnet die Liste (WELTKAMPF ist groß) und schickt sie dem Browser ({ t: "admin_ziele" }); er prüft auch jeden Sprung (rpg_admins, nur Admin-Welt).
 * Kategorien:
 *  – stadt: die Wegstein-Ziele (Ankunft wie beim Wegstein)
 *  – region: jedes Kampfgebiet am Startpunkt (dort, wo man auch hineinkommt)
 *  – splitterstein: alle gesetzten Splittersteine (Ankunft zwei Felder südlich, wie beim Sprung)
 *  – boss: Gebiet des Bosses (BOSSE) – in Kammern am Eingang des Raums, im offenen Gelände ein freies Feld etwa BOSS_ABSTAND vom Boss, nie im Kampf
 *  – ort: besondere Orte (Etappe 2: Eingang der Lichtergrotte)
 */
import { WEGSTEIN_ZIELE } from "./wegstein";
import { SPLITTERSTEINE, steinGesetzt } from "./splitternetz";
import { WELTKAMPF, type WeltKampfGebiet } from "./weltzonen";
import { BOSSE } from "./bosse";
import { ETAPPE1_GEGNER } from "./etappe1_gegner";
import { etappeAn } from "./etappen";
import { MONSTER } from "./config";

export type AdminKategorie = "stadt" | "region" | "splitterstein" | "boss" | "ort";
export interface AdminZiel { id: string; name: string; kategorie: AdminKategorie; stufe?: number; /** Ankunft (Weltfelder) */ x: number; y: number; region: string }
/** Bosse im offenen Gelände: so weit weg ankommen (Felder) */
export const BOSS_ABSTAND = 8;
/** Gebiete bis zu dieser Größe gelten als Kammer (Ankunft am Eingang = Startpunkt des Gebiets) */
const KAMMER = 200;

const frei = (g: WeltKampfGebiet, x: number, y: number): boolean => { const z = g.zeilen[Math.floor(y)]; return Boolean(z) && z[Math.floor(x)] === "."; };
/** freies Feld (lokal) möglichst nah an (x, y), in Ringen nach außen */
function freiesFeld(g: WeltKampfGebiet, x: number, y: number): [number, number] | null {
  for (let r = 0; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const a = Math.floor(x) + dx, b = Math.floor(y) + dy; if (frei(g, a, b)) return [a + 0.5, b + 0.5]; }
  return null; }
/** Ankunft vor einem Boss: Kammer → Startpunkt; offenes Gelände → BOSS_ABSTAND Felder Richtung Startpunkt, dort das nächste freie Feld */
function bossAnkunft(g: WeltKampfGebiet, bx: number, by: number): [number, number] {
  const s = g.start[0] || [bx, by];
  const d = Math.hypot(s[0] - bx, s[1] - by) || 1, k = Math.min(1, BOSS_ABSTAND / d), f = freiesFeld(g, bx + (s[0] - bx) * k, by + (s[1] - by) * k); return f || [s[0], s[1]]; }

/** Etappe 2: [id, Name, Kategorie, Gegner-Art (für Name und Stufe), x, y, Region] */
export const ETAPPE2_ZIELE: [string, string, AdminKategorie, string, number, number, string][] = [
  ["ort:lichtergrotte", "Lichtergrotte – Eingang", "ort", "", 6375.5, 6729.7, "rabenmoor"],
  ["boss:kernbaum@kernbaum_hain", "Der Kranke Kernbaum (Zugang)", "boss", "kernbaum", 6416.5, 7019.5, "fl_186_211"],
  ["boss:bohrwurm@bohrwurm_kaverne", "Der Steinbohrer (Zugang)", "boss", "bohrwurm", 11848.5, 9620.5, "steinhag_zunftstollen"],
];
let liste: AdminZiel[] | null = null;
/** Alle Ziele (einmal gerechnet), sortiert nach Kategorie und Name */
export function adminZiele(): AdminZiel[] {
  if (liste) return liste; const aus: AdminZiel[] = [], namen = new Map<string, number>();
  for (const z of WEGSTEIN_ZIELE) aus.push({ id: "stadt:" + z.id, name: z.name, kategorie: "stadt", x: z.x, y: z.y, region: z.region });
  for (const g of WELTKAMPF) namen.set(g.name, (namen.get(g.name) || 0) + 1);
  for (const g of WELTKAMPF) { const s = g.start[0]; if (!s) continue; aus.push({ id: "region:" + g.region, name: (namen.get(g.name) || 0) > 1 ? `${g.name} (${g.region})` : g.name, kategorie: "region", stufe: g.stufe, x: g.x0 + s[0], y: g.y0 + s[1], region: g.region }); }
  for (const st of SPLITTERSTEINE) if (steinGesetzt(st)) aus.push({ id: "splitterstein:" + st.id, name: "Splitterstein " + st.name, kategorie: "splitterstein", x: st.x!, y: st.y!, region: st.region });
  for (const g of WELTKAMPF) for (const l of g.lager) if (BOSSE[l.art]) { const [x, y] = bossAnkunft(g, 2 * l.x, 2 * l.y) /* Lager stehen in halben Weltfeldern (karten.ts WELT_LAGER), Ankunft und Start in Weltfeldern */, M = MONSTER[l.art];
    aus.push({ id: "boss:" + l.art + "@" + g.region, name: (M && M.name) || l.art, kategorie: "boss", stufe: (M && M.stufe) || g.stufe, x: g.x0 + x, y: g.y0 + y, region: g.region }); }
  /* Etappe 1: Sandfürst und Turmmeister stehen nicht in den Lagern der Weltzonen (sie kommen erst mit dem Schalter, server/src/index.ts) – hier trotzdem als Ziele, nur wo Etappe 1 in der Admin-Welt gilt */
  if (etappeAn(1, "admin")) for (const e of ETAPPE1_GEGNER) { const g = WELTKAMPF.find((q) => q.karte === e.karte), M = MONSTER[e.art]; if (!g || !M) continue; const [x, y] = bossAnkunft(g, e.x - g.x0, e.y - g.y0);
    aus.push({ id: "boss:" + e.art + "@" + g.region, name: M.name || e.art, kategorie: "boss", stufe: M.stufe || g.stufe, x: g.x0 + x, y: g.y0 + y, region: g.region }); }
  /* Etappe 2 (Wunsch des Nutzers 17.12., Leitstelle): nur wo Etappe 2 in der Admin-Welt gilt. Die Skilling-Bosse kämpfen in einer Instanz je Spieler (shared/bosse.ts INSTANZEN) –
     Ankunft daher draußen vor dem Zugang (welt/skillingbosse.json „draussen“, ein Feld weiter weg), nie in der Arena. Lichtergrotte: Eingang in Rabenmoor (regionen/rabenmoor/spiel.json
     lichtergrotte_eingang, lokal 103|71,2) – Ankunft 2,5 Felder südlich davor. Alle drei Stellen sind frei (Test adminziele). */
  if (etappeAn(2, "admin")) for (const [id, name, kategorie, art, x, y, region] of ETAPPE2_ZIELE) { const M = art ? MONSTER[art] : undefined;
    aus.push({ id, name: M ? `${M.name} (Zugang)` : name, kategorie, ...(M && M.stufe ? { stufe: M.stufe } : {}), x, y, region }); }
  const reihe: AdminKategorie[] = ["stadt", "region", "splitterstein", "boss", "ort"];
  aus.sort((a, b) => reihe.indexOf(a.kategorie) - reihe.indexOf(b.kategorie) || a.name.localeCompare(b.name, "de"));
  liste = aus; return aus; }
export const adminZiel = (id: string): AdminZiel | undefined => adminZiele().find((z) => z.id === id);
