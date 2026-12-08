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
for (const [fmt, w, h] of [['quer', 1920, 1080], ['hoch', 1080, 1920]]) {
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
