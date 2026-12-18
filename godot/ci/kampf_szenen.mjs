/* Kampfszenen mit dem Kampfcode des Servers (realtime/shared/sim.ts, ohne Netz; Vorlage realtime/werkzeug/kampf_mitschnitt.mjs von Server & Systeme).
   Ausgeweitete Kampfprüfung 17.12.: je Szene die Zustände, die der Spieler bekommt (Sim.sichtFuer = {t:"z"}), für ci/kampf_szenen_test.
   Aufruf (aus godot/): node ci/kampf_szenen.mjs [ci/daten/kampf_szenen.json] */
import { tmpdir } from "node:os"; import { join, dirname } from "node:path"; import fs from "node:fs"; import { createRequire } from "node:module";
const RT = new URL("../../realtime/", import.meta.url).pathname, req = createRequire(join(RT, "package.json"));
const datei = join(tmpdir(), `riftmere-szenen-${process.pid}.mjs`);
await req("esbuild").build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/karte"; export * from "./shared/kampfwerte";', resolveDir: RT, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "silent" });
const { Sim, setzeKarte, kampfwerte, NULL_XP, xpFuer } = await import(datei); fs.unlinkSync(datei);
const AUS = process.argv[2] || new URL("daten/kampf_szenen.json", import.meta.url).pathname;
setzeKarte({ zeilen: Array.from({ length: 40 }, () => ".".repeat(50)), start: [[1, 1]], lager: [] }, 1);

function szene(name, waffe, o = {}) {
  const { gegner = "heidewolf", abstand = 1.2, lp = 45, sek = 40, held_lp = 400, film = null, zweiter = false, gerufener = false, auto = true, zweiGegner = false, skill = 55 } = o;
  const s = Sim.welt(42, 999, true); s.wesen = s.wesen.filter((w) => w.held); s["karte"].MEHRKAMPF = [[0, 0, 1e5, 1e5]]; s.spezialAn = Boolean(film) || waffe === "wuestenwind";
  const kw = () => { const k = kampfwerte({ ...NULL_XP, geschick: xpFuer(skill), staerke: xpFuer(skill), fernkampf: xpFuer(skill), magie: xpFuer(skill), lp: xpFuer(40), defense: xpFuer(30) }, { waffe }, 1); k.geladen = true; return k; };
  const id = s.beitreten("schildwaechter", 0, { x: 20, y: 20.5 }, kw()), h = s.nach(id); h.max = 400; h.lp = held_lp;
  if (film) h.filmSpezial = film;
  const z = s["neu"](false, gegner, 1, { x: 20 + abstand, y: 20.5 }, true, 7); z.lp = z.max = lp; z.streifT = 1e9; z.wach = true; z.zielId = id;
  let z2 = null; if (zweiGegner) { z2 = s["neu"](false, "heidewolf", 1, { x: 20 - 1.2, y: 20.5 }, true, 7); z2.lp = z2.max = 30; z2.wach = true; z2.zielId = id; }
  let id2 = null; if (zweiter) { id2 = s.beitreten("schildwaechter", 0, { x: 20 + abstand, y: 21.7 }, kw()); s.eingabe({ t: "ziel", id: z.id }, id2); }
  s.eingabe({ t: "auto", an: auto }, id); s.eingabe({ t: "ziel", id: z.id }, id);
  const takte = []; let tot = null, heldTot = null;
  for (let i = 0; i < Math.round(sek / s.dt); i++) {
    if ((film || waffe === "wuestenwind") && (h.spezE || 0) >= 50 && !h.spezMark) s.eingabe({ t: "spezial", an: true }, id);
    if (film) h.spezE = 100;
    s.schritt(); const sz = s.sichtFuer(s.zustand(), id);
    if (sz.ev.length || i % 10 === 0) takte.push({ i, sek: Math.round(i * s.dt * 100) / 100, z: sz });
    if (z.tot && tot === null) tot = i; if (h.tot && heldTot === null) heldTot = i;
    if (tot !== null && (!zweiGegner || (z2 && z2.tot)) && i > tot + Math.round(2.5 / s.dt) && !o.weiter) break; }
  const ev = takte.flatMap((t) => t.z.ev), n = (a) => ev.filter((e) => e.a === a).length;
  console.log(name.padEnd(30), "ev:", JSON.stringify(Object.fromEntries([...new Set(ev.map((e) => e.a))].map((a) => [a, n(a)]))));
  return { name, waffe, held: id, gegner: z.id, ...(z2 ? { gegner2: z2.id } : {}), ...(id2 ? { mitspieler: id2 } : {}), dt: s.dt, takte }; }

const szenen = [
  szene("nah_schwert", "schwert"),
  szene("fern_bogen", "jagdbogen", { abstand: 5 }),
  szene("magie_stab", "hirtenstab", { abstand: 5 }),
  szene("spezial_wirbelwind", "wuestenwind", { abstand: 1.5, lp: 90 }),
  szene("spezial_ranken", "hirtenstab", { film: "ranken", abstand: 4, lp: 90 }),
  szene("spezial_bruch", "jagdbogen", { film: "bruch", abstand: 4, lp: 90 }),
  szene("spezial_arkansiegel", "hirtenstab", { film: "arkansiegel", abstand: 4, lp: 90 }),
  szene("spezial_eisenschuss", "jagdbogen", { film: "eisenschuss", abstand: 4, lp: 90 }),
  szene("gift_glutskorpion", "schwert", { gegner: "glutskorpion", lp: 120, sek: 50, skill: 30 }),
  szene("fern_gegner_spaeher", "schwert", { gegner: "bandit_spaeher", abstand: 4, lp: 60 }),
  szene("held_stirbt_steht_auf", "schwert", { gegner: "glutskorpion", lp: 999, held_lp: 6, sek: 60, weiter: true }),
  szene("zwei_spieler", "schwert", { zweiter: true, lp: 80 }),
  szene("autokampf_zweiter_gegner", "schwert", { zweiGegner: true, sek: 60 }),
  szene("boss_sandfuerst", "schwert", { gegner: "sandfuerst", lp: 900, sek: 45, weiter: true, skill: 70 }),
  szene("boss_rabenpriester", "schwert", { gegner: "oberster_rabenpriester", lp: 900, sek: 45, weiter: true, skill: 70 }),
];
fs.mkdirSync(dirname(AUS), { recursive: true });
fs.writeFileSync(AUS, JSON.stringify({ erzeugt: "godot/ci/kampf_szenen.mjs (Kampfcode des Servers, shared/sim.ts)", szenen }));
console.log("geschrieben:", AUS, Math.round(fs.statSync(AUS).size / 1024), "KB");
