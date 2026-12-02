/*
 * Riftmere-Wiki – Vorlagen der Seitenarten (#225, Oberfläche). Der Generator der Integration (Pipeline „Welt live“) zieht die Daten aus
 * realtime/shared, ruft je Seite eine dieser Funktionen und schreibt das Ergebnis als statische Seite (gut für Suchmaschinen, ohne JavaScript lesbar).
 * Dazu gehören wiki.css und suche.js (unter /wiki/) und der Suchindex /wiki/suche.json: [{ n: Name, a: Art, u: Adresse, b?: Bild, k?: Kurztext }].
 *
 * Adressen: /wiki/ (Start), /wiki/<art>/ (Übersicht einer Art), /wiki/<art>/<id>.html – art: gegenstand, beruf, gegner, quest (adresse(art, id)).
 * Bilder: Pfade wie in den Spieldaten (z. B. „img/objekte3d/…“), die Vorlage setzt „/“ davor.
 *
 * Datenformat je Seitenart (alles, was fehlt, wird weggelassen):
 *   Verweis  V = { id, name, bild?, art? }              – art: wohin der Link geht (Standard: gegenstand)
 *   gegenstand { id, name, bild?, art, seltenheit, text?, platz?, werte?: [[Bezeichnung, Wert]], anforderung?: [{ name, level }],
 *                herkunft?: { laeden?: [{ name, ort?, preis }], rezepte?: [{ station, level, beruf, zutaten: [{ V, n }] }],
 *                             drops?: [{ gegner: V, chance (in %), anzahl?: [von, bis], nur?: Text }] },
 *                verwendung?: [{ ergebnis: V, station, level, beruf }] }
 *   beruf      { id, name, symbol?, text?, rezepte: [{ level, ergebnis: V & { seltenheit? }, zutaten: [{ V, n }], werkzeug?: V, station, xp, ticks? }] }
 *   gegner     { id, name, bild?, stufe, boss?, text?, werte?: [[Bezeichnung, Wert]], orte?: [{ name, region? }], mechaniken?: [Text],
 *                drops?: [{ ding: V & { seltenheit? }, chance (in %), anzahl?: [von, bis], nur?: Text }] }
 *   quest      { id, titel, ort, geber?, start?, voraussetzungen?: [Text], belohnung?: [Text], punkte?, schritte: [Text], text? }
 *   laden      { id, name, ort, haendler?, offen?: Text, text?, waren: [V & { preis, seltenheit? }] }
 *   kategorie  { art, titel, text?, eintraege: [{ V, zeile? }] }     start { bereiche: [{ art, titel, text, anzahl }] }
 *   levelguide { id, name, text?, tipps?: [Text], stand?, abschnitte: [{ von, bis, methode, ding?: V & { seltenheit? }, ort?: { name, x, y, region },
 *                bank?: { name, felder }, teleport?, xpDrop?, xpBank? (XP/h), tipps?: [Text], beruf? }] }
 */

