/* Läuft IM Browser auf der echten Live-3D-Welt (window.W3D): schreibt die Meshes der Waldmark-Chunks (Gelände, Wasser, Gebäude, Bäume, Kleinteile)
   in ein einfaches Format (Geometrie als Float32/Uint32, Materialien, Texturen als PNG, Instanzen). Godot baut daraus 1:1 dieselbe Szene. */
window.__dump = function (chunks) {
  const W = window.W3D, out = { meshes: [], materials: [], textures: [], geos: [] }, bufs = [];
  let off = 0; const geoId = new Map(), matId = new Map(), texId = new Map();
  const push = (arr) => { const o = off; bufs.push(arr); off += arr.byteLength; return [o, arr.length]; };
  const tex = (t) => { if (!t || !t.image) return -1; if (texId.has(t.uuid)) return texId.get(t.uuid);
    const im = t.image, c = document.createElement("canvas"); c.width = im.width || im.naturalWidth; c.height = im.height || im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
    const i = out.textures.length; out.textures.push({ png: c.toDataURL("image/png").split(",")[1], wrap: [t.wrapS, t.wrapT], srgb: t.colorSpace === "srgb", rep: [t.repeat.x, t.repeat.y] }); texId.set(t.uuid, i); return i; };
  const mat = (m) => { if (matId.has(m.uuid)) return matId.get(m.uuid);
    const col = m.color || { r: 1, g: 1, b: 1, getHex: () => 0, clone() { return this; }, convertLinearToSRGB() { return this; }, getHexString: () => 'ffffff' };
    const water = /** wasserMaterial */ typeof m.onBeforeCompile === "function" && m.transparent && m.map && m.vertexColors && m.opacity > 0.8 && m.type === "MeshLambertMaterial" && !!m.color;
    const o = { type: m.type, color: [col.r, col.g, col.b], vc: !!m.vertexColors, tr: !!m.transparent, op: m.opacity, side: m.side, map: tex(m.map), at: m.alphaTest || 0,
      em: m.emissive ? [m.emissive.r, m.emissive.g, m.emissive.b] : null, emi: m.emissiveIntensity, water: water ? (m.color.getHex() === 0x26342c ? "moor" : "wasser") : "", name: m.name || "", mtype: m.type, rough: m.roughness, metal: m.metalness };
    if (water) { const h = m.color.clone().convertLinearToSRGB().getHexString(); o.hex = h; }
    if (m.isShaderMaterial) o.shader = { vs: m.vertexShader, fs: m.fragmentShader, u: Object.fromEntries(Object.entries(m.uniforms || {}).map(([k, v]) => [k, (v.value && v.value.isTexture) ? "tex" : (v.value && v.value.toArray ? v.value.toArray() : v.value)])), tr: m.transparent, dw: m.depthWrite };
    const i = out.materials.length; out.materials.push(o); matId.set(m.uuid, i); return i; };
  /* three: Vorderseite gegen den Uhrzeigersinn, Godot: im Uhrzeigersinn -> je Dreieck zwei Indizes tauschen; immer mit Indexliste */
  const wind = (g) => { const n = g.index ? g.index.count : g.getAttribute("position").count, r = new Int32Array(n); for (let i = 0; i < n; i += 3) { const a = g.index ? g.index.getX(i) : i, b = g.index ? g.index.getX(i + 1) : i + 1, c = g.index ? g.index.getX(i + 2) : i + 2; r[i] = a; r[i + 1] = c; r[i + 2] = b; } return r; };
  const geo = (g) => { if (geoId.has(g.uuid)) return geoId.get(g.uuid);
    const A = (n, k) => { const a = g.getAttribute(n); if (!a) return null; const r = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) r[i * k + j] = j < a.itemSize ? a.getComponent(i, j) : 1; return r; };
    const gg = { pos: push(A("position", 3)), nor: g.getAttribute("normal") ? push(A("normal", 3)) : null, uv: g.getAttribute("uv") ? push(A("uv", 2)) : null, col: g.getAttribute("color") ? push(A("color", 4)) : null,
      idx: push(wind(g)), groups: g.groups.map((q) => [q.start, q.count, q.materialIndex]), n: g.getAttribute("position").count };
    const i = out.geos.length; out.geos.push(gg); geoId.set(g.uuid, i); return i; };
  const ok = new Set(chunks);
  for (const [k, s] of W.st) { if (!ok.has(k)) continue;
    for (const o of s.obj) { o.updateWorldMatrix(true, true);
      o.traverse((q) => { if (!q.isMesh || !q.geometry || q.visible === false) return;
        const mats = Array.isArray(q.material) ? q.material : [q.material]; if (mats.some((m) => (m.isMeshBasicMaterial && m.transparent) || m.isShaderMaterial)) return; /* Ringe, Lichtschein, Figuren-Billboards: nicht Teil der Szene */ /* Ringe, Lichtschein: kein Teil der Szene */
        const e = { name: q.name || q.parent?.name || "", chunk: k, geo: geo(q.geometry), mats: mats.map(mat), matrix: Array.from(q.matrixWorld.elements), cast: !!q.castShadow };
        if (q.isInstancedMesh) { e.inst = push(Float32Array.from(q.instanceMatrix.array.slice(0, q.count * 16))); if (q.instanceColor) e.instCol = push(Float32Array.from(q.instanceColor.array.slice(0, q.count * 3))); e.n = q.count; }
        out.meshes.push(e); }); } }
  const all = new Uint8Array(off); let p = 0; for (const b of bufs) { all.set(new Uint8Array(b.buffer, b.byteOffset, b.byteLength), p); p += b.byteLength; }
  let bin = ""; for (let i = 0; i < all.length; i += 0x8000) bin += String.fromCharCode.apply(null, all.subarray(i, i + 0x8000));
  return { json: out, bin: btoa(bin), tag: "ok" };
};
