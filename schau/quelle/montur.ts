/* Alte Szene „Held in voller Montur“ auf dem echten Spielmotor: Held in Löwenwacht (steinvogt_*, Gladiator-Modell) mit mythischem Eidschwert und Sternenschild
   auf dem Marktplatz der Waldmark. Ablauf in Schleife: stehen, ein paar Schritte, drei Schwerthiebe (Bewegung zur Waffe wie im Spiel), Schild hoch (block), zurück.
   Wahl vor dem Start: Mann oder Frau, Helm auf oder Gesicht zeigen (die Figur wird neu angelegt, wie beim Umziehen im Spiel). */
import { seite, Buehne, Figur } from "./kern";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const A = { mann: { g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, frau: { g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "dunkelbraun", haut: "mittel" } } as const;
let held: Figur | null = null, wahl = { g: "mann" as "mann" | "frau", helm: false }, ort = { x: 0, y: 0 }, plan: { t: number; tun: () => void }[] = [], naechster = 0, ziel: { x: number; y: number } | null = null, block = false;
const START = { x: 6447.5, y: 6436.5 }, WEG = { x: 6450.5, y: 6438.5 };
function anlegen(b: Buehne) { if (held) { held.entfernen(b.motor.szene); b.figuren.splice(b.figuren.indexOf(held), 1); }
  held = b.held({ ...A[wahl.g] }, [...(wahl.helm ? ["kopf.helm.steinvogt"] : []), "ruestung.brust.steinvogt", "ruestung.beine.steinvogt", "waffe.eidschwert.mythisch", "schild.sternen.mythisch"], "schwert"); held.blick(0.3, 1); }
function ablauf(b: Buehne) { const p: { t: number; tun: () => void }[] = [];
  p.push({ t: 2.5, tun: () => { ziel = WEG; } });
  for (const t of [5.2, 6.8, 8.4]) p.push({ t, tun: () => { held!.blick(0.2, 1); held!.angriff(); } });
  p.push({ t: 10.2, tun: () => { block = true; } }); p.push({ t: 13, tun: () => { block = false; } });
  p.push({ t: 14.5, tun: () => { ziel = START; } }); p.push({ t: 19, tun: () => { naechster = Infinity; b.spaeter(() => b.zuruecksetzen(), 0); } }); return p; }
const b = seite({ shots: {
    totale: { ab: 0, dauer: 5, kamera: [[0, 0.1, 0.45, 12], [5, 0.3, 0.35, 9]], inhalt: "Überblick: Held in voller Montur auf dem Marktplatz" },
    nah: { ab: 4.5, dauer: 6, kamera: [[0, -0.2, 0.15, 4.2], [6, 0.3, 0.18, 3.6]], inhalt: "drei Schwerthiebe mit dem mythischen Eidschwert, halbnah" },
    detail: { ab: 9.8, dauer: 4.5, kamera: [[0, 0.5, 0.12, 3.0], [4.5, 0.75, 0.14, 2.8]], inhalt: "Sternenschild hoch, nah" },
    orbit: { ab: 0, dauer: 8, kamera: [[0, -0.6, 0.25, 6.5], [8, 1.4, 0.25, 6.5]], inhalt: "Kreisfahrt um den Helden (Rüstung von allen Seiten)" },
    tief: { ab: 4.8, dauer: 5, kamera: [[0, 0.2, 0.03, 5], [5, 0.0, 0.05, 4.4]], inhalt: "Untersicht beim Hieb" } }, dauer: 19, fahrt: [[0,0.3,0.3,7],[5,0.0,0.25,5],[10,0.6,0.3,4.5],[19,0.3,0.35,7]], x: START.x + 1, z: START.y + 1, gieren: 0.3, neigen: 0.3, abstand: 7,
  aufbauen(b) { anlegen(b);
    const knopf = (ids: string[], an: string) => ids.forEach((id) => document.getElementById(id)!.setAttribute("aria-pressed", String(id === an)));
    for (const [id, f] of [["g-mann", () => { wahl.g = "mann"; }], ["g-frau", () => { wahl.g = "frau"; }], ["helm-an", () => { wahl.helm = true; }], ["helm-aus", () => { wahl.helm = false; }]] as [string, () => void][])
      document.getElementById(id)!.addEventListener("click", () => { f(); knopf(id.startsWith("g-") ? ["g-mann", "g-frau"] : ["helm-an", "helm-aus"], id); anlegen(b); this.zuruecksetzen(b); });
    this.zuruecksetzen(b); },
  zuruecksetzen(b) { ort = { ...START }; ziel = null; block = false; plan = ablauf(b); naechster = 0; if (held) { held.blick(0.3, 1); held.setze("ruhe"); } },
  schritt(b, dt, t) { if (!held) return; while (b.laeuft && naechster < plan.length && t >= plan[naechster].t) plan[naechster++].tun();
    let laeuft = false; if (ziel) { const dx = ziel.x - ort.x, dy = ziel.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * dt; if (d <= w) { ort = { ...ziel }; ziel = null; held.blick(0.2, 1); } else { ort.x += dx / d * w; ort.y += dy / d * w; held.blick(dx, dy); laeuft = true; } }
    held.setze(block ? "block" : laeuft ? "laufen" : "ruhe"); b.stelle(held, ort.x, ort.y); b.blick = { x: ort.x, z: ort.y }; } });
void b;
