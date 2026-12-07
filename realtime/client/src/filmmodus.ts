/**
 * Filmmodus für Admins (#212) – Bedienung. Kamera und Rechte liefert Systeme (welt3d/film.ts, window.RIFT_FILM);
 * der Server gibt nur Admin-Konten frei (Ereignis „ez-film“ mit erlaubt:true). Sonst gibt es weder Taste noch Menü.
 * - F8: Filmmenü auf/zu. „Oberfläche aus“ (oder F8 im Menü) blendet alles aus (body.film); F8 oder Esc holt es zurück.
 * - Menü: freie Kamera (WASD/Pfeile, Q/E, Umschalt), Start-/Ziel-Pose, Dauer, Fahrt, Kreisfahrt, Zeitlupe, Namensschilder.
 */
import { MONSTER } from "../../shared/config";
import { GEGENSTAENDE, SELTENHEITEN } from "../../shared/gegenstaende";
export type Pose = { x: number; y: number; z: number; gieren: number; neigen: number; abstand: number };
type Stand = { erlaubt: boolean; an: boolean; frei: boolean; kreis: unknown; fahrt: unknown; zeitlupe: number; namen: boolean; aus: unknown };
interface FilmZugang { an(): void; aus(): void; frei(an: boolean): void; pose(): Pose; setze(p: Pose): void; fahrt(w: Pose[], s: number, weich?: boolean): void; fahrtStopp(): void; statisten(art: string, anzahl?: number): void; statistenWeg(): void; ziele?(): unknown; teleport?(id: string): void; ausruestung(a: Record<string, string | null> | null): unknown;
  kreis(o: { tempo?: number; hoehe?: number; abstand?: number } | null): void; zeitlupe(f: number): void; namen(an: boolean): void; ausblenden(o: { hud?: boolean; chat?: boolean; minikarte?: boolean; namen?: boolean }): unknown; stand(): Stand; }
const zugang = () => (window as unknown as { RIFT_FILM?: FilmZugang }).RIFT_FILM ?? null;
const CSS = `
body.film > *:not(#ez-feld):not(#ez-film):not(#ez-film-rand):not(script):not(style) { display: none !important; }
body.film.film-ohneschilder .ez-ebene3d { display: none !important; }
body.film #ez-film { opacity: 0; pointer-events: none; }
#ez-film { position: fixed; left: 8px; bottom: 8px; z-index: 9000; font: 12px Inter, sans-serif; color: #e8dcc0; background: rgba(15,11,7,.88); border: 1.5px solid #4a3a28; border-radius: 10px; padding: 8px 10px; display: grid; gap: 6px; max-width: 230px; }
#ez-film[hidden], #ez-film-rand[hidden] { display: none; }
#ez-film.klein > *:not(.kopf) { display: none; } #ez-film .kopf { display: flex; justify-content: space-between; align-items: center; gap: 10px; } #ez-film .kopf button { padding: 1px 9px; }
#ez-film:not([hidden]):not(.klein) ~ #ez-film-rand { display: none; } body.film #ez-film-rand { display: block !important; } /* offenes Menü: kein Rand-Knopf darüber */
#ez-film-rand { position: fixed; left: 6px; top: 46%; z-index: 9001; width: 44px; height: 44px; border-radius: 50%; border: 1.5px solid #4a3a28; background: rgba(15,11,7,.7); color: #e8dcc0; font-size: 20px; cursor: pointer; padding: 0; }
body.film #ez-film-rand { animation: ez-film-weg 4s forwards; } @keyframes ez-film-weg { 0%, 70% { opacity: .6; } 100% { opacity: 0; } } /* beim Ausblenden kurz zu sehen, danach unsichtbar, aber die Ecke bleibt antippbar */ #ez-film b { font: 600 13px Cinzel, Georgia, serif; }
#ez-film button { font: inherit; color: inherit; background: #241b10; border: 1px solid #4a3a28; border-radius: 7px; padding: 5px 8px; cursor: pointer; }
#ez-film details { border-top: 1px solid #4a3a28; padding-top: 5px; } #ez-film summary { cursor: pointer; font-weight: 600; } #ez-film select, #ez-film input[type=number] { font: inherit; color: inherit; background: #241b10; border: 1px solid #4a3a28; border-radius: 6px; padding: 3px 4px; min-width: 0; width: 100%; box-sizing: border-box; } #ez-film .gitter { display: grid; grid-template-columns: auto 1fr; gap: 4px 6px; align-items: center; margin: 5px 0; } #ez-film { max-height: calc(100vh - 16px); overflow-y: auto; }
#ez-film .zielliste { max-height: 170px; overflow-y: auto; margin-top: 4px; display: grid; gap: 2px; } #ez-film .zielliste h4 { margin: 6px 0 2px; font: 600 11px Cinzel, Georgia, serif; color: #c9a45a; } #ez-film .zielliste button { text-align: left; display: flex; justify-content: space-between; gap: 6px; } #ez-film .zielliste em { font-style: normal; opacity: .7; font-size: 11px; } #ez-film input[type=search] { font: inherit; color: inherit; background: #241b10; border: 1px solid #4a3a28; border-radius: 6px; padding: 4px 6px; width: 100%; box-sizing: border-box; margin-top: 4px; }
#ez-film .reihe { display: flex; gap: 6px; flex-wrap: wrap; } #ez-film label { display: flex; gap: 6px; align-items: center; } #ez-film input[type=range] { flex: 1; min-width: 0; }
`;

