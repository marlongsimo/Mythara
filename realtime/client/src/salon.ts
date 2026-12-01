/*
 * Riftmere – Nias Salon in der Waldmark (#207): Gespräch mit Nia, dann der Spiegel – Aussehen wählen wie im Heldeneditor, mit Vorschau aus der 3D-Figur.
 * Der Preis (shared/salon.ts SALON.preis Splitter) wird erst beim Bestätigen abgezogen; der Server prüft Nähe, Splitter und Aussehen und speichert.
 * Werte, Klasse, Fortschritt und Startwaffe bleiben; die angelegte Rüstung wechselt mit dem Geschlecht von selbst (die Figur lädt ihre Fassung).
 */
import { FRISUREN, BAERTE, HAARFARBEN, HAUTFARBEN, Held, aussehenSchluessel } from "../../shared/aussehen";
import { SALON } from "../../shared/salon";
import { lokalesGespraech } from "./dialog";
import { tafel } from "./rahmen";
import { aktiverHeld, heldZeichnen, heldNachSalon } from "./held";
import { salonBitten } from "./welt";
import { inventar, angelegteEbenen } from "./inventar";
import { chatSystem } from "./welt";

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Splitter im Rucksack */
const splitter = (): number => { const i = inventar(); return i.rucksack.reduce((n, g, k) => n + (g === "splitter" ? (i.anzahl && i.anzahl[k]) || 1 : 0), 0); };

/** Tür des Salons (spiel.json daten.tat = "salon") bzw. Nia ansprechen */
export function salonOeffnen(): void {
  lokalesGespraech(SALON.wer, [{ wer: SALON.wer, text: SALON.gruss }], [{ id: "spiegel", text: SALON.ja }, { id: "nein", text: SALON.nein }], (id) => {
    if (id === "spiegel") { setTimeout(spiegel, 0); return "zu"; }
    return "zu"; });
}

