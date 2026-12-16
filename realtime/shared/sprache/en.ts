/* Riftmere – englische Texte. Schlüssel = der deutsche Satz, genau wie im Code. Begriffe: doku/sprache/glossar.md. Sortiert nach Bereich. */
import ui1 from "./en/ui1.json";
import ui2 from "./en/ui2.json";
import ui3 from "./en/ui3.json";
import ui4 from "./en/ui4.json";
import dat1 from "./en/dat1.json";
import dat2 from "./en/dat2.json";
import dat3 from "./en/dat3.json";
import dat4 from "./en/dat4.json";
import dat5 from "./en/dat5.json";
import q1 from "./en/q1.json";
import q2 from "./en/q2.json";
import q3 from "./en/q3.json";
import q4 from "./en/q4.json";
import q5 from "./en/q5.json";
import q6 from "./en/q6.json";
import q7 from "./en/q7.json";
import q8 from "./en/q8.json";
import q9 from "./en/q9.json";
import s1 from "./en/s1.json";
import s2 from "./en/s2.json";
import web1 from "./en/web1.json";
import web2 from "./en/web2.json";
import web3 from "./en/web3.json";
import lz1 from "./en/lz1.json";
import lz2 from "./en/lz2.json";
import web4 from "./en/web4.json";
import web5 from "./en/web5.json"; /* Nutzungsbedingungen (16.12.) */
import laufzeit from "./en/laufzeit.json";
import neu from "./en/neu.json";

