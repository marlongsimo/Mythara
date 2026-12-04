export default async (p, R) => {
  await p.addStyleTag({ content: R.HUD_WEG });
  await R.laufe(p, 1);
  console.log(await p.evaluate(() => { const K = window.EZK; return JSON.stringify({ zk: Object.keys(K.z), ich: K.z.ich, w: K.z.w.slice(0, 3), n: K.z.w.length, fig: K.figuren && [...(K.figuren.keys ? K.figuren.keys() : Object.keys(K.figuren))].slice(0, 5) }).slice(0, 2500); }));
  await p.evaluate(() => { const M = window.EZW.welt3d.motor; M.abstand = 10; M.neigen = 0.5; M.gieren = 2.2; });
  await R.laufe(p, 1);
  await p.screenshot({ path: "roh/p1.png", scale: "css" });
};
