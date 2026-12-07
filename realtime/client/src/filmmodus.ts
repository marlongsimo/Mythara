/**
 * Filmmodus für Admins (#212) – Bedienung. Kamera und Rechte liefert Systeme (welt3d/film.ts, window.RIFT_FILM);
 * der Server gibt nur Admin-Konten frei (Ereignis „ez-film“ mit erlaubt:true). Sonst gibt es weder Taste noch Menü.
 * - F8: Filmmenü auf/zu. „Oberfläche aus“ (oder F8 im Menü) blendet alles aus (body.film); F8 oder Esc holt es zurück.
 * - Menü: freie Kamera (WASD/Pfeile, Q/E, Umschalt), Start-/Ziel-Pose, Dauer, Fahrt, Kreisfahrt, Zeitlupe, Namensschilder.
 */
export type Pose = { x: number; y: number; z: number; gieren: number; neigen: number; abstand: number };
type Stand = { erlaubt: boolean; an: boolean; frei: boolean; kreis: unknown; fahrt: unknown; zeitlupe: number; namen: boolean; aus: unknown };
interface FilmZugang { an(): void; aus(): void; frei(an: boolean): void; pose(): Pose; setze(p: Pose): void; fahrt(w: Pose[], s: number, weich?: boolean): void; fahrtStopp(): void;
  kreis(o: { tempo?: number; hoehe?: number; abstand?: number } | null): void; zeitlupe(f: number): void; namen(an: boolean): void; ausblenden(o: { hud?: boolean; chat?: boolean; minikarte?: boolean; namen?: boolean }): unknown; stand(): Stand; }
const zugang = () => (window as unknown as { RIFT_FILM?: FilmZugang }).RIFT_FILM ?? null;
const CSS = `
body.film > *:not(#ez-feld):not(#ez-film):not(#ez-film-rand):not(script):not(style) { display: none !important; }
body.film.film-ohneschilder .ez-ebene3d { display: none !important; }
body.film #ez-film { opacity: 0; pointer-events: none; }
#ez-film { position: fixed; left: 8px; bottom: 8px; z-index: 9000; font: 12px Inter, sans-serif; color: #e8dcc0; background: rgba(15,11,7,.88); border: 1.5px solid #4a3a28; border-radius: 10px; padding: 8px 10px; display: grid; gap: 6px; max-width: 230px; }
#ez-film[hidden], #ez-film-rand[hidden] { display: none; }
#ez-film.klein > *:not(.kopf) { display: none; } #ez-film .kopf { display: flex; justify-content: space-between; align-items: center; gap: 10px; } #ez-film .kopf button { padding: 1px 9px; }
#ez-film-rand { position: fixed; left: 6px; top: 46%; z-index: 9001; width: 44px; height: 44px; border-radius: 50%; border: 1.5px solid #4a3a28; background: rgba(15,11,7,.7); color: #e8dcc0; font-size: 20px; cursor: pointer; padding: 0; }
body.film #ez-film-rand { animation: ez-film-weg 4s forwards; } @keyframes ez-film-weg { 0%, 70% { opacity: .6; } 100% { opacity: 0; } } /* beim Ausblenden kurz zu sehen, danach unsichtbar, aber die Ecke bleibt antippbar */ #ez-film b { font: 600 13px Cinzel, Georgia, serif; }
#ez-film button { font: inherit; color: inherit; background: #241b10; border: 1px solid #4a3a28; border-radius: 7px; padding: 5px 8px; cursor: pointer; }
#ez-film .reihe { display: flex; gap: 6px; flex-wrap: wrap; } #ez-film label { display: flex; gap: 6px; align-items: center; } #ez-film input[type=range] { flex: 1; min-width: 0; }
`;
let von: Pose | null = null, nach: Pose | null = null, menue: HTMLElement | null = null, erlaubt = false;
const $ = <T extends HTMLElement>(s: string) => menue!.querySelector(s) as T;
const aus = () => document.body.classList.contains("film");
/** Oberfläche ausblenden (an) bzw. zurückholen */
function ausblenden(an: boolean): void { const z = zugang(); if (!erlaubt || !z) return;
  if (an) { z.an(); z.ausblenden({ hud: true, chat: true, minikarte: true, namen: $<HTMLInputElement>("[data-o=schilder]").checked }); document.body.classList.add("film"); }
  else { document.body.classList.remove("film"); z.ausblenden({}); } }
