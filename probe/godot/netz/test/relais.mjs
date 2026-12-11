// Nur für Tests in der Cloud (dort kommt Godot nicht selbst durch den HTTPS-Proxy): lokaler Port → CONNECT über HTTPS_PROXY → TLS zu welt.riftmere.de.
// Der Host-Kopf der ersten Anfrage wird auf das Ziel umgeschrieben, sonst bleibt alles unverändert (auch die Herkunft der App).
// Start: node netz/test/relais.mjs [port=8788]   Godot: --server=ws://localhost:8788/r1
import net from "node:net"; import tls from "node:tls"; import fs from "node:fs";
const ZIEL = "welt.riftmere.de", port = Number(process.argv[2]) || 8788, p = new URL(process.env.HTTPS_PROXY || process.env.https_proxy);
const ca = process.env.NODE_EXTRA_CA_CERTS ? fs.readFileSync(process.env.NODE_EXTRA_CA_CERTS) : fs.existsSync("/root/.ccr/ca-bundle.crt") ? fs.readFileSync("/root/.ccr/ca-bundle.crt") : undefined;
net.createServer((c) => { c.pause(); let erst = Buffer.alloc(0);
  const roh = net.connect(Number(p.port) || 80, p.hostname, () => {
    const auth = p.username ? `Proxy-Authorization: Basic ${Buffer.from(decodeURIComponent(p.username) + ":" + decodeURIComponent(p.password)).toString("base64")}\r\n` : "";
    roh.write(`CONNECT ${ZIEL}:443 HTTP/1.1\r\nHost: ${ZIEL}:443\r\n${auth}\r\n`); });
  let antwort = ""; const auf = (d) => { antwort += d.toString("latin1"); if (!antwort.includes("\r\n\r\n")) return; roh.off("data", auf);
    if (!/^HTTP\/1\.[01] 200/.test(antwort)) { console.error("Proxy:", antwort.split("\r\n")[0]); c.destroy(); roh.destroy(); return; }
    const s = tls.connect({ socket: roh, servername: ZIEL, ca, ALPNProtocols: ["http/1.1"] }, () => {
      const kopf = (d) => { erst = Buffer.concat([erst, d]); const i = erst.indexOf("\r\n\r\n"); if (i < 0) return; c.off("data", kopf);
        const t = erst.subarray(0, i).toString("latin1").replace(/^Host:.*$/im, "Host: " + ZIEL); s.write(Buffer.concat([Buffer.from(t, "latin1"), erst.subarray(i)])); c.pipe(s); };
      c.on("data", kopf); c.resume(); s.pipe(c); });
    s.on("error", (e) => { console.error("TLS:", e.message); c.destroy(); }); };
  roh.on("data", auf); roh.on("error", (e) => { console.error("Proxy-Fehler:", e.message); c.destroy(); }); c.on("error", () => roh.destroy());
}).listen(port, () => console.log("Relais", port, "→", ZIEL));
