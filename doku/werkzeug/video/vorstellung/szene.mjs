// node szene.mjs <name> [sek]  – nimmt eine Szene aus SZ auf: roh/<name>/f*.jpg (1920x1920, wird später beschnitten)
import * as R from "./rec.mjs"; import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire("/home/user/Mythara/realtime/package.json"), WebSocket = require("ws");
const X0 = 5952, Y0 = 4960; // Zone „welt“
const HILF = () => {
  const K = () => window.EZK, W = () => window.EZW.welt3d;
  window.__ich = () => { const k = K(); return k.z.w.find((e) => e[0] === k.z.ich.id); };
  window.__gegner = (arten, r = 25, ausser = []) => { const k = K(), o = W().ort; let best = null, bd = 1e9;
    for (const e of k.z.w) { if (e[1] === 1 || !arten.includes(e[2]) || !(e[7] > 0) || ausser.includes(e[0])) continue; const d = Math.hypot(e[4] + 5952 - o.x, e[5] + 4960 - o.y); if (d < r && d < bd) { bd = d; best = e; } }
    return best ? { id: best[0], art: best[2], x: best[4] + 5952, y: best[5] + 4960, lp: best[7], d: bd } : null; };
  window.__ziel = (id) => K().netz.sende({ t: "ziel", id });
  window.__tu = (x, y, i) => { const w = W(), s = w.anStelle(x, y); if (!s) return null; const t = s.knoepfe && i != null ? s.knoepfe[i].tat : s.tat; w.ausfuehren(s, t); return s.text; };
  window.__gehe = (x, y) => W().gehe(x, y);
  window.__cam = (g, n, a) => { const M = W().motor; if (g != null) M.gieren = g; if (n != null) M.neigen = n; if (a != null) M.abstand = a; };
};
// Mitspieler-Bots über WebSocket
export function bot(i, region, wx, wy) { return new Promise((fertig) => { const tok = "tok_" + R.BOTS[i].slice(-4) + "_" + "x".repeat(30);
  const welt = new WebSocket("ws://localhost:8886/?welt=1&ort=" + region, { origin: "http://localhost:8765" }), b = { w: [] };
  welt.on("open", () => welt.send(JSON.stringify({ t: "anmeldung", token: tok, geraet: "bot" + i })));
  setTimeout(() => { const ws = new WebSocket(`ws://localhost:8886/?kampf=welt&ort=welt&lx=${(wx - X0).toFixed(2)}&ly=${(wy - Y0).toFixed(2)}&held=schildwaechter&mit=`, { origin: "http://localhost:8765" }); b.ws = ws;
    b.sende = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
    b.lauf = (x, y) => b.sende({ t: "lauf", x: x - X0, y: y - Y0 }); b.ziel = (id) => b.sende({ t: "ziel", id });
    ws.on("message", (r) => { try { const m = JSON.parse(String(r)); if (m.t === "hallo" && !b.da) { b.da = 1; fertig(b); } } catch {} });
    ws.on("open", () => b.sende({ t: "anmeldung", token: tok, geraet: "bot" + i, angelegt: R.HELD[R.BOTS[i]].inventar.angelegt }));
    setTimeout(() => { if (!b.da) { console.error("bot", i, "kein hallo"); fertig(b); } }, 8000); }, 400); }); }

