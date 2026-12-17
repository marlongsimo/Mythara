/*
 * Riftmere – Kampf-Mitschnitt für die App (Kampf-Prüfung 17.12., Leitstelle/Godot-Spiel).
 * Spielt echte Kämpfe mit dem Kampfcode des Servers (shared/sim.ts) ohne Netz ab und legt je Takt ab, was ein Zuschauer bekommt:
 *   z  = voller Zustand wie { t: "z" } (Sim.sichtFuer)
 *   zd = Änderung wie { t: "zd" } bei ?zd=1 (shared/zdelta.ts deltaVon, erster Takt Grundstand v: 1)
 * Szenen: Nahkampf (Schwert), Fernkampf (Bogen), Magie (Stab), Spezialangriff (Wüstenwind, Wirbelwind mit zweitem Stoß),
 * jeweils mit Gegner, der zurückschlägt (Held wird getroffen) und stirbt; dazu ein Gerufener, der im selben Takt stirbt und aus w verschwindet.
 * Aufruf (im Ordner realtime): node werkzeug/kampf_mitschnitt.mjs [ausgabe.json]   (Standard: test/daten/kampf_mitschnitt.json)
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join, dirname } from "node:path"; import fs from "node:fs";
const datei = join(tmpdir(), `riftmere-mitschnitt-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/karte"; export * from "./shared/kampfwerte"; export { deltaVon } from "./shared/zdelta";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { Sim, setzeKarte, kampfwerte, NULL_XP, xpFuer, deltaVon } = await import(datei); fs.unlinkSync(datei);
const AUS = process.argv[2] || new URL("../test/daten/kampf_mitschnitt.json", import.meta.url).pathname;
setzeKarte({ zeilen: Array.from({ length: 30 }, () => ".".repeat(40)), start: [[1, 1]], lager: [] }, 1);

function szene(name, waffe, { gegner = "heidewolf", abstand = 1.2, spezial = false, lp = 45, sek = 45, gerufener = false } = {}) {
  const s = Sim.welt(42, 999, true); s.wesen = s.wesen.filter((w) => w.held); s["karte"].MEHRKAMPF = [[0, 0, 1e5, 1e5]]; s.spezialAn = spezial;
  const kw = kampfwerte({ ...NULL_XP, geschick: xpFuer(55), staerke: xpFuer(55), fernkampf: xpFuer(55), magie: xpFuer(55), lp: xpFuer(40), defense: xpFuer(30) }, { waffe }, 1); if (spezial) kw.geladen = true;
  const id = s.beitreten("schildwaechter", 0, { x: 15, y: 15.5 }, kw), h = s.nach(id); h.max = h.lp = 400; /* der Held überlebt die Szene sicher */
  const z = s["neu"](false, gegner, 1, { x: 15 + abstand, y: 15.5 }, true, 7); z.lp = z.max = lp; z.streifT = 1e9; z.wach = true; z.zielId = id;
  let g = null; if (gerufener) { g = s["neu"](false, gegner, 1, { x: 15, y: 17 }, true, 7); g.lp = g.max = 30; g.einmal = true; g.wach = true; g.zielId = id; } /* stirbt und fällt im selben Takt aus w (weg) */
  s.eingabe({ t: "ziel", id: z.id }, id);
  const takte = []; let stand = null, tot = null, gTot = null;
  for (let i = 0; i < Math.round(sek / s.dt); i++) {
    if (spezial && (h.spezE || 0) >= 50 && !h.spezMark) s.eingabe({ t: "spezial", an: true }, id);
    if (gerufener && g && !g.tot && z.tot) s.eingabe({ t: "ziel", id: g.id }, id);
    s.schritt(); const roh = s.zustand(), sz = s.sichtFuer(roh, id), r = deltaVon(sz, stand); stand = r.stand;
    if (sz.ev.length || i % 10 === 0 || i < 3) takte.push({ i, sek: Math.round(i * s.dt * 100) / 100, z: sz, zd: r.d });
    if (z.tot && tot === null) tot = i; if (g && g.tot && gTot === null) gTot = i;
    if (tot !== null && (!gerufener || gTot !== null) && i > (Math.max(tot, gTot ?? 0) + Math.round(1.5 / s.dt))) break; }
  const ev = takte.flatMap((t) => t.z.ev); const zahl = (a, f = () => true) => ev.filter((e) => e.a === a && f(e)).length;
  const info = { name, waffe, held: id, gegner: z.id, ...(g ? { gerufener: g.id } : {}), dt: s.dt, takt_s: kw.waffe.takt, gegnerTotNachS: tot === null ? null : Math.round(tot * s.dt * 100) / 100,
    zaehlung: { hieb_held: zahl("hieb", (e) => e.id === id), schaden_am_gegner: zahl("schaden", (e) => e.id === z.id), held_getroffen: zahl("schaden", (e) => e.id === id), spezial: zahl("spezial"), tot: zahl("tot") },
    hinweis: g ? "Der Gerufene (einmal) stirbt und fehlt im selben Takt schon in z.w – sein „tot“ und sein „schaden“ kommen nur über ev." : undefined };
  console.log(name.padEnd(28), JSON.stringify(info.zaehlung), "Gegner tot nach", info.gegnerTotNachS, "s", "LP übrig", z.lp, "Held LP", h.lp, "/", h.max);
  return { ...info, takte }; }

const szenen = [
  szene("Nahkampf (Schwert)", "schwert"),
  szene("Fernkampf (Bogen)", "jagdbogen", { abstand: 5 }),
  szene("Magie (Stab)", "hirtenstab", { abstand: 5 }),
  szene("Spezial (Wüstenwind)", "wuestenwind", { spezial: true, abstand: 1.5, lp: 90 }),
  szene("Gerufener stirbt (weg)", "schwert", { gerufener: true }),
];
fs.mkdirSync(dirname(AUS), { recursive: true });
fs.writeFileSync(AUS, JSON.stringify({ erzeugt: "werkzeug/kampf_mitschnitt.mjs", format: "je Szene: takte[] mit i (Schritt), sek, z (wie {t:\"z\"}), zd (wie {t:\"zd\"} bei zd=1); nur Takte mit Ereignissen, dazu jeder 10.", szenen }));
console.log("geschrieben:", AUS, Math.round(fs.statSync(AUS).size / 1024), "KB");
