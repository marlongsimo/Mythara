// Textkarten (transparent, Cinzel-Gold) für „Die Wacht ruft“: node grafik.cjs <ausgabeordner>
(async () => {
const { chromium } = require('playwright'); const fs = require('fs'); const R = '/home/user/Mythara/';
const OUT = process.argv[2] + '/'; fs.mkdirSync(OUT, { recursive: true });
const d64 = (f, m) => 'data:' + m + ';base64,' + fs.readFileSync(R + f).toString('base64');
const CIN = d64('fonts/cinzel-latin-600-normal.woff2', 'font/woff2'), INT = d64('fonts/inter-latin-600-normal.woff2', 'font/woff2'), LOGO = d64('schau/medien/riftmere-logo.png', 'image/png');
const css = (w, h) => `@font-face{font-family:Cinzel;src:url(${CIN});font-weight:400 900}@font-face{font-family:Inter;src:url(${INT});font-weight:600}
html,body{margin:0;background:transparent;width:${w}px;height:${h}px;overflow:hidden}
.s{position:absolute;inset:0}.box{position:absolute;left:80px;right:80px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.g{font-family:Cinzel;font-weight:600;letter-spacing:.06em;line-height:1.15;background:linear-gradient(180deg,#fff6dc,#f4d48e 50%,#d9a650);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 6px rgba(0,0,0,.85)) drop-shadow(0 0 22px rgba(0,0,0,.6))}
.w{font-family:Inter;font-weight:600;color:#fbf1de;text-shadow:0 2px 6px rgba(0,0,0,.95),0 0 18px rgba(0,0,0,.7);letter-spacing:.02em}`;
const b = await chromium.launch();
// name: [Zeilen, Größe quer, Größe hoch, Unterzeile]
const K = {
  wacht: [['Die Wacht ruft.'], 120, 112], jagd: [['Neue Jagdaufträge.'], 96, 96],
  sichel: [['Mondsichel'], 96, 96], speer: [['Wüstenwind'], 96, 96, 'Wirbelwind'], buch: [['Arkanum'], 96, 96, 'Arkan-Siegel'], bogen: [['Eisenwacht'], 96, 96, 'Eisenschuss'],
  bosse: [['Zwei neue Bosse.'], 104, 100], sand: [['Der Sandfürst'], 96, 96], turm: [['Der Turmmeister'], 96, 96], reise: [['Neue Wege.', 'Neuer Schmuck.'], 84, 88],
  gruender: [['Nur bis 31.12.:','Dein Gründer-Begleiter'], 80, 84], anmelden: [['Jetzt anmelden.'], 96, 96],
  waffen: [['Neue Waffen.'], 100, 100] };
const HK = { hookboss: ['Schaffst du', 'diesen Boss?'], hookmagie: ['Magie bricht', 'jeden Boss.'], hookwelt: ['Eine Welt.', 'Dein Abenteuer.'], hookruhe: ['Zeit zum', 'Abschalten.'], hookfuchs: ['Nur bis 31.12.:', 'Dein Fuchs!'], hookriss: ['Ein Riss', 'in der Welt.'], hookaufbruch: ['Jeder Held', 'beginnt irgendwo.'], hookhinter: ['Sie greifen', 'an!'], hookflug: ['Entdecke', 'Riftmere.'] };
const MITTE = { hookk1: ['Ein MMORPG.'], hookk2: ['Kostenlos.'], hookk3: ['Am PC und', 'am Handy.'], hookboss2: ['Würdest du', 'den schaffen?'], hookbeute: ['Endlich', 'gedroppt <svg width="170" height="100" viewBox="0 0 170 100" style="vertical-align:middle;margin-left:16px;filter:drop-shadow(0 3px 6px rgba(0,0,0,.8))"><ellipse cx="42" cy="50" rx="38" ry="46" fill="#fff"/><ellipse cx="128" cy="50" rx="38" ry="46" fill="#fff"/><circle cx="58" cy="52" r="17" fill="#1b1830"/><circle cx="144" cy="52" r="17" fill="#1b1830"/></svg>'], hookfuchs3: ["Diesen Begleiter", "gibt's nur", 'bis 31.12.'], hookfuchs4: ['Für immer.'] };
const TB = { tb1hook: ['Ich baue allein', 'ein MMORPG.'], tb1alt: ['Damit es auch auf', 'alten Handys läuft.'], tb1frage: ['Welches gefällt', 'euch besser?'], tb2hook: ['So entsteht', 'ein Boss.'], tb2n1: ['1 · Das Modell'], tb2n2: ['2 · Die Bewegung'], tb2n3: ['3 · Der Kampf'],
  tb2frage: ['Welcher Boss soll', 'als Nächstes', 'kommen?'], hooktb3: ['Ich baue allein', 'ein MMO.'], tb3n1: ['Bosse.'], tb3n2: ['Berufe.'], tb3n3: ['Eine Welt.'], tb3n4: ['Begleiter.'], tb3frage: ['Würdet ihr', 'das spielen?'] };
Object.assign(TB, { hooksack: ['Mein Spiel hatte', '7 Sackgassen.'], sack1: ['Eine Kiefer', 'zu viel gefällt?', 'Quest hängt.'], sack2a: ['Auf der Insel', 'gestorben?'], sack2b: ['Jetzt wache ich', 'am Feuer auf.'], sack3: ['Leihwaffe verloren?', 'Hauke: Nö.'], sack4: ['Beschläge verloren?', 'Arvid: Nö.'],
  sack5: ['Beide Fische gegessen?', 'Merle: Nö.'], sack6: ['Rucksack voll?', 'Lohn weg.'], sack7: ['Neu geladen?', 'Zurück auf der Insel.'], sack8: ['Alles repariert.', 'Ich kann wieder schlafen.'], sackfrage: ['Was nervt euch', 'am meisten', 'in MMOs?'],
  hookstadt: ['Ich plane eine', 'Stadt für Gnome.'], stadt1: ['Erst der Plan,', 'jetzt die Gebäude.'], stadt2: ['Noch nicht im Spiel.', 'Ich baue gerade.'], stadtfrage: ['Wie soll die', 'Stadt heißen?'] });
Object.assign(TB, { hookfrost: ['Dieser Boss', 'friert dich ein.'], frost1: ['Eisfeld:', 'ausweichen!'], frost2: ['Frostnova:', 'raus aus dem Kreis!'], frost3: ['Sie fällt.'], hookkoch: ['Kochen in', 'Riftmere.'], hooklg: ['Kochen 1–100:', 'der Levelguide.'], koch1: ['1 · Zutaten sammeln'], koch2: ['2 · Am Feuer braten'], koch3: ['3 · Essen heilt dich.'] });
const LG = [['lg1', '1–10', 'Bachlinge braten', 'bachling'], ['lg2', '10–20', 'Mühlbarsche braten', 'muehlbarsch'], ['lg3', '20–35', 'Moorhechte braten', 'moorhecht'], ['lg4', '35–45', 'Klippenbarsche braten', 'klippenbarsch'], ['lg5', '45–65', 'Welse oder Seeaale braten', 'wels'], ['lg6', '65–100', 'Glutwelse braten', 'glutwels']];
const FISCH = (n, z) => 'data:image/webp;base64,' + fs.readFileSync(R + 'img/objekte3d/skilling/angeln/symbole/fisch_' + n + '_' + z + '.webp').toString('base64');
const KINO = { kino1: ['Etwas ist erwacht.'], kino2: ['Dein Weg beginnt.'], kauf1: ['Ein Auftrag.'], kauf2: ['Und dann: hinaus.'] };
for (const [fmt, w, h] of [['quer', 1920, 1080], ['hoch', 1080, 1920]]) {
  for (const [n, z] of Object.entries(HK)) { const q = fmt === 'quer', top = q ? 90 : 300, hh = q ? 300 : 400, fz = q ? 110 : 108;
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:radial-gradient(ellipse 85% ${hh}px at 50% ${top + hh / 2}px,rgba(0,0,0,.6),rgba(0,0,0,0))"></div><div class="box" style="top:${top}px;height:${hh}px"><div class="g" style="font-size:${fz}px;font-weight:800">${z.join('<br>')}</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close(); }
  for (const [n, z] of Object.entries(MITTE)) { const q = fmt === 'quer', top = q ? 330 : 640, hh = q ? 420 : 540, fz = q ? 120 : 124;
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}.em{-webkit-text-fill-color:initial;background:none;filter:none}</style></head><body><div class="s" style="background:radial-gradient(ellipse 80% ${hh * 0.7}px at 50% ${top + hh / 2}px,rgba(0,0,0,.55),rgba(0,0,0,0))"></div><div class="box" style="top:${top}px;height:${hh}px"><div class="g" style="font-size:${fz}px;font-weight:800;line-height:1.12">${z.join('<br>')}</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close(); }
  { const q = fmt === 'quer'; const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:rgba(6,5,10,.55)"></div><div class="box" style="top:${q ? 150 : 480}px;height:${q ? 780 : 860}px"><div class="g" style="font-size:${q ? 96 : 104}px;font-weight:800;line-height:1.14">Ein MMORPG.<br>Kostenlos.<br>Am PC und am Handy.</div><div class="w" style="font-size:${q ? 64 : 70}px;margin-top:40px;color:#ffe9b0">riftmere.de</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: OUT + 'ctaf-' + fmt + '.png', omitBackground: true }); await p.close(); }
  { const q = fmt === 'quer'; const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:rgba(6,5,10,.5)"></div><div class="box" style="top:${q ? 200 : 520}px;height:${q ? 680 : 760}px"><div class="g" style="font-size:${q ? 120 : 128}px;font-weight:800">riftmere.de</div><div class="w" style="font-size:${q ? 56 : 62}px;margin-top:26px;color:#ffe9b0">kostenlos spielen</div><div class="w" style="font-size:${q ? 36 : 40}px;margin-top:48px;opacity:.92">Gründer-Begleiter nur bis 31.12.</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: OUT + 'ctaw-' + fmt + '.png', omitBackground: true }); await p.close(); }
  for (const [n, z] of Object.entries(TB)) { const q = fmt === 'quer', frage = n.endsWith('frage'), top = q ? 330 : (frage ? 560 : 640), hh = q ? 420 : 560, fz = q ? 104 : (z.length > 2 ? 100 : 108);
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:radial-gradient(ellipse 85% ${hh * 0.7}px at 50% ${top + hh / 2}px,rgba(0,0,0,.6),rgba(0,0,0,0))"></div><div class="box" style="top:${top}px;height:${hh}px"><div class="g" style="font-size:${fz}px;font-weight:800;line-height:1.14">${z.join('<br>')}</div>${frage ? `<div class="w" style="font-size:${q ? 40 : 46}px;margin-top:44px;opacity:.9">riftmere.de</div>` : ''}</div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close(); }
  { const q = fmt === 'quer'; const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="box" style="top:${q ? 40 : 230}px;height:200px"><div class="g" style="font-size:72px;font-weight:800">VORHER</div><div class="w" style="font-size:48px;margin-top:6px">34.000 Dreiecke</div></div><div class="box" style="top:${q ? 560 : 1030}px;height:200px"><div class="g" style="font-size:72px;font-weight:800">NACHHER</div><div class="w" style="font-size:48px;margin-top:6px">1.700 Dreiecke</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); await p.screenshot({ path: OUT + 'tb1lab-' + fmt + '.png', omitBackground: true }); await p.close(); }
  for (const [n, lv, was, fisch] of LG) { const q = fmt === 'quer'; const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:rgba(6,5,10,.58)"></div><div class="box" style="top:${q ? 90 : 430}px;height:${q ? 900 : 1000}px"><div style="display:flex;align-items:center;gap:20px;margin-bottom:40px"><img src="${FISCH(fisch, 'roh')}" style="width:${q ? 260 : 340}px;filter:drop-shadow(0 6px 14px #000)"><div class="g" style="font-size:80px">→</div><img src="${FISCH(fisch, 'gebraten')}" style="width:${q ? 260 : 340}px;filter:drop-shadow(0 6px 14px #000)"></div><div class="g" style="font-size:${q ? 96 : 104}px;font-weight:800">Level ${lv}</div><div class="w" style="font-size:${q ? 54 : 60}px;margin-top:24px">${was}</div><div class="w" style="font-size:${q ? 36 : 40}px;margin-top:22px;color:#f4d48e">Feuer im Rabenmoor</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close(); }
  { const q = fmt === 'quer'; const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:rgba(6,5,10,.58)"></div><div class="box" style="top:${q ? 150 : 600}px;height:${q ? 780 : 760}px"><div class="g" style="font-size:${q ? 92 : 100}px;font-weight:800">Tipp</div><div class="w" style="font-size:${q ? 56 : 62}px;margin-top:30px;line-height:1.3">Glüht der Garpunkt,<br>schnell antippen:<br>das Stück gelingt sicher.</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: OUT + 'lgtip-' + fmt + '.png', omitBackground: true }); await p.close(); }
  for (const [n, z] of Object.entries(KINO)) { const q = fmt === 'quer', top = q ? 760 : 1020, hh = 200;
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:radial-gradient(ellipse 80% ${hh}px at 50% ${top + hh / 2}px,rgba(0,0,0,.5),rgba(0,0,0,0))"></div><div class="box" style="top:${top}px;height:${hh}px"><div class="g" style="font-size:${q ? 74 : 70}px;font-weight:500;letter-spacing:.12em">${z.join('<br>')}</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close(); }
  for (const [n, gz] of [['cta', 'Jetzt kostenlos spielen'], ['cta2', 'Jetzt anmelden']]) { const q = fmt === 'quer';
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:rgba(6,5,10,.68)"></div><div class="box" style="top:${q ? 100 : 420}px;height:${q ? 880 : 900}px"><img src="${LOGO}" style="width:${q ? 640 : 760}px;filter:drop-shadow(0 8px 30px rgba(0,0,0,.7))"><div class="g" style="font-size:${q ? 92 : 96}px;margin-top:40px;font-weight:800">${gz}</div><div class="w" style="font-size:${q ? 60 : 68}px;margin-top:28px;color:#ffe9b0">riftmere.de</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close(); }
  const q = fmt === 'quer', top = q ? 740 : 1000, hh = q ? 260 : 360;
  for (const [n, [z, fq, fh, sub]] of Object.entries(K)) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); const fs_ = q ? fq : fh;
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:radial-gradient(ellipse 70% ${hh}px at 50% ${top + hh / 2}px,rgba(0,0,0,.5),rgba(0,0,0,0))"></div><div class="box" style="top:${top}px;height:${hh}px"><div class="g" style="font-size:${fs_}px">${z.join('<br>')}</div>${sub ? `<div class="w" style="font-size:${Math.round(fs_ * .45)}px;margin-top:14px">${sub}</div>` : ''}</div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close();
  }
  // Endtafel: dunkle Abblendung, Logo, Titel, Termin, Kostenlos
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const lw = q ? 760 : 820;
  await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:rgba(6,5,10,.62)"></div><div class="box" style="top:${q ? 90 : 330}px;height:${q ? 900 : 1100}px"><img src="${LOGO}" style="width:${lw}px;filter:drop-shadow(0 8px 30px rgba(0,0,0,.7))"><div class="g" style="font-size:${q ? 84 : 84}px;margin-top:${q ? 26 : 40}px">Die Wacht ruft</div><div class="w" style="font-size:${q ? 46 : 48}px;margin-top:26px">Ab Mo, 14. Dezember, 19 Uhr</div><div class="w" style="font-size:${q ? 38 : 40}px;margin-top:20px;color:#f4d48e">Kostenlos · riftmere.de</div></div></body></html>`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: OUT + 'ende-' + fmt + '.png', omitBackground: true }); await p.close();
}
await b.close(); })();
