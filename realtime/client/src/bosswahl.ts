/*
 * Riftmere – Wahl am Boss-Eingang nach der Quest (#125 zu #116): „Öffentlich“ (Standard: offene Welt, wer da ist, kämpft mit, kein Eintritt)
 * oder „Eigene Instanz“ (allein, gegebenenfalls mit Eintritt wie dem Federsiegel). Der Server bestätigt ({ t: "bosswahl" }), dann geht es hinein.
 */
import type { InstanzDef, BossWahl } from "../../shared/boss";
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { inventar } from "./inventar";
import { bossWahl } from "./welt";
import { BOSSE } from "../../shared/bosse";

/** A3 Tod: welche Regel beim Fallen gilt – wie der Server (server/src/tod.ts todArtBei): in der eigenen Instanz deren Angabe, sonst die des Bosses; öffentlich die des Bosses */
export function todArtFuer(I: InstanzDef, wahl: BossWahl): "sicher" | "gefaehrlich" | "normal" {
  const B = (I.gegner || []).map((g) => BOSSE[g.art]).find((b) => b && b.tod); return (wahl === "instanz" && I.tod) || (B && B.tod) || "normal"; }
/** Texte der Warnschilder (Quests, doku/quests/warnschilder.md) */
const TOD_TEXT = {
  sicher: { sym: "🛡", titel: "Sicher", kurz: "Wer hier fällt, verliert nichts." },
  gefaehrlich: { sym: "☠", titel: "Gefährlich", kurz: "Wer hier fällt, verliert alles außer dem, was sich nicht tauschen lässt.", zusatz: "Was du nicht verlieren willst, bring vorher zur Bank." },
} as const;
/** „Bei diesem Boss nicht mehr fragen“ (Wunsch des Nutzers, 28.11.): je Instanz in diesem Browser gemerkt */
const OHNE_FRAGE = "ez_boss_ohne_frage";
const ohneFrage = (): string[] => { try { return JSON.parse(localStorage.getItem(OHNE_FRAGE) || "[]"); } catch { return []; } };
const ohneFrageMerken = (id: string): void => { try { localStorage.setItem(OHNE_FRAGE, JSON.stringify([...new Set([...ohneFrage(), id])])); } catch { /* privat */ } };
const todBand = (art: "sicher" | "gefaehrlich" | "normal", klein = false): string => { if (art === "normal") return ""; const T = TOD_TEXT[art];
  return klein ? `<span class="btod ${art}">${T.sym} ${T.titel}</span>` : `<div class="btodband ${art}"><b>${T.sym} ${T.titel}</b><span>${T.kurz}</span>${"zusatz" in T ? `<small>${T.zusatz}</small>` : ""}</div>`; };

const $ = (s: string) => document.querySelector(s) as HTMLElement;
/** Das Fenster zeigen; weiter(wahl) wird nach der Wahl gerufen (der Aufrufer fragt den Server und springt hinein) */
export function bossWahlFenster(I: InstanzDef, weiter: (wahl: BossWahl) => void): void {
  const f = $("#ez-konto"); f.hidden = false;
  const G = I.eintritt ? GEGENSTAENDE[I.eintritt] : undefined, inv = inventar(), hat = G ? inv.rucksack.reduce((n, g, i) => n + (g === I.eintritt ? (inv.anzahl || [])[i] || 1 : 0), 0) : 0;
  const zuletzt = bossWahl(I.id), todOe = todArtFuer(I, "oeffentlich"), todIn = todArtFuer(I, "instanz");
  const schliessen = () => { removeEventListener("keydown", esc, true); f.hidden = true; f.innerHTML = ""; };
  const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); schliessen(); } }; addEventListener("keydown", esc, true);
  f.innerHTML = `<div class="tafel bosswahl"><i class="ecke a"></i><i class="ecke b"></i><i class="ecke c"></i><i class="ecke d"></i><button type="button" class="schliessen" data-w="zu" aria-label="Schließen">✕</button>
    <h2>${I.name}</h2><div class="zier"></div>${todOe === todIn ? todBand(todOe) : ""}
    <div class="bwahlen">
      <button type="button" class="bwahl${zuletzt === "oeffentlich" ? " zuletzt" : ""}" data-w="oeffentlich"><span class="bsym" aria-hidden="true">👥</span><b>Öffentlich</b>
        <small>In der offenen Welt – wer da ist, kämpft mit. Jeder mit genug Schaden bekommt eigene Beute.</small><em>Kein Eintritt</em>${todOe !== todIn ? todBand(todOe, true) : ""}</button>
      <button type="button" class="bwahl${zuletzt === "instanz" ? " zuletzt" : ""}${G && hat < 1 ? " fehlt" : ""}" data-w="instanz"><span class="bsym" aria-hidden="true">🛡️</span><b>Eigene Instanz</b>
        <small>Du kämpfst allein, niemand stört.</small><em>${G ? `Eintritt: 1 ${G.name} <i>(du hast ${hat})</i>` : "Kein Eintritt"}</em>${todOe !== todIn ? todBand(todIn, true) : ""}</button>
    </div></div>`;
  f.onpointerdown = (e) => e.stopPropagation(); f.onkeydown = (e) => e.stopPropagation();
  f.onclick = (e) => { if (e.target === f) { schliessen(); return; } const t = (e.target as HTMLElement).closest<HTMLElement>("[data-w]"); if (!t) return; const w = t.dataset.w;
    if (w === "zu") { schliessen(); return; }
    if (w === "zurueck") { schliessen(); bossWahlFenster(I, weiter); return; }
    if (w === "ja") { if ((f.querySelector(".bmerk input") as HTMLInputElement | null)?.checked) ohneFrageMerken(I.id); schliessen(); weiter(t.dataset.wahl as BossWahl); return; }
    /* gefährlich: aktiv bestätigen (Warnschild-Rückfrage), bevor es hineingeht */
    if (todArtFuer(I, w as BossWahl) === "gefaehrlich" && !ohneFrage().includes(I.id)) { const T = TOD_TEXT.gefaehrlich;
      (f.querySelector(".tafel") as HTMLElement).innerHTML = `<i class="ecke a"></i><i class="ecke b"></i><i class="ecke c"></i><i class="ecke d"></i><button type="button" class="schliessen" data-w="zu" aria-label="Schließen">✕</button>
        <h2>${I.name}</h2><div class="zier"></div><div class="btodband gefaehrlich gross"><b>${T.sym} ${T.titel}</b><span>Wirklich eintreten? Wer hier fällt, verliert alles außer dem Nicht-Handelbaren.</span><small>${T.zusatz}</small></div>
        <div class="bfrage"><button type="button" class="bja" data-w="ja" data-wahl="${w}">Ich weiß, was ich tue</button><button type="button" class="bnein" data-w="zurueck">Umkehren</button></div>
        <label class="bmerk"><input type="checkbox"> Bei diesem Boss nicht mehr fragen</label>`;
      (f.querySelector(".bnein") as HTMLElement).focus(); return; }
    schliessen(); weiter(w as BossWahl); };
}