const HAND: Record<string, string> = {
  /* Einstellungen */
  "Einstellungen": "Settings",
  "Sprache": "Language",
  "XP-Drops anzeigen": "Show XP drops",
  "Dächer immer ausblenden": "Always hide roofs",
  "Musik": "Music",
  "Kampfeffekte (Partikel)": "Combat effects (particles)",
  "Kamerawackeln": "Camera shake",
  "Welt": "World",
  "Bilder prüfen": "Check images",
  "Blockierte Spieler": "Blocked players",
  "Fehler melden": "Report a bug",
  "Nur mit Konto": "Account required",
  "Abmelden": "Log out",
  "Anmelden": "Log in",
  "Datenschutz": "Privacy",
  "Impressum": "Imprint",
  "Schließen": "Close",
  "Den Helden wechselst du nur in der Waldmark.": "You can only change your hero in the Waldmark.",
  "Es ist aktuell schon ein Gerät in Riftmere.": "Another device is already in Riftmere.",
  "Du bist an einem anderen Gerät unterwegs.": "You are playing on another device.",
  /* Welt-Server: Systemmeldungen im Chat */
  "Riftmere Admin ist nur für Admins – du bist in Riftmere 1.": "Riftmere Admin is for admins only – you are in Riftmere 1.",
  "In Riftmere Admin geht das nicht – hier wird nur gefilmt, nichts zählt.": "This is not possible in Riftmere Admin – it is only for filming, nothing counts here.",
  "Ein Inventar gibt es mit Konto.": "An inventory needs an account.",
  "Beten geht mit Konto (Menü → Anmelden).": "Praying needs an account (Menu → Log in).",
  "Einkaufen geht mit Konto (Menü → Anmelden).": "Buying needs an account (Menu → Log in).",
  "Verkaufen geht mit Konto (Menü → Anmelden).": "Selling needs an account (Menu → Log in).",
  "Eine Bank gibt es mit Konto (Menü → Anmelden).": "The bank needs an account (Menu → Log in).",
  "Zum Aufheben brauchst du ein Konto.": "You need an account to pick things up.",
  "Aufträge gibt es mit Konto (Menü → Anmelden).": "Quests need an account (Menu → Log in).",
  "Zum Schreiben brauchst du ein Konto (Menü → Anmelden).": "You need an account to write (Menu → Log in).",
  "Langsamer – höchstens 5 Nachrichten in 10 Sekunden.": "Slow down – at most 5 messages in 10 seconds.",
  "Dieser Spieler nimmt gerade keine Nachrichten an.": "This player is not accepting messages right now.",
  "Du bist in keiner Gruppe.": "You are not in a party.",
  /* Startbildschirm (willkommen.html, anmelden.html) */
  "— SPLITTERLANDE —": "— SHARDLANDS —",
  "Willkommen,": "Welcome,",
  "Wanderer": "Wanderer",
  "Nachrichten": "Messages",
  "Angemeldet bleiben": "Stay logged in",
  "Ohne Häkchen endet die Anmeldung, wenn du den Browser schließt.": "Without the tick you are logged out when you close the browser.",
  "Zur Startseite von Mythara": "To the Mythara home page",
  "← Zur Startseite von Mythara": "← To the Mythara home page",
  "Konto löschen …": "Delete account …",
  "Konto endgültig löschen?": "Delete account for good?",
  "Held, Inventar, Bank, Fortschritt, Freunde – alles wird sofort gelöscht, auch im Würfelspiel Mythara. Das lässt sich nicht rückgängig machen.": "Hero, inventory, bank, progress, friends – everything is deleted at once, also in the Mythara dice game. This cannot be undone.",
  "Endgültig löschen": "Delete for good",
  "Neuigkeiten": "News",
  "Welt wählen": "Choose a world",
  "Alle Welten teilen dein Konto: Held, Inventar, Bank und Quests nimmst du überallhin mit.": "All worlds share your account: you take your hero, inventory, bank and quests everywhere.",
  "Ins Spiel": "Enter the game",
  "Riftmere lädt die Spieldaten": "Riftmere is loading the game data",
  "📶 WLAN empfohlen": "📶 Wi-Fi recommended",
  "Download starten": "Start download",
  "Später": "Later",
  "wird berechnet …": "calculating …",
  "Das passiert nur beim ersten Start und nach Updates. Danach startet Riftmere sofort.": "This only happens on the first start and after updates. After that Riftmere starts at once.",
  "Update wird geladen": "Loading update",
  "Riftmere wird aktualisiert": "Riftmere is being updated",
  "Der neue Stand wird aufgespielt – das dauert meist nur wenige Minuten.": "The new version is being installed – this usually takes only a few minutes.",
  "Gleich wieder da …": "Back in a moment …",
  "Neuigkeiten lesen": "Read the news",
  "Riftmere als Programm für Mac und Windows ›": "Riftmere as an app for Mac and Windows ›",
  "Dein Passwort": "Your password",
  "Spieldaten": "Game data",
  "Zurück zur Willkommensseite": "Back to the welcome page",
  "Einloggen": "Log in",
  "Registrieren": "Sign up",
  "Als Gast spielen": "Play as guest",
  "Passwort vergessen?": "Forgot password?",
  "Benutzername": "Username",
  "Passwort": "Password",
  "Passwort anzeigen": "Show password",
  "Im Startbildschirm änderbar.": "Change it on the start screen.",
  /* Heldeneditor (held.html) */
  "Riftmere – Anmelden": "Riftmere – Log in",
  "Riftmere – Willkommen": "Riftmere – Welcome",
  "Riftmere 1": "Riftmere 1",
  "Riftmere – Dein Held": "Riftmere – Your Hero",
  "Erschaffe deinen Helden": "Create your hero",
  "Aussehen": "Appearance",
  "Nahansicht des Gesichts": "Close-up of the face",
  "Ganze Figur": "Full figure",
  "Nach links drehen": "Turn left",
  "Nach rechts drehen": "Turn right",
  "Vorige Frisur": "Previous hairstyle",
  "Nächste Frisur": "Next hairstyle",
  "Voriger Bart": "Previous beard",
  "Nächster Bart": "Next beard",
  "Startwaffe": "Starting weapon",
  "Ein Held für die ganze Reise durch die Splitterlande.": "One hero for the whole journey through the Shardlands.",
  "1 · Aussehen": "1 · Appearance",
  "2 · Startwaffe": "2 · Starting weapon",
  "Ziehen zum Drehen": "Drag to rotate",
  "Vorn": "Front",
  "Weiter zur Startwaffe": "On to the starting weapon",
  "Abenteuer beginnen": "Begin the adventure",
  "Zurück zum Aussehen": "Back to appearance",
};

/** Alle englischen Texte. ui*.json: Oberfläche (Client); weitere Bereiche folgen */
/** Texte, die erst zur Laufzeit zusammengesetzt werden (nicht im Quelltext zu finden): vom Waisen-Test ausgenommen */
export const LAUFZEIT: Record<string, string> = laufzeit;
export const EN: Record<string, string> = { ...ui1, ...ui2, ...ui3, ...ui4, ...dat1, ...dat2, ...dat3, ...dat4, ...dat5, ...q1, ...q2, ...q3, ...q4, ...q5, ...q6, ...q7, ...q8, ...q9, ...s1, ...s2, ...web1, ...web2, ...web3, ...lz1, ...lz2, ...web4, ...web5, ...LAUFZEIT, ...neu, ...HAND };
