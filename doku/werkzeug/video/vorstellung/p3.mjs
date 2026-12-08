export default async (p, R) => {
  await p.addStyleTag({ content: R.HUD_WEG });
  await p.evaluate(() => { const M = window.EZW.welt3d.motor; M.abstand = 9; M.neigen = 0.6; M.gieren = 1.2; });
  await R.laufe(p, 1.5); await p.screenshot({ path: "roh/p3-" + process.env.TAG + ".jpg", quality: 85, clip: { x: 560, y: 560, width: 800, height: 800 } });
};
