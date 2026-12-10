/*
 * Riftmere – Jagdaufträge in der Oberfläche (Etappe 1, Vorgabe des Nutzers 02.12.; hinter jagdAn(), Server: Systeme, shared/jagd.ts).
 *  – Jagdtafel antippen → Server schickt 3 Angebote → Fenster mit drei Karten (Gegnerbild, Name, Menge, Ort, Lohn); Antippen wählt.
 *  – Leistensymbol „Jagdauftrag“ (statt der Weltkarte, die unter die Minikarte zieht): der laufende Auftrag mit Fortschritt, Ort und „Abbrechen“.
 *  – Fortschritt dezent im Chat, beim Abschluss ein Banner oben.
 *  – Bonus: die Kampf-XP je Treffer am Auftragsgegner ×1,5 (Server, direkt gutgeschrieben wie normale Kampf-XP; keine eigene Zahl).
 *  – Tafel bei offenem Auftrag: Dialog der Jagdmeisterin „schonAuftrag“ – tauschen gegen neue Angebote (kostet ABBRUCH_MARKEN, nach Wartezeit kostenlos).
 */
import { MONSTER } from "../../shared/config";
import { WELTKAMPF } from "../../shared/weltzonen";
import { JAGD_REGIONEN, ABBRUCH_MARKEN, jagdAn, type JagdAngebot, type JagdLohn } from "../../shared/jagd";
import { JAGD_MEISTERINNEN } from "../../shared/quest_jagd";
import { jagdSenden, chatSystem } from "./welt";
import { aktionsMenue } from "./aktionsmenue";

interface Auftrag { typ: string; name: string; soll: number; ist: number; seit: number }
let auftrag: Auftrag | null = null, marken = 0, abbruchFrei = false;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const zahl = (n: number) => n.toLocaleString("de-DE");
/** Bild des Gegners: das Wiki-Bild aus dem 3D-Modell, sonst das alte Gegnerbild */
const gegnerBild = (typ: string): string => `../img/wiki/gegner/${typ}.webp`;
const ersatzBild = (typ: string): string => { const M = MONSTER[typ]; return M && M.bild ? "../" + M.bild : ""; };
const orte = (typ: string, regionen?: string[]): string => (regionen && regionen.length ? regionen : JAGD_REGIONEN.get(typ) || []).map((r) => (WELTKAMPF.find((z) => z.region === r) || { name: "" }).name).filter((n, i, a) => n && a.indexOf(n) === i).slice(0, 2).join(" · ");
const lohnText = (l: JagdLohn) => `<span class="jl"><i class="js">◆</i> ${zahl(l.splitter)} Splitter</span><span class="jl"><i class="jm">✦</i> ${zahl(l.marken)} ${l.marken === 1 ? "Jagdmarke" : "Jagdmarken"}</span>`;
const bildTag = (typ: string) => `<img src="${gegnerBild(typ)}" alt="" draggable="false" onerror="this.onerror=null;this.src='${ersatzBild(typ)}'">`;

/** Kasten in der Mitte (wie die anderen Spielfenster); zu: per ✕, Esc oder Tipp daneben */
function kasten(klasse: string, html: string): HTMLElement { zu(); stil();
  const el = document.createElement("div"); el.id = "ez-jagd"; el.className = klasse; el.setAttribute("role", "dialog");
  el.innerHTML = `<div class="jkasten"><button type="button" class="jzu" aria-label="Schließen">✕</button>${html}</div>`;
  el.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (e.target === el) zu(); }); el.addEventListener("keydown", (e) => e.stopPropagation());
  el.querySelector(".jzu")!.addEventListener("click", (e) => { e.stopPropagation(); zu(); });
  addEventListener("keydown", taste, true); document.body.appendChild(el); return el; }
function taste(e: KeyboardEvent) { if (e.key === "Escape") { e.stopPropagation(); zu(); } }
function zu(): void { const el = document.getElementById("ez-jagd"); if (el) el.remove(); removeEventListener("keydown", taste, true); }