const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const bildUrl = (b) => (!b ? "" : /^(https?:)?\//.test(b) ? b : "/" + b);
export const adresse = (art, id) => (id ? `/wiki/${art}/${encodeURIComponent(id)}.html` : `/wiki/${art}/`);
const ARTEN = { gegenstand: "Gegenstände", beruf: "Berufe", gegner: "Gegner & Bosse", quest: "Quests", laden: "Läden", levelguide: "Levelguides" };
export const SELTEN = { anfaenger: "Training", gewoehnlich: "Gewöhnlich", set: "Set", selten: "Selten", episch: "Episch", legendaer: "Legendär", mythisch: "Mythisch" };
const STATION = { werkbank: "Werkbank", amboss: "Amboss", esse: "Esse", hand: "Im Rucksack", feuer: "Feuer", herd: "Herd", backofen: "Backofen", kessel: "Kessel", bindestein: "Bindestein", raeucherhuette: "Räucherhütte", brunnen: "Brunnen" };
const station = (s) => STATION[s] || s;
const zahl = (n) => Number(n).toLocaleString("de-DE");
/** Chance in % als „1 : 400 (0,25 %)“ – unter 1 % als Verhältnis, sonst in Prozent */
export function chanceText(p) { if (!(p > 0)) return "–"; if (p >= 100) return "immer"; const pr = p.toLocaleString("de-DE", { maximumFractionDigits: p < 1 ? 3 : 1 }) + " %";
  return p < 5 ? `1 : ${zahl(Math.round(100 / p))}<small>${pr}</small>` : pr; }
const ding = (v, groesse = "") => { if (!v) return ""; const u = adresse(v.art || "gegenstand", v.id);
  return `<a class="ding${v.seltenheit ? " s-" + v.seltenheit : ""}" href="${u}">${v.bild ? `<img src="${esc(bildUrl(v.bild))}" alt="" loading="lazy"${groesse}>` : ""}<span>${esc(v.name)}</span></a>`; };
const zutaten = (l) => `<span class="zut">${(l || []).map((z) => `<span>${z.bild ? `<img src="${esc(bildUrl(z.bild))}" alt="" loading="lazy">` : ""}<a href="${adresse(z.art || "gegenstand", z.id)}">${esc(z.name)}</a>${z.n > 1 ? ` ×${z.n}` : ""}</span>`).join("")}</span>`;
const infobox = (bild, zeilen, gross = false) => `<aside class="infobox">${bild ? `<div class="bild"><img src="${esc(bildUrl(bild))}" alt=""${gross ? ' class="gross"' : ""}></div>` : ""}<dl>${zeilen.filter((z) => z && z[1] !== undefined && z[1] !== "").map(([k, w]) => `<dt>${esc(k)}</dt><dd>${w}</dd>`).join("")}</dl></aside>`;
const marke = (s) => (s ? `<span class="marke s-${esc(s)}">${esc(SELTEN[s] || s)}</span>` : "");
const anzahl = (a) => (a && (a[0] !== 1 || a[1] !== 1) ? (a[0] === a[1] ? `${a[0]}` : `${a[0]}–${a[1]}`) : "1");

/** Der Rahmen jeder Seite: Kopf mit Name, Suche und Bereichen, Brotkrumen, Inhalt, Fuß */
export function seite({ titel, beschreibung = "", pfad = "/wiki/", brot = [], art = "", inhalt }) {
  const nav = Object.entries(ARTEN).map(([a, t]) => `<a href="${adresse(a)}"${a === art ? ' class="an"' : ""}>${t}</a>`).join("");
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titel)} – Riftmere-Wiki</title>
<meta name="description" content="${esc(beschreibung)}"><link rel="canonical" href="https://riftmere.de${esc(pfad)}">
<meta property="og:site_name" content="Riftmere"><meta property="og:title" content="${esc(titel)} – Riftmere-Wiki"><meta property="og:description" content="${esc(beschreibung)}"><meta property="og:locale" content="de_DE">
<link rel="icon" href="/img/favicon.png" type="image/png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Inter:wght@400;600;700&display=swap">
<link rel="stylesheet" href="/wiki/wiki.css">
</head>
<body>
<header class="wkopf"><div class="innen">
  <a class="wname" href="/wiki/">Riftmere <small>WIKI</small></a>
  <div class="wsuche" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3a7 7 0 0 1 5.6 11.2l4.6 4.6-1.4 1.4-4.6-4.6A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>
    <input id="wsuche" type="search" placeholder="Suchen: Gegenstand, Gegner, Quest …" autocomplete="off" aria-label="Wiki durchsuchen" aria-controls="wtreffer"><ul id="wtreffer" hidden></ul></div>
  <nav class="wnav" aria-label="Bereiche">${nav}<a href="/">Zum Spiel</a></nav>
