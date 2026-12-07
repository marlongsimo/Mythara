/* Szene „Bank, Gespräch und Questbuch“ (Video „Was ist Riftmere?“, Nutzer 7.12.): Weidenhain am Abend. Der Held tritt an den Bankschalter – das echte Bankfenster des Spiels (bank.ts,
   Rucksack und Reiter, mit einem Inventar vom „Server“, das die Szene setzt) öffnet sich; danach spricht er an der Linde mit der Questgeberin Agnes im Gesprächskasten des Spiels
   (dialog.ts: Aussagen, Antwortwahl, Text aus quest_b1.ts) und nimmt „Der Wegstein“ an – das Questbuch (Karte im Stil des Spiels) zeigt die neue Quest. Kamera geführt. */
import { seite, Buehne, Figur } from "./kern";
import { stimmung, kamerafahrt, type KPunkt } from "./film";
import { bankZeigen } from "../../realtime/client/src/bank";
import { lokalesGespraech, schliessen } from "../../realtime/client/src/dialog";
import { inventarVomServer, inventarSender } from "../../realtime/client/src/inventar";
import { questDef } from "../../realtime/shared/quests";
import { B1 } from "../../realtime/shared/quest_b1";
import { BANKSCHALTER } from "../../realtime/shared/bank";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const SCH = BANKSCHALTER.find((s) => s.id === "bankschalter" && s.ort === "weidenhain")!, AGNES = { x: 6450.5, y: 6681.6 }, AGNES_VOR = { x: 6449.2, y: 6680.6 }, START = { x: 6443.5, y: 6670.5 };
const Q = questDef(B1)!;
type Schritt = { t: number; tun: () => void };
let held: Figur, ort = { ...START }, weg: { x: number; z: number }[] = [], plan: Schritt[] = [], naechster = 0, karte: HTMLDivElement, bereit = false;
const klick = (sel: string) => (document.querySelector(sel) as HTMLElement | null)?.click();
const zielNeu = (b: Buehne, z: { x: number; y: number }) => { weg = b.motor.weg(ort.x, ort.y, z.x, z.y); if (!weg.length) weg = [{ x: z.x, z: z.y }]; };
function ablauf(b: Buehne): Schritt[] { return [
  { t: 0.6, tun: () => zielNeu(b, { x: SCH.x, y: SCH.y }) },
  { t: 7.0, tun: () => { b.marke("bankier"); lokalesGespraech("Ole Heuer", [{ wer: "Ole Heuer", text: "Willkommen in der Bank von Weidenhain. Was darf ich für dich aufbewahren?" }], [{ id: "bank", text: "Ich möchte auf meine Bank zugreifen." }], () => "zu"); } },
  { t: 10.0, tun: () => { klick("#ez-gespraech [data-a=bank]"); schliessen(false); b.marke("bank"); bankZeigen("Bank von Weidenhain"); } },
  { t: 20.0, tun: () => klick("#ez-konto .schliessen") },
  { t: 20.8, tun: () => zielNeu(b, AGNES_VOR) },
  { t: 26.0, tun: () => { b.marke("agnes"); held.blick(AGNES.x - ort.x, AGNES.y - ort.y);
    lokalesGespraech("Agnes", [{ wer: "Agnes", text: "Unter der Linde sitze ich jeden Abend. Ich weiß noch, wie man die alten Wegsteine macht." }],
      [{ id: "annehmen", text: "Ich mache einen Wegstein. (Quest annehmen)" }, { id: "wie", text: "Wie funktioniert so ein Stein?" }, { id: "spaeter", text: "Jetzt nicht." }],
      (id) => (id === "annehmen" ? [{ wer: "Agnes", text: "Dann hör zu. Aus der Quelle der Obstwiesen holst du einen glatten Stein und eine Flasche Wasser." }] : "zu")); } },
  { t: 28.6, tun: () => { klick("#ez-gespraech [data-a=annehmen]"); } },
  { t: 31.2, tun: () => { schliessen(false); b.marke("questbuch"); karte.style.opacity = "1"; karte.style.transform = "translate(-50%,-50%) scale(1)"; } },
  { t: 39.0, tun: () => { karte.style.opacity = "0"; naechster = Infinity; b.spaeter(() => b.zuruecksetzen(), 0); } }]; }
