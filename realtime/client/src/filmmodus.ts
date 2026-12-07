/**
 * Filmmodus für Admins (#212) – Bedienung. Nur für Admins (Flag kommt von Systeme), nichts davon ist sonst sichtbar.
 * - Taste F8 bzw. Knopf im Menü: blendet die ganze Oberfläche aus (Chat, Minikarte, Namensschilder wählbar). F8 / Esc holt sie zurück.
 * - Filmmenü (klein, am Rand, wird bei Aufnahme ausgeblendet): freie Kamera, Start- und Zielpunkt aus der aktuellen Kamera,
 *   Dauer der Fahrt, Fahrt starten/stoppen.
 * Kamera und Rechte liefert Systeme (window.RIFT_FILM, Server-Meldung {t:"film",erlaubt}); fehlt sie, tut das Menü nichts.
 */
export type Pose = { x: number; y: number; z: number; blick: number };
/** Zugang von Systeme (client/src/film.ts), global als window.RIFT_FILM */
export interface FilmZugang {
  an(): void; aus(): void; pose(): Pose; kamera(o: { art: "frei" | "kreis" | "held"; tempo?: number; hoehe?: number; abstand?: number; winkel?: number }): void;
  zeitlupe(f: number): void; fahrt(w: Array<Pose & { dauer: number }>): void; ausblenden(o: { hud?: boolean; chat?: boolean; minikarte?: boolean; namen?: boolean }): void;
}
const zugang = () => (window as unknown as { RIFT_FILM?: FilmZugang }).RIFT_FILM ?? null;
const CSS = `
body.film > *:not(#ez-feld):not(#ez-film):not(script):not(style) { display: none !important; }
body.film.film-ohneschilder .ez-ebene3d { display: none !important; }
body.film #ez-film { opacity: 0; pointer-events: none; }
#ez-film { position: fixed; left: 8px; bottom: 8px; z-index: 9000; font: 12px Inter, sans-serif; color: #e8dcc0; background: rgba(15,11,7,.88); border: 1.5px solid #4a3a28; border-radius: 10px; padding: 8px 10px; display: grid; gap: 6px; max-width: 230px; }
#ez-film[hidden] { display: none; } #ez-film b { font: 600 13px Cinzel, Georgia, serif; }
#ez-film button { font: inherit; color: inherit; background: #241b10; border: 1px solid #4a3a28; border-radius: 7px; padding: 5px 8px; cursor: pointer; }
#ez-film .reihe { display: flex; gap: 6px; flex-wrap: wrap; } #ez-film label { display: flex; gap: 6px; align-items: center; } #ez-film input[type=range] { flex: 1; min-width: 0; }
`;
let istAdmin = () => false, von: Pose | null = null, nach: Pose | null = null, menue: HTMLElement | null = null;
const $ = <T extends HTMLElement>(s: string) => menue!.querySelector(s) as T;

/** Ausblenden an/aus; liefert den neuen Zustand */
export function filmAus(an?: boolean): boolean {
  if (!istAdmin()) return false;
  const neu = an ?? !document.body.classList.contains("film"); document.body.classList.toggle("film", neu); const z = zugang(); if (z) { if (neu) z.an(); else z.aus(); z.ausblenden({ hud: neu, chat: neu, minikarte: neu, namen: neu && document.body.classList.contains("film-ohneschilder") }); } return neu;
}
export function filmmodusStart(opt: { istAdmin: () => boolean }): void {
  istAdmin = opt.istAdmin;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  menue = document.createElement("div"); menue.id = "ez-film"; menue.hidden = true;
  menue.innerHTML = `<b>Filmmodus</b>
    <div class="reihe"><button data-a="aus">Oberfläche aus (F8)</button><button data-a="frei">Freie Kamera</button></div>
    <label><input type="checkbox" data-o="schilder"> Namensschilder aus</label>
    <div class="reihe"><button data-a="start">Start setzen</button><button data-a="ziel">Ziel setzen</button></div>
    <label>Dauer <input type="range" min="5" max="120" value="30" data-o="dauer"><span data-o="dauertext">30 s</span></label>
    <div class="reihe"><button data-a="fahrt">▶ Fahrt</button><button data-a="stopp">■ Stopp</button><button data-a="zu">Menü zu</button></div>
    <small data-o="info">Start und Ziel fehlen noch.</small>`;
  document.body.appendChild(menue);
  const info = (t: string) => { $("[data-o=info]").textContent = t; };
  const dauer = $<HTMLInputElement>("[data-o=dauer]"); dauer.oninput = () => { $("[data-o=dauertext]").textContent = dauer.value + " s"; };
  $<HTMLInputElement>("[data-o=schilder]").onchange = (e) => document.body.classList.toggle("film-ohneschilder", (e.target as HTMLInputElement).checked);
  let frei = false; const dest: Array<Pose & { dauer: number }> = [];
  menue.onclick = (e) => { const a = (e.target as HTMLElement).dataset.a, z = zugang(); if (!a || !istAdmin() || !z) return;
    if (a === "aus") filmAus(true);
    else if (a === "frei") { frei = !frei; z.kamera({ art: frei ? "frei" : "held" }); info(frei ? "Freie Kamera an." : "Kamera folgt wieder dem Helden."); }
    else if (a === "start") { von = z.pose(); info(nach ? "Start und Ziel gesetzt." : "Start gesetzt, Ziel fehlt."); }
    else if (a === "ziel") { nach = z.pose(); info(von ? "Start und Ziel gesetzt." : "Ziel gesetzt, Start fehlt."); }
    else if (a === "fahrt") { if (von && nach) { dest.length = 0; dest.push({ ...von, dauer: 0.01 }, { ...nach, dauer: +dauer.value }); z.fahrt(dest); info("Fahrt läuft …"); } else info("Erst Start und Ziel setzen."); }
    else if (a === "stopp") z.kamera({ art: "frei" });
    else if (a === "zu") menue!.hidden = true; };
  addEventListener("keydown", (e) => { if (!istAdmin()) return;
    if (e.key === "F8") { e.preventDefault(); if (document.body.classList.contains("film")) filmAus(false); else { menue!.hidden = false; filmAus(true); } }
    else if (e.key === "Escape" && document.body.classList.contains("film")) filmAus(false); });
  addEventListener("ez-film", ((e: CustomEvent) => { if (e.detail && e.detail.an === false) info("Filmmodus aus."); }) as EventListener);
}
/** Menü öffnen (vom Knopf in den Einstellungen für Admins) */
export function filmMenue(an = true): void { if (istAdmin() && menue) menue.hidden = !an; }