</div></header>
<main class="wseite">
${brot.length ? `<p class="brot"><a href="/wiki/">Wiki</a>${brot.map((b) => ` › ${b.u ? `<a href="${esc(b.u)}">${esc(b.t)}</a>` : esc(b.t)}`).join("")}</p>` : ""}
<article class="wtafel">
${inhalt}
</article>
</main>
<footer class="wfuss"><span>Automatisch aus den Spieldaten erzeugt – immer auf dem Stand des Spiels · <a href="/">riftmere.de</a> · <a href="/impressum.html">Impressum</a></span></footer>
<script src="/wiki/suche.js" defer></script>
</body>
</html>
`; }

/** Gegenstand: Infobox (Bild, Art, Seltenheit, Platz, Werte), Herkunft (Läden, Rezepte, Drops mit genauer Chance), Verwendung */
const PLATZ = { waffe: "Waffe", nebenhand: "Nebenhand (Schild)", kopf: "Kopf", brust: "Brust", beine: "Beine", haende: "Hände", fuesse: "Füße", umhang: "Umhang", hals: "Hals", ring: "Ring" };
/** Kampfwerte als Tabelle (Wunsch des Nutzers 02.12.): Zahlen rechts, Boni grün, Abzüge rot */
const kwWert = (w) => { const t = esc(w); return /^[+−-]\d/.test(w) ? `<span class="${/^[−-]/.test(w) ? "kw-minus" : "kw-plus"}">${t}</span>` : t; };
const kwTabelle = (l) => (l && l.length ? `<h2>Kampfwerte</h2><table class="wt kw"><tbody>${l.map(([k, w]) => `<tr><th scope="row">${esc(k)}</th><td>${kwWert(String(w))}</td></tr>`).join("")}</tbody></table>` : "");
export function gegenstand(d) {
  const h = d.herkunft || {};
  const box = infobox(d.bild, [["Art", esc(d.art)], ["Seltenheit", marke(d.seltenheit)], d.platz ? ["Platz", esc(PLATZ[d.platz] || d.platz)] : null, ...(d.werte || []).map(([k, w]) => [k, esc(w)]),
    ...(d.anforderung || []).map((a) => [`Braucht ${a.name}`, `Level ${a.level}`])]);
  const laeden = h.laeden && h.laeden.length ? `<h3>Läden</h3><table class="wt"><thead><tr><th>Laden</th><th class="weg">Ort</th><th class="z" style="width:90px">Preis</th></tr></thead><tbody>${h.laeden.map((l) => `<tr><td>${esc(l.name)}</td><td class="weg">${esc(l.ort || "")}</td><td class="z">${zahl(l.preis)} Splitter</td></tr>`).join("")}</tbody></table>` : "";
  const rezepte = h.rezepte && h.rezepte.length ? `<h3>Herstellen</h3><table class="wt"><thead><tr><th class="lv">Lv</th><th>Zutaten</th><th style="width:30%">Wo</th></tr></thead><tbody>${h.rezepte.map((r) => `<tr><td class="lv">${r.level}</td><td>${zutaten(r.zutaten)}</td><td>${esc(station(r.station))}<br><small>${esc(r.beruf || "")}</small></td></tr>`).join("")}</tbody></table>` : "";
  const drops = h.drops && h.drops.length ? `<h3>Beute von</h3><table class="wt"><thead><tr><th>Gegner</th><th class="z" style="width:70px">Menge</th><th class="z" style="width:110px">Chance</th></tr></thead><tbody>${[...h.drops].sort((a, b) => b.chance - a.chance).map((x) => `<tr${x.chance < 1 ? ' class="selten-zeile"' : ""}><td>${ding({ ...x.gegner, art: "gegner" })}${x.nur ? `<br><small>${esc(x.nur)}</small>` : ""}</td><td class="z">${anzahl(x.anzahl)}</td><td class="z chance">${chanceText(x.chance)}</td></tr>`).join("")}</tbody></table>` : "";
  const woher = laeden + rezepte + drops;
  const verw = d.verwendung && d.verwendung.length ? `<h2>Verwendung</h2><table class="wt"><thead><tr><th>Ergebnis</th><th style="width:34%">Wo</th><th class="lv">Lv</th></tr></thead><tbody>${d.verwendung.map((v) => `<tr><td>${ding(v.ergebnis)}</td><td>${esc(station(v.station))}<br><small>${esc(v.beruf || "")}</small></td><td class="lv">${v.level}</td></tr>`).join("")}</tbody></table>` : "";
  return seite({ titel: d.name, art: "gegenstand", pfad: adresse("gegenstand", d.id), beschreibung: `${d.name} (${SELTEN[d.seltenheit] || ""} ${d.art}) in Riftmere: Werte, Herkunft und Verwendung.`,
    brot: [{ t: ARTEN.gegenstand, u: adresse("gegenstand") }, { t: d.name }],
    inhalt: `<h1 class="s-${esc(d.seltenheit)}">${esc(d.name)}</h1><p class="unter">${esc(d.art)} · ${marke(d.seltenheit)}</p>