const b = seite({ dauer: 39, x: SCH.x, z: SCH.y, gieren: 0.5, neigen: 0.5, abstand: 9,
  async aufbauen(b) { held = b.held({ g: "mann", frisur: "undercut", bart: "kurz", haar: "dunkelbraun", haut: "mittel" }, ["ruestung.brust.waldlaeufer", "ruestung.beine.waldlaeufer"], "schwert");
    /* Inventar „vom Server“: die Bank zeigt, was dort liegt */
    inventarSender(() => {}); inventarVomServer({ rucksack: ["eiddolch", "holzbeil_legendaer", "hasenbraten", "hasenbraten", "barren_eisen"], angelegt: {}, bank: [["splitter", 1240], ["barren_schwarzeisen", 38], ["barren_eisen", 112], ["hasenbraten", 24], ["eiddolch", 1]] });
    const c = document.createElement("div"); c.id = "ez-konto"; c.hidden = true; document.getElementById("buehne")!.appendChild(c);
    karte = document.createElement("div"); karte.style.cssText = "position:absolute;left:50%;top:48%;transform:translate(-50%,-50%) scale(.92);width:min(460px,86vw);padding:2.2vmin 2.6vmin;border:1px solid #c9a24a;border-radius:10px;background:linear-gradient(#2c2112f4,#1a130af4);box-shadow:0 8px 30px #000b;color:#f3e3b5;font:15px/1.45 Inter,sans-serif;z-index:6;opacity:0;transition:opacity .5s,transform .5s;pointer-events:none";
    karte.innerHTML = `<div style="font:600 12px Cinzel,Georgia,serif;letter-spacing:.14em;color:#c99a3c">QUESTBUCH · NEUE QUEST</div><div style="font:700 24px Cinzel,Georgia,serif;color:#ffd36a;margin:4px 0 2px">${Q.titel}</div><div style="font-size:12px;opacity:.75;margin-bottom:8px">${Q.ort}</div><div>${Q.logAngeboten}</div><div style="margin-top:10px;padding-top:8px;border-top:1px solid #6b5628"><b style="color:#ffd36a">Ziele</b><br>○ Einen glatten Stein und eine Flasche Wasser holen<br>○ Einen Span vom Totholz der Linde schneiden<br>○ 250 Splitter zur Linde bringen</div>`;
    document.getElementById("buehne")!.appendChild(karte);
    stimmung(b, "abend"); b.film = kamera(b); bereit = true; this.zuruecksetzen(b); },
  zuruecksetzen(b) { ort = { ...START }; weg = []; plan = ablauf(b); naechster = 0; klick("#ez-konto .schliessen"); schliessen(false); karte.style.opacity = "0"; held.blick(SCH.x - ort.x, SCH.y - ort.y); held.setze("ruhe"); },
  schritt(b, dt, t) { if (!bereit) return;
    while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    let laeuft = false; if (weg.length) { const z = weg[0], dx = z.x - ort.x, dz = z.z - ort.y, d = Math.hypot(dx, dz), s = GEHEN_TEMPO * dt; laeuft = true; held.blick(dx, dz); if (d <= s) { ort.x = z.x; ort.y = z.z; weg.shift(); } else { ort.x += dx / d * s; ort.y += dz / d * s; } }
    held.setze(laeuft ? "laufen" : "ruhe"); b.stelle(held, ort.x, ort.y); b.blick = { x: ort.x, z: ort.y }; } });
function kamera(b: Buehne) { const S = SCH, A = AGNES, P = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  const f: KPunkt[][] = [[{ t: 0, pos: P(S.x - 5, 5, S.y + 8), ziel: P(S.x + 1, 1, S.y + 2), fov: 42 }, { t: 7, pos: P(S.x + 2.4, 1.6, S.y + 3.6), ziel: P(S.x, 1.2, S.y), fov: 36 }],      /* Weg zur Bank */
    [{ t: 7, pos: P(S.x + 3, 1.7, S.y + 3.8), ziel: P(S.x, 1.3, S.y), fov: 34 }, { t: 20.5, pos: P(S.x + 3.4, 1.9, S.y + 3.4), ziel: P(S.x, 1.3, S.y), fov: 36 }],                            /* Bank, Fenster steht über dem Bild */
    [{ t: 20.5, pos: P(S.x + 6, 3.6, S.y + 5), ziel: P(A.x - 6, 1.1, A.y - 1), fov: 42 }, { t: 26, pos: P(A.x - 3.6, 1.6, A.y + 3.0), ziel: P(A.x - 0.8, 1.3, A.y), fov: 36 }],            /* zur Linde */
    [{ t: 26, pos: P(A.x - 3.4, 1.5, A.y + 2.8), ziel: P(A.x - 0.6, 1.3, A.y), fov: 34 }, { t: 39, pos: P(A.x - 6, 4, A.y + 6), ziel: P(A.x, 1.2, A.y), fov: 42 }]];                             /* Gespräch, am Ende zurück */
  return kamerafahrt(b, f); }
void b;
