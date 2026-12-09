/*
 * Riftmere – sammelt die deutschen Anzeigetexte aus dem Quellcode (für test/sprache.test.mjs und werkzeug/sprache-liste.mjs).
 * Gefunden werden: (1) Text in HTML-Vorlagen (Template-Strings mit Tags) und HTML-Dateien, auch title/aria-label/placeholder,
 * (2) Textliterale, die deutsch aussehen (Umlaute oder häufige deutsche Wörter). Ausdrücke ${…} werden zu {1}, {2} … (Muster, siehe shared/sprache).
 */
import ts from "typescript";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const WOERTER = /\b(der|die|das|den|dem|des|und|oder|nicht|kein|keine|du|dich|dir|dein|deine|deinen|ein|eine|einen|zu|zum|zur|mit|für|ist|sind|im|auf|von|vom|bei|nach|wird|hast|kannst|kann|alle|bitte|noch|nur|wenn|wie|was|wer|hier|dort|gerade|schon|mehr|neu|gibt|musst|brauchst|wirst|dein|ihr|sein|sich|als|aus|um|über|unter|zurück|weiter|fertig|offen|leer|voll|gewonnen|verloren)\b/i;
const TECHNISCH = /^(?:[a-z0-9_.:\/#?&=%@+\-]+|[a-z]+[A-Z]\w*|[A-Z0-9_]+|\W*|https?:.*|[\w-]+\.(?:png|jpg|webp|json|js|ts|css|html|glb|mp3|ogg))$/;
export function deutschAussehend(s) {
  const t = s.trim(); if (t.length < 3 || !/[A-Za-zÄÖÜäöüß]/.test(t)) return false;
  if (TECHNISCH.test(t) || /[{};]\s*$/.test(t) && /[:=]/.test(t)) return false;
  if (/[äöüÄÖÜß]/.test(t)) return !/^[\w$.\[\]()'"`,\s-]*$/.test(t) || WOERTER.test(t) || t.includes(" ");
  return t.includes(" ") && WOERTER.test(t);
}
const TAG = /<[^>]*>/g, ATTR = /\b(?:title|aria-label|placeholder|alt)="([^"]*)"/g;
function ausHtml(roh, ein) {
  for (const m of roh.matchAll(ATTR)) ein(m[1]);
  for (const stuck of roh.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<!--[\s\S]*?-->/g, "").split(TAG)) { const t = stuck.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); if (t && /[A-Za-zÄÖÜäöüß]/.test(t) && !/^[{}\d\s.,:;·\-–—|/()%+*=✕×›‹←→↑↓▾▸•…]*$/.test(t)) ein(t); }
}
/* Kein Anzeigetext: Shader, Code-Reste, reine Platzhalter */
function keinText(t) {
  if (/Deusch|Fuchsloch|Bretten|@riftmere|^contact@/.test(t)) return true; /* Anschrift und Adressen bleiben unübersetzt */
  const k = t.replace(/\{\d+\}/g, "").replace(/\s+/g, " ").trim();
  return !/[A-Za-zÄÖÜäöüß]{3}/.test(k) || /^</.test(t) || /^disabled /.test(t) || /\b(vec[234]|uniform|varying|float|#include|gl_|node werkzeug)\b/.test(t) || /Bilder\/s \{1\}/.test(t) || /^Erstes Bild:/.test(t) || /(totalEmissive|transformed|diffuseColor|#include)|^\.[\w-]+,|^(MYTHARA)$|^(noch keiner|Gerät: \{1\}|Vollbild möglich|nicht möglich: orientation)/.test(t) || /^(voll s-|ifeld voll ez-ziehgeist|i)$/.test(t) || /BEUTE_TABELLE|fehlt in der json|passt nicht aufs Skelett/.test(t);
}
/** Gibt Map<text, Datei> zurück */
/* lockere Prüfung für Quest-Dateien: fast jedes Textliteral dort ist Anzeigetext (auch kurze Zeilen ohne typische Wörter, Ortszeilen „A · B“) */
export function locker(t) { const x = t.trim(); return x.length >= 4 && /[A-Za-zäöüÄÖÜ]{3}/.test(x) && /\s|[äöüß]/.test(x) && !/^[a-z0-9_ ,.:;#\/{}()\[\]-]+$/.test(x) && !/^(import|export|phase|nur)\b/.test(x) && !/px (Georgia|Cinzel|Inter)/.test(x) && !/\b(const|function|return)\b/.test(x); }
export function sammeln(dateien, wurzel, eigenschaften = null) {
  const lockerDatei = (f) => /\/quest[^/]*\.ts$/.test(f) && !/entwuerfe/.test(f);
  const aus = new Map(); const rel = (f) => f.slice(wurzel.length);
  for (const f of dateien) {
    const q = readFileSync(f, "utf8");
    const SERVERLOG = /Geheimschlüssel|service_role|^FALSCH: das ist|^(Schlüssel fehlt|Kein JSON|Zeitpunkt fehlt|Nicht erlaubt|Fassung: |– die Admin-Welt)|Migration|eingespielt|Supabase|Render|STAT_|Port \{1\}|Hetzner|SUPABASE|kein gemeinsamer kampf|^go die|Sieg nicht eingetragen|^Update: live|Schritte je Sekunde/; /* nur Server-Logzeilen, nicht die Rechtstexte */
    const ein = (t) => { t = t.trim(); if (t && !keinText(t) && !(/server\/src\//.test(f) && SERVERLOG.test(t)) && !aus.has(t)) aus.set(t, rel(f)); };
    if (f.endsWith(".html")) { ausHtml(q.replace(/\$\{[^}]*\}/g, ""), ein); continue; }
    const sf = ts.createSourceFile(f, q, ts.ScriptTarget.ES2020, true);
    if (/server\/src\/wortfilter\.ts$/.test(f)) continue; /* Wortliste, keine Anzeigetexte */
    const besuche = (n) => {
      if (ts.isCallExpression(n) && /^(console\.\w+|[\w.]+\.close)$/.test(n.expression.getText(sf))) return; /* Logzeilen und Schließgründe sind keine Spielertexte */
      if (ts.isTemplateExpression(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
        let s = "", i = 0; if (ts.isNoSubstitutionTemplateLiteral(n)) s = n.text; else { s = n.head.text; for (const sp of n.templateSpans) { s += "\u0001" + sp.literal.text; } }
        let k = 0; const mitPlatz = s.replace(/\u0001/g, () => "{" + (++k) + "}");
        if (/<[a-zA-Z/]/.test(s)) ausHtml(mitPlatz, ein); else if (deutschAussehend(mitPlatz.replace(/\{\d+\}/g, "x")) || (lockerDatei(f) && locker(mitPlatz))) ein(mitPlatz);
        if (ts.isTemplateExpression(n)) for (const sp of n.templateSpans) besuche(sp.expression); return;
      }
      if (eigenschaften && ts.isPropertyAssignment(n) && n.name && (ts.isIdentifier(n.name) || ts.isStringLiteral(n.name)) && eigenschaften.has(n.name.text) && ts.isStringLiteral(n.initializer) && /[A-Za-zÄÖÜäöü]{2}/.test(n.initializer.text) && !/^[a-z0-9_.\/-]+$/.test(n.initializer.text)) ein(n.initializer.text);
      if (ts.isStringLiteral(n)) { const t = n.text; if (/<[a-zA-Z]/.test(t)) ausHtml(t, ein); else if (deutschAussehend(t) || (lockerDatei(f) && locker(t))) ein(t); }
      ts.forEachChild(n, besuche);
    };
    besuche(sf);
  }
  return aus;
}
export function dateienUnter(wurzel, ordner, endung = /\.(ts|html)$/) {
  const aus = [];
  const gehe = (d) => { for (const n of readdirSync(d)) { const f = join(d, n); if (n === "node_modules" || n === "dist" || n === "en.ts") continue; if (statSync(f).isDirectory()) gehe(f); else if (endung.test(n)) aus.push(f); } };
  for (const o of ordner) gehe(join(wurzel, o)); return aus;
}

/** Texte aus JSON-Dateien (Wiki-Levelguides, Orte, Neuigkeiten): alle Zeichenketten, die wie Anzeigetext aussehen (Buchstaben, Leerzeichen oder Umlaut; keine Kennungen, Daten, Adressen, Dateinamen) */
export function jsonTexte(dateien, wurzel, ausser = new Set(), nur = null) {
  const aus = new Map();
  for (const f of dateien) {
    const rec = (o, schl) => {
      if (typeof o === "string") { const t = o.trim(); if (t && !ausser.has(schl) && (!nur || nur.has(schl)) && /[A-Za-zÄÖÜäöü]{2}/.test(t) && (/\s/.test(t) || /[äöüÄÖÜß]/.test(t) || /^[A-ZÄÖÜ][a-zäöüß-]+$/.test(t)) && !/^(\d{4}-\d\d-\d\d|https?:|\/|[a-z0-9_.-]+$)/.test(t) && !aus.has(t)) aus.set(t, f.slice(wurzel.length)); }
      else if (Array.isArray(o)) o.forEach((x) => rec(x, schl));
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) rec(v, k);
    };
    rec(JSON.parse(readFileSync(f, "utf8")), "");
  }
  return aus;
}
