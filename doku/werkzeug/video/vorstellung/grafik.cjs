// Textkarten für „A – Die große Vorstellung“ (Stil wie video/grafik/grafik.cjs: Cinzel-Gold auf dunkel, dazu Inter)
(async () => {
const { chromium } = require('playwright'); const fs = require('fs');
const SP = '/tmp/claude-0/-home-user-Mythara/e7bfec4c-6d02-58ab-be3f-3cc2bede7605/scratchpad/';
const OUT = SP + 'vorst/grafik/';
const d64 = (f, m) => 'data:' + m + ';base64,' + fs.readFileSync(f).toString('base64');
const CIN = d64(SP + 'fonts/Cinzel[wght].ttf', 'font/ttf');
const INT6 = d64('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 'font/otf');
const INT8 = d64('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 'font/otf');
const LOGO = d64('/home/user/Mythara/medien/landing/riftmere-logo.png', 'image/png');
const css = (w, h) => `@font-face{font-family:Cinzel;src:url(${CIN});font-weight:400 900}
@font-face{font-family:Inter;src:url(${INT6});font-weight:600}@font-face{font-family:Inter;src:url(${INT8});font-weight:800}
html,body{margin:0;background:transparent;width:${w}px;height:${h}px;overflow:hidden}
.box{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.schatten{position:absolute;inset:0;pointer-events:none}
.gold{background:linear-gradient(180deg,#fff6dc 0%,#f4d48e 45%,#d9a650 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 6px rgba(0,0,0,.85)) drop-shadow(0 0 24px rgba(0,0,0,.55))}
.big{font-family:Cinzel;font-weight:700;letter-spacing:.04em;line-height:1.12}
.rule{height:3px;background:linear-gradient(90deg,transparent,#e9c77f,transparent);filter:drop-shadow(0 1px 3px rgba(0,0,0,.8))}
.sub{font-family:Inter;font-weight:600;color:#fbf1de;text-shadow:0 2px 6px rgba(0,0,0,.95),0 0 18px rgba(0,0,0,.7);letter-spacing:.01em;line-height:1.25}
.zahl{font-family:Cinzel;font-weight:800}
.lab{font-family:Inter;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#fbf1de;text-shadow:0 2px 6px rgba(0,0,0,.95),0 0 18px rgba(0,0,0,.7)}
.badge{font-family:Inter;font-weight:800;color:#2a1a06;background:linear-gradient(180deg,#ffe9b0,#e0ac4f);border-radius:999px;box-shadow:0 6px 24px rgba(0,0,0,.6)}`;
const b = await chromium.launch();
async function render(name, w, h, body) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent('<html><head><style>' + css(w, h) + '</style></head><body>' + body + '</body></html>');
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
  await p.screenshot({ path: OUT + name + '.png', omitBackground: true }); await p.close();
}
// Abdunklung hinter dem Text (weicher Verlauf), damit er auf hellem Gras lesbar bleibt
const dunkel = (cy, hh, a = .55) => `<div class="schatten" style="background:radial-gradient(ellipse 75% ${hh}px at 50% ${cy}px,rgba(0,0,0,${a}),rgba(0,0,0,0) 100%)"></div>`;
for (const [fmt, w, h] of [['quer', 1920, 1080], ['hoch', 1080, 1920]]) {
  const q = fmt === 'quer';
  // Sichere Zone hoch: oben >= 260, unten <= 1450, rechts 150 frei -> Inhalt zwischen x=70 und x=930 (Mitte 500)
  const box = (top, hgt, inner) => q
    ? `<div class="box" style="left:100px;right:100px;top:${top}px;height:${hgt}px">${inner}</div>`
    : `<div class="box" style="left:60px;right:120px;top:${top}px;height:${hgt}px">${inner}</div>`;
  const R = (wd, m) => `<div class="rule" style="width:${wd}px;margin:${m}"></div>`;
  // 1 Einstieg
  await render('frage-' + fmt, w, h, (q ? dunkel(250, 230) : dunkel(560, 330)) + (q
    ? box(110, 300, `<div class="gold big" style="font-size:112px">Du suchst ein<br>neues MMORPG?</div>`)
    : box(330, 480, `<div class="gold big" style="font-size:104px">Du suchst<br>ein neues<br>MMORPG?</div>`)));
  // 2 Willkommen + Logo
  await render('willkommen-' + fmt, w, h, (q ? dunkel(540, 380, .5) : dunkel(800, 480, .5)) + (q
    ? box(150, 780, `<div class="gold big" style="font-size:70px;letter-spacing:.14em">Willkommen in</div><img src="${LOGO}" style="width:1050px;margin-top:10px;filter:drop-shadow(0 8px 30px rgba(0,0,0,.7))">`)
    : box(420, 760, `<div class="gold big" style="font-size:72px;letter-spacing:.12em">Willkommen in</div><img src="${LOGO}" style="width:880px;margin-top:20px;filter:drop-shadow(0 8px 30px rgba(0,0,0,.7))">`)));
  // 3 Welt
  await render('welt-' + fmt, w, h, (q ? dunkel(830, 230) : dunkel(560, 360)) + (q
    ? box(690, 300, `<div class="gold big" style="font-size:76px">Eine zusammenhängende<br>3D-Fantasywelt</div>${R(640, '22px 0 18px')}<div class="sub" style="font-size:54px">über <b style="color:#f4d48e">50 Gebiete</b> zum Entdecken</div>`)
    : box(290, 560, `<div class="gold big" style="font-size:80px">Eine<br>zusammen&shy;hängende<br>3D-Fantasy&shy;welt</div>${R(620, '30px 0 26px')}<div class="sub" style="font-size:60px">über <b style="color:#f4d48e">50 Gebiete</b></div>`)));
  // 4 Zahlen
  const zahl = (z, l, fz, fl) => `<div style="display:flex;flex-direction:column;align-items:center;margin:${q ? '0 46px' : '0'}"><div class="gold zahl" style="font-size:${fz}px;line-height:1">${z}</div><div class="lab" style="font-size:${fl}px;margin-top:${q ? 6 : 4}px">${l}</div></div>`;
  await render('zahlen-' + fmt, w, h, (q ? dunkel(850, 210) : dunkel(560, 300)) + (q
    ? box(720, 260, `<div style="display:flex;align-items:flex-start">${zahl('14', 'Skills', 120, 40)}${zahl('64', 'Quests', 120, 40)}${zahl('83', 'Gegner &amp; Bosse', 120, 40)}</div>`)
    : box(330, 480, `<div style="display:flex;align-items:flex-start;gap:44px">${zahl('14', 'Skills', 176, 46)}${zahl('64', 'Quests', 176, 46)}${zahl('83', 'Gegner<br>&amp; Bosse', 176, 46)}</div>`)));
  // 5 Held
  await render('held-' + fmt, w, h, (q ? dunkel(860, 200) : dunkel(560, 330)) + (q
    ? box(740, 240, `<div class="gold big" style="font-size:72px">Trainiere. Kämpfe.</div><div class="sub" style="font-size:54px;margin-top:12px">Entwickle deinen Helden.</div>`)
    : box(330, 480, `<div class="gold big" style="font-size:96px">Trainiere.<br>Kämpfe.</div>${R(600, '26px 0 22px')}<div class="sub" style="font-size:64px">Entwickle deinen<br>Helden.</div>`)));
  // 6 Kostenlos
  await render('kostenlos-' + fmt, w, h, (q ? dunkel(830, 230) : dunkel(600, 400)) + (q
    ? box(690, 300, `<div class="gold big" style="font-size:96px">Kostenlos spielbar</div>${R(640, '18px 0 16px')}<div class="sub" style="font-size:50px">im Browser · auf PC, Mac, iPhone und Android</div>`)
    : box(290, 640, `<div class="gold big" style="font-size:104px">Kostenlos<br>spielbar</div>${R(620, '30px 0 26px')}<div class="sub" style="font-size:60px">im Browser<br>auf PC, Mac,<br>iPhone und Android</div>`)));
  // 7 Ende
  await render('ende-' + fmt, w, h, (q
    ? box(90, 900, `<img src="${LOGO}" style="width:980px;filter:drop-shadow(0 8px 30px rgba(0,0,0,.6))"><div class="badge" style="font-size:44px;padding:16px 40px;margin:26px 0 34px">Bis 31.12.: exklusives Gründer-Pet</div><div class="sub" style="font-size:52px">Jetzt starten auf</div><div class="gold big" style="font-size:92px;margin-top:4px">riftmere.de</div>`)
    : box(300, 1120, `<img src="${LOGO}" style="width:880px;filter:drop-shadow(0 8px 30px rgba(0,0,0,.6))"><div class="badge" style="font-size:46px;padding:18px 34px;margin:34px 0 50px;line-height:1.2">Bis 31.12.:<br>exklusives Gründer-Pet</div><div class="sub" style="font-size:58px">Jetzt starten auf</div><div class="gold big" style="font-size:100px;margin-top:6px">riftmere.de</div>`)));
}
await b.close(); })();