<div class="zwei">${box}<div>${d.text ? `<p class="zitat">${esc(d.text)}</p>` : ""}${kwTabelle(d.kampfwerte)}<h2>Herkunft</h2>${woher || "<p>Bisher keine bekannte Herkunft.</p>"}</div><div>${verw}</div></div>` }); }

/** Beruf: Einleitung und Level-Tabelle wie im Skillbuch (Level, Ergebnis, Zutaten, XP, Station) */
export function beruf(d) {
  const zeilen = [...d.rezepte].sort((a, b) => a.level - b.level || a.ergebnis.name.localeCompare(b.ergebnis.name, "de"));
  return seite({ titel: d.name, art: "beruf", pfad: adresse("beruf", d.id), beschreibung: `${d.name} in Riftmere: alle ${zeilen.length} Rezepte mit Level, Zutaten und XP.`,
    brot: [{ t: ARTEN.beruf, u: adresse("beruf") }, { t: d.name }],
    inhalt: `<h1 style="display:flex;align-items:center;gap:12px">${d.symbol ? `<img src="${esc(bildUrl(d.symbol))}" alt="" width="44" height="44">` : ""}${esc(d.name)}</h1><p class="unter">${zeilen.length} Rezepte · Level 1 bis ${zeilen.length ? zeilen[zeilen.length - 1].level : 1}</p>
