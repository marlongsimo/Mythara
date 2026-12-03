/*
 * Riftmere – Wache, Reiter „Statistik“, Teil „Bildzeiten“ (rpg_stat_bildzeit_auswertung, Migration 056 von Systeme).
 * Supabase-Attrappe wie in wache-statistik-ui: Aufruf mit p_von/p_bis, Tabelle je Gerät (rot unter 30 FPS oder über 5 % langsamer Bilder),
 * GPU-Liste, Orte mit Regionsnamen aus welt3d/index.json, kein waagrechtes Scrollen; ohne Auswertung fehlt der Teil ohne Fehler.
 * Aufruf (im Ordner realtime): node test/wache-bildzeit-ui.test.mjs
 */
import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const html = readFileSync("client/wache-9gv41g35qkwx.html", "utf8"), css = readFileSync("client/start.css", "utf8");
const STAT = { von: "2026-11-26", bis: "2026-12-02", tage: [], kampf: [], quests: [], berufe: [], ladezeit: [] };
const BILD = { von: "2026-11-26", bis: "2026-12-02",
  geraete: [{ geraet: "rechner", klasse: "desktop", sitzungen: 312, bilder: 9100000, fps: 58.4, p95_ms: 21, anteil_ueber33: 1.2, anteil_ueber100: 0.1, haenger_max_ms: 640 },
    { geraet: "handy", klasse: "iphone", sitzungen: 208, bilder: 3100000, fps: 41.7, p95_ms: 34, anteil_ueber33: 4.1, anteil_ueber100: 0.4, haenger_max_ms: 1220 },
    { geraet: "handy", klasse: "android", sitzungen: 176, bilder: 2200000, fps: 26.3, p95_ms: 58, anteil_ueber33: 14.8, anteil_ueber100: 2.6, haenger_max_ms: 3410 },
    { geraet: "tablet", klasse: "ipad", sitzungen: 41, bilder: 800000, fps: 52.1, p95_ms: 25, anteil_ueber33: 6.3, anteil_ueber100: 0.2, haenger_max_ms: 900 }],
  gpu: [{ gpu: "Apple GPU", sitzungen: 249, fps: 44.2 }, { gpu: "Adreno (TM) 610", sitzungen: 61, fps: 22.9 }, { gpu: "(unbekannt)", sitzungen: 30, fps: 38 }],
  orte: [{ ort: "graufurt/c4_2", ruckler: 9310, sitzungen: 120, bilder: 140000, anteil: 6.65 }, { ort: "waldmark/c1_0", ruckler: 18420, sitzungen: 402, bilder: 920000, anteil: 2.0 }, { ort: "nirgendwo/c0_0", ruckler: 12, sitzungen: 1, bilder: null, anteil: null }] };
const INDEX = { chunkFelder: 32, gebiete: [{ id: "waldmark", name: "Waldmark" }, { id: "graufurt", name: "Graufurt" }] };
const fake = (mitBild) => `window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{is_anonymous:false}}}}),signOut:async()=>{}},
  rpc:async(fn,a)=>{(window.__rpc=window.__rpc||[]).push([fn,a]);if(fn==="rpg_admin_feedback")return{data:{liste:[]},error:null};
    if(fn==="rpg_stat_bildzeit_auswertung")return ${mitBild}?{data:${JSON.stringify(BILD)},error:null}:{data:null,error:{message:"Could not find the function"}};return{data:${JSON.stringify(STAT)},error:null};}})};`;
const br = await chromium.launch();
for (const [nm, w, h, dpr, mitBild] of [["handy", 844, 390, 3, true], ["pc", 1280, 800, 1, true], ["ohne", 1280, 800, 1, false]]) {
  const p = await (await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr })).newPage(); const fehler = []; p.on("pageerror", (e) => fehler.push(e.message));
  await p.route("http://x.test/**", (r) => { const u = r.request().url();
    if (u.includes("supabase-js")) return r.fulfill({ contentType: "text/javascript", body: fake(mitBild) });
    if (u.includes("verbindung.js")) return r.fulfill({ contentType: "text/javascript", body: "window.MR_MULTIPLAYER_CONFIG={supabaseUrl:'x',supabasePublishableKey:'x'}" });
    if (u.includes("start.css")) return r.fulfill({ contentType: "text/css", body: css });
    if (u.endsWith("/w/welt3d/index.json")) return r.fulfill({ contentType: "application/json", body: JSON.stringify(INDEX) });
    if (u.endsWith("/w/wache.html")) return r.fulfill({ contentType: "text/html", body: html });
    return r.fulfill({ status: 404, body: "" }); });
  await p.goto("http://x.test/w/wache.html"); await p.waitForTimeout(500);
  await p.click('[data-r="statistik"]'); await p.waitForTimeout(500);
  const r = await p.evaluate(() => (window.__rpc || []).find((x) => x[0] === "rpg_stat_bildzeit_auswertung"));
  check(r && /^\d{4}-\d\d-\d\d$/.test(r[1].p_von) && r[1].p_bis >= r[1].p_von, `${nm}: rpg_stat_bildzeit_auswertung mit p_von/p_bis`);
  const t = await p.evaluate(() => document.querySelector("#stat").innerText);
  if (!mitBild) { check(!/Bildzeiten/.test(t) && /Gäste pro Tag/.test(t), `${nm}: ohne Auswertung kein Bildzeiten-Teil, Statistik bleibt`); check(!fehler.length, `${nm}: keine Fehler ${fehler.join(" | ")}`); continue; }
  check(/Bildzeiten/.test(t) && /Je Gerät/.test(t) && /Grafikkarten/.test(t) && /Orte mit den meisten Rucklern/.test(t), `${nm}: drei Tabellen`);
  const rot = await p.evaluate(() => [...document.querySelectorAll(".bildzeit .sp7 tbody tr")].map((z) => z.querySelectorAll("td.rot").length));
  check(rot.join() === "0,0,2,1", `${nm}: rot nur bei unter 30 FPS oder über 5 % (${rot.join()})`);
  check(/Handy\s*Android/.test(t) && /26,3/.test(t) && /14,8 %/.test(t) && /3\.410 ms/.test(t), `${nm}: Werte je Gerät formatiert`);
  check(/Adreno \(TM\) 610/.test(t) && /\(unbekannt\)/.test(t), `${nm}: GPU-Liste`);
  check(/2,0 %\s*18\.420 von 920\.000/.test(t) && /6,7 %/.test(t) && /–\s*12/.test(t), `${nm}: Ruckler-Anteil als Hauptzahl, Ruckler/Bilder klein, ohne Anteil „–“`);
  check(/Waldmark\s*· Stück 1, 0/.test(t) && /Graufurt\s*· Stück 4, 2/.test(t) && /18\.420/.test(t) && /Nirgendwo/.test(t), `${nm}: Orte mit Regionsnamen, unbekannte als Kennung`);
  check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nm}: kein waagrechtes Scrollen`);
  check(!fehler.length, `${nm}: keine Fehler im Browser ${fehler.join(" | ")}`);
  if (nm === "pc" || nm === "handy") { await p.evaluate(() => document.querySelector(".bz-titel").scrollIntoView()); await p.screenshot({ path: process.env.BILD ? `${process.env.BILD}-${nm}.png` : "/dev/null" }).catch(() => {}); }
}
await br.close(); console.log(f ? `${f} Fehler` : "Wache-Bildzeiten: alles in Ordnung"); process.exit(f ? 1 : 0);
