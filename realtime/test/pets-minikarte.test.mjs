/*
 * Riftmere – Pets nie auf der Minikarte (Wunsch 08.12.): karteVerbergen (client/src/welt3d/karteverbergen.ts) blendet beim Kartenbild alles mit userData.ohneKarte aus
 * (PetFigur setzt das für eigene und fremde Pets) und wie bisher die Figurenbilder; andere Modelle bleiben. Aufruf (im Ordner realtime): node test/pets-minikarte.test.mjs
 */
import { build } from "esbuild"; import { readFileSync } from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const r = await build({ entryPoints: ["client/src/welt3d/karteverbergen.ts"], bundle: true, external: ["three"], format: "esm", platform: "node", write: false });
const datei = new URL("./pets-minikarte.gebaut.mjs", import.meta.url); (await import("node:fs")).writeFileSync(datei, r.outputFiles[0].text);
const { karteVerbergen } = await import(datei.href); const THREE = await import("three");
const szene = new THREE.Scene(), pet = new THREE.Group(), haus = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial()), figur = new THREE.Group(), bild = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial());
pet.userData.ohneKarte = true; pet.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial())); bild.renderOrder = 10; figur.add(bild); szene.add(pet, haus, figur);
const weg = karteVerbergen(szene);
check(!pet.visible && weg.includes(pet), "das Pet (ohneKarte) ist beim Kartenbild ausgeblendet");
check(!bild.visible && haus.visible, "Figurenbilder wie bisher aus, Häuser und Gelände bleiben");
for (const o of weg) o.visible = true; check(pet.visible && bild.visible, "danach wieder eingeblendet");
check(/class PetFigur[\s\S]{0,400}userData\.ohneKarte = true/.test(readFileSync("client/src/welt3d/npc3d.ts", "utf8")), "PetFigur (eigene und fremde Pets) setzt ohneKarte");
check(/karteVerbergen\(this\.szene\)/.test(readFileSync("client/src/welt3d/motor.ts", "utf8")), "die Minikarte (motor.ts karteZeichnen) nutzt karteVerbergen");
(await import("node:fs")).unlinkSync(datei);
console.log(f ? `\nPets Minikarte: ${f} FEHLER` : "\nPets Minikarte: alles in Ordnung"); process.exit(f ? 1 : 0);
