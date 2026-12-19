// Aus realtime/ mit node test/spielschalter.test.mjs
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ordner = mkdtempSync(join(tmpdir(), "riftmere-schalter-"));
const datei = join(ordner, "spielschalter.json");
process.env.SPIELSCHALTER_DATEI = datei;
process.env.HANDELSKONTOR = "an";
process.env.ANKERHOLM = "0";
try {
  const outfile = join(ordner, "probe.mjs");
  await build({ stdin: { contents: `
    export * from "../server/src/spielschalter.ts";
    export * from "../server/src/handel.ts";
    export * from "../server/src/markt.ts";
    export { KONTORE } from "../shared/kontor.ts";
  `, resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile });
  const api = await import(pathToFileURL(outfile));
  const { spielschalter: lesen, spielschalterPruefen: pruefen } = api;
  for (const roh of [null, [], 1, { marktauftraege: "false" }, { unbekannt: false }, { handelsanfragen: 0 }])
    assert.throws(() => pruefen(roh));
  const offen = { handelsanfragen: true, marktauftraege: true, ladenkaeufe: true, ladenverkaeufe: true, bankeinzahlungen: true, bankkisten: true };
  assert.deepEqual(lesen(datei, 0), offen);
  assert.deepEqual(pruefen({ handelsanfragen: false }), { ...offen, handelsanfragen: false });
  const pause = { ...offen, handelsanfragen: false, marktauftraege: false };
  writeFileSync(datei, JSON.stringify(pause));
  assert.deepEqual(lesen(datei, 4999), offen);
  assert.deepEqual(lesen(datei, 5000), pause);
  writeFileSync(datei, "{");
  assert.deepEqual(lesen(datei, 10000), pause);
  rmSync(datei);
  assert.deepEqual(lesen(datei, 15000), pause);

  const a = { nutzer: "a", name: "A", gast: false, ort: "bank", wx: 6457.6, wy: 6427.1 };
  const b = { ...a, nutzer: "b", name: "B" };
  const aus = [];
  api.handelEinrichten({ senden: (s, m) => aus.push(m), finde: () => b, istDa: () => true, imKampf: () => false });
  const sb = async () => assert.fail("Kein Datenbankzugriff erwartet");
  for (const tat of ["anfrage", "annehmen_anfrage"]) {
    api.handelNachricht(sb, a, { tat, an: "B", von: "B" });
    assert.match(aus.at(-1).grund, /pausiert/);
  }
  api.KONTORE.push({ id: "probe", name: "Probe", x: a.wx, y: a.wy });
  const markt = tat => api.marktNachricht(sb, a, { tat });
  assert.match(await markt("einstellen"), /pausiert/);
  assert.match(await markt("zurueck"), /Auftrag gibt es nicht/);
  writeFileSync(datei, "{}");
  assert.deepEqual(lesen(datei, Date.now() + 6000), offen);
  api.handelNachricht(sb, a, { tat: "anfrage", an: "B" });
  assert.ok(aus.some(m => m.tat === "anfrage"));
  assert.doesNotMatch(await markt("einstellen"), /pausiert/);
  const von = "2030-01-01T00:00:00Z", bis = "2030-01-01T00:00:03Z";
  const event = { von, bis, text: "Marktpause", pause: ["bankkisten", "ladenkaeufe", "bankeinzahlungen"] };
  for (const falsch of [{ marktwertMax: 0 }, { marktwertMax: 1.5 }, { events: [event, event] },
    { events: [{ ...event, von: "2029-02-31T00:00:00Z" }] }, { events: [{ ...event, bis: von }] },
    { events: [{ ...event, pause: ["constructor"] }] }, { events: [{ ...event, text: "" }] }])
    assert.throws(() => pruefen(falsch));
  writeFileSync(datei, JSON.stringify({ marktwertMax: 50, ladenverkaeufe: false, events: [event] }));
  const start = Date.parse(von);
  const normal = { ...offen, marktwertMax: 50, ladenverkaeufe: false };
  assert.deepEqual(lesen(datei, start - 1), normal);
  assert.deepEqual(lesen(datei, start), { ...normal, bankkisten: false, bankeinzahlungen: false, ladenkaeufe: false, eventText: event.text });
  assert.deepEqual(lesen(datei, Date.parse(bis)), normal);
  for (const art of ["kauf", "verkauf"]) {
    const auftrag = menge => api.marktNachricht(sb, a, { tat: "einstellen", art, g: "erz_eisen", menge, preis: 5 });
    assert.match(await auftrag(11), /höchstens 50/);
    assert.doesNotMatch(await auftrag(10), /höchstens 50/);
  }
  console.log("Spielschalter, Dateiwechsellogik und Handelswege geprüft.");
} finally {
  rmSync(ordner, { recursive: true, force: true });
}
