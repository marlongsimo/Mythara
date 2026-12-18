/* Szene „Heldeneditor“ (Video „Was ist Riftmere?“, Nutzer 7.12.): Der Held entsteht – Geschlecht, Frisur, Bart, Haar- und Hautfarbe, zuletzt die Startwaffe.
   Die Figur ist der echte 3D-Held des Spiels (held3d.ts) auf dem Markt der Waldmark im Morgenlicht, die Kamera kreist; daneben die Auswahlkarte wie im Editor
   (Namen und Farben aus shared/aussehen.ts). Je 4 s eine neue Zusammenstellung. Die Karte ist Teil der Szene und bleibt auch ohne ?ui=1 sichtbar. */
import { seite, Buehne, Figur } from "./kern";
import { stimmung, kamerafahrt, type KPunkt } from "./film";
import { FRISUREN, BAERTE, HAARFARBEN, HAUTFARBEN, type Held } from "../../realtime/shared/aussehen";

const START = { x: 6447.5, y: 6436.5 };
type A = Held["aussehen"];
const V: { a: A; waffe?: { name: string; teil: string; art: "schwert" | "bogen" | "stab"; extra?: string } }[] = [
  { a: { g: "mann", frisur: "undercut", bart: "kurz", haar: "dunkelbraun", haut: "mittel" } },
  { a: { g: "mann", frisur: "langzopf", bart: "vollbart", haar: "schwarz", haut: "braun" } },
  { a: { g: "frau", frisur: "wellen", bart: "ohne", haar: "hellbraun", haut: "hell" } },
  { a: { g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "orange", haut: "oliv" }, waffe: { name: "Bogen", teil: "waffe.mondbogen.kurz", art: "bogen" } },
  { a: { g: "mann", frisur: "knoten", bart: "lang", haar: "grau", haut: "dunkel" }, waffe: { name: "Schwert und Schild", teil: "waffe.eidschwert", art: "schwert", extra: "schild.sternen" } },
  { a: { g: "frau", frisur: "dutt", bart: "ohne", haar: "schwarz", haut: "mittel" }, waffe: { name: "Stab", teil: "waffe.stab.hirte", art: "stab" } }];
const SEK = 4, DAUER = V.length * SEK;
let figuren: Figur[] = [], karte: HTMLDivElement, aktuell = -1, bereit = false;
const rgb = (c: [number, number, number]) => `rgb(${c.join(",")})`;
function kartenHtml(i: number): string { const v = V[i], a = v.a, fris = FRISUREN[a.g].find((f) => f.id === a.frisur)!.name, bart = BAERTE.find((b) => b.id === a.bart)!.name;
  const sw = (liste: Record<string, { name: string; rgb: [number, number, number] }>, ist: string) => Object.entries(liste).map(([k, c]) => `<i class="${k === ist ? "an" : ""}" style="background:${rgb(c.rgb)}"></i>`).join("");
  return `<h2>${v.waffe ? "Schritt 2 · Startwaffe" : "Schritt 1 · Aussehen"}</h2>`
    + `<div class="z"><span>Geschlecht</span><b><u class="${a.g === "mann" ? "an" : ""}">Mann</u><u class="${a.g === "frau" ? "an" : ""}">Frau</u></b></div>`
    + `<div class="z"><span>Frisur</span><b>◀ ${fris} ▶</b></div>` + (a.g === "mann" ? `<div class="z"><span>Bart</span><b>◀ ${bart} ▶</b></div>` : "")
    + `<div class="z"><span>Haar</span><em>${sw(HAARFARBEN, a.haar)}</em></div><div class="z"><span>Haut</span><em>${sw(HAUTFARBEN, a.haut)}</em></div>`
    + (v.waffe ? `<div class="z"><span>Startwaffe</span><b><u class="an">${v.waffe.name}</u></b></div>` : "") + `<div class="knopf">Abenteuer beginnen</div>`; }
