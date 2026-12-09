export default async (p, R) => {
  await p.addStyleTag({ content: R.HUD_WEG });
  await R.laufe(p, 1);
  console.log(await p.evaluate(() => { const K = window.EZK, W = window.EZW.welt3d, z = K.zone || {}; const ich = K.z.w.find((e) => e[0] === K.z.ich.id);
    return JSON.stringify({ zone: Object.fromEntries(Object.entries(z).filter(([k, v]) => typeof v !== "object")), ich, ort: W.ort, geg: K.z.w.filter((e) => e[1] !== 0 || true).map((e) => [e[0], e[1], e[2], e[3], Math.round(e[4]), Math.round(e[5])]).filter((e) => e[2] !== "zielscheibe").slice(0, 25) }); }));
  await p.evaluate(() => { const M = window.EZW.welt3d.motor; M.abstand = 15; M.neigen = 0.8; });
  await R.laufe(p, 0.4); await p.screenshot({ path: "roh/p2.jpg", quality: 80 });
};
