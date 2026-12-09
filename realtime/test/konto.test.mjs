/*
 * Riftmere – Anmeldeseite (echtzeit/anmelden.html, Quelle client/anmelden.html) im Browser, gegen eine nachgebildete Datenbank (die echte wird nie angesprochen).
 * Neu geschrieben (Integration, 01.12.): der alte Test prüfte die frühere Anmeldung im Spiel (#my-name, Profiltafel), die es so nicht mehr gibt.
 * Geprüft: Einloggen (#name, #pw, #los, „Angemeldet bleiben“), Registrieren (#reg: Namensprüfung, Passwortregeln, Konto anlegen), Als Gast (#gast),
 * „Passwort vergessen?“, ?geloescht=1, wer schon angemeldet ist, kommt direkt zur Willkommensseite; ohne Datenbank bleibt „Als Gast“.
 * Sobald die Seite den Schalter Gastzugang kennt (?ansicht=registrieren&grund=gast, GET /gaeste – Systeme be8fa73d3), auch den Hinweis dort.
 * Nach dem Anmelden geht es immer zu willkommen.html – die Seite wird hier durch eine leere ersetzt (nur die Adresse zählt).
 * Aufruf (im Ordner realtime, vorher node build.mjs): node test/konto.test.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { ausliefern } from "./ausliefern.mjs";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const SEITE = "http://localhost:8765/echtzeit/anmelden.html", QUELLE = readFileSync(new URL("../../echtzeit/anmelden.html", import.meta.url), "utf8");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) fehler++; };
/* Nachbildung von supabase-js: Konten Anna/geheim123 (Adresse anna@x) und Bert; Sitzung, Aufrufe und Speicher im sessionStorage („fake_…“) */
const FAKE = `window.supabase = { createClient() { const L = (k) => JSON.parse(sessionStorage.getItem(k) || "null"), S = (k, v) => sessionStorage.setItem(k, JSON.stringify(v));
  const KONTEN = { Anna: { adresse: "anna@x", pw: "geheim123" }, Bert: { adresse: "bert@x", pw: "geheim456" } }, log = (n) => S("fake_log", (L("fake_log") || []).concat(n));
  return { auth: {
      async getSession() { const s = L("fake_sitzung"); return { data: { session: s ? { user: { is_anonymous: s === "gast" } } : null } }; },
      async signInAnonymously() { log("anonym"); S("fake_sitzung", "gast"); return { error: null }; },
      async signInWithPassword({ email, password }) { log("passwort"); const n = Object.keys(KONTEN).find((k) => KONTEN[k].adresse === email);
        if (!n || KONTEN[n].pw !== password) return { error: { message: "Invalid login credentials" } }; S("fake_sitzung", n); return { error: null }; },
      async updateUser({ email, password }) { log("umwandeln:" + email + ":" + password.length); S("fake_sitzung", email.split("@")[0]); return { error: null }; },
      async signOut() { log("abmelden"); sessionStorage.removeItem("fake_sitzung"); return { error: null }; } },
    async rpc(fn, a) { log(fn); const h = a && a.p_handle;
      if (fn === "rpg_login_email") return { data: KONTEN[h] ? KONTEN[h].adresse : null, error: null };
      if (fn === "rpg_handle_frei") return { data: KONTEN[h] ? "vergeben" : /^Mist/.test(h) ? "gesperrt" : "frei", error: null };
      if (fn === "rpg_set_profile") return KONTEN[h] ? { data: null, error: { message: "Dieser Benutzername ist schon vergeben." } } : { data: { anmeldung: h.toLowerCase() + "@x" }, error: null };
      return { data: null, error: { message: "unbekannt " + fn } }; } }; } };`;