/** Die drei Angebote der Tafel */
function angeboteZeigen(a: JagdAngebot[]): void {
  const el = kasten("angebote", `<h2>Jagdaufträge</h2><p class="jklein">Wähle einen Auftrag. Treffer am Auftragsgegner geben ×1,5 Kampf-XP.</p>
    <div class="jkarten">${a.map((x) => `<button type="button" class="jkarte" data-nr="${x.nr}"><span class="jbild">${bildTag(x.typ)}</span>
      <b>${esc(x.name)}</b><small>Stufe ${x.stufe}</small><span class="jmenge">${x.n} ×</span><span class="jort">${esc(orte(x.typ, x.regionen) || "–")}</span><span class="jlohn">${lohnText(x.lohn)}</span></button>`).join("")}</div>`);
  el.querySelectorAll<HTMLElement>(".jkarte").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); jagdSenden({ tat: "waehlen", nr: Number(b.dataset.nr) }); zu(); }));
}

/** Leistensymbol: Seitenfenster „Jagdauftrag“ links an der Leiste wie der Rucksack (Wunsch des Nutzers 02.12.; rahmen.ts seitenTab("jagd") zeichnet es mit diesem Inhalt) */
export function jagdTabHtml(): string { stil();
  if (!auftrag) return `<div class="jtab"><h3>Jagdauftrag</h3><p class="jklein">Du hast gerade keinen Auftrag. An den Jagdtafeln in der Waldmark, in Graufurt und in Grauwacht gibt die Jagdmeisterin welche aus.</p><p class="jmarken">✦ ${zahl(marken)} Jagdmarken</p></div>`;
  const A = auftrag, teil = Math.min(1, A.ist / Math.max(1, A.soll)), kostet = abbruchFrei ? 0 : ABBRUCH_MARKEN;
  return `<div class="jtab"><h3>Jagdauftrag</h3><span class="jbild">${bildTag(A.typ)}</span><b class="jname">${esc(A.name)}</b><small>${esc(orte(A.typ) || "")}</small>
    <div class="jbalken" role="progressbar" aria-valuemin="0" aria-valuemax="${A.soll}" aria-valuenow="${A.ist}"><u style="width:${(teil * 100).toFixed(1)}%"></u><em>${A.ist} / ${A.soll}</em></div>
    <small>Bonus: ×1,5 Kampf-XP je Treffer</small><p class="jmarken">✦ ${zahl(marken)} Jagdmarken</p>
    <button type="button" class="jabbruch" data-jabbruch="1">Abbrechen${kostet ? ` (${kostet} Jagdmarken)` : " (kostenlos)"}</button></div>`; }
/** Klick im Seitenfenster: Abbrechen mit Rückfrage */
export function jagdTabKlick(t: HTMLElement): void { const b = t.closest<HTMLElement>("[data-jabbruch]"); if (!b || !auftrag) return; const A = auftrag, kostet = abbruchFrei ? 0 : ABBRUCH_MARKEN, r = b.getBoundingClientRect();
  if (kostet && marken < kostet) { chatSystem(`Zum Abbrechen brauchst du ${kostet} Jagdmarken – oder du wartest, dann geht es kostenlos.`); return; }
  aktionsMenue(r.left + r.width / 2, r.top, [{ kopf: `Auftrag „${A.name}“ wirklich abbrechen?`, farbe: "#d0603a", aktionen: [
    { text: kostet ? `Ja, abbrechen (${kostet} Jagdmarken)` : "Ja, abbrechen", sym: "✖", tat: () => jagdSenden({ tat: "abbrechen" }) }, { text: "Weiter jagen", sym: "🏹", tat: () => { /* nichts */ } }] }]); }
const geaendert = () => dispatchEvent(new Event("ez-jagd-stand"));

/** Tafel bei offenem Auftrag: die Jagdmeisterin der Tafel spricht an (Texte: shared/quest_jagd.ts von Quests) –
 *  neuer Auftrag gegen Marken (mit Rückfrage), weiter jagen, oder nach der Wartezeit kostenlos abgeben; ohne genug Marken nur „weiter“. */
