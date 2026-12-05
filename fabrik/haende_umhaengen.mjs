// Mythara Fabrik – Finger am Unterarm prüfen bzw. an den Handknochen umhängen (Meshy-Modelle mit nur einem Handknochen: die Fingerpunkte hängen am Unterarm
// und werden bei jeder Handbewegung zu „Fäden“ gezogen, Leitstelle 4.12.). Braucht @gltf-transform/core@4, @gltf-transform/extensions@4 und meshoptimizer (z. B. in einem Arbeitsordner per npm i).
// Regel: Punkte jenseits des Handgelenks in Verlängerung des Unterarms (4–75 % der Unterarmlänge vor der Hand, höchstens 30 % seitlich) gehören ganz zur Hand.
//   node haende.mjs umhaengen <ein.glb> <aus.glb>  → diese Punkte ganz an den Handknochen hängen (Meshopt bleibt)
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const [modus, ...dateien] = process.argv.slice(2);
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const name = (n) => (n.getName() || "").replace(/[._]/g, "").toLowerCase();
const inv = (m) => { /* 4×4 spaltenweise invertieren, nur die Verschiebung des Ergebnisses wird gebraucht: -R^T t für starre Matrizen reicht nicht bei Skalierung → volle Inverse */
  const a = m, b = new Array(16);
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = a;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const det = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  b[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; b[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det; b[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; return [b[12], b[13], b[14]]; };
async function bearbeiten(datei, aendern) {
  const doc = await io.read(datei), out = [];
  for (const skin of doc.getRoot().listSkins()) { const J = skin.listJoints(), ibm = skin.getInverseBindMatrices(); if (!ibm) continue;
    const bindPos = (i) => inv(Array.from(ibm.getElement(i, new Array(16))));
    const knoten = doc.getRoot().listNodes().filter((n) => n.getSkin() === skin && n.getMesh());
    for (const seite of ["l", "r"]) { const h = J.findIndex((n) => name(n) === "hand" + seite), u = J.findIndex((n) => name(n) === "unterarm" + seite || name(n) === "lowerarm" + seite || name(n) === "forearm" + seite);
      if (h < 0 || u < 0) continue; const H = bindPos(h), U = bindPos(u), r = [H[0] - U[0], H[1] - U[1], H[2] - U[2]], L = Math.hypot(...r); r.forEach((_, k) => (r[k] /= L));
      let falsch = 0, alle = 0;
      for (const n of knoten) for (const p of n.getMesh().listPrimitives()) { const pos = p.getAttribute("POSITION"), jo = p.getAttribute("JOINTS_0"), we = p.getAttribute("WEIGHTS_0"); if (!pos || !jo || !we) continue;
        const v = [0, 0, 0], j = [0, 0, 0, 0], w = [0, 0, 0, 0];
        for (let k = 0; k < pos.getCount(); k++) { pos.getElement(k, v); const d = [v[0] - H[0], v[1] - H[1], v[2] - H[2]], vor = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
          const quer = Math.hypot(d[0] - vor * r[0], d[1] - vor * r[1], d[2] - vor * r[2]); if (!(vor > 0.04 * L && vor < 0.75 * L && quer < 0.3 * L)) continue;
          alle++; jo.getElement(k, j); we.getElement(k, w); const anHand = j.reduce((s, x, i) => s + (x === h ? w[i] : 0), 0); if (anHand < 0.6) falsch++;
          if (aendern) { jo.setElement(k, [h, 0, 0, 0]); we.setElement(k, [1, 0, 0, 0]); } } }
      out.push(`${seite.toUpperCase()}: ${falsch}/${alle} nicht an der Hand`); } }
  return { doc, out };
}
if (modus === "pruefen") { for (const f of dateien) { try { const { out } = await bearbeiten(f, false); console.log(f.split("/").pop(), out.join("  ") || "(kein Hand-/Unterarmknochen)"); } catch (e) { console.log(f.split("/").pop(), "Fehler:", e.message.slice(0, 80)); } } }
else if (modus === "umhaengen") { const [ein, aus] = dateien; const { doc, out } = await bearbeiten(ein, true); await io.write(aus, doc); console.log(ein.split("/").pop(), "vorher:", out.join("  ")); }
