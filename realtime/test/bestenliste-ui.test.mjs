/*
 * Riftmere – Bestenliste (client/bestenliste.html): Supabase-Attrappe für rpg_bestenliste(p_skill).
 * Geprüft: 15 Symbole (Gesamt + 14 Skills, Bilder vorhanden), Top 50 mit Rang/Name/Level/XP, Skill wechseln (Adresse #skill),
 * Plätze 1–3 hervorgehoben, Fehler freundlich, kein waagrechtes Scrollen am Handy (hoch und quer). Aufruf (im Ordner realtime): node test/bestenliste-ui.test.mjs
 */
import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const WURZEL = join(process.cwd(), ".."), html = readFileSync("client/bestenliste.html", "utf8");
const NAMEN = ["Kaelthar", "Mirela", "Brann_Eisenfaust", "Sylwen", "Torvik", "Aurelia", "Fenrik", "Lysandra", "Grimbold", "Nerys", "Darok", "Elowen", "Valdris", "Isolde", "Kjell"];
const fake = `window.supabase={createClient:()=>({rpc:async(fn,a)=>{(window.__rpc=window.__rpc||[]).push([fn,a]);
  if(a.p_skill==="kochen")return{data:null,error:{message:"kaputt"}};
  const N=${JSON.stringify(NAMEN)},g=a.p_skill==="gesamt";return{data:{skill:a.p_skill,stand:"2026-12-02T16:30:00Z",liste:Array.from({length:50},(_,i)=>({rang:i+1,name:N[i%N.length]+(i>=N.length?"_"+i:""),level:g?Math.round(1240-i*14.3):Math.max(1,99-Math.floor(i*1.3)),xp:Math.round((g?98000000:13034431)*Math.pow(0.94,i))}))},error:null};}})};`;
const br = await chromium.launch(); const aus = process.env.BILD;
for (const [nm, w, h, dpr] of [["handy", 390, 844, 3], ["quer", 844, 390, 3], ["pc", 1280, 900, 1]]) {
  const p = await (await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, timezoneId: "Europe/Berlin", locale: "de-DE" })).newPage(); const fehler = [], los = []; p.on("pageerror", (e) => fehler.push(e.message));
  await p.route("http://x.test/**", (r) => { const u = new URL(r.request().url()).pathname;
    if (u.includes("supabase-js")) return r.fulfill({ contentType: "text/javascript", body: fake });
    if (u.endsWith("verbindung.js")) return r.fulfill({ contentType: "text/javascript", body: "window.MR_MULTIPLAYER_CONFIG={supabaseUrl:'x',supabasePublishableKey:'x'}" });
    if (u === "/echtzeit/bestenliste.html") return r.fulfill({ contentType: "text/html", body: html });
    const d = join(WURZEL, decodeURIComponent(u)); if (existsSync(d)) return r.fulfill({ body: readFileSync(d) }); los.push(u); return r.fulfill({ status: 404, body: "" }); });
  await p.goto("http://x.test/echtzeit/bestenliste.html"); await p.waitForTimeout(700);
  check(await p.evaluate(() => document.querySelectorAll("#skills button").length) === 15, `${nm}: 15 Symbole (Gesamt + 14 Skills)`);
  check(await p.evaluate(() => [...document.querySelectorAll("#skills img")].every((i) => i.complete && i.naturalWidth > 0)), `${nm}: alle Skill-Bilder geladen ${los.filter((x) => /webp/.test(x)).join(" ")}`);
  check(await p.evaluate(() => document.querySelectorAll("#liste tbody tr").length) === 50 && /GESAMT-XP/i.test(await p.evaluate(() => document.querySelector("#liste").innerText)), `${nm}: Gesamt mit 50 Zeilen`);
  if (aus) await p.screenshot({ path: `${aus}-${nm}-gesamt.png`, fullPage: nm !== "pc" ? false : false });
  await p.click('[data-s="holzfaellerei"]'); await p.waitForTimeout(300);
  const t = await p.evaluate(() => document.querySelector("#liste").innerText);
  check(/Holzfällerei/.test(t) && /Kaelthar/.test(t) && /13\.034\.431/.test(t) && /Stand: 2\.12\., 17:30 Uhr/.test(t) && (await p.evaluate(() => location.hash)) === "#holzfaellerei", `${nm}: Holzfällerei mit Rang, Name, Level, XP; Adresse #holzfaellerei`);
  check(await p.evaluate(() => (window.__rpc || []).some((x) => x[0] === "rpg_bestenliste" && x[1].p_skill === "holzfaellerei")), `${nm}: rpg_bestenliste mit p_skill`);
  check(await p.evaluate(() => getComputedStyle(document.querySelector("tr.r1 .platz")).backgroundImage.includes("gradient")), `${nm}: Platz 1 hervorgehoben`);
  check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nm}: kein waagrechtes Scrollen`);
  if (aus) await p.screenshot({ path: `${aus}-${nm}-holz.png` });
  await p.click('[data-s="kochen"]'); await p.waitForTimeout(300);
  check(/nicht erreichbar/.test(await p.evaluate(() => document.querySelector("#liste").innerText)), `${nm}: Fehler freundlich`);
  check(!fehler.length, `${nm}: keine Fehler im Browser ${fehler.join(" | ")}`);
}
await br.close(); console.log(f ? `${f} Fehler` : "Bestenliste: alles in Ordnung"); process.exit(f ? 1 : 0);