const eine = (l: string[] | undefined, ersatz: string): string => (l && l.length ? l[Math.floor(Math.random() * l.length)] : ersatz);
function schonAuftrag(tafel: string, kosten: number, genug: boolean): void {
  const A = auftrag!, frei = abbruchFrei, M = JAGD_MEISTERINNEN.find((x) => x.tafel === tafel), T = M && M.texte;
  const kostenText = `${kosten} Jagdmarken`, fuellen = (t: string) => esc(t.replace(/\{gegner\}/g, A.name).replace(/\{n\}/g, String(A.ist)).replace(/\{m\}/g, String(A.soll)).replace(/\{kosten\}/g, kostenText));
  const titel = esc(M ? M.figur.name : "Jagdmeisterin"), sagt = (t: string) => `<p class="jklein jrede">„${t}“</p>`;
  const kopf = `<div class="jzeile"><span class="jbild">${bildTag(A.typ)}</span><div><b>${esc(A.name)}</b><div class="jbalken"><u style="width:${(Math.min(1, A.ist / Math.max(1, A.soll)) * 100).toFixed(1)}%"></u><em>${A.ist} / ${A.soll}</em></div></div></div>`;
  const weiterK = `<button type="button" class="jweiter" data-j="weiter">${fuellen(T ? T.antworten.weiter : "Ich jage weiter.")}</button>`;
  let rede: string, knoepfe: string;
  if (frei) { rede = fuellen(eine(T && T.schonAuftrag, "Du jagst doch schon {n} von {m} {gegner}.")); knoepfe = weiterK + `<button type="button" class="jabbruch" data-j="frei">${fuellen(T ? T.antworten.kostenlos : "Ich geb den Auftrag ab – kostenlos.")}</button>`; }
  else if (genug) { rede = fuellen(eine(T && T.schonAuftrag, "Du jagst doch schon {n} von {m} {gegner}. Willst du wirklich was Neues?")); knoepfe = weiterK + `<button type="button" class="jabbruch" data-j="neu">${fuellen(T ? T.antworten.neu : "Ich will einen neuen Auftrag ({kosten}).")}</button>`; }
  else { rede = fuellen(eine(T && T.zuWenigMarken, "Dafür fehlen dir die Marken. Jag den alten zu Ende – oder komm später wieder.")); knoepfe = weiterK; }
  const el = kasten("stand dialog", `<h2>${titel}</h2>${sagt(rede)}${kopf}<div class="jfuss"><span class="jmarken">✦ ${zahl(marken)} Jagdmarken</span><span class="jknoepfe">${knoepfe}</span></div>`);
  const tauschen = (text: string[] | undefined, ersatz: string) => { chatSystem(`${M ? M.figur.name : "Jagdmeisterin"}: ${fuellen(eine(text, ersatz)).replace(/&amp;/g, "&")}`); jagdSenden({ tat: "tauschen", id: tafel }); zu(); };
  el.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-j]"); if (!b) return; e.stopPropagation(); const w = b.dataset.j;
    if (w === "weiter") { zu(); return; }
    if (w === "frei") { tauschen(T && T.kostenlosAbgegeben, "Schon gut, ich nehm ihn dir ab, kostet nichts."); return; }
    if (w === "neu") { /* Rückfrage vor dem Bezahlen */ const k = el.querySelector(".jkasten")!;
      k.querySelector(".jrede")!.innerHTML = `„${fuellen(eine(T && T.bestaetigen, "Ein neuer Auftrag kostet {kosten}. Der alte verfällt dann. Sicher?"))}“`;
      k.querySelector(".jknoepfe")!.innerHTML = weiterK + `<button type="button" class="jabbruch" data-j="ja">Ja, ${esc(kostenText)} zahlen</button>`; return; }
    if (w === "ja") tauschen(T && T.getauscht, "Abgemacht. Hier, such dir einen von den dreien aus."); });
}

/** Banner beim Abschluss (oben in der Mitte, verschwindet von selbst) */
function banner(text: string, unter: string): void { stil(); const b = document.createElement("div"); b.className = "ez-jagdbanner"; b.setAttribute("role", "status");
  b.innerHTML = `<b>${esc(text)}</b><small>${unter}</small>`; document.body.appendChild(b); setTimeout(() => b.classList.add("weg"), 4500); setTimeout(() => b.remove(), 5200); }

