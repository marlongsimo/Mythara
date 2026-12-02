/* Riftmere-Wiki – Suche im Browser (#225): lädt /wiki/suche.json einmal ([{ n: Name, a: Art, u: Adresse, b?: Bild, k?: Kurztext }]),
   findet beim Tippen (ohne Groß/Klein, ä=ae …), Pfeiltasten und Enter, Esc schließt. Ohne JavaScript bleibt die Seite voll lesbar. */
(function () {
  "use strict";
  var feld = document.getElementById("wsuche"), liste = document.getElementById("wtreffer"); if (!feld || !liste) return;
  var index = null, laden = null, treffer = [], wahl = -1;
  var norm = function (t) { return String(t || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, ""); };
  var esc = function (t) { return String(t || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function holen() { if (!laden) laden = fetch("/wiki/suche.json").then(function (r) { return r.json(); }).then(function (d) { index = d.map(function (e) { e._n = norm(e.n); return e; }); return index; }).catch(function () { index = []; return index; }); return laden; }
  function zeigen() {
    var q = norm(feld.value.trim()); if (!q) { liste.hidden = true; return; }
    var w = q.split(/\s+/);
    treffer = (index || []).filter(function (e) { return w.every(function (x) { return e._n.indexOf(x) >= 0; }); })
      .sort(function (a, b) { return (b._n.indexOf(q) === 0) - (a._n.indexOf(q) === 0) || a.n.length - b.n.length; }).slice(0, 12);
    wahl = treffer.length ? 0 : -1;
    liste.innerHTML = treffer.length ? treffer.map(function (e, i) { return '<li><a href="' + esc(e.u) + '"' + (i === wahl ? ' class="an"' : "") + ">" + (e.b ? '<img src="' + esc(e.b) + '" alt="" loading="lazy">' : "") + "<span><b>" + esc(e.n) + "</b>" + (e.k ? "<br>" + esc(e.k) : "") + "</span><small>" + esc(e.a) + "</small></a></li>"; }).join("")
      : '<li class="nichts">Nichts gefunden.</li>';
    liste.hidden = false; }
  function markieren() { var a = liste.querySelectorAll("a"); for (var i = 0; i < a.length; i++) a[i].classList.toggle("an", i === wahl); if (a[wahl]) a[wahl].scrollIntoView({ block: "nearest" }); }
  feld.addEventListener("focus", function () { holen().then(zeigen); });
  feld.addEventListener("input", function () { holen().then(zeigen); });
  feld.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" && treffer.length) { e.preventDefault(); wahl = (wahl + 1) % treffer.length; markieren(); }
    else if (e.key === "ArrowUp" && treffer.length) { e.preventDefault(); wahl = (wahl - 1 + treffer.length) % treffer.length; markieren(); }
    else if (e.key === "Enter" && treffer[wahl]) { e.preventDefault(); location.href = treffer[wahl].u; }
    else if (e.key === "Escape") { liste.hidden = true; feld.blur(); } });
  document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest(".wsuche")) liste.hidden = true; });
})();
