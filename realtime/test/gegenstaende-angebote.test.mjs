// Aus realtime/: node test/gegenstaende-angebote.test.mjs
// Neue IDs und Verkaufsstellen im Speicher laden. Die echten Spieldaten bleiben unverändert.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const klinge = {
  archetyp: "klinge", name: "Mondstahl", text: "Testklinge", aussehen: "echoschneide",
  seltenheit: "selten", waffe: { staerke: 22 }, passiv: { id: "nachhall", chance: 0.12 },
};
const angebot = { g: "mondstahl", preis: 600 };
const daten = {
  gegenstaende_neu: {
    mondstahl: klinge,
    mondschild: { archetyp: "schild", name: "Mondschild", text: "Testschild", abwehr: { magie: 4 } },
    gebunden: { ...klinge, untauschbar: true },
  },
  gegenstaende_angebote: { waffen: [angebot], rotlehm_waffen: [{ ...angebot, preis: 1000 }] },
};
const { outputFiles } = await build({
  stdin: { contents: ["gegenstaende", "gegenstaende_register", "gegenstaende_angebote", "laeden", "kampfwerte"]
    .map(name => `export * from "./${name}";`).join("\n"),
    resolveDir: fileURLToPath(new URL("../shared/", import.meta.url)), loader: "ts" },
  plugins: [{ name: "testdaten", setup(b) {
    b.onLoad({ filter: /gegenstaende_(neu|angebote)\.json$/ }, ({ path }) =>
      ({ contents: JSON.stringify(daten[path.match(/(gegenstaende_\w+)\.json$/)[1]]), loader: "json" }));
  } }],
  bundle: true, write: false, platform: "node", format: "cjs",
});
const m = { exports: {} };
new Function("module", "exports", "require", outputFiles[0].text)(m, m.exports, createRequire(import.meta.url));
const { GEGENSTAENDE: G, NEUE_GEGENSTAENDE: neu, neueGegenstaende, PASSIVE, SELTENHEITEN,
  kampfwerte, NULL_XP, LAEDEN, LADEN_LISTE, billigsterPreis, ankaufPreis, angeboteErgaenzen } = m.exports;
assert.equal(G.mondstahl.waffe.staerke, 22);
assert.equal(G.mondstahl.waffe.ticks, 4);
assert.deepEqual(G.mondstahl.ebenen, G.echoschneide.ebenen);
assert.equal(G.mondstahl.bild, G.echoschneide.bild);
assert.deepEqual(G.mondschild.abwehr, { nah: 6, fern: 6, magie: 4 });
const voll = kampfwerte(NULL_XP, { waffe: "mondstahl", nebenhand: "mondschild" }, 1, {}, { geladen: true });
assert.deepEqual(voll.passiv, klinge.passiv);
assert.equal(voll.waffe.bewegung, "hieb1h");
assert.deepEqual(LAEDEN.waffen.waren.find(w => w.g === "mondstahl"), angebot);
assert.equal(LADEN_LISTE.flatMap(l => l.waren).filter(w => w.g === "mondstahl").length, 2);
assert.ok(!LADEN_LISTE.some(l => l.waren.some(w => w.g === "mondschild")));
assert.equal(billigsterPreis("mondstahl"), 600);
assert.equal(ankaufPreis(LAEDEN.rotlehm_waffen, "mondstahl"), 600);
assert.equal(ankaufPreis(LAEDEN.waffen, "mondstahl", { gebunden: true }), null);
const falsch = d => neueGegenstaende({ test: { ...klinge, ...d } }, G, PASSIVE, SELTENHEITEN, { klinge: { vorlage: "ritterschwert" } });
for (const d of [{ vorlage: "ritterschwert" }, { archetyp: "fehlt" }, { aussehen: "jagdbogen" }, { zweihand: 1 }])
  assert.throws(() => falsch(d), /gegenstaende_neu.json/);
assert.throws(() => neueGegenstaende({}, G, PASSIVE, SELTENHEITEN, { fehlt: { vorlage: "garn" } }), /gegenstaende_archetypen.json/);
const gut = { g: "mondschild", preis: 42 };
for (const falsch of [{ fehlt: [gut] }, { ruestung: [gut, gut] }, { waffen: [angebot] },
  { ruestung: [{ ...gut, g: "gebunden" }] }, { ruestung: [{ ...gut, g: "ritterschwert" }] },
  { ruestung: [{ ...gut, preis: 1.5 }] }, { ruestung: [gut], waffen: [{ ...gut, preis: 0 }] }])
  assert.throws(() => angeboteErgaenzen(falsch, LAEDEN, neu), /gegenstaende_angebote.json/);
assert.ok(!LAEDEN.ruestung.waren.some(w => w.g === "mondschild"));
console.log("Archetypen, Ausrüstung, Verkauf, Preisdeckel und ungültige Einträge geprüft.");