const SZ = {
  // Kampf auf den Obstwiesen: Mooshocker/Bandit, Kamera nah, langsam kreisend
  kampf: { stelle: [6556.5, 6716.5, "obstwiesen"], sek: 9, vor: 1.2,
    start: async (p) => { const g = await p.evaluate(() => window.__gegner(["mooshocker", "bandit_dolch", "feldhase"], 30)); console.error("Ziel", g); if (g) await p.evaluate((id) => window.__ziel(id), g.id); return g; },
    cam: (t) => [1.2 + t * 0.06, 0.6, 9], weiter: async (p, t, g) => { if (Math.abs(t % 2.5) < 0.02) { const lebt = await p.evaluate(() => window.__ich() && window.EZK.z.ich.zielId); if (!lebt) { const n = await p.evaluate(() => window.__gegner(["mooshocker", "bandit_dolch", "feldhase"], 30)); if (n) await p.evaluate((id) => window.__ziel(id), n.id); } } } },
  holz: { stelle: [6496.5, 6800.5, "fl_201_211"], sek: 10, vor: 2.0, blick: [6497.5, 6797.5, 1.1],
    start: async (p) => p.evaluate(() => window.__tu(6497.5, 6797.5)), cam: (t, g0) => [(g0 ?? 1.1) + t * 0.03, 1.0, 9] },
  erz: { stelle: [6436.5, 6473.5, "waldweg"], sek: 9, vor: 0.5,
    start: async (p) => p.evaluate(() => window.__tu(6441.5, 6475.5)), cam: (t) => [2.0 + t * 0.05, 0.68, 9] },
  angeln: { stelle: [6469.5, 6684.5, "weidenhain"], sek: 9, vor: 1.5,
    start: async (p) => p.evaluate(() => { const F = window.EZW.welt3d.fische.liste.filter((l) => !l.leer), o = window.EZW.welt3d.ort; F.sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)); return F[0] ? [F[0].id, window.__tu(F[0].x, F[0].y)] : null; }),
    bis: (p) => p.evaluate(() => window.EZW.chat().some((c) => /wirfst die Schnur/.test(c.text || ""))), cam: (t) => [0.9 + t * 0.04, 0.68, 9] },
  waldmark: { stelle: [6436.5, 6438.5, "waldmark"], sek: 7, vor: 0.3,
    start: async (p) => p.evaluate(() => window.__gehe(6458.5, 6430.5)), cam: (t) => [2.4 - t * 0.05, 0.7, 13] },
  weidenhain: { stelle: [6452.5, 6690.5, "weidenhain"], sek: 7, vor: 0.3,
    start: async (p) => p.evaluate(() => window.__gehe(6478.5, 6676.5)), cam: (t) => [0.4 + t * 0.05, 0.75, 14] },
  // Gruppe: drei Mitspieler und der Held gegen Waldgolems in der Graufurt
  gruppe: { stelle: [6555.5, 6725.5, "obstwiesen"], sek: 10, vor: 1.0, bots: [[6562.5, 6724.5], [6556.5, 6738.5], [6563.5, 6737.5]],
    start: async (p, bots) => { const arten = ["mooshocker", "bandit_dolch", "kraehenschwarm", "feldhase"]; const ids = [];
      for (let i = 0; i < 4; i++) { const g = await p.evaluate(([a, x]) => window.__gegner(a, 30, x), [arten, ids]); if (g) ids.push(g.id); }
      console.error("Gruppe", ids); if (!ids.length) return null; await p.evaluate((id) => window.__ziel(id), ids[0]); bots.forEach((b, i) => b.ziel(ids[(i + 1) % ids.length])); return ids; },
    weiter: async (p, t, info, bots) => { if (Math.abs(t % 1.5) < 0.02) { const arten = ["mooshocker", "bandit_dolch", "kraehenschwarm", "feldhase"]; const z = await p.evaluate(() => window.EZK.z.ich.zielId); if (!z) { const n = await p.evaluate((a) => window.__gegner(a, 30), arten); if (n) await p.evaluate((id) => window.__ziel(id), n.id); }
      const frei = await p.evaluate((a) => { const r = []; for (let i = 0; i < 3; i++) { const g = window.__gegner(a, 30, r); if (g) r.push(g.id); } return r; }, arten); bots.forEach((b, i) => frei.length && b.ziel(frei[i % frei.length])); } },
    cam: (t) => [2.6 + t * 0.05, 0.6, 12] },
  reise: { stelle: [6530.5, 6432.5, "osthof"], sek: 10, vor: 0.1, hud: "#ez-chat,#ez-dorf-hilfe{display:none!important}",
    start: async () => "reise", cam: (t) => [0.9 + t * 0.03, 0.8, 12],
    weiter: async (p, t) => { const bei = (a, b) => t >= a && t < a + 0.03;
      if (bei(0.4)) await p.evaluate(() => document.querySelector('#ez-leiste [data-l="rucksack"]').click());
      if (bei(1.2)) { const r = await p.evaluate(() => { const e = document.querySelector('#ez-rucksacktab .ifeld.voll[data-g="wegstein"]'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }); console.error("stein", r); if (r) await p.mouse.click(r[0], r[1], { button: "right" }); }
      if (bei(2.0)) console.error("reiben", await p.evaluate(() => { const b = [...document.querySelectorAll(".ez-aktionen button")].find((x) => /Reiben/.test(x.textContent)); if (b) b.click(); return !!b; }));
      if (bei(2.9)) console.error("linde", await p.evaluate(() => { const bs = [...document.querySelectorAll(".ez-aktionen button")]; const b = bs.find((x) => /Linde/.test(x.textContent)); if (b) b.click(); return bs.map((x) => x.textContent.trim()).join("|"); }));
      if (bei(3.6)) await p.evaluate(() => { const e = document.querySelector('#ez-leiste [data-l="rucksack"]'); const t = document.getElementById("ez-rucksacktab"); if (t && t.offsetParent) e.click(); }); } },
};

