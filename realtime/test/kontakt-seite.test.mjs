/*
 * Riftmere – Kontaktformular (client/kontakt.html, Migration 062): Eingaben prüfen, nur INSERT in rpg_kontakt, Rückmeldungen; Handy und Rechner.
 * Supabase ist nachgebildet (kein Netz). Aufruf (im Ordner realtime): node test/kontakt-seite.test.mjs
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync } from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const html = readFileSync(new URL("../client/kontakt.html", import.meta.url), "utf8").replaceAll("__V__", "1"), css = readFileSync(new URL("../client/start.css", import.meta.url), "utf8");
const impressum = readFileSync(new URL("../client/impressum.html", import.meta.url), "utf8");
check(/href="kontakt\.html"/.test(impressum), "Impressum verlinkt das Kontaktformular");
const fake = `window.__ins=[];window.supabase={createClient:()=>({from:(t)=>({insert:async(z)=>{window.__ins.push([t,z]);return window.__fehler?{error:{message:window.__fehler}}:{error:null};},select:()=>{throw new Error("kein Lesen");}})})};`;
const br = await chromium.launch();
for (const [nm, w, h] of [["handy", 390, 844], ["pc", 1280, 800]]) {
  const p = await (await br.newContext({ viewport: { width: w, height: h } })).newPage(); const fehler = []; p.on("pageerror", (e) => fehler.push(e.message));
  await p.route("http://x.test/**", (r) => { const u = r.request().url();
    if (u.includes("supabase-js")) return r.fulfill({ contentType: "text/javascript", body: fake });
    if (u.includes("verbindung.js")) return r.fulfill({ contentType: "text/javascript", body: "window.MR_MULTIPLAYER_CONFIG={supabaseUrl:'x',supabasePublishableKey:'x'}" });
    if (u.includes("start.css")) return r.fulfill({ contentType: "text/css", body: css });
    if (u.endsWith("/e/kontakt.html")) return r.fulfill({ contentType: "text/html", body: html });
    return r.fulfill({ status: 404, body: "" }); });
  await p.goto("http://x.test/e/kontakt.html");
  const meldung = () => p.textContent("#k-meldung"), ins = () => p.evaluate(() => window.__ins.length);
  await p.fill("#k-mail", "keine-mail"); await p.fill("#k-betreff", "Frage"); await p.fill("#k-text", "Hallo"); await p.check("#k-ok"); await p.click("#k-senden");
  check(/gültige E-Mail/.test(await meldung()) && (await ins()) === 0, `${nm}: ungültige E-Mail – Hinweis, nichts gesendet`);
  await p.fill("#k-mail", "anna@example.de"); await p.uncheck("#k-ok"); await p.click("#k-senden");
  check(/Häkchen/.test(await meldung()) && (await ins()) === 0, `${nm}: ohne Häkchen – Hinweis, nichts gesendet`);
  await p.check("#k-ok"); await p.fill("#k-name", "Anna"); await p.click("#k-senden"); await p.waitForTimeout(200);
  const z = await p.evaluate(() => window.__ins[0]);
  check(z && z[0] === "rpg_kontakt" && z[1].email === "anna@example.de" && z[1].name === "Anna" && z[1].betreff === "Frage" && z[1].nachricht === "Hallo" && z[1].einwilligung === true && z[1].falle === null, `${nm}: INSERT in rpg_kontakt mit allen Feldern, Honeypot leer`);
  check(/Danke/.test(await meldung()) && (await p.inputValue("#k-mail")) === "", `${nm}: Dank, Formular geleert`);
  await p.evaluate(() => { window.__fehler = "rpg_kontakt: zu viele Nachrichten, bitte später noch einmal"; });
  await p.fill("#k-mail", "anna@example.de"); await p.fill("#k-betreff", "x"); await p.fill("#k-text", "y"); await p.check("#k-ok"); await p.click("#k-senden"); await p.waitForTimeout(200);
  check(/zu viele/.test(await meldung()), `${nm}: Drosselung verständlich gemeldet`);
  const lage = await p.evaluate(() => ({ quer: document.documentElement.scrollWidth <= innerWidth + 1, falle: document.querySelector(".falle").getBoundingClientRect().right < 0 }));
  check(lage.quer && lage.falle, `${nm}: kein seitliches Scrollen, Honeypot unsichtbar`);
  check(fehler.length === 0, `${nm}: keine Fehler auf der Seite${fehler.length ? " – " + fehler[0] : ""}`); }
await br.close();
console.log(f ? `\n✗ ${f} Prüfung(en) fehlgeschlagen` : "\nKontaktformular: alles in Ordnung"); process.exit(f ? 1 : 0);
