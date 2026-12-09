/*
 * Riftmere – Etappe 2: Knopf für die Berufsphase der Skilling-Bosse (Kranker Kernbaum, Steinbohrer; doku/konzepte/skilling-bosse.md).
 * Solange der Boss unverwundbar ist, bis Aufgaben mit dem Werkzeug erledigt sind (Ereignis „ez-arbeit“ { rest, beruf } aus welt/kampf.ts), steht ein Knopf unten in der Mitte:
 * ein Tipp = ein Schlag (Ereignis „ez-arbeit-schlag“), ein zweiter Tipp schaltet das Dauerschlagen ein. Level und Werkzeug prüft der Server.
 */
const TEXT: Record<string, string> = { holzfaellerei: "Rinde abschlagen", bergbau: "Erz abbauen" };
let knopf: HTMLButtonElement | null = null, dauer = false, uhr: ReturnType<typeof setInterval> | null = null, beruf = "";
const schlag = () => window.dispatchEvent(new CustomEvent("ez-arbeit-schlag", { detail: { beruf } }));
function weg(): void { if (uhr) clearInterval(uhr); uhr = null; dauer = false; if (knopf) knopf.hidden = true; }
function zeigen(rest: number, b: string): void {
  beruf = b; if (!knopf) { const st = document.createElement("style"); st.textContent = "#ez-arbeitknopf { position: fixed; left: 50%; bottom: 150px; transform: translateX(-50%); z-index: 46; padding: 10px 18px; font: 600 15px Cinzel, Georgia, serif; color: #1e1406; background: #e8c070; border: 2px solid #6b4a14; border-radius: 10px; cursor: pointer; box-shadow: 0 2px 10px #0008; } #ez-arbeitknopf.an { background: #9fe8a0; } #ez-arbeitknopf[hidden] { display: none; }"; document.head.appendChild(st);
    knopf = document.createElement("button"); knopf.id = "ez-arbeitknopf"; knopf.type = "button"; document.body.appendChild(knopf);
    knopf.onclick = () => { if (!dauer) { schlag(); dauer = true; uhr = setInterval(schlag, 1600); } else weg2(); beschriften(); }; }
  knopf.hidden = false; knopf.dataset.rest = String(rest); beschriften(); }
function weg2(): void { if (uhr) clearInterval(uhr); uhr = null; dauer = false; }
function beschriften(): void { if (!knopf) return; knopf.classList.toggle("an", dauer); knopf.textContent = `${TEXT[beruf] || "Arbeiten"} (${knopf.dataset.rest || "?"}) ${dauer ? "· läuft – tippen zum Stoppen" : ""}`.trim(); }
if (typeof window !== "undefined") window.addEventListener("ez-arbeit", ((e: CustomEvent<{ rest?: number; beruf?: string }>) => { const d = e.detail || {}; if (!d.rest) weg(); else zeigen(d.rest, d.beruf || ""); }) as EventListener);
