/* Kampf im Kreuzwald (Werbevideo A): ein Held auf der Lichtung der Banditen. Echte Teile: Welt (Kreuzwald, Lichtung des Banditenlagers), Held3D,
   Banditen-Modelle mit ihren Bewegungen (stich, angriff_axt, treffer, tod), Hitsplats, Lebensbalken, XP-Anzeige (skills.ts xpDrops), Beute am Boden
   mit dem 3D-Modell und Namen wie im Spiel (spielwelt.ts bodenZeichnen). Takt: Eidschwert 3 Ticks, Banditen 4 Ticks (TICK 0,5 s).
   Ablauf: Held kommt auf die Lichtung, der erste Bandit fällt, Beute fällt, aufheben – zwei weitere stürmen heran, fallen, Beute aufheben.
   Filmfassung (film = true): dieselbe Handlung mit geführter Kamera, Abendlicht, Zeitlupe beim tödlichen Hieb, Funken und Staub. */
import * as THREE from "three";
import { seite, Figur, Buehne, AUTO } from "./kern";
import { gegner, gegnerHoehe, splat, Balken, zahl } from "./kampf";
import { Teilchen, stimmung, type KPunkt, kamerafahrt, kreis } from "./film";
import { xpDrops } from "../../realtime/client/src/skills";
import { schildAn } from "../../realtime/client/src/welt3d/mitspieler";
import { gltfLader } from "../../realtime/client/src/welt3d/gltf";
import { GEGENSTAENDE } from "../../realtime/shared/gegenstaende";
import { TICK } from "../../realtime/shared/kampfwerte";
import { GEHEN_TEMPO } from "../../realtime/shared/feld";

const L = { x: 6550, y: 6584 };                                             /* Lichtung im Kreuzwald (quest01: Banditenlager), auf freier Wiese östlich der zwei Felsbrocken */
const HS = { x: L.x - 1.3, y: L.y }, H0 = { x: L.x - 8, y: L.y + 0.6 };
interface Feind { f: Figur; typ: string; name: string; ort: { x: number; y: number }; start: { x: number; y: number }; platz: { x: number; y: number }; lp: number; max: number; treffer: number[]; phase: "warten" | "anlauf" | "kampf" | "tot" | "weg"; naechster: number; balken: Balken; beute: [string, number] }
interface Beute { g: THREE.Group; nm: HTMLElement; x: number; y: number; id: string; n: number; da: boolean }

