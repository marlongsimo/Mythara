/* Riftmere – Bildschirmfotos des Spiels in Deutsch und Englisch (Gastzugang, lokaler Server). Aufruf (nach node build.mjs): node test/sprache-vorschau.mjs <Ausgabeordner> */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { spawn } from "node:child_process";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const aus = path.resolve(process.argv[2] || "."), WURZEL = path.resolve(process.cwd(), ".."); fs.mkdirSync(aus, { recursive: true });
const TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const dateien = (r) => { let u = new URL(r.request().url()).pathname; if (u.endsWith("/")) u += "index.html"; const f = path.join(WURZEL, decodeURIComponent(u)); if (!f.startsWith(WURZEL) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYP[path.extname(f)] || "application/octet-stream" }); };
const FAKE_GAST = `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: null } }; }, onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } }, async rpc() { return { data: null, error: { message: "anon" } }; } }; } };`;
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8786", ERLAUBTE_HERKUNFT: "http://localhost:8765", GAESTE: "an" }, stdio: ["ignore", "pipe", "pipe"] });
await new Promise((r) => setTimeout(r, 1500));
const SAMMEL = { de: {}, en: {} };
const alleTexte = (p) => p.evaluate(() => { const o = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement; if (!e || e.closest("script,style,[hidden]")) continue; const q = n.nodeValue.trim(); if (q && /[A-Za-zÄÖÜäöü]{2}/.test(q)) o.add(q); } document.querySelectorAll("[title],[aria-label],[placeholder]").forEach((e) => ["title", "aria-label", "placeholder"].forEach((a) => { const v = e.getAttribute(a); if (v) o.add(v); })); return [...o]; });
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt"] });
try {
  for (const [gerät, vp, mob] of [["pc", { width: 1280, height: 720 }, false], ["handy", { width: 844, height: 390 }, true]].filter((g) => !process.env.GERAET || g[0] === process.env.GERAET)) for (const sp of (process.env.SPRACHEN || "de,en").split(",")) {
    const ctx = await br.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1, locale: sp === "de" ? "de-DE" : "en-US" }), p = await ctx.newPage();
    await ctx.route("http://localhost:8765/**", dateien); await ctx.route("**/vendor/supabase-js-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE_GAST }));
    await ctx.addInitScript((s) => { try { localStorage.setItem("ez_sprache", s); } catch {} const t = setInterval(() => { const f = window.EZ_UNTAETIG; if (f) { f(-864e5); clearInterval(t); } }, 200); }, sp);
    await p.goto("http://localhost:8765/echtzeit/index.html?welt3d=1&schatten=0&server=ws://localhost:8786&vorwaermen=0");
    await p.waitForFunction(() => window.EZK && window.EZK.bereit && window.EZW && window.EZW.welt3d, null, { timeout: 120000 }).catch(() => {});
    await p.waitForFunction(() => { const s = document.getElementById("ez-start"); return !s || s.hidden; }, null, { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(3000);
    await p.screenshot({ path: path.join(aus, `hud-${gerät}-${sp}.png`) });
    if (process.env.SUCHE) console.log(JSON.stringify(await p.evaluate(() => [...document.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().left > window.innerWidth - 120 && b.getBoundingClientRect().top > 200).map((b) => (b.parentElement.id || b.parentElement.className) + "|" + (b.id || b.className) + "|" + (b.getAttribute("aria-label") || b.title || b.textContent.slice(0, 20))))));
    const SEL = "#ez-leiste button, #ez-leiste-r button"; const NICHT = /Sprint|Teleport/; const n = await p.$$eval(SEL, (b) => b.length).catch(() => 0);
    for (let k = 0; k < n && !process.env.NURHUD; k++) { if (NICHT.test(await p.evaluate(([S, k]) => document.querySelectorAll(S)[k].getAttribute("aria-label") || "", [SEL, k]))) continue; await p.evaluate(([S, k]) => document.querySelectorAll(S)[k].click(), [SEL, k]).catch(() => {}); await p.waitForTimeout(900); await p.screenshot({ path: path.join(aus, `fenster${k}-${gerät}-${sp}.png`) });
      if (process.env.UNVERAENDERT) { SAMMEL[sp][k] = await alleTexte(p); }
      if (sp === "en" && process.env.TEXTE) { const t = await p.evaluate(() => { const o = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement; if (!e || e.closest("script,style,#ez-filmpult,[hidden]")) continue; const q = n.nodeValue.trim(); if (q && /[äöüÄÖÜß]|\b(der|die|das|und|nicht|du|ein|mit|für|ist|auf|von)\b/.test(q)) o.push(q); } return [...new Set(o)]; }); console.log("Fenster", k, gerät, JSON.stringify(t)); }
      await p.keyboard.press("Escape"); await p.waitForTimeout(300); }
    if (false) { const t = await p.evaluate(() => { const o = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement; if (!e || e.closest("script,style")) continue; const k = n.nodeValue.trim(); if (k && /[A-Za-zÄÖÜäöü]/.test(k)) o.add(k); } document.querySelectorAll("[title],[aria-label],[placeholder]").forEach((e) => ["title", "aria-label", "placeholder"].forEach((a) => { const v = e.getAttribute(a); if (v) o.add(v); })); return [...o]; }); console.log(gerät, JSON.stringify(t)); }
    await ctx.close();
  }
  if (process.env.UNVERAENDERT) for (const k of Object.keys(SAMMEL.en)) { const d = new Set(SAMMEL.de[k] || []); console.log("Gleich", k, JSON.stringify(SAMMEL.en[k].filter((t) => d.has(t)))); }
} finally { await br.close(); srv.kill(); }