${d.text ? `<p>${esc(d.text)}</p>` : ""}
<h2>Rezepte nach Level</h2>
${(() => { const b = [...new Set(zeilen.map((r) => Math.floor(r.level / 10) * 10))]; return b.length > 2 ? `<nav class="spruenge" aria-label="Zu Level springen">${b.map((x) => `<a href="#lv-${x}">${x || 1}–${x + 9}</a>`).join("")}</nav>` : ""; })()}
<table class="wt"><thead><tr><th class="lv">Lv</th><th style="width:30%">Ergebnis</th><th>Zutaten</th><th class="z" style="width:64px">XP</th><th class="weg" style="width:110px">Wo</th></tr></thead><tbody>
${zeilen.map((r, i) => `<tr${i === 0 || Math.floor(zeilen[i - 1].level / 10) !== Math.floor(r.level / 10) ? ` id="lv-${Math.floor(r.level / 10) * 10}"` : ""}><td class="lv">${r.level}</td><td>${ding(r.ergebnis)}</td><td>${zutaten(r.zutaten)}${r.werkzeug ? `<br><small>mit ${esc(r.werkzeug.name)}</small>` : ""}</td><td class="z">${zahl(r.xp)}</td><td class="weg">${esc(station(r.station))}</td></tr>`).join("")}
</tbody></table>` }); }

/** Gegner und Bosse: Infobox (Bild, Stufe, Werte), Fundorte, Mechaniken, Beute mit genauen Chancen */
/** Gegner-Kampfwerte: Stufen, Verteidigung je Angriffsart (Schwäche hervorgehoben), Boni und Verhalten */
const ARTNAME = { nah: "Nahkampf", fern: "Fernkampf", magie: "Magie" };
function gegnerWerte(d) {
  const st = d.stufen && d.stufen.length ? `<div class="kwstufen">${d.stufen.map(([k, v]) => `<div><small>${esc(k)}</small><b>${zahl(v)}</b></div>`).join("")}</div>` : "";
  const ab = d.abwehr ? `<h3>Verteidigung je Angriffsart</h3><table class="wt kw"><tbody>${["nah", "fern", "magie"].filter((a) => d.abwehr[a] != null).map((a) => `<tr${d.schwaeche === a ? ' class="kw-schwach"' : ""}><th scope="row">${ARTNAME[a]}${d.schwaeche === a ? ' <span class="marke s-episch">Schwäche</span>' : ""}</th><td>${kwWert((d.abwehr[a] < 0 ? "−" + -d.abwehr[a] : "+" + d.abwehr[a]))}</td></tr>`).join("")}</tbody></table>` : "";
  const bo = d.boni && d.boni.length ? `<p class="kwboni">${d.boni.map(([k, v]) => `${esc(k)} ${kwWert(v < 0 ? "−" + -v : "+" + v)}`).join(" · ")}</p>` : "";
  const ve = d.verhalten && d.verhalten.length ? `<p class="kwverhalten">${d.verhalten.map((t) => esc(t)).join(" · ")}</p>` : "";
  return st || ab || bo || ve ? `<h2>Kampfwerte</h2>${st}${bo}${ab}${ve}` : ""; }
export function gegner(d) {
  const box = infobox(d.bild, [["Kampfstufe", `<b>${d.stufe ?? "?"}</b>`], d.boss ? ["Art", '<span class="marke s-legendaer">Boss</span>'] : null, ...(d.werte || []).map(([k, w]) => [k, esc(w)])], true);
  const drops = d.drops && d.drops.length ? `<table class="wt"><thead><tr><th>Gegenstand</th><th class="z" style="width:70px">Menge</th><th class="z" style="width:110px">Chance</th></tr></thead><tbody>${[...d.drops].sort((a, b) => b.chance - a.chance).map((x) => `<tr${x.chance < 1 ? ' class="selten-zeile"' : ""}><td>${ding(x.ding)}${x.nur ? `<br><small>${esc(x.nur)}</small>` : ""}</td><td class="z">${anzahl(x.anzahl)}</td><td class="z chance">${chanceText(x.chance)}</td></tr>`).join("")}</tbody></table>` : "<p>Keine Beute bekannt.</p>";
  return seite({ titel: d.name, art: "gegner", pfad: adresse("gegner", d.id), beschreibung: `${d.name} (Kampfstufe ${d.stufe}) in Riftmere: Fundorte, Werte und Beute mit genauen Chancen.`,
    brot: [{ t: ARTEN.gegner, u: adresse("gegner") }, { t: d.name }],
    inhalt: `<h1>${esc(d.name)}</h1><p class="unter">${d.boss ? "Boss · " : ""}Kampfstufe ${d.stufe ?? "?"}</p>
<div class="zwei">${box}<div>${d.text ? `<p class="zitat">${esc(d.text)}</p>` : ""}
${gegnerWerte(d)}
${d.orte && d.orte.length ? `<h2>Fundorte</h2><p>${d.orte.map((o) => esc(o.name)).join(" · ")}</p>` : ""}
${d.mechaniken && d.mechaniken.length ? `<h2>Mechaniken</h2><ul>${d.mechaniken.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
<h2>Beute</h2>${drops}</div></div>` }); }

/** Levelguide je Skill (Auftrag des Nutzers 02.12.): Übersicht der Stufenbereiche, dann je Bereich Methode, Gegenstand, Ort (Region und Feld),
 *  Bank, Teleport und XP pro Stunde (fallen lassen bzw. zur Bank). Ohne öffentliche Weltkarte steht der Ort als Name, Region und Feld da. */