addEventListener("ez-jagd", (e) => { if (!jagdAn()) return; const m = (e as CustomEvent).detail as {
  angebote?: JagdAngebot[]; auftrag?: Auftrag | null; marken?: number; abbruchFrei?: boolean; abschuss?: { typ: string; ist: number; soll: number };
  fertig?: { typ: string; name: string; n: number; lohn: JagdLohn }; abgebrochen?: boolean; kosten?: number; fehler?: string; dialog?: string; tafel?: string; genug?: boolean };
  if (m.fehler) { chatSystem(m.fehler); return; }
  if (m.dialog === "schonAuftrag" && m.auftrag) { auftrag = m.auftrag; marken = m.marken ?? marken; abbruchFrei = Boolean(m.abbruchFrei); schonAuftrag(m.tafel || "", m.kosten ?? ABBRUCH_MARKEN, Boolean(m.genug)); return; }
  if (m.angebote) { if (m.angebote.length) angeboteZeigen(m.angebote); else chatSystem("Gerade hat die Jagdmeisterin nichts Passendes für dich."); return; }
  if (m.abschuss) { if (auftrag && auftrag.typ === m.abschuss.typ) { auftrag.ist = m.abschuss.ist; geaendert(); } const name = (auftrag && auftrag.name) || (MONSTER[m.abschuss.typ] || { name: m.abschuss.typ }).name;
    if (m.abschuss.ist < m.abschuss.soll) chatSystem(`Jagdauftrag: ${m.abschuss.ist}/${m.abschuss.soll} ${name}`); return; }
  if (m.fertig) { const l = m.fertig.lohn; banner("Jagdauftrag erfüllt!", `${m.fertig.n} × ${esc(m.fertig.name)} · +${zahl(l.splitter)} Splitter · +${zahl(l.marken)} Jagdmarken`); return; }
  if (m.abgebrochen) { chatSystem(m.kosten ? `Auftrag abgebrochen (−${m.kosten} Jagdmarken).` : "Auftrag abgebrochen."); return; }
  if ("auftrag" in m) { auftrag = m.auftrag || null; marken = m.marken ?? marken; abbruchFrei = Boolean(m.abbruchFrei); geaendert(); }
});