export function kreuzwald(film: boolean) {
  const V = film ? 4 : 0;                                                    /* Film: 4 s Vorspann (Lichtung, Waffe ziehen), Held steht schon auf der Lichtung */
  let held: Figur, hb: Balken, ort = { ...H0 }, ziel = { ...H0 }, hlp = 1, feinde: Feind[] = [], beuten: Beute[] = [], tHeld = 0, angriff = false, zz = 7, sammeln: Beute[] = [], ansturm = 0, ende = 0, xp = { geschick: 0, staerke: 0, lp: 0 }, T: Teilchen, schlag = -1;
  const zufall = () => ((zz = (zz * 16807) % 2147483647) / 2147483647);
  const WT = ((GEGENSTAENDE.eidschwert_episch as { waffe?: { ticks: number } }).waffe?.ticks || 3) * TICK, BT = 4 * TICK;
  const wo = (f: Feind | null) => () => (f ? { x: f.ort.x, z: f.ort.y, h: gegnerHoehe(f.typ) } : { x: ort.x, z: ort.y, h: 2.0 });
  const lebend = () => feinde.filter((f) => f.phase === "kampf" || f.phase === "anlauf");
  function beuteLegen(b: Buehne, id: string, n: number, x: number, y: number) { const G = GEGENSTAENDE[id]; const g = new THREE.Group(); b.motor.szene.add(g);
    const nm = document.createElement("div"); nm.className = "ez-name3d boden"; nm.textContent = G.name + (n > 1 ? " ×" + n : ""); document.getElementById("buehne")!.appendChild(nm);
    if (G.modell3d) gltfLader().loadAsync("../" + G.modell3d).then((m) => { const c = m.scene.clone(true), box = new THREE.Box3().setFromObject(c), gr = Math.max(0.001, box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z); c.scale.setScalar(0.6 / gr); c.traverse((o) => { o.castShadow = true; }); g.add(c); }).catch(() => {});
    const B = { g, nm, x, y, id, n, da: true }; beuten.push(B); if (film) T.glanz(new THREE.Vector3(x, b.motor.hoehe(x, y) + 0.3, y), 0xffe9a8, 1.2); b.marke("beute_" + id); return B; }
  function feindTot(b: Buehne, f: Feind) { f.phase = "tot"; b.marke("faellt_" + f.name); const ms = f.f.sterben(); zahl(b, wo(f)(), "", "#fff");
    b.spaeter(() => { f.phase = "weg"; f.f.sichtbar(false); const B = beuteLegen(b, f.beute[0], f.beute[1], f.ort.x, f.ort.y); sammeln.push(B); }, (ms || 1200) / 1000 + 0.6); }
  const S = seite({ x: L.x, z: L.y, gieren: 1.9, neigen: 0.45, abstand: 11, dauer: film ? 26 : 27,
    fahrt: [[0, 2.0, 0.34, 10], [3, 1.75, 0.28, 7], [9, 1.4, 0.26, 6], [11.5, 1.7, 0.34, 7.5], [17, 2.3, 0.3, 6.5], [23, 1.95, 0.34, 7], [27, 1.7, 0.42, 9.5]],
    shots: film ? {} : {
      totale: { ab: 0, dauer: 6, kamera: [[0, 2.2, 0.55, 17], [6, 1.8, 0.42, 12]], inhalt: "Überblick: der Held kommt auf die Lichtung im Kreuzwald, der Bandit wartet" },
      nah: { ab: 2.8, dauer: 6, kamera: [[0, 1.55, 0.2, 5.2], [6, 1.2, 0.22, 4.6]], inhalt: "Held halbnah gegen den ersten Banditen: Hiebe, Trefferzahlen, XP" },
      beute: { ab: 8.6, dauer: 4.5, kamera: [[0, 1.9, 0.5, 6.5], [4.5, 2.2, 0.45, 5.5]], inhalt: "der Bandit fällt, Beute erscheint, der Held hebt sie auf" },
      ansturm: { ab: 11.4, dauer: 5, kamera: [[0, 0.9, 0.18, 8], [5, 1.4, 0.25, 7]], inhalt: "zwei Banditen stürmen heran, Kampf gegen zwei" },
      orbit: { ab: 14, dauer: 8, kamera: [[0, 0.8, 0.35, 8], [8, 2.9, 0.35, 8]], inhalt: "Kreisfahrt um den Kampf" },
      ende: { ab: 21.5, dauer: 6, kamera: [[0, 1.6, 0.4, 7], [6, 2.1, 0.6, 11]], inhalt: "der letzte Bandit fällt, der Held sammelt die Beute ein" } },
    aufbauen(b) { held = b.held({ g: "mann", frisur: "undercut", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, ["kopf.helm.plattenpanzer", "ruestung.brust.plattenpanzer", "ruestung.beine.plattenpanzer", "waffe.eidschwert.episch", "schild.sternen"], "schwert");
      hb = new Balken(false); document.getElementById("buehne")!.appendChild(hb.el); T = new Teilchen(b);
      const neu = (typ: string, name: string, start: { x: number; y: number }, platz: { x: number; y: number }, lp: number, treffer: number[], beute: [string, number]): Feind => { const f = gegner(b, typ), bl = new Balken(true); document.getElementById("buehne")!.appendChild(bl.el);
        return { f, typ, name, ort: { ...start }, start, platz, lp, max: lp, treffer, phase: "warten", naechster: 0, balken: bl, beute }; };
      feinde = [neu("bandit_dolch", "a", { x: L.x + 0.1, y: L.y + 0.1 }, { x: L.x, y: L.y }, 18, film ? [6, 5, 9] : [6, 0, 5, 9], ["splitter", 4]),
        neu("bandit_schlaeger", "b", { x: L.x + 5, y: L.y - 4 }, { x: HS.x + 1.25, y: HS.y - 0.7 }, 15, film ? [8, 9] : [7, 4, 6], ["splitter", 2]),
        neu("bandit_dolch", "c", { x: L.x + 5.5, y: L.y + 3.5 }, { x: HS.x + 1.1, y: HS.y + 0.8 }, 22, film ? [7, 6, 11] : [6, 8, 9], ["kleiner_heiltrank", 1])];
      if (film) { stimmung(b, "abend"); b.film = filmKamera(b); }
      (window as unknown as { __kw: unknown }).__kw = () => ({ ort, ziel, feinde: feinde.map((f) => ({ n: f.name, p: f.phase, o: f.ort, lp: f.lp, an: (f.f as unknown as { an: boolean }).an })) });
      this.zuruecksetzen(b); },
    zuruecksetzen(b) { for (const B of beuten) { b.motor.szene.remove(B.g); B.nm.remove(); } beuten = []; sammeln = []; T?.alleWeg(); b.zeitlupe = 1; schlag = -1;
      ort = film ? { ...HS } : { ...H0 }; ziel = { ...HS }; hlp = 1; tHeld = V + (film ? 0.3 : 3.0); angriff = false; ansturm = 0; ende = 0; zz = 7; xp = { geschick: 1000, staerke: 1000, lp: 1000 }; xpDrops({ ...xp, fernkampf: 0, magie: 0, defense: 0 } as never);
      for (const f of feinde) { f.ort = { ...f.start }; f.lp = f.max; f.phase = "warten"; f.naechster = 0; f.f.sichtbar(true); f.f.setze("ruhe"); f.treffer = [...f.treffer]; (f as unknown as { i: number }).i = 0; } },
    schritt(b, dt, t) { if (!held) return; T.schritt(dt);
      /* Held gehen */ { const dx = ziel.x - ort.x, dy = ziel.y - ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 1.15 * dt; if (d > 0.03 && b.laeuft) { held.blick(dx, dy); held.setze("laufen"); if (d <= w) ort = { ...ziel }; else { ort.x += dx / d * w; ort.y += dy / d * w; } } else if (!angriff) held.setze(film && t < V && t > 1.6 ? "block" : "ruhe"); }
      const steht = Math.hypot(ziel.x - ort.x, ziel.y - ort.y) < 0.05;
      if (b.laeuft) {
        if (feinde[0].phase === "warten" && t >= V + (film ? 0 : 2.6)) feinde[0].phase = "kampf";
        /* Banditen: anlaufen, zuschlagen */
        for (const f of feinde) { const B = f as Feind & { i: number };
          if (f.phase === "anlauf") { const dx = f.platz.x - f.ort.x, dy = f.platz.y - f.ort.y, d = Math.hypot(dx, dy), w = GEHEN_TEMPO * 1.9 * dt; f.f.blick(dx, dy); f.f.setze("rennen");
            if (film && zufall() < dt * 7) T.staub(f.ort.x, f.ort.y, 2, 0.6); if (d <= w) { f.ort = { ...f.platz }; f.phase = "kampf"; f.naechster = t + 0.6; f.f.setze("ruhe"); } else { f.ort.x += dx / d * w; f.ort.y += dy / d * w; } }
          if (f.phase === "kampf") { f.f.blick(ort.x - f.ort.x, ort.y - f.ort.y); if (t >= f.naechster && steht && Math.hypot(ort.x - f.ort.x, ort.y - f.ort.y) < 2.2) { f.naechster = t + BT; f.f.angriff(); const n = zufall() < 0.45 ? 0 : 1 + Math.floor(zufall() * 3);
            b.spaeter(() => { if (f.phase !== "kampf") return; splat(b, "held", wo(null), n); hlp = Math.max(0.55, hlp - n / 40); }, 0.45); } }
          void B; }
        /* Held: das nächste lebende Ziel */
        const ziele = feinde.filter((f) => f.phase === "kampf"); const zf = ziele[0];
        if (zf && steht && t >= tHeld) { tHeld = t + WT; angriff = true; held.blick(zf.f === undefined ? 1 : zf.ort.x - ort.x, zf.ort.y - ort.y); held.angriff(); b.spaeter(() => (angriff = false), 0.8);
          const B = zf as Feind & { i: number }, n = B.treffer[Math.min(B.i++, B.treffer.length - 1)], toedlich = n >= zf.lp || B.i >= B.treffer.length;
          if (film && toedlich) { b.spaeter(() => { b.zeitlupe = 0.2; schlag = b.t; }, 0.22); b.spaeter(() => { b.zeitlupe = 1; }, 0.62); }
          b.spaeter(() => { if (zf.phase !== "kampf") return; const dmg = toedlich ? zf.lp : n; splat(b, zf.name, wo(zf), dmg); zf.lp = Math.max(0, zf.lp - dmg);
            if (dmg) { xp.geschick += dmg * 4; xp.lp += Math.round(dmg * 1.33); xpDrops({ ...xp, fernkampf: 0, magie: 0, defense: 0 } as never); if (zf.lp > 0 && zufall() < 0.6) zf.f.bewegungEinmal?.("treffer"); }
            if (film && dmg) { const p = new THREE.Vector3((zf.ort.x + ort.x) / 2, b.motor.hoehe(zf.ort.x, zf.ort.y) + 1.25, (zf.ort.y + ort.y) / 2); T.funken(p, toedlich ? 40 : 18); if (toedlich) T.staub(zf.ort.x, zf.ort.y, 10, 1.2); }
            if (zf.lp <= 0) feindTot(b, zf); }, 0.35); }
        /* Ansturm der zwei anderen: im Spiel nach dem ersten Aufheben, im Film gleich nach dem Fall des ersten */
        if (!ansturm && feinde[0].phase !== "kampf" && feinde[0].phase !== "warten" && (film ? true : sammeln.length === 0 && feinde[0].phase === "weg" && beuten.every((B) => !B.da))) { ansturm = t + (film ? 0.5 : 0.3); }
        if (ansturm && t >= ansturm && feinde[1].phase === "warten") { b.marke("ansturm"); feinde[1].platz = { x: ort.x + 1.3, y: ort.y - 0.75 }; feinde[2].platz = { x: ort.x + 1.15, y: ort.y + 0.85 }; feinde[1].phase = "anlauf"; feinde[2].phase = "anlauf"; if (film) { T.staub(feinde[1].ort.x, feinde[1].ort.y, 6); T.staub(feinde[2].ort.x, feinde[2].ort.y, 6); } }
        /* Beute aufheben: im Spiel sofort, wenn kein Gegner kämpft; im Film erst am Ende */
        const ruhig = !feinde.some((f) => f.phase === "kampf" || f.phase === "anlauf"), alleTot = feinde.every((f) => f.phase === "weg");
        if (sammeln.length && ruhig && (!film || alleTot) && steht && !angriff) { const B = sammeln[0], d = Math.hypot(B.x - ort.x, B.y - ort.y);
          if (d > 0.7) ziel = { x: B.x - 0.45, y: B.y }; else { sammeln.shift(); b.spaeter(() => { B.da = false; b.motor.szene.remove(B.g); B.nm.remove(); zahl(b, wo(null)(), `+${B.n} ${GEGENSTAENDE[B.id].name}`, "#ffe08a"); b.marke("aufheben_" + B.id); }, 0.4); } }
        if (alleTot && !sammeln.length && !ende && beuten.every((B) => !B.da)) { ende = t; b.marke("ende"); }
        if (ende && t > ende + 3 && !AUTO) b.zuruecksetzen(); }
      b.stelle(held, ort.x, ort.y); for (const f of feinde) b.stelle(f.f, f.ort.x, f.ort.y);
      const k = lebend()[0] || feinde.find((f) => f.phase === "tot"); b.blick = k ? { x: (ort.x + k.ort.x) / 2, z: (ort.y + k.ort.y) / 2 } : { x: ort.x + 0.5, z: ort.y };
      hlp = Math.min(1, hlp + dt * 0.01); hb.zeigen(b, ort.x, ort.y, 2.0, hlp, t > V + 2.5);
      for (const f of feinde) f.balken.zeigen(b, f.ort.x, f.ort.y, gegnerHoehe(f.typ), f.lp / f.max, f.phase === "kampf" || (f.phase === "tot" && f.lp > 0));
      for (const B of beuten) if (B.da) { const h = b.motor.hoehe(B.x, B.y); B.g.position.set(B.x, h, B.y); B.g.rotation.y = b.echt * 0.6; schildAn(B.nm, b.motor, B.x, h + 0.75, B.y); } } });
  /* Filmkamera: Shots an den Orten der Handlung (Zeiten = Szenensekunden; die Zeitlupe dehnt sie) */
  function filmKamera(b: Buehne) { const X = L.x, Y = L.y, h = HS;
    const shots: KPunkt[][] = [
      [{ t: 0, pos: [X - 13, 0.9, Y + 5], ziel: [X - 1, 1.4, Y], fov: 34 }, { t: 2.0, pos: [X - 8.5, 0.7, Y + 3.2], ziel: [X - 1, 1.3, Y], fov: 34 }],              /* Lichtung, tief über dem Gras, im Gegenlicht */
      [{ t: 2.0, pos: [h.x + 1.3, 1.35, h.y - 0.85], ziel: [h.x + 0.05, 1.35, h.y], fov: 30 }, { t: 4.2, pos: [h.x + 1.1, 1.65, h.y - 1.05], ziel: [h.x + 0.05, 1.55, h.y], fov: 26 }],   /* Nahaufnahme: der Held hebt das Schwert */
      [{ t: 4.2, pos: [h.x - 2.0, 1.7, h.y + 2.4], ziel: [X, 1.2, Y], fov: 38 }, { t: 6.6, pos: [h.x - 1.3, 1.3, h.y + 1.9], ziel: [X - 0.4, 1.2, Y], fov: 36 }],     /* über die Schulter: der erste Bandit */
      kreis(6.6, 9.2, (h.x + X) / 2, Y, 0.5, 1.9, 3.2, 1.2, 1.1, 34, 6),                                                                                            /* Kreisfahrt, Zeitlupe beim tödlichen Hieb */
      [{ t: 9.2, pos: [h.x - 0.8, 0.4, h.y + 0.2], ziel: [X + 5, 1.0, Y], fov: 56 }, { t: 11, pos: [h.x - 0.4, 0.35, h.y + 0.2], ziel: [X + 3, 1.0, Y], fov: 58 }],          /* tief: zwei Banditen stürmen heran */
      [{ t: 11, pos: [h.x + 4.2, 3.4, h.y + 4.6], ziel: [h.x + 0.6, 1.0, h.y], fov: 40 }, { t: 14.3, pos: [h.x + 5, 2.4, h.y - 3], ziel: [h.x + 0.6, 1.0, h.y], fov: 40 }],   /* Kampf gegen zwei, Spielansicht mit Trefferzahlen */
      kreis(14.3, 17.4, h.x + 0.6, h.y + 0.4, 2.4, 3.6, 3.8, 1.3, 1.15, 34, 6),                                                                                     /* letzter Hieb in Zeitlupe, Kamera tief */
      [{ t: 17.4, pos: [h.x - 2.2, 1.1, h.y + 3.2], ziel: [h.x + 1, 0.6, h.y + 0.3], fov: 36 }, { t: 20, pos: [h.x - 4.5, 3.2, h.y + 5], ziel: [h.x + 1, 0.8, h.y + 0.3], fov: 40 }, { t: 23, pos: [h.x - 6.5, 5, h.y + 6], ziel: [h.x + 1.5, 1.0, h.y], fov: 40 }] ];  /* Beute glänzt, Kran nach oben */
    return kamerafahrt(b, shots); }
  return S;
}
