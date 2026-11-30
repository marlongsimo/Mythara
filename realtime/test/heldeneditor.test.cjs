/* Mythara – der eigene Held: Spiel ohne Helden → Heldeneditor (nur Aussehen – die Waffe gibt es seit #190 auf Ankerholm) → zurück ins Spiel mit diesem Helden (Figur, Gesicht oben links).
   Danach zwei Gäste am Spielserver: jeder sieht das Aussehen des anderen. Dateien liefert Playwright aus, Supabase ist gesperrt (Gast).
   Aufruf: node test/heldeneditor.test.cjs */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const WURZEL = path.resolve(__dirname, '..', '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const BILD = process.env.BILD || '';
(async () => { let f = 0; const check = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) f++; };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' /* 3D-Spiel auch ohne Grafikkarte */, '--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt'] });
  const kontext = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
    await c.route('http://localhost:8765/**', (r) => { let u = new URL(r.request().url()).pathname; if (u.endsWith('/')) u += 'index.html'; const fl = path.join(WURZEL, decodeURIComponent(u)); if (!fs.existsSync(fl)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(fl), headers: { 'content-type': TYP[path.extname(fl)] || 'application/octet-stream' } }); });
    await c.route('https://**', (r) => r.abort()); await c.addInitScript(() => { sessionStorage.setItem('ez__gefragt', '1'); sessionStorage.setItem('ez__hilfe', '1'); sessionStorage.setItem('ez__lager', '1'); /* wie nach „Ins Spiel“ auf der Willkommensseite */ localStorage.setItem('ez_welt3d', '1'); /* 3D-Spiel wie im Browser (unter Automatisierung sonst 2D) */ }); return c; };
  const fehler = []; const c1 = await kontext(), p = await c1.newPage(); p.on('pageerror', (e) => fehler.push(String(e)));
  /* 1. ohne Helden ins Spiel → Heldeneditor */
  await p.goto('http://localhost:8765/echtzeit/'); await p.waitForURL(/held\.html/, { timeout: 20000 }).catch(() => {});
  check(/held\.html/.test(p.url()), 'Ohne eigenen Helden führt das Spiel in den Heldeneditor');
  await p.waitForTimeout(1500);
  await p.click('[data-g="frau"]'); await p.click('[data-wahl="frisur"][data-d="1"]'); await p.click('[data-wahl="frisur"][data-d="1"]'); await p.click('#haar [data-k="orange"]'); await p.click('#haut [data-k="oliv"]');
  const h = await p.evaluate(() => window.EZH.held); check(h.aussehen.g === 'frau' && h.aussehen.frisur === 'bob' /* #204: an der Stelle von Pixie steht jetzt Bob */ && h.aussehen.haar === 'orange' && h.aussehen.haut === 'oliv', `Auswahl: ${JSON.stringify(h.aussehen)}`);
  const pixel = await p.evaluate(() => { const c = document.getElementById('nahbild'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; });
  check(pixel > 20000, `Nahansicht zeigt das Gesicht (${pixel} Bildpunkte)`);
  await p.click('#rechts'); check(await p.evaluate(() => window.EZH.richtung) === 3, 'Drehen in der Nahansicht');
  /* #190 Ankerholm: keine Waffenwahl – ein Schritt, „Abenteuer beginnen“ speichert direkt */
  { const e = await p.evaluate(() => ({ knopf: document.getElementById('weiter').textContent, schritte: getComputedStyle(document.querySelector('.schritte')).display, s2: document.getElementById('schritt2').hidden }));
    check(e.knopf === 'Abenteuer beginnen' && e.schritte === 'none' && e.s2, `Nur Aussehen: Knopf „${e.knopf}“, keine Schrittanzeige, keine Waffenwahl`); }
  await p.click('#weiter');
  await p.waitForFunction(() => window.EZW && window.EZW.welt3d && window.EZW.welt3d.figur && window.EZW.welt3d.figur.geladen, null, { timeout: 60000 }).catch(() => {});
  check(!/held\.html/.test(p.url()) && await p.evaluate(() => Boolean(window.EZW && window.EZW.szene)), 'Abenteuer beginnen: zurück im Spiel');
  await p.waitForTimeout(3000);
  /* 3D-Spiel: der eigene Held ist ein 3D-Modell (Held3D) mit seinem Aussehen */
  const ich = await p.evaluate(() => { const f = window.EZW.welt3d.figur; return { g: f.held && f.held.aussehen.g, frisur: f.held && f.held.aussehen.frisur, modell: Boolean(f.wurzel), held: localStorage.getItem('ez_held'), bild: document.getElementById('ez-profil-bild').src.slice(0, 22), weg: document.getElementById('ez-profil-held').textContent }; });
  check(ich.g === 'frau' && ich.frisur === 'bob' && ich.modell, `Die Figur ist der eigene Held als 3D-Modell (${ich.g}, ${ich.frisur}, Modell ${ich.modell})`);
  check(ich.held === 'schildwaechter', `Ohne Waffenwahl: Grundwerte wie bisher (${ich.held})`);
  console.log('  Profil:', JSON.stringify(ich));
  check(ich.bild.startsWith('data:image/png'), `Oben links: das Gesicht des Helden (${ich.weg})`);
  if (BILD) await p.screenshot({ path: BILD + 'held-spiel.png' });
  /* 2. zwei Gäste am Spielserver sehen einander mit ihrem Aussehen */
  const port = 8811, srv = spawn('node', [path.join(__dirname, '..', 'server', 'dist', 'server.js')], { env: { ...process.env, PORT: String(port), SUPABASE_URL: 'http://localhost:1', SUPABASE_SERVICE_KEY: 'sb_secret_test', ERLAUBTE_HERKUNFT: 'http://localhost:8765' }, stdio: process.env.SLOG ? 'inherit' : 'ignore' });
  await new Promise((r) => setTimeout(r, 1500));
  try {
    const ben = { aussehen: { g: 'mann', frisur: 'zopf_eng', bart: 'wikinger', haar: 'schwarz', haut: 'braun' }, waffe: 'bogen' }; /* gespeichert noch mit Frisur und Bart von v3 */
    const c2 = await kontext(); await c2.addInitScript((h) => { localStorage.setItem('ez_mein_held', JSON.stringify(h)); }, ben); const q = await c2.newPage(); q.on('pageerror', (e) => fehler.push(String(e)));
    const S = `?welt3d=1&schatten=0&server=ws://localhost:${port}`; /* beide ohne gemerkte Stelle: Start in der Waldmark, nah beieinander */ await p.evaluate(() => localStorage.removeItem('ez_welt_pos')); await c2.addInitScript(() => localStorage.removeItem('ez_welt_pos')); await p.goto('http://localhost:8765/echtzeit/' + S); await q.goto('http://localhost:8765/echtzeit/' + S);
    /* 3D: Mitspieler (welt3d/mitspieler.ts) tragen ihr Aussehen als Schlüssel „g.frisur.bart.haar.haut.waffe“ und stehen als 3D-Modell */
    /* Zeitlimit großzügig: zwei Seiten rendern 3D gleichzeitig ohne Grafikkarte (SwiftShader). Das Grundmodell des anderen ist nach ~20 s geladen, sein Auspacken dauert dann
       bis zu 35 s (gemessen: Anfrage 15 s, Datei da 22 s, aufgebaut 57 s) – im Spiel mit Grafikkarte Sekunden. Abfrage im Takt statt je Bild (requestAnimationFrame kommt dabei selten) */
    const sieht = (seite, vorn) => seite.waitForFunction((v) => { const m = window.EZW && window.EZW.szene && window.EZW.szene.mit; return m && [...m.figuren.values()].some((x) => typeof x.a === 'string' && x.a.startsWith(v) && x.f && x.f.geladen); }, vorn, { timeout: 150000, polling: 500 }).then(() => true).catch(() => false);
    await p.waitForTimeout(6000); console.log('  Mitspieler bei Anna:', JSON.stringify(await p.evaluate(() => { const m = window.EZW.szene.mit; return { mit: Boolean(m), n: m ? m.figuren.size : -1, ort: window.EZW.welt3d && window.EZW.welt3d.ort, fig: m ? [...m.figuren.values()].map((x) => [x.a, x.f && x.f.geladen, x.held]) : [], spieler: window.EZW.spieler && window.EZW.spieler(), ich: window.EZW.ich && window.EZW.ich() }; })));
    check(await sieht(p, 'mann.langzopf.lang.schwarz.braun'), 'Anna (Frau) sieht Ben als Mann mit seinem Aussehen (#204: alter Zopf und Bart beim Laden übersetzt)');
    check(await sieht(q, 'frau.bob.ohne.orange.oliv'), 'Ben sieht Anna als Frau mit ihrem Aussehen');
    if (BILD) { await p.waitForTimeout(1500); await p.screenshot({ path: BILD + 'held-mitspieler.png' }); }
  } finally { srv.kill(); }
  check(!fehler.length, 'Keine Fehler im Browser ' + fehler.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? f + ' Fehler' : 'Heldeneditor: alles in Ordnung'); process.exit(f ? 1 : 0); })();
