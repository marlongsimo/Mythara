// node scout.mjs name x y region   -> roh/scout-name-{0..3}.jpg mit verschiedenen Kameras
import * as R from "./rec.mjs";
const [name, x, y, reg] = process.argv.slice(2);
await R.starten();
const p = await R.oeffnen([+x, +y, reg]);
await p.addStyleTag({ content: R.HUD_WEG });
const cams = JSON.parse(process.env.CAMS || "[[0.6, 0.95, 26], [0.6, 0.8, 15], [2.2, 0.8, 15], [3.8, 0.75, 13]]");
await R.laufe(p, 1.5);
for (let i = 0; i < cams.length; i++) {
  await p.evaluate((c) => { const M = window.EZW.welt3d.motor; [M.gieren, M.neigen, M.abstand] = c; }, cams[i]);
  await R.laufe(p, 0.4);
  await p.screenshot({ path: `roh/scout-${name}-${i}.jpg`, quality: 80 });
}
await R.ende(); process.exit(0);
