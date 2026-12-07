/* Riftmere – Ziel des Spielservers. EINE Stelle für den Serverwechsel (Render ↔ neuer Server).
 * Wird vor dem Spiel geladen (index.html, anmelden.html, willkommen.html). Fehlt die Datei oder der Wert,
 * gilt Render. Umschalten: nur diese Zeile ändern und ausliefern. Zurück: wieder auf Render stellen.
 * Mit ?server=… in der Adresse kann man ein anderes Ziel zum Testen wählen (hat Vorrang). */
window.RIFT_SERVER_ZIEL = "wss://mythara-echtzeit.onrender.com";