const SKILL_BILD = (id) => (["geschick", "staerke", "fernkampf", "magie", "lp", "defense"].includes(id) ? `img/echtzeit/skills/${id}.webp` : `img/objekte3d/skilling/symbole/${id === "schmieden" ? "schmieden_2" : id}.webp`);
export function levelguide(d) {
  const A = [...(d.abschnitte || [])].sort((a, b) => a.von - b.von), xp = (n) => (n > 0 ? zahl(Math.round(n)) : "–"), bis = A.length ? Math.max(...A.map((a) => a.bis)) : 0;
  const region = (r) => (r ? esc(String(r).replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase())) : "");
  const ort = (o) => (o ? `${esc(o.name)}${o.region ? ` <small>· ${region(o.region)}</small>` : ""}${o.x != null && o.y != null ? ` <small>· Feld ${Math.floor(o.x)}, ${Math.floor(o.y)}</small>` : ""}` : "");
  const tipps = (l) => (l && l.length ? `<ul class="lgtipps">${l.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "");
  const karte = (a, i) => `<section class="lgstufe" id="lv-${a.von}"><h3><span class="lgband">Level ${a.von}–${a.bis}</span>${esc(a.methode)}</h3>
<div class="lgraster"><dl>${a.ding ? `<dt>Gegenstand</dt><dd>${ding(a.ding)}</dd>` : ""}${a.ort ? `<dt>Ort</dt><dd>${ort(a.ort)}</dd>` : ""}${a.bank ? `<dt>Bank</dt><dd>${esc(a.bank.name)}${a.bank.felder ? ` <small>· ${zahl(a.bank.felder)} Felder entfernt</small>` : ""}</dd>` : ""}${a.teleport ? `<dt>Teleport</dt><dd>${esc(a.teleport)}</dd>` : ""}</dl>
<div class="lgxp"><div><b>${xp(a.xpDrop)}</b><small>XP/h · fallen lassen</small></div><div><b>${xp(a.xpBank)}</b><small>XP/h · zur Bank</small></div></div></div>${tipps(a.tipps)}</section>`;
  return seite({ titel: `Levelguide ${d.name}`, art: "levelguide", pfad: adresse("levelguide", d.id), beschreibung: `${d.name} schnell leveln in Riftmere: beste Methode je Stufe mit Ort, Bank, Teleport und XP pro Stunde.`,
    brot: [{ t: ARTEN.levelguide, u: adresse("levelguide") }, { t: d.name }],
    inhalt: `<h1 style="display:flex;align-items:center;gap:12px"><img src="${esc(bildUrl(SKILL_BILD(d.id)))}" alt="" width="44" height="44" onerror="this.remove()">Levelguide ${esc(d.name)}</h1><p class="unter">Level 1 bis ${bis || "?"}${d.stand ? ` · Stand ${esc(d.stand)}` : ""}</p>
${d.text ? `<p>${esc(d.text)}</p>` : ""}${d.tipps && d.tipps.length ? `<h2>Tipps</h2>${tipps(d.tipps)}` : ""}
<h2>Übersicht</h2>
<table class="wt lguebersicht"><thead><tr><th class="lv" style="width:80px">Level</th><th>Methode</th><th class="z" style="width:96px">XP/h</th><th class="weg" style="width:30%">Ort</th></tr></thead><tbody>
${A.map((a) => `<tr><td class="lv"><a href="#lv-${a.von}">${a.von}–${a.bis}</a></td><td>${a.ding ? ding(a.ding) : esc(a.methode)}</td><td class="z">${xp(a.xpBank || a.xpDrop)}</td><td class="weg">${a.ort ? esc(a.ort.name) : ""}</td></tr>`).join("")}
</tbody></table>
<h2>Schritt für Schritt</h2>
${A.map(karte).join("\n")}` }); }

/** Quest: Ort, Start, Voraussetzungen, Belohnung – der Lösungsweg zugeklappt (kein ungewollter Spoiler) */
export function quest(d) {
  const box = infobox("", [["Ort", esc(d.ort)], d.geber ? ["Startfigur", esc(d.geber)] : null, d.punkte ? ["Questpunkte", String(d.punkte)] : null, ["Schritte", String((d.schritte || []).length)]]);
  return seite({ titel: d.titel, art: "quest", pfad: adresse("quest", d.id), beschreibung: `Quest „${d.titel}“ in Riftmere (${d.ort}): Start, Voraussetzungen, Belohnung und Lösungsweg.`,
    brot: [{ t: ARTEN.quest, u: adresse("quest") }, { t: d.titel }],
    inhalt: `<h1>${esc(d.titel)}</h1><p class="unter">Quest · ${esc(d.ort)}</p>
<div class="zwei">${box}<div>${d.text ? `<p class="zitat">${esc(d.text)}</p>` : ""}
${d.start ? `<h2>So startest du</h2><p>${esc(d.start)}</p>` : ""}
${d.voraussetzungen && d.voraussetzungen.length ? `<h2>Voraussetzungen</h2><ul>${d.voraussetzungen.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>` : ""}
${d.belohnung && d.belohnung.length ? `<h2>Belohnung</h2><ul>${d.belohnung.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>` : ""}
<h2>Lösungsweg</h2><details class="loesung"><summary>Schritte anzeigen (${(d.schritte || []).length})</summary><ol class="schritte">${(d.schritte || []).map((s) => `<li>${esc(s)}</li>`).join("")}</ol></details></div></div>` }); }

/** Laden: Ort, Händler, Öffnung, Waren mit Preis */
export function laden(d) {
  const box = infobox("", [["Ort", esc(d.ort)], d.haendler ? ["Händler", esc(d.haendler)] : null, d.offen ? ["Geöffnet", esc(d.offen)] : null, ["Waren", String((d.waren || []).length)]]);
  return seite({ titel: d.name, art: "laden", pfad: adresse("laden", d.id), beschreibung: `${d.name} in ${d.ort} (Riftmere): alle Waren mit Preisen.`,
    brot: [{ t: ARTEN.laden, u: adresse("laden") }, { t: d.name }],
    inhalt: `<h1>${esc(d.name)}</h1><p class="unter">Laden · ${esc(d.ort)}</p>
<div class="zwei">${box}<div>${d.text ? `<p class="zitat">${esc(d.text)}</p>` : ""}<h2>Waren</h2>
<table class="wt"><thead><tr><th>Gegenstand</th><th class="z" style="width:120px">Preis</th></tr></thead><tbody>${(d.waren || []).map((w) => `<tr><td>${ding(w)}</td><td class="z">${zahl(w.preis)} Splitter</td></tr>`).join("")}</tbody></table></div></div>` }); }

/** Übersicht einer Art (Kategorie): Kacheln mit Bild, Name und einer Zeile */
export function kategorie(d) {
  return seite({ titel: d.titel, art: d.art, pfad: adresse(d.art), beschreibung: `${d.titel} in Riftmere – ${d.eintraege.length} Einträge.`, brot: [{ t: d.titel }],
    inhalt: `<h1>${esc(d.titel)}</h1><p class="unter">${d.eintraege.length} Einträge</p>${d.text ? `<p>${esc(d.text)}</p>` : ""}
<div class="kacheln">${d.eintraege.map((e) => `<a class="kachel" href="${adresse(e.art || d.art, e.id)}">${e.bild ? `<img src="${esc(bildUrl(e.bild))}" alt="" loading="lazy">` : ""}<span><b class="${e.seltenheit ? "s-" + e.seltenheit : ""}">${esc(e.name)}</b>${e.zeile ? `<small>${esc(e.zeile)}</small>` : ""}</span></a>`).join("")}</div>` }); }

/** Startseite des Wikis */
export function start(d) {
  return seite({ titel: "Riftmere-Wiki", pfad: "/wiki/", beschreibung: "Das Riftmere-Wiki: alle Gegenstände, Berufe, Gegner, Bosse und Quests – automatisch aus dem Spiel, immer aktuell.",
    inhalt: `<h1>Riftmere-Wiki</h1><p class="unter">Alles über die Splitterlande – automatisch aus dem Spiel erzeugt, immer auf dem neuesten Stand.</p>
<div class="bereiche">${d.bereiche.map((b) => `<a class="bereich" href="${adresse(b.art)}"><b>${esc(b.titel)}</b><span>${esc(b.text)} · <em>${b.anzahl}</em></span></a>`).join("")}</div>` }); }
