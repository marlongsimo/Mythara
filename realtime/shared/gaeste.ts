/*
 * Riftmere – Schalter „Gastzugang“ (Auftrag 01.12., vorbereitet, Standard: Gäste erlaubt).
 * Aus: der Weltserver nimmt keine Gäste mehr an (Anmeldung ohne Konto-Token) und schickt sie zum Registrieren –
 * dort wird die anonyme Sitzung wie bisher in ein Konto umgewandelt (anmelden.html: registrieren → updateUser), der Fortschritt auf dem Gerät bleibt.
 * Wichtig: Die anonyme Anmeldung bei Supabase NICHT abschalten – Anmelden und Registrieren beginnen technisch mit einer anonymen Sitzung.
 * Scharf schalten: GAESTE_AUS = true (Ausgabe) oder auf dem Server die Umgebung GAESTE=aus (sofort, ohne Ausgabe); GAESTE=an erzwingt den Zugang.
 */
export const GAESTE_AUS = false;
/** Was ein Gast hört, wenn der Zugang zu ist */
export const GAESTE_TEXT = "Bitte registriere dich, dein Fortschritt bleibt erhalten.";
/** Schließcode der Weltverbindung, wenn ein Gast abgewiesen wird */
export const GAESTE_CODE = 4403;
/** Gilt der Gastzugang? env: Wert der Umgebung GAESTE ("aus" / "an" / leer) */
export const gaesteErlaubt = (env?: string): boolean => (env === "aus" ? false : env === "an" ? true : !GAESTE_AUS);
