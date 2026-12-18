/* Riftmere – simulierte Spieler für Lasttests in der Kampfwelt. Nur gegen eine Testwelt mit Attrappe von Supabase!
 * Aufruf: node spieler.mjs <wss://…/vorschau> <Anzahl> [Sekunden] [Herkunft]   z. B. node spieler.mjs wss://welt.riftmere.de/vorschau 100 60 */
const [, , basis, anz = "50", sek = "60", herkunft = "https://riftmere.de"] = process.argv;
if (!basis) { console.log("Aufruf: node spieler.mjs <wss://…> <Anzahl> [Sekunden]"); process.exit(1); }
const N = Number(anz), DAUER = Number(sek) * 1000, U = [0, 0];
const zeiten = [], gaps = []; let ok = 0, fehler = 0, zu = 0, msgs = 0, bytes = 0; const codes = {};
const t0 = Date.now(), alle = [];
const spieler = (i) => new Promise((res) => {
  const lx = 6200 + (i % 20) * 40 + Math.random() * 20, ly = 7100 + Math.floor(i / 20) * 40 + Math.random() * 20; /* Schildwächter-Gegend der Kampfwelt */
  const ws = new WebSocket(`${basis}?kampf=welt&ort=welt&zd=1&held=schildwaechter&lx=${lx}&ly=${ly}`, { headers: { Origin: herkunft } });
  alle.push(ws); let erste = true, letzte = 0; const to = setTimeout(() => { if (erste) { erste = false; fehler++; } res(); }, 20000);
  ws.onopen = () => ws.send(JSON.stringify({ t: "anmeldung", token: "tok_bot_" + String(i + 1).padStart(12, "0"), geraet: "bot-" + i + "-x" }));
  ws.onmessage = (e) => { const s = String(e.data), n = Date.now(); msgs++; bytes += s.length;
    if (erste && s.includes('"hallo"')) { erste = false; ok++; zeiten.push(n - t0); clearTimeout(to); res(); }
    if (letzte && i % 5 === 0 && s.startsWith('{"t":"zd"')) gaps.push(n - letzte); if (s.startsWith('{"t":"zd"') || s.startsWith('{"t":"z"')) letzte = n; };
  ws.onclose = (e) => { zu++; codes[e.code] = (codes[e.code] || 0) + 1; if (erste) { erste = false; fehler++; clearTimeout(to); res(); } };
  ws.onerror = () => {};
});
/* Anmeldung leicht gestaffelt (20 je Sekunde), wie echte Spieler */
await Promise.all(Array.from({ length: N }, (_, i) => new Promise((r) => setTimeout(r, Math.floor(i / 20) * 1000)).then(() => spieler(i))));
const aufbau = Date.now() - t0; const m0 = msgs, b0 = bytes; gaps.length = 0;
/* Bewegung: alle 600 ms ein zufälliger Schritt, ab und zu Angriff auf Ziel (Eingaben, die der Server auch von echten Spielern bekommt) */
const lauf = setInterval(() => { for (const ws of alle) if (ws.readyState === 1) { const a = Math.random() * 6.28; try { ws.send(JSON.stringify({ t: "ziel", x: Math.cos(a) * 3, y: Math.sin(a) * 3 })); } catch {} } }, 600);
await new Promise((r) => setTimeout(r, DAUER)); clearInterval(lauf);
const dm = msgs - m0, db = bytes - b0; gaps.sort((a, b) => a - b); const q = (p) => gaps[Math.floor(gaps.length * p)] || 0;
console.log(`Spieler ${N}: angemeldet ${ok}, Fehler ${fehler}, Aufbau ${aufbau} ms, getrennt ${zu} ${JSON.stringify(codes)}`);
console.log(`Nachrichten/s je Spieler ${(dm / Math.max(ok, 1) / (DAUER / 1000)).toFixed(1)}, KB/s je Spieler ${(db / Math.max(ok, 1) / (DAUER / 1000) / 1024).toFixed(1)}, Abstand Median ${q(.5)} ms, p95 ${q(.95)} ms, p99 ${q(.99)} ms`);
alle.forEach((w) => { try { w.close(); } catch {} }); setTimeout(() => process.exit(0), 500);