/** Der Spiegel: Aussehen wählen, Vorschau, Preis, Bestätigen */
export function spiegel(): void {
  const alt = aktiverHeld(); if (!alt) { chatSystem("Dein Held ist noch nicht geladen."); return; }
  const neu: Held = JSON.parse(JSON.stringify(alt)); let richtung = 2, zeichnet = 0, wartet = false;
  if (!document.getElementById("ez-salon-stil")) { const st = document.createElement("style"); st.id = "ez-salon-stil"; st.textContent = `
#ez-konto .salon { width: min(820px, 94vw); max-height: 94vh; overflow-y: auto; } #ez-konto .salon .zwei { display: flex; gap: 18px; align-items: flex-start; flex-wrap: wrap; justify-content: center; }
#ez-konto .salon .spiegel { display: flex; gap: 8px; align-items: flex-end; }
#ez-konto .salon canvas { background: radial-gradient(#5a4a36, #1a140d); border: 1px solid #d6b066; border-radius: 10px; }
#ez-konto .salon .wahl { display: grid; grid-template-columns: auto 1fr; gap: 8px 14px; align-items: center; margin: 12px 0; }
#ez-konto .salon .wahl b { font: 600 13px Cinzel, Georgia, serif; letter-spacing: .05em; color: #d6b066; }
#ez-konto .salon .pfeile { display: flex; align-items: center; gap: 10px; } #ez-konto .salon .pfeile span { min-width: 150px; text-align: center; color: #efe2c4; }
#ez-konto .salon button { font: 600 13px Cinzel, Georgia, serif; padding: 5px 12px; border-radius: 6px; border: 1px solid #d6b066; background: linear-gradient(#4b2a78, #2c1748); color: #efe2c4; cursor: pointer; }
#ez-konto .salon button.an { background: linear-gradient(#8a6a2a, #5a4216); } #ez-konto .salon button:disabled { opacity: .5; cursor: default; }
#ez-konto .salon .farben { display: flex; gap: 6px; } #ez-konto .salon .farben button { width: 28px; height: 28px; padding: 0; border-radius: 50%; background: var(--f); }
#ez-konto .salon .farben button.an { outline: 2px solid #ffe9a8; outline-offset: 2px; }
#ez-konto .salon .preis { text-align: center; color: #d9c9a2; } #ez-konto .salon .preis em { color: #ffe9a8; font-style: normal; } #ez-konto .salon .preis .zuwenig { color: #e88; }
#ez-konto .salon .los { display: flex; justify-content: center; gap: 12px; margin-top: 8px; } #ez-konto .salon .meldung { min-height: 1.4em; text-align: center; color: #d9c9a2; }`; document.head.appendChild(st); }
  const css = (rgb: number[]) => `rgb(${rgb.join(",")})`;
  const inhalt = () => { const a = neu.aussehen, hat = splitter(), anders = aussehenSchluessel(neu) !== aussehenSchluessel(alt), genug = hat >= SALON.preis;
    return `<h2>${esc(SALON.name)}</h2><div class="zier"></div>
      <div class="zwei"><div><div class="spiegel"><canvas data-bild="kopf" width="210" height="210"></canvas><canvas data-bild="ganz" width="130" height="210"></canvas></div>
      <div class="pfeile" style="justify-content:center;margin-top:6px"><button type="button" data-dreh="-1" aria-label="Drehen">⟲</button><button type="button" data-dreh="1" aria-label="Drehen">⟳</button></div></div>
      <div><div class="wahl">
        <b>Geschlecht</b><span class="pfeile"><button type="button" data-g="mann" class="${a.g === "mann" ? "an" : ""}">Männlich</button><button type="button" data-g="frau" class="${a.g === "frau" ? "an" : ""}">Weiblich</button></span>
        <b>Frisur</b><span class="pfeile"><button type="button" data-w="frisur" data-d="-1">◀</button><span>${esc(FRISUREN[a.g].find((f) => f.id === a.frisur)!.name)}</span><button type="button" data-w="frisur" data-d="1">▶</button></span>
        ${a.g === "mann" ? `<b>Bart</b><span class="pfeile"><button type="button" data-w="bart" data-d="-1">◀</button><span>${esc(BAERTE.find((b) => b.id === a.bart)!.name)}</span><button type="button" data-w="bart" data-d="1">▶</button></span>` : ""}
        <b>Haarfarbe</b><span class="farben">${Object.entries(HAARFARBEN).map(([k, v]) => `<button type="button" data-haar="${k}" class="${a.haar === k ? "an" : ""}" style="--f:${css(v.rgb)}" title="${v.name}" aria-label="${v.name}"></button>`).join("")}</span>
        <b>Hautfarbe</b><span class="farben">${Object.entries(HAUTFARBEN).map(([k, v]) => `<button type="button" data-haut="${k}" class="${a.haut === k ? "an" : ""}" style="--f:${css(v.rgb)}" title="${v.name}" aria-label="${v.name}"></button>`).join("")}</span>
      </div>
      <p class="preis">Preis: <em>◈ ${SALON.preis}</em> · Deine Splitter: <em class="${genug ? "" : "zuwenig"}">◈ ${hat}</em></p>
      <div class="los"><button type="button" data-t="zuruecksetzen"${anders ? "" : " disabled"}>Wie vorher</button><button type="button" data-t="bestaetigen"${anders && genug && !wartet ? "" : " disabled"}>Für ◈ ${SALON.preis} ändern</button></div>
      <p class="meldung" role="status">${!anders ? "Wähle ein neues Aussehen – bezahlt wird erst beim Bestätigen." : !genug ? `Dir fehlen ${SALON.preis - hat} Splitter.` : "Werte, Klasse, Fortschritt und Startwaffe bleiben, wie sie sind."}</p>
      <p class="klein">Die angelegte Rüstung passt sich an.</p></div></div>`; };
  let f: HTMLElement;
  const zeichnen = () => { const n = ++zeichnet;
    for (const c of Array.from(f.querySelectorAll<HTMLCanvasElement>("canvas[data-bild]"))) void heldZeichnen(c, neu, richtung, c.dataset.bild as "kopf" | "ganz", true, angelegteEbenen()).then(() => { if (n !== zeichnet) return; }).catch(() => { /* ohne Bild */ }); };
  const neuZeigen = () => { const t = f.querySelector(".tafel") as HTMLElement; t.innerHTML = t.innerHTML.replace(/<h2>[\s\S]*$/, "") + inhalt(); zeichnen(); };
  const weg = () => { removeEventListener("ez-salon", antwort); removeEventListener("ez-inventar", neuZeigen); };
  const antwort = (ev: Event) => { const m = (ev as CustomEvent).detail as { tat: string; text?: string; held?: Held }; wartet = false;
    if (m.tat === "ok" && m.held) { weg(); (f.querySelector('[data-t="zu"]') as HTMLElement | null)?.click(); heldNachSalon(m.held); chatSystem(`Nias Salon: neues Aussehen für ${SALON.preis} Splitter.`);
      lokalesGespraech(SALON.wer, [{ wer: SALON.wer, text: m.text || SALON.danach }], [], () => "zu"); return; }
    neuZeigen(); const el = f.querySelector(".meldung"); if (el) el.textContent = m.text || "Das ging nicht."; };
  addEventListener("ez-salon", antwort); addEventListener("ez-inventar", neuZeigen);
  f = tafel("salon", inhalt(), weg);
  f.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("button"); if (!b || b.dataset.t === "zu") return; e.stopPropagation(); const a = neu.aussehen;
    if (b.dataset.dreh) richtung = (richtung + Number(b.dataset.dreh) + 8) % 8;
    else if (b.dataset.g && b.dataset.g !== a.g) { a.g = b.dataset.g as "mann" | "frau"; a.frisur = a.g === alt.aussehen.g ? alt.aussehen.frisur : FRISUREN[a.g][1].id; a.bart = a.g === "frau" ? "ohne" : a.g === alt.aussehen.g ? alt.aussehen.bart : "ohne"; }
    else if (b.dataset.w === "frisur") { const l = FRISUREN[a.g], i = l.findIndex((x) => x.id === a.frisur); a.frisur = l[(i + Number(b.dataset.d) + l.length) % l.length].id; }
    else if (b.dataset.w === "bart") { const i = BAERTE.findIndex((x) => x.id === a.bart); a.bart = BAERTE[(i + Number(b.dataset.d) + BAERTE.length) % BAERTE.length].id; }
    else if (b.dataset.haar) a.haar = b.dataset.haar; else if (b.dataset.haut) a.haut = b.dataset.haut;
    else if (b.dataset.t === "zuruecksetzen") Object.assign(neu, JSON.parse(JSON.stringify(alt)));
    else if (b.dataset.t === "bestaetigen") { wartet = true; salonBitten(neu.aussehen); neuZeigen(); const el = f.querySelector(".meldung"); if (el) el.textContent = "Nia greift zu Schere und Farbe …"; return; }
    else return;
    neuZeigen(); });
  zeichnen();
  (window as unknown as { EZS?: unknown }).EZS = { get neu() { return neu; } }; /* für Prüfungen im Browser */
}
/* für Prüfungen im Browser (test/salon-ui.test.mjs) */
(window as unknown as { EZSalon?: unknown }).EZSalon = { oeffnen: salonOeffnen, spiegel };