const b = seite({ dauer: DAUER, x: START.x, z: START.y, gieren: 0.3, neigen: 0.3, abstand: 7,
  async aufbauen(b) { const m = b.motor;
    figuren = V.map((v) => { const f = b.held(v.a, v.waffe ? [v.waffe.teil, ...(v.waffe.extra ? [v.waffe.extra] : [])] : [], v.waffe ? v.waffe.art : "schwert"); f.sichtbar(false); return f; });
    const st = document.createElement("style"); st.textContent = `.ed{position:absolute;z-index:4;left:5%;top:50%;transform:translateY(-50%);width:min(34vw,380px);padding:2vmin 2.4vmin;border:1px solid #c9a24a;border-radius:10px;background:linear-gradient(#2c2112ee,#1a130aee);box-shadow:0 6px 24px #000a;color:#ffe7a6;font:600 clamp(11px,2.2vmin,22px) Cinzel,Georgia,serif;pointer-events:none;transition:opacity .35s}
.ed h2{margin:0 0 1.4vmin;font-size:1.15em;color:#fff3cf;letter-spacing:.06em}.ed .z{display:flex;justify-content:space-between;align-items:center;gap:1em;margin:1vmin 0}.ed span{opacity:.75}.ed b{font-weight:600}.ed u{text-decoration:none;padding:.15em .6em;border:1px solid #6b5628;border-radius:6px;margin-left:.4em;opacity:.55}.ed u.an{opacity:1;background:#6b5628;color:#fff}
.ed em{display:flex;gap:.35em}.ed em i{width:1.5em;height:1.5em;border-radius:50%;border:2px solid #0006;opacity:.7}.ed em i.an{border-color:#fff;opacity:1;transform:scale(1.2)}.ed .knopf{margin-top:1.8vmin;text-align:center;padding:.6em;border-radius:8px;background:#c9a24a;color:#241808}
@media (max-aspect-ratio:1/1){.ed{left:50%;top:auto;bottom:4%;transform:translateX(-50%);width:88vw}}`; document.head.appendChild(st);
    karte = document.createElement("div"); karte.className = "ed"; document.getElementById("buehne")!.appendChild(karte);
    stimmung(b, "morgen"); b.film = kamera(b); bereit = true; this.zuruecksetzen(b); void m; },
  zuruecksetzen(b) { aktuell = -1; b.blick = { x: START.x, z: START.y }; if (Math.hypot(b.motor.held.x - START.x, b.motor.held.z - START.y) > 30) b.motor.springen(START.x, START.y); },
  schritt(b, dt, t) { if (!bereit) return; const i = Math.min(V.length - 1, Math.floor(t / SEK));
    if (i !== aktuell) { aktuell = i; b.marke("held_" + i); figuren.forEach((f, k) => f.sichtbar(k === i)); karte.innerHTML = kartenHtml(i); figuren[i].blick(0, 1); figuren[i].setze("ruhe"); if (V[i].waffe) figuren[i].angriff?.(); }
    if (b.laeuft && V[i].waffe && (t - i * SEK) > 2.2 && (t - i * SEK) < 2.3) figuren[i].angriff?.();
    for (const f of figuren) b.stelle(f, START.x + 1, START.y + 1); b.blick = { x: START.x + 1, z: START.y + 1 }; } });
function kamera(b: Buehne) { const C = { x: START.x + 1, z: START.y + 1 }, pk: KPunkt[] = [];
  /* Kreisfahrt, je Zusammenstellung ein Bogen: erst nah ans Gesicht, dann ganze Figur – die Figur steht rechts im Bild, die Karte links */
  for (let i = 0; i <= 12; i++) { const k = i / 12, w = 0.5 + k * 2.0 * Math.PI * 1.0, nah = Math.sin(k * Math.PI * V.length) > 0 ? 0 : 1, r = 5.8 - 1.2 * (1 - Math.abs(Math.cos(k * Math.PI * V.length))), y = 1.1 + 0.5 * Math.abs(Math.sin(k * Math.PI * V.length)); void nah;
    pk.push({ t: k * DAUER, pos: [C.x + Math.cos(w) * r, y, C.z + Math.sin(w) * r], ziel: [C.x, 1.0, C.z], fov: 36 }); }
  return kamerafahrt(b, [pk]); }
void b;