const NAMENFOLGE = Object.keys(SELTENHEITEN);
const GEGNER = Object.entries(MONSTER).filter(([, m]) => !(m as { boss?: boolean }).boss).map(([id, m]) => [id, String((m as { name?: string }).name || id)] as const).sort((a, b) => a[1].localeCompare(b[1], "de"));
const PLAETZE: Array<[string, string]> = [["waffe", "Waffe"], ["nebenhand", "Nebenhand"], ["kopf", "Kopf"], ["brust", "Brust"], ["beine", "Beine"]];
const optionen = (platz: string) => `<option value="">(echt)</option><option value="-">leer</option>` + Object.values(GEGENSTAENDE).filter((g) => g.platz === platz).sort((a, b) => NAMENFOLGE.indexOf(a.seltenheit) - NAMENFOLGE.indexOf(b.seltenheit) || a.name.localeCompare(b.name, "de")).map((g) => `<option value="${g.id}">${g.name} (${g.seltenheit})</option>`).join("");
type Ziel = { id: string; name: string; kategorie: string; region?: string; stufe?: number };
const KATEGORIEN: Array<[string, string]> = [["stadt", "Städte"], ["region", "Regionen"], ["splitterstein", "Splittersteine"], ["boss", "Bosse"]];
let ziele: Ziel[] = [], inAdminWelt = false;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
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
    <details><summary>Gegner (Statisten)</summary>
      <div class="gitter"><span>Art</span><select data-o="gegner">${GEGNER.map(([id, n]) => `<option value="${id}">${n}</option>`).join("")}</select><span>Anzahl</span><input type="number" min="1" max="30" value="3" data-o="anzahl"></div>
      <div class="reihe"><button data-a="spawn">Herbeirufen</button><button data-a="weg">Alle weg</button></div>
      <small>Erscheinen um deinen Helden. Keine Beute, XP oder Wertung; höchstens 30.</small></details>
    <details><summary>Ausrüstung (nur Ansicht)</summary>
      <div class="gitter">${PLAETZE.map(([p, n]) => `<span>${n}</span><select data-p="${p}">${optionen(p)}</select>`).join("")}</div>
      <div class="reihe"><button data-a="ansehen">Ansehen</button><button data-a="echt">Echte Ausrüstung</button></div>
      <small>Nichts wird gespeichert; beim Beenden wieder die echte Ausrüstung.</small></details>
    <details data-o="teleport" hidden><summary>Teleport (Admin-Welt)</summary>
      <input type="search" data-o="suche" placeholder="Ort oder Boss suchen …" aria-label="Teleportziel suchen">
      <div class="zielliste" data-o="ziele"><small>Wird geladen …</small></div></details>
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
    else if (a === "spawn") { z.an(); z.statisten($<HTMLSelectElement>("[data-o=gegner]").value, Math.max(1, Math.min(30, +$<HTMLInputElement>("[data-o=anzahl]").value || 1))); info("Gegner gerufen."); }
    else if (a === "weg") { z.statistenWeg(); info("Statisten entfernt."); }
    else if (a === "ansehen") { z.an(); const o: Record<string, string | null> = {}; menue!.querySelectorAll<HTMLSelectElement>("select[data-p]").forEach((sel) => { if (sel.value) o[sel.dataset.p!] = sel.value === "-" ? null : sel.value; }); z.ausruestung(Object.keys(o).length ? o : null); info("Ausrüstung zur Ansicht gesetzt."); }
    else if (a === "echt") { menue!.querySelectorAll<HTMLSelectElement>("select[data-p]").forEach((sel) => { sel.value = ""; }); z.ausruestung(null); info("Echte Ausrüstung."); }
    else if (a === "klein") menue!.classList.toggle("klein");
    else if (a === "zu") { menue!.hidden = true; z.aus(); document.body.classList.remove("film"); } };
  const zeichneZiele = () => { const q = $<HTMLInputElement>("[data-o=suche]").value.trim().toLowerCase(), box = $("[data-o=ziele]"); if (!ziele.length) { box.innerHTML = "<small>Keine Ziele.</small>"; return; }
    const treffer = ziele.filter((z) => !q || (z.name + " " + (z.region || "")).toLowerCase().includes(q));
    box.innerHTML = treffer.length ? KATEGORIEN.map(([k, n]) => { const L = treffer.filter((z) => z.kategorie === k); return L.length ? `<h4>${n} (${L.length})</h4>` + L.map((z) => `<button data-z="${esc(z.id)}">${esc(z.name)}${z.stufe ? ` <em>Lv ${z.stufe}</em>` : z.region && z.kategorie !== "stadt" && z.kategorie !== "region" ? ` <em>${esc(z.region)}</em>` : ""}</button>`).join("") : ""; }).join("") : "<small>Nichts gefunden.</small>"; };
  const tp = $<HTMLDetailsElement>("[data-o=teleport]"); tp.ontoggle = () => { if (tp.open) { zugang()?.ziele?.(); zeichneZiele(); } };
  $<HTMLInputElement>("[data-o=suche]").oninput = zeichneZiele;
  $("[data-o=ziele]").onclick = (e) => { const id = (e.target as HTMLElement).closest<HTMLElement>("[data-z]")?.dataset.z, z = zugang(); if (id && z?.teleport && erlaubt) { info("Teleport …"); z.teleport(id); } };
  addEventListener("ez-welt-id", ((e: CustomEvent<{ id?: string }>) => { inAdminWelt = e.detail?.id === "admin"; tp.hidden = !inAdminWelt; }) as EventListener);
  addEventListener("keydown", (e) => { if (!erlaubt) return;
    if (e.key === "F8") { e.preventDefault(); if (aus()) ausblenden(false); else if (menue!.hidden) menue!.hidden = false; else ausblenden(true); }
    else if (e.key === "Escape" && aus()) ausblenden(false); });
  addEventListener("ez-film", ((e: CustomEvent<Partial<Stand>>) => { const d = e.detail || {}; erlaubt = Boolean(d.erlaubt); rand.hidden = !erlaubt;
    if (!erlaubt) { menue!.hidden = true; document.body.classList.remove("film"); }
    const dd = d as { fahrt?: unknown; ziele?: Ziel[]; teleport?: string; text?: string };
    if (Array.isArray(dd.ziele)) { ziele = dd.ziele; zeichneZiele(); }
    if (dd.teleport) info(dd.teleport === "ok" ? "Teleport: angekommen." : "Teleport: " + (dd.text || "fehlgeschlagen"));
    if (dd.fahrt === "ende") info("Fahrt zu Ende."); }) as EventListener);
}
