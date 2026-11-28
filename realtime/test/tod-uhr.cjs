/* Testuhr für Welttests (tod-welt): verschiebt Date.now() im Server um den Versatz (ms), der in der Datei TOD_UHR steht – so lässt sich die Zeit vorspulen,
   ohne den Server zu ändern. Laden mit NODE_OPTIONS="--require …/tod-uhr.cjs". */
const fs = require("fs"), datei = process.env.TOD_UHR, echt = Date.now.bind(Date); let versatz = 0, zuletzt = 0;
if (datei) Date.now = () => { const t = echt(); if (t - zuletzt > 100) { zuletzt = t; try { versatz = Number(fs.readFileSync(datei, "utf8")) || 0; } catch { versatz = 0; } } return t + versatz; };
