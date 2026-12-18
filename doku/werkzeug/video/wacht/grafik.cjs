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
const HK = { hookboss: ['Schaffst du', 'diesen Boss?'], hookmagie: ['Magie bricht', 'jeden Boss.'], hookwelt: ['Eine Welt.', 'Ein Browser.'], hookruhe: ['Zeit zum', 'Abschalten.'], hookfuchs: ['Nur bis 31.12.:', 'Dein Fuchs!'], hookriss: ['Ein Riss', 'in der Welt.'], hookaufbruch: ['Jeder Held', 'beginnt irgendwo.'], hookhinter: ['Sie greifen', 'an!'], hookflug: ['Entdecke', 'Riftmere.'] };
const KINO = { kino1: ['Etwas ist erwacht.'], kino2: ['Dein Weg beginnt.'], kauf1: ['Ein Auftrag.'], kauf2: ['Und dann: hinaus.'] };
for (const [fmt, w, h] of [['quer', 1920, 1080], ['hoch', 1080, 1920]]) {
  for (const [n, z] of Object.entries(HK)) { const q = fmt === 'quer', top = q ? 90 : 300, hh = q ? 300 : 400, fz = q ? 110 : 108;
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:radial-gradient(ellipse 85% ${hh}px at 50% ${top + hh / 2}px,rgba(0,0,0,.6),rgba(0,0,0,0))"></div><div class="box" style="top:${top}px;height:${hh}px"><div class="g" style="font-size:${fz}px;font-weight:800">${z.join('<br>')}</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close(); }
  for (const [n, z] of Object.entries(KINO)) { const q = fmt === 'quer', top = q ? 760 : 1020, hh = 200;
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:radial-gradient(ellipse 80% ${hh}px at 50% ${top + hh / 2}px,rgba(0,0,0,.5),rgba(0,0,0,0))"></div><div class="box" style="top:${top}px;height:${hh}px"><div class="g" style="font-size:${q ? 74 : 70}px;font-weight:500;letter-spacing:.12em">${z.join('<br>')}</div></div></body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: OUT + n + '-' + fmt + '.png', omitBackground: true }); await p.close(); }
  for (const [n, gz] of [['cta', 'Jetzt kostenlos spielen'], ['cta2', 'Jetzt anmelden']]) { const q = fmt === 'quer';
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css(w, h)}</style></head><body><div class="s" style="background:rgba(6,5,10,.68)"></div><div class="box" style="top:${q ? 100 : 420}px;height:${q ? 880 : 900}px"><img src="${LOGO}" style="width:${q ? 640 : 760}px;filter:drop-shadow(0 8px 30px rgba(0,0,0,.7))"><div class="g" style="font-size:${q ? 92 : 96}px;margin-top:40px;font-weight:800">${gz}</div><div class="w" style="font-size:${q ? 60 : 68}px;margin-top:28px;color:#ffe9b0">riftmere.de</div><div class="w" style="font-size:${q ? 34 : 38}px;margin-top:18px;opacity:.9">Direkt im Browser · kein Download</div></div></body></html>`);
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
