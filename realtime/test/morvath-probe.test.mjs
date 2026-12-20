import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const { outputFiles } = await build({
  stdin: { contents: 'export { MorvathProbe } from "../server/src/morvath"; export { deltaVon, zdPacken } from "../shared/zdelta";',
    resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm",
});
const { MorvathProbe, deltaVon, zdPacken } = await import("data:text/javascript;base64," +
  Buffer.from(outputFiles[0].contents).toString("base64"));
const s = { nutzer: "admin:anna", admin: true, welt: "admin", gast: false };
const held = id => [id, 1, "schildwaechter", 0, 0, 0, 0, 100, 100, 0, 0, 0, 0];
const sicht = Object.freeze({ ich: {id: 42}, w: [held(7), held(42)], ev: Object.freeze([]), g: [] });
const probe = new MorvathProbe();
assert.equal(probe.befehl("Hallo", s, true, 0), false);
for (const falsch of [{admin:false}, {gast:true}, {welt:"beta"}, {nutzer:"anna"}]) {
  const wer = {...s,...falsch};
  assert.ok(probe.befehl("/morvath", wer, true, 0));
  assert.equal(probe.ausgabe(sicht, wer.nutzer, 1), sicht);
}
assert.ok(probe.befehl("/morvath", s, false, 0));
assert.equal(probe.ausgabe(sicht, s.nutzer, 1), sicht);
assert.ok(probe.befehl(" /Morvath ", s, true, 0));
assert.equal(probe.ausgabe(sicht, "admin:ben", 2), sicht);
const fehlen = {...sicht,w:[held(7)]};
assert.equal(probe.ausgabe(fehlen, s.nutzer, 3), fehlen);
const aus = probe.ausgabe(sicht, s.nutzer, 4);
assert.deepEqual(aus.ev, [{a:"flackern", id:42, fx:"morvath_probe", t:0}]);
assert.deepEqual(zdPacken(deltaVon(aus, null).d,new Map()).e, aus.ev);
assert.deepEqual(sicht.ev, []);
assert.equal(probe.ausgabe(sicht, s.nutzer, 5), sicht);
assert.ok(probe.befehl("/morvath", s, true, 9999));
assert.equal(probe.ausgabe(sicht, s.nutzer, 9999), sicht);
assert.ok(probe.befehl("/morvath", s, true, 10000));
assert.deepEqual(probe.ausgabe(sicht, s.nutzer, 10001).ev, aus.ev);
assert.ok(probe.befehl("/morvath", s, true, 20000));
assert.equal(probe.ausgabe(sicht, s.nutzer, 23000), sicht);
console.log("Morvath: Berechtigung, privates Ziel, Delta, Einmaligkeit und Fristen geprüft.");