export function filmmodusStart(): void {
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  menue = document.createElement("div"); menue.id = "ez-film"; menue.hidden = true;
  menue.innerHTML = `<div class="kopf"><b>Filmmodus</b><button data-a="klein" aria-label="einklappen" title="Einklappen">–</button></div>
    <div class="reihe"><button data-a="aus">Oberfläche aus (F8)</button><button data-a="frei">Freie Kamera</button></div>
    <label><input type="checkbox" data-o="schilder"> Namensschilder aus</label>
    <div class="reihe"><button data-a="start">Start setzen</button><button data-a="ziel">Ziel setzen</button></div>
    <label>Dauer <input type="range" min="5" max="120" value="30" data-o="dauer"><span data-o="dauertext">30 s</span></label>
    <div class="reihe"><button data-a="fahrt">▶ Fahrt</button><button data-a="stopp">■ Stopp</button><button data-a="kreis">⟳ Kreis</button></div>
    <label>Zeitlupe <input type="range" min="5" max="100" value="100" data-o="lupe"><span data-o="lupetext">100 %</span></label>
    <div class="reihe"><button data-a="zu">Beenden</button></div>
    <small data-o="info">Start und Ziel fehlen noch.</small>`;
  document.body.appendChild(menue);
  const rand = document.createElement("button"); rand.id = "ez-film-rand"; rand.type = "button"; rand.hidden = true; rand.textContent = "🎬"; rand.setAttribute("aria-label", "Filmmodus"); document.body.appendChild(rand);
  rand.onclick = () => { if (aus()) ausblenden(false); else { menue!.hidden = !menue!.hidden; menue!.classList.remove("klein"); } };
  const info = (t: string) => { $("[data-o=info]").textContent = t; };
  const dauer = $<HTMLInputElement>("[data-o=dauer]"), lupe = $<HTMLInputElement>("[data-o=lupe]");
  dauer.oninput = () => { $("[data-o=dauertext]").textContent = dauer.value + " s"; };
  lupe.oninput = () => { $("[data-o=lupetext]").textContent = lupe.value + " %"; zugang()?.zeitlupe(+lupe.value / 100); };
  $<HTMLInputElement>("[data-o=schilder]").onchange = (e) => { const an = (e.target as HTMLInputElement).checked; zugang()?.namen(!an); };
  let kreis = false;
  menue.onclick = (e) => { const a = (e.target as HTMLElement).dataset.a, z = zugang(); if (!a || !erlaubt || !z) return;
    if (a === "aus") ausblenden(true);
    else if (a === "frei") { z.an(); z.frei(!z.stand().frei); }
    else if (a === "start") { z.an(); von = z.pose(); info(nach ? "Start und Ziel gesetzt." : "Start gesetzt, Ziel fehlt."); }
    else if (a === "ziel") { z.an(); nach = z.pose(); info(von ? "Start und Ziel gesetzt." : "Ziel gesetzt, Start fehlt."); }
    else if (a === "fahrt") { if (von && nach) { z.an(); z.setze(von); z.fahrt([von, nach], +dauer.value, true); info("Fahrt läuft …"); } else info("Erst Start und Ziel setzen."); }
    else if (a === "stopp") { z.fahrtStopp(); z.kreis(null); kreis = false; }
    else if (a === "kreis") { z.an(); kreis = !kreis; z.kreis(kreis ? { tempo: 0.15 } : null); info(kreis ? "Kreisfahrt läuft." : "Kreisfahrt aus."); }
    else if (a === "klein") menue!.classList.toggle("klein");
    else if (a === "zu") { menue!.hidden = true; z.aus(); document.body.classList.remove("film"); } };
  addEventListener("keydown", (e) => { if (!erlaubt) return;
    if (e.key === "F8") { e.preventDefault(); if (aus()) ausblenden(false); else if (menue!.hidden) menue!.hidden = false; else ausblenden(true); }
    else if (e.key === "Escape" && aus()) ausblenden(false); });
  addEventListener("ez-film", ((e: CustomEvent<Partial<Stand>>) => { const d = e.detail || {}; erlaubt = Boolean(d.erlaubt); rand.hidden = !erlaubt;
    if (!erlaubt) { menue!.hidden = true; document.body.classList.remove("film"); }
    if ((d as { fahrt?: unknown }).fahrt === "ende") info("Fahrt zu Ende."); }) as EventListener);
}
