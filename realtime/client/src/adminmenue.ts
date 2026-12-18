/**
 * Admin-Welt: Bereich „Spielstand“ im Filmmenü (#212). Bedienung gegen window.RIFT_ADMIN (Systeme, client/src/adminspielstand.ts):
 * Voreinstellungen (frisch/mittel/max), Skill oder Beruf auf ein Level, Splitter, Gegenstand in die Bank, Quests fertig/zurück.
 * Der Server prüft Admin und Admin-Welt; nach jeder Änderung lädt die Seite von selbst neu (Hinweis „Gespeichert …“ genügt).
 * Eigenes Modul: hängt sich ins Menü (#ez-film, gebaut von filmmodus.ts) ein, sobald es da ist, und zeigt sich nur bei Welt-ID „admin“.
 */
import { BERUFE } from "../../shared/berufe";
import { GEGENSTAENDE, SELTENHEITEN } from "../../shared/gegenstaende";
import { QUESTS } from "../../shared/quests";

interface Admin { spielstand(): void; voreinstellung(n: "frisch" | "mittel" | "max"): void; setzen(w: Record<string, unknown>): void }
type Stand = { voreinstellung?: string; skills?: Record<string, number>; berufe?: Record<string, number>; splitter?: number; bank?: number; quests?: { fertig: number; gesamt: number }; merker?: string[] };
const api = () => (window as unknown as { RIFT_ADMIN?: Admin }).RIFT_ADMIN ?? null;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const KAMPF: Array<[string, string]> = [["geschick", "Geschick"], ["staerke", "Stärke"], ["fernkampf", "Fernkampf"], ["magie", "Magie"], ["lp", "Leben"], ["defense", "Verteidigung"]];
const REIHE = Object.keys(SELTENHEITEN);
const CSS = `
#ez-film .admin select, #ez-film .admin input { font: inherit; color: inherit; background: #241b10; border: 1px solid #4a3a28; border-radius: 6px; padding: 3px 4px; min-width: 0; width: 100%; box-sizing: border-box; }
#ez-film .admin .gitter { display: grid; grid-template-columns: auto 1fr; gap: 4px 6px; align-items: center; margin: 4px 0; } #ez-film .admin .reihe { display: flex; gap: 6px; flex-wrap: wrap; margin: 4px 0; }
#ez-film .admin h4 { margin: 8px 0 2px; font: 600 11px Cinzel, Georgia, serif; color: #c9a45a; } #ez-film .admin .stand { opacity: .85; font-size: 11px; }
`;
const optGegenstaende = (q: string) => Object.values(GEGENSTAENDE).filter((g) => !q || g.name.toLowerCase().includes(q) || g.id.includes(q))
  .sort((a, b) => REIHE.indexOf(a.seltenheit) - REIHE.indexOf(b.seltenheit) || a.name.localeCompare(b.name, "de")).slice(0, 80).map((g) => `<option value="${esc(g.id)}">${esc(g.name)} (${g.seltenheit})</option>`).join("");

