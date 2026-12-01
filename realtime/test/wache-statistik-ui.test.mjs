/*
 * Riftmere – Wache, Reiter „Statistik“ (#217): Zeitraum, Kacheln, Tabellen aus rpg_stat_auswertung (Migration 055).
 * Die Seite läuft mit einer Supabase-Attrappe; geprüft wird: Aufruf mit p_von/p_bis, Kacheln, Bosse getrennt von Gegnern, Kennung statt fehlendem Namen,
 * Sortieren, „Alle zeigen“, Zeitraum-Knopf, kein waagrechtes Scrollen auf Handy quer. Aufruf (im Ordner realtime): node test/wache-statistik-ui.test.mjs
 */
import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const html = readFileSync("client/wache-9gv41g35qkwx.html", "utf8"), css = readFileSync("client/start.css", "utf8");
const N = [["Wolf","wolf",1840,12],["Wildschwein","wildschwein",1320,4],["Goblin","goblin",990,31],["Riesenratte","ratte",860,0],["Sumpfschleicher","schleicher",512,18],["Banditin","bandit",488,27],["Skelett","skelett",402,9],["Höhlenspinne","spinne",377,14],["Moorgeist","moorgeist",210,22],["Waldtroll","troll",133,19],["Krähe","kraehe",120,0],["Eber","eber",99,2],["Grubenwurm","wurm",80,5],["Irrlicht","irrlicht",61,3],["Nebelkatze","katze",22,6],[null,"grubenkaefer",5,1],["Umgebung","umgebung",null,9]];
const MOCK = { von: "2026-11-25", bis: "2026-12-01",
  tage: [42,38,51,47,63,71,58].map((konten,i) => ({ tag: `2026-11-${25+i}`, konten, gaeste: [9,7,12,8,15,19,11][i], neu: [6,4,9,5,12,8,7][i], spielzeit_median_s: [2400,2100,2900,2650,3300,3800,3100][i] })),
  kampf: [{ gegner:"koenigswolf", name:"Königswolf", boss:true, siege:37, boss_siege:37, boss_dauer_s:142, tode:21 }, { gegner:"moorhexe", name:"Moorhexe", boss:true, siege:12, boss_siege:12, boss_dauer_s:261, tode:29 }, { gegner:"steinriese", boss:true, siege:9, boss_siege:9, boss_dauer_s:198, tode:4 }]
    .concat(N.map(([name,gegner,siege,tode]) => ({ gegner, name, boss:false, siege, boss_siege:null, boss_dauer_s:null, tode }))),
  quests: [["Ankerholm: Ankunft",214],["Der verlorene Hammer",133],["Wölfe vor dem Tor",121],["Pilze für die Heilerin",88],["Das Moor ruft",41]].map(([titel,abgeschlossen],i) => ({ quest:"q"+i, titel, abgeschlossen })),
  berufe: [["Holzfällen",1284000,21400],["Bergbau",1102500,18900],["Angeln",860200,15200],["Kochen",640800,24800],["Stärke",512300,9800],["Magie",230100,null]].map(([name,xp,xp_je_stunde]) => ({ beruf:name.toLowerCase(), name, xp, xp_je_stunde })),
  ladezeit: [{ geraet:"handy", einstiege:412, verbindung:{p50:1200,p90:2600}, figur:{p50:2600,p90:5900}, bereit:{p50:3400,p90:7900} }, { geraet:"rechner", einstiege:345, verbindung:{p50:600,p90:1300}, figur:{p50:1300,p90:2800}, bereit:{p50:1800,p90:3900} }] };
const fake = `window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{is_anonymous:false}}}}),signOut:async()=>{}},
  rpc:async(fn,a)=>{(window.__rpc=window.__rpc||[]).push([fn,a]);return fn==="rpg_admin_feedback"?{data:{liste:[]},error:null}:{data:${JSON.stringify(MOCK)},error:null};}})};`;
const br = await chromium.launch();
for (const [nm, w, h, dpr] of [["handy", 844, 390, 3], ["pc", 1280, 800, 1]]) {
  const p = await (await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr })).newPage(); const fehler = []; p.on("pageerror", (e) => fehler.push(e.message));
  await p.route("http://x.test/**", (r) => { const u = r.request().url();
    if (u.includes("supabase-js")) return r.fulfill({ contentType: "text/javascript", body: fake });
    if (u.includes("verbindung.js")) return r.fulfill({ contentType: "text/javascript", body: "window.MR_MULTIPLAYER_CONFIG={supabaseUrl:'x',supabasePublishableKey:'x'}" });
    if (u.includes("start.css")) return r.fulfill({ contentType: "text/css", body: css });
    if (u.endsWith("/w/wache.html")) return r.fulfill({ contentType: "text/html", body: html });
    return r.fulfill({ status: 404, body: "" }); });
  await p.goto("http://x.test/w/wache.html"); await p.waitForTimeout(500);
  await p.click('[data-r="statistik"]'); await p.waitForTimeout(400);
  const r = await p.evaluate(() => (window.__rpc || []).find((x) => x[0] === "rpg_stat_auswertung"));
  check(r && /^\d{4}-\d\d-\d\d$/.test(r[1].p_von) && /^\d{4}-\d\d-\d\d$/.test(r[1].p_bis), `${nm}: rpg_stat_auswertung mit p_von/p_bis`);
  const t = await p.evaluate(() => document.querySelector("#stat").innerText);
  check(/Aktive Konten pro Tag\s*53/.test(t) && /Gäste pro Tag\s*12/.test(t) && /Neue Konten\s*51/.test(t) && /48 min/.test(t), `${nm}: Kacheln (Konten, Gäste, Neue, Spielzeit)`);
  check(/Handy/.test(t) && /3,4 s/.test(t) && /412 Einstiege/.test(t), `${nm}: Ladezeit je Gerät`);
  const bosse = await p.evaluate(() => [...document.querySelectorAll(".tabelle")][0].innerText);
  check(/Königswolf/.test(bosse) && /Steinriese/.test(bosse) && !/Wolf\s+1\.840/.test(bosse) && /2:22/.test(bosse) && /64 %/.test(bosse), `${nm}: Bosse getrennt, mit Quote und Dauer`);
  check(await p.evaluate(() => !!document.querySelector("[data-mehr=gegner]")), `${nm}: lange Gegnerliste gekürzt`);
  await p.click("[data-mehr=gegner]"); await p.waitForTimeout(100);
  check(/Grubenkaefer/.test(await p.evaluate(() => [...document.querySelectorAll(".tabelle")][1].innerText)), `${nm}: alle zeigen, Kennung statt fehlendem Namen`);
  await p.click('th[data-s="berufe:name"]'); await p.waitForTimeout(100);
  check((await p.evaluate(() => [...document.querySelectorAll(".tabelle")][3].querySelector("tbody td").textContent)) === "Angeln", `${nm}: Sortieren nach Name`);
  check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nm}: kein waagrechtes Scrollen`);
  await p.evaluate(() => { window.__rpc = []; }); await p.click("[data-tage='30']"); await p.waitForTimeout(200);
  const r2 = await p.evaluate(() => (window.__rpc || []).find((x) => x[0] === "rpg_stat_auswertung"));
  check(r2 && (new Date(r2[1].p_bis) - new Date(r2[1].p_von)) / 864e5 === 29, `${nm}: Zeitraum 30 Tage`);
  check(!fehler.length, `${nm}: keine Fehler im Browser ${fehler.join(" | ")}`);
}
await br.close(); console.log(f ? `${f} Fehler` : "Wache-Statistik: alles in Ordnung"); process.exit(f ? 1 : 0);