const name = process.argv[2], sz = SZ[name]; if (!sz) { console.error("unbekannt", Object.keys(SZ)); process.exit(1); }
const sek = +(process.argv[3] || sz.sek);
if (sz.bots) sz.bots.forEach(([x, y], i) => R.setzeStelle(i, x, y, sz.stelle[2]));
await R.starten({ HOLZ_FALL: process.env.HOLZ_FALL || "0", HOLZ_KERN: "0", FISCH_WANDER_MS: "600000" });
const p = await R.oeffnen(sz.stelle);
await p.addStyleTag({ content: sz.hud != null ? sz.hud : R.HUD_WEG });
await p.evaluate(HILF);
const bots = []; if (sz.bots) { for (let i = 0; i < sz.bots.length; i++) bots.push(await bot(i, sz.stelle[2], sz.bots[i][0], sz.bots[i][1])); }
const c0 = sz.cam(0); await p.evaluate((c) => window.__cam(...c), c0);
await R.laufe(p, 1.5); // Ankommen, Nachladen
const info = await sz.start(p, bots); console.error("start:", JSON.stringify(info));
await R.laufe(p, sz.vor, { cb: async (t) => { await p.evaluate((c) => window.__cam(...c), sz.cam(t - sz.vor)); } });
if (sz.bis) { for (let i = 0; i < 40 && !(await sz.bis(p)); i++) await R.laufe(p, 0.5, { cb: async (t) => { await p.evaluate((c) => window.__cam(...c), sz.cam(0)); } }); await R.laufe(p, 0.3); }
let G0 = null; if (sz.blick) { const o = await p.evaluate(() => window.EZW.welt3d.ort); G0 = Math.atan2(o.x - sz.blick[0], o.y - sz.blick[1]) + sz.blick[2]; console.error("blick", o, G0.toFixed(2)); }
const aus = "roh/" + name; fs.rmSync(aus, { recursive: true, force: true });
await R.laufe(p, sek, { aus, cb: async (t) => { await p.evaluate((c) => window.__cam(...c), sz.cam(t, G0)); if (sz.weiter) await sz.weiter(p, t, info, bots); } });
console.error("seitenfehler:", p.fehler.filter((f) => !/404/.test(f)).slice(0, 4));
fs.writeFileSync(aus + "/FERTIG", JSON.stringify({ info }));
await R.ende(); process.exit(0);