function bauen(menue: HTMLElement): void {
  if (menue.querySelector(".admin")) return;
  const d = document.createElement("details"); d.className = "admin"; d.hidden = true;
  d.innerHTML = `<summary>Spielstand (Admin-Welt)</summary>
    <h4>Voreinstellung</h4><div class="reihe"><button data-s="frisch">Frisch</button><button data-s="mittel">Mittel</button><button data-s="max">Max</button></div>
    <small>Frisch: wie eine neue Figur, Stufe 1, Start auf Ankerholm (Einstiegsquest). Mittel und Max starten nicht dort. Mittel: alles 40, Ausrüstung bis Selten in der Bank, 5.000 Splitter. Max: alles 100, alle Ausrüstung, 1.000.000 Splitter. Quests bleiben offen.</small>
    <h4>Skill oder Beruf</h4><div class="gitter"><span>Skill</span><select data-f="skill">${KAMPF.map(([i, n]) => `<option value="${i}">${n}</option>`).join("")}${BERUFE.map((b) => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join("")}</select><span>Level</span><input type="number" min="1" max="100" value="40" data-f="level"></div><div class="reihe"><button data-s="skill">Setzen</button></div>
    <h4>Splitter</h4><div class="gitter"><span>Anzahl</span><input type="number" min="0" value="5000" data-f="splitter"></div><div class="reihe"><button data-s="splitter">Setzen</button></div>
    <h4>Gegenstand in die Bank</h4><input type="search" placeholder="Gegenstand suchen …" data-f="gsuche"><div class="gitter"><span>Wahl</span><select data-f="gegenstand">${optGegenstaende("")}</select><span>Anzahl</span><input type="number" min="1" value="1" data-f="ganzahl"></div><div class="reihe"><button data-s="gegenstand">In die Bank</button></div>
    <h4>Quests</h4><div class="reihe"><button data-s="alle-fertig">Alle fertig</button><button data-s="alle-zurueck">Alle zurück</button></div>
    <div class="gitter"><span>Quest</span><select data-f="quest">${QUESTS.map((q) => `<option value="${esc(q.id)}">${esc(q.titel)}</option>`).join("")}</select></div><div class="reihe"><button data-s="quest-fertig">Fertig</button><button data-s="quest-zurueck">Zurücksetzen</button></div>
    <small class="stand" data-f="stand">Stand wird geladen …</small>`;
  const raus = menue.querySelector('[data-a="zu"]')?.parentElement; menue.insertBefore(d, raus || menue.querySelector("small[data-o=info]"));
  const f = <T extends HTMLElement>(n: string) => d.querySelector(`[data-f=${n}]`) as T, zeigen = (t: string) => { f("stand").textContent = t; };
  d.ontoggle = () => { if (d.open) api()?.spielstand(); };
  f<HTMLInputElement>("gsuche").oninput = () => { f("gegenstand").innerHTML = optGegenstaende(f<HTMLInputElement>("gsuche").value.trim().toLowerCase()); };
  d.onclick = (e) => { const s = (e.target as HTMLElement).closest<HTMLElement>("[data-s]")?.dataset.s, a = api(); if (!s || !a) return;
    const zahl = (n: string, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(+f<HTMLInputElement>(n).value || lo)));
    if (s === "frisch" || s === "mittel" || s === "max") { if (!confirm(`Spielstand der Admin-Welt auf „${s}“ setzen? Der bisherige Stand dort geht verloren.`)) return; zeigen("Wird gesetzt …"); a.voreinstellung(s); }
    else if (s === "skill") { zeigen("Wird gesetzt …"); a.setzen({ tat: "skill", skill: f<HTMLSelectElement>("skill").value, level: zahl("level", 1, 100) }); }
    else if (s === "splitter") { zeigen("Wird gesetzt …"); a.setzen({ tat: "splitter", anzahl: zahl("splitter", 0, 100000000) }); }
    else if (s === "gegenstand") { zeigen("Wird gesetzt …"); a.setzen({ tat: "gegenstand", id: f<HTMLSelectElement>("gegenstand").value, anzahl: zahl("ganzahl", 1, 9999) }); }
    else if (s === "alle-fertig" || s === "alle-zurueck") { zeigen("Wird gesetzt …"); a.setzen({ tat: "alleQuests", stand: s === "alle-fertig" ? "fertig" : "" }); }
    else if (s === "quest-fertig" || s === "quest-zurueck") { zeigen("Wird gesetzt …"); a.setzen({ tat: "quest", id: f<HTMLSelectElement>("quest").value, stand: s === "quest-fertig" ? "fertig" : "" }); } };
  addEventListener("ez-admin-stand", ((e: CustomEvent<{ ok?: boolean; text?: string; stand?: Stand }>) => { const x = e.detail || {}, S = x.stand;
    const teil = S ? [S.voreinstellung ? `Voreinstellung: ${S.voreinstellung}` : "", S.splitter !== undefined ? `Splitter: ${S.splitter}` : "", S.bank !== undefined ? `Bank: ${S.bank} Fächer` : "", S.quests ? `Quests: ${S.quests.fertig}/${S.quests.gesamt}` : ""].filter(Boolean).join(" · ") : "";
    zeigen(((x.ok === false ? "Fehler: " : "") + (x.text || "") + (teil ? (x.text ? " – " : "") + teil : "")) || "Kein Stand."); }) as EventListener);
  addEventListener("ez-welt-id", ((e: CustomEvent<{ id?: string }>) => { d.hidden = e.detail?.id !== "admin"; }) as EventListener);
}

/** einmal aufrufen (neben filmmodusStart): wartet, bis das Filmmenü da ist */
export function adminMenueStart(): void {
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  const suche = () => { const m = document.getElementById("ez-film"); if (m) { bauen(m); return true; } return false; };
  if (suche()) return; const mo = new MutationObserver(() => { if (suche()) mo.disconnect(); }); mo.observe(document.body, { childList: true });
}