const br = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt"] });
const seite = async ({ ohneDb = false, gaeste = null } = {}) => {
  const ctx = await br.newContext({ viewport: { width: 1100, height: 760 } }), p = await ctx.newPage(), f = []; p.on("pageerror", (e) => f.push(String(e)));
  await ausliefern(ctx);
  await ctx.route("**/vendor/supabase-js-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: ohneDb ? "/* nicht erreichbar */" : FAKE }));
  await ctx.route("**/echtzeit/willkommen.html*", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>Willkommen</title><p>Landung</p>" }));
  await ctx.route(/^https:\/\/(mythara-echtzeit\.onrender\.com|welt\.riftmere\.de)\//, (r) => gaeste ? r.fulfill({ contentType: "application/json", body: JSON.stringify(gaeste), headers: { "access-control-allow-origin": "*" } }) : r.abort());
  return { ctx, p, f };
};
const meldung = (p) => p.textContent("#meldung"), log = (p) => p.evaluate(() => JSON.parse(sessionStorage.getItem("fake_log") || "[]"));
const landung = (p) => p.waitForURL(/willkommen\.html/, { timeout: 8000 }).then(() => true, () => false);

console.log("\nEinloggen");
{ const { ctx, p, f } = await seite(); await p.goto(SEITE); await p.waitForSelector("#los");
  check(await p.textContent("#titel") === "Anmelden" && await p.isVisible("#name") && await p.isVisible("#pw") && await p.isVisible("#reg") && await p.isVisible("#gast") && await p.isChecked("#merken"),
    "Anmeldeansicht: Name, Passwort, Einloggen, Registrieren, Als Gast; „Angemeldet bleiben“ ist an");
  await p.click("#los"); check(/Benutzername und Passwort/.test(await meldung(p)), "Leer abgeschickt: Bitte Benutzername und Passwort eingeben");
  await p.fill("#name", "Anna"); await p.fill("#pw", "falsch99"); await p.click("#los"); await p.waitForFunction(() => /falsch/.test(document.querySelector("#meldung").textContent), null, { timeout: 5000, polling: 100 }).catch(() => {});
  check(/Benutzername oder Passwort ist falsch/.test(await meldung(p)) && !(await p.isDisabled("#los")) && /anmelden\.html/.test(p.url()), "Falsches Passwort: Meldung, Knopf wieder frei, man bleibt hier");
  await p.fill("#name", "Niemand"); await p.fill("#pw", "irgendwas"); await p.click("#los"); await p.waitForTimeout(300);
  check(/Benutzername oder Passwort ist falsch/.test(await meldung(p)), "Unbekannter Name: dieselbe Meldung (verrät nicht, ob es das Konto gibt)");
  await p.click('[data-auge="pw"]'); check(await p.getAttribute("#pw", "type") === "text", "Das Auge zeigt das Passwort");
  await p.fill("#name", "Anna"); await p.fill("#pw", "geheim123"); await p.click("#los");
  check(await landung(p), "Richtiges Passwort: weiter zur Willkommensseite");
  check(await p.evaluate(() => sessionStorage.getItem("mr-sitzung") === "1" && localStorage.getItem("mr-merken") === null && JSON.parse(sessionStorage.getItem("fake_sitzung")) === "Anna"),
    "… angemeldet als Anna, Sitzung gemerkt, „Angemeldet bleiben“ an (kein mr-merken)");
  check((await log(p)).includes("rpg_login_email") && (await log(p)).includes("passwort"), "… über rpg_login_email und signInWithPassword");
  /* wer angemeldet ist, kommt direkt weiter */
  await p.goto(SEITE); check(await landung(p), "Schon angemeldet: die Anmeldeseite leitet gleich zur Willkommensseite");
  check(!f.length, "keine Fehler im Browser" + (f.length ? ": " + f.join(" | ") : "")); await ctx.close(); }

{ const { ctx, p } = await seite(); await p.goto(SEITE + "?weiter=" + encodeURIComponent("?app=desktop&welt=1")); await p.waitForSelector("#los");
  await p.uncheck("#merken"); await p.fill("#name", "Bert"); await p.fill("#pw", "geheim456"); await p.click("#los"); await landung(p);
  check(new URL(p.url()).searchParams.get("weiter") === "?app=desktop&welt=1" && await p.evaluate(() => localStorage.getItem("mr-merken")) === "0", "„Angemeldet bleiben“ aus: mr-merken 0; ?weiter wird zur Willkommensseite durchgereicht");
  /* Browser zu (sessionStorage leer, Sitzung noch da): beim nächsten Öffnen abgemeldet */
  await p.evaluate(() => { sessionStorage.removeItem("mr-sitzung"); }); await p.goto(SEITE); await p.waitForTimeout(800);
  check(/anmelden\.html/.test(p.url()) && (await log(p)).includes("abmelden") && await p.evaluate(() => localStorage.getItem("mr-merken")) === null, "… nach dem Schließen des Browsers: abgemeldet, man bleibt auf der Anmeldeseite");
  await p.goto(SEITE + "?weiter=" + encodeURIComponent("\"><script>")); await p.waitForSelector("#los"); await p.fill("#name", "Bert"); await p.fill("#pw", "geheim456"); await p.click("#los"); await landung(p);
  check(!new URL(p.url()).searchParams.has("weiter"), "Ein ungültiges ?weiter wird nicht weitergegeben");
  await ctx.close(); }

console.log("\nRegistrieren");
{ const { ctx, p, f } = await seite(); await p.goto(SEITE); await p.waitForSelector("#reg"); await p.click("#reg");
  check(await p.textContent("#titel") === "Konto erstellen" && await p.isVisible("#reg-name") && await p.isVisible("#reg-pw") && await p.isVisible("#reg-pw2") && await p.textContent("#los") === "Konto erstellen",
    "Registrieren öffnet „Konto erstellen“ mit Name, Passwort, Wiederholung");
  const info = async (v) => { await p.fill("#reg-name", v); await p.waitForTimeout(600); return p.textContent("#name-info"); };
  check(/schon vergeben/.test(await info("Anna")), "Vergebener Name wird gleich gemeldet");
  check(/nicht erlaubt/.test(await info("Mist_1")), "Gesperrter Name wird gemeldet");
  check(/keine Leerzeichen/.test(await info("a b")), "Ungültiger Name (Leerzeichen) wird ohne Abfrage gemeldet");
  check(/ist frei/.test(await info("Neu_1")) && await p.getAttribute("#name-info", "data-art") === "ok", "Freier Name: ✓ ist frei");
  await p.fill("#reg-name", "ab"); await p.click("#los"); check(/3–20 Zeichen/.test(await meldung(p)), "Zu kurzer Name: Meldung");
  await p.fill("#reg-name", "Neu_1"); await p.fill("#reg-pw", "kurz"); await p.fill("#reg-pw2", "kurz"); await p.click("#los"); check(/mindestens 8/.test(await meldung(p)), "Zu kurzes Passwort: Meldung");
  await p.fill("#reg-pw", "langgenug1"); await p.fill("#reg-pw2", "anders123"); await p.click("#los"); check(/stimmen nicht/.test(await meldung(p)), "Zwei verschiedene Passwörter: Meldung");
  await p.fill("#reg-name", "Anna"); await p.fill("#reg-pw2", "langgenug1"); await p.click("#los"); await p.waitForTimeout(400);
  check(/schon vergeben/.test(await meldung(p)) && !(await p.isDisabled("#los")), "Vergebener Name beim Abschicken: Meldung, Knopf wieder frei");
  await p.click("#zurueck"); check(await p.textContent("#titel") === "Anmelden" && await p.isVisible("#name"), "„Ich habe schon ein Konto“ führt zurück zum Anmelden");
  await p.click("#reg"); await p.fill("#reg-name", "Cleo_7"); await p.fill("#reg-pw", "langgenug1"); await p.fill("#reg-pw2", "langgenug1"); await p.click("#los");
  check(await landung(p), "Konto erstellt: weiter zur Willkommensseite");
  const l = await log(p); check(l.includes("anonym") && l.includes("rpg_set_profile") && l.includes("umwandeln:cleo_7@x:10"), "… die anonyme Sitzung wird mit rpg_set_profile und updateUser zum Konto");
  check(!f.length, "keine Fehler im Browser" + (f.length ? ": " + f.join(" | ") : "")); await ctx.close(); }

console.log("\nAls Gast, Sonstiges");
{ const { ctx, p, f } = await seite(); await p.goto(SEITE); await p.waitForSelector("#gast"); await p.evaluate(() => localStorage.setItem("mr-merken", "0")); await p.click("#gast");
  check(await landung(p), "Als Gast spielen: weiter zur Willkommensseite");
  check(await p.evaluate(() => sessionStorage.getItem("mr-gast") === "1" && localStorage.getItem("mr-merken") === null && JSON.parse(sessionStorage.getItem("fake_sitzung")) === "gast"), "… anonyme Sitzung, mr-gast gesetzt, mr-merken gelöscht");
  await p.goto(SEITE); await p.waitForTimeout(800); check(/anmelden\.html/.test(p.url()), "Eine Gast-Sitzung wird nicht automatisch weitergeleitet (man kann sich anmelden)");
  await p.click("#vergessen"); check(/nicht zurücksetzen/.test(await meldung(p)), "„Passwort vergessen?“: Hinweis, dass es ohne E-Mail nicht geht");
  await p.goto(SEITE + "?geloescht=1"); await p.waitForTimeout(300); check(/Konto ist gelöscht/.test(await meldung(p)), "?geloescht=1: „Dein Konto ist gelöscht.“");
  check(!f.length, "keine Fehler im Browser" + (f.length ? ": " + f.join(" | ") : "")); await ctx.close(); }
{ const { ctx, p } = await seite({ ohneDb: true }); await p.goto(SEITE); await p.waitForSelector("#gast");
  check(/nicht erreichbar/.test(await meldung(p)), "Ohne Datenbank: Hinweis „gerade nicht erreichbar“");
  await p.click("#gast"); check(await landung(p) && await p.evaluate(() => sessionStorage.getItem("mr-gast")) === "1", "… als Gast geht es trotzdem weiter"); await ctx.close(); }

console.log("\nSchalter Gastzugang");
if (!/grund/.test(QUELLE) || !/\/gaeste/.test(QUELLE)) console.log("  – die Seite kennt den Schalter noch nicht (kommt mit Systeme be8fa73d3), übersprungen");
else {
  { const { ctx, p, f } = await seite(); await p.goto(SEITE + "?ansicht=registrieren&grund=gast"); await p.waitForSelector("#reg-name"); await p.waitForTimeout(400);
    check(await p.textContent("#titel") === "Konto erstellen" && /registriere dich/.test(await meldung(p)), "?ansicht=registrieren&grund=gast: „Konto erstellen“ mit Hinweis „Bitte registriere dich …“");
    check(!f.length, "keine Fehler im Browser" + (f.length ? ": " + f.join(" | ") : "")); await ctx.close(); }
  { const { ctx, p } = await seite({ gaeste: { an: true } }); await p.goto(SEITE); await p.waitForSelector("#gast"); await p.waitForTimeout(500);
    check(await p.isVisible("#gast"), "Gäste erlaubt (/gaeste an): „Als Gast spielen“ bleibt"); await ctx.close(); }
  { const { ctx, p } = await seite({ gaeste: { an: false, text: "Bitte registriere dich, dein Fortschritt bleibt erhalten." } }); await p.goto(SEITE); await p.waitForSelector("#reg"); await p.waitForTimeout(800);
    check(!(await p.$("#gast")) && await p.isVisible("#reg") && await p.isVisible("#los"), "Gäste aus (/gaeste an:false): kein „Als Gast spielen“, Anmelden und Registrieren bleiben"); await ctx.close(); }
}
await br.close(); console.log(fehler ? `\n${fehler} Prüfungen fehlgeschlagen` : "\nAnmeldeseite: alles in Ordnung"); process.exit(fehler ? 1 : 0);
