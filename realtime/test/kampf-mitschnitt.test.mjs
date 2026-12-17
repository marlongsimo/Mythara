/*
 * Riftmere – Kampf-Mitschnitt (werkzeug/kampf_mitschnitt.mjs, Kampf-Prüfung 17.12.): das Werkzeug läuft und liefert, was die App braucht.
 * Je Szene stirbt der Gegner mit „tot“ in ev, der Held wird getroffen, jeder Zustand trägt ev auch in der Änderung (zd); ein toter Gegner fehlt im selben Takt in w.
 * Aufruf (im Ordner realtime): node test/kampf-mitschnitt.test.mjs
 */
import { execFileSync } from "node:child_process"; import { tmpdir } from "node:os"; import { join } from "node:path"; import fs from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const aus = join(tmpdir(), `mitschnitt-${process.pid}.json`);
execFileSync(process.execPath, ["werkzeug/kampf_mitschnitt.mjs", aus], { stdio: "pipe" });
const D = JSON.parse(fs.readFileSync(aus, "utf8")); fs.unlinkSync(aus);
check(D.szenen.length === 5, `fünf Szenen (${D.szenen.map((s) => s.name).join(", ")})`);
for (const S of D.szenen) {
  const totT = S.takte.find((t) => t.z.ev.some((e) => e.a === "tot" && e.id === S.gegner));
  check(totT && !totT.z.w.some((w) => w[0] === S.gegner) && (totT.zd.ev || []).some((e) => e.a === "tot" && e.id === S.gegner), `${S.name}: Gegner stirbt – „tot“ in ev und zd.ev, im selben Takt nicht mehr in w`);
  check(S.zaehlung.held_getroffen > 0 && S.zaehlung.schaden_am_gegner > 0, `${S.name}: Held trifft (${S.zaehlung.schaden_am_gegner}) und wird getroffen (${S.zaehlung.held_getroffen})`); }
check(D.szenen[3].zaehlung.spezial >= 1, "Spezial (Wüstenwind) kommt als „spezial“-Ereignis");
check(D.szenen[4].takte.some((t) => t.z.ev.some((e) => e.a === "tot" && e.id === D.szenen[4].gerufener)), "Gerufener (einmal): „tot“ kommt, obwohl er aus w fällt");
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