let stilDa = false;
function stil(): void { if (stilDa) return; stilDa = true; const s = document.createElement("style"); s.textContent = `
#ez-jagd{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:rgba(8,6,4,.45)}
#ez-jagd .jkasten{--f:9px;position:relative;width:min(640px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow-y:auto;box-sizing:border-box;padding:14px 16px 16px;background:linear-gradient(#2a2016,#140e09);border:1.5px solid #c99a3c;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.7);color:#f3e3b5;font:13px/1.4 Inter,sans-serif;zoom:var(--uz,1)}
#ez-jagd.stand .jkasten{width:min(400px,calc(100vw - 24px))}
#ez-jagd h2{margin:0 30px 4px 0;font:600 18px Cinzel,Georgia,serif;color:#ffe7b0;letter-spacing:.04em}
#ez-jagd .jklein{margin:0 0 10px;color:#b9a57c;font-size:12.5px}
#ez-jagd .jzu{position:absolute;right:10px;top:10px;width:28px;height:28px;border-radius:50%;border:1.5px solid #c99a3c;background:#1a120a;color:#f0d48a;cursor:pointer;padding:0}
#ez-jagd .jkarten{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#ez-jagd .jkarte{display:grid;justify-items:center;gap:3px;padding:10px 8px;border-radius:9px;border:1.5px solid #8a6a3a;background:radial-gradient(#2c2218,#120d08);color:inherit;font:inherit;cursor:pointer;text-align:center}
#ez-jagd .jkarte:hover{border-color:#ffd36a;box-shadow:0 0 10px rgba(255,211,106,.35)}
#ez-jagd .jbild{width:84px;height:84px;display:grid;place-items:center} #ez-jagd .jbild img{max-width:100%;max-height:100%;object-fit:contain}
#ez-jagd .jkarte b{font:600 14px Cinzel,Georgia,serif;color:#ffe7b0} #ez-jagd small{color:#b9a57c;font-size:11.5px}
#ez-jagd .jmenge{font:700 20px Inter,sans-serif;color:#ffd36a} #ez-jagd .jort{font-size:11.5px;color:#cdb98a}
#ez-jagd .jlohn{display:grid;gap:1px;margin-top:4px;font-size:11.5px} #ez-jagd .jl i{font-style:normal} #ez-jagd .js{color:#7fb4ff} #ez-jagd .jm{color:#ffcf6a} 
#ez-jagd .jzeile{display:flex;gap:12px;align-items:center} #ez-jagd .jzeile>div{flex:1;min-width:0;display:grid;gap:3px} #ez-jagd .jzeile b{font:600 16px Cinzel,Georgia,serif;color:#ffe7b0}
#ez-jagd .jbalken{position:relative;height:18px;border-radius:9px;background:#1a140d;border:1px solid #5a4528;overflow:hidden;margin:2px 0}
#ez-jagd .jbalken u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#8a5a2a,#ffb84a);text-decoration:none}
#ez-jagd .jbalken em{position:absolute;inset:0;display:grid;place-items:center;font:700 11.5px Inter,sans-serif;font-style:normal;color:#fff3d2;text-shadow:0 1px 2px #000}
#ez-jagd .jfuss{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;flex-wrap:wrap}
#ez-jagd .jknoepfe{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end} #ez-jagd .jrede{font-style:italic;color:#e8d6a8;font-size:13px} #ez-jagd .jweiter{padding:7px 12px;border-radius:7px;border:1.5px solid #8a6a3a;background:linear-gradient(#3a2b18,#1a120a);color:#f0d48a;font:600 12.5px Inter,sans-serif;cursor:pointer} #ez-jagd .jabbruch:disabled{opacity:.45;cursor:default} #ez-jagd .jwarn{margin:8px 0 0;color:#e0a080}
.tab-jagd .jtab{display:grid;justify-items:center;gap:5px;text-align:center;padding:4px 2px;color:#f3e3b5;font:13px/1.35 Inter,sans-serif}
.tab-jagd h3{margin:0 0 2px;font:600 15px Cinzel,Georgia,serif;color:#ffe7b0;letter-spacing:.04em} .tab-jagd .jklein{margin:0;color:#b9a57c;font-size:12px}
.tab-jagd .jbild{width:96px;height:96px;display:grid;place-items:center} .tab-jagd .jbild img{max-width:100%;max-height:100%;object-fit:contain}
.tab-jagd .jname{font:600 15px Cinzel,Georgia,serif;color:#ffe7b0} .tab-jagd small{color:#b9a57c;font-size:11.5px}
.tab-jagd .jbalken{position:relative;width:100%;height:18px;border-radius:9px;background:#1a140d;border:1px solid #5a4528;overflow:hidden;margin:2px 0}
.tab-jagd .jbalken u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#8a5a2a,#ffb84a);text-decoration:none}
.tab-jagd .jbalken em{position:absolute;inset:0;display:grid;place-items:center;font:700 11.5px Inter,sans-serif;font-style:normal;color:#fff3d2;text-shadow:0 1px 2px #000}
.tab-jagd .jmarken{margin:4px 0 0;font-weight:700;color:#ffcf6a}
.tab-jagd .jabbruch{margin-top:4px;padding:7px 12px;border-radius:7px;border:1.5px solid #a0402a;background:linear-gradient(#4a1a10,#2a0c06);color:#ffd0c0;font:600 12px Inter,sans-serif;cursor:pointer}
.tab-jagd.eng .jbild{width:64px;height:64px}
#ez-jagd .jmarken{font-weight:700;color:#ffcf6a} #ez-jagd .jabbruch{padding:7px 12px;border-radius:7px;border:1.5px solid #a0402a;background:linear-gradient(#4a1a10,#2a0c06);color:#ffd0c0;font:600 12.5px Inter,sans-serif;cursor:pointer}
@media (max-width:560px),(max-height:500px){#ez-jagd .jbild{width:60px;height:60px} #ez-jagd .jkarte{padding:8px 6px} #ez-jagd .jmenge{font-size:17px}}
.ez-jagdbanner{position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:45;display:grid;gap:3px;justify-items:center;padding:10px 22px;border-radius:10px;border:1.5px solid #ffd36a;background:linear-gradient(rgba(58,40,14,.96),rgba(26,16,6,.96));box-shadow:0 0 24px rgba(255,200,90,.45),0 8px 22px rgba(0,0,0,.6);color:#f3e3b5;text-align:center;zoom:var(--uz,1);animation:jagdein .5s ease-out;transition:opacity .7s}
.ez-jagdbanner b{font:700 19px Cinzel,Georgia,serif;color:#ffe08a;letter-spacing:.05em;text-shadow:0 2px 3px #000} .ez-jagdbanner small{font:12.5px Inter,sans-serif;color:#e8d6a8}
.ez-jagdbanner.weg{opacity:0} @keyframes jagdein{0%{opacity:0;transform:translate(-50%,-12px) scale(.96)}100%{opacity:1;transform:translate(-50%,0) scale(1)}}
`; document.head.appendChild(s); }
