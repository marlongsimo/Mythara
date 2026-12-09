/*
 * Riftmere – Aussehen der Oberfläche für alle (Wort des Nutzers 09.12.): der Leder-Look (#325, body.leder im Browser)
 * hängt an einem Schalter im Server statt an den Einstellungen. Umgebung LEDER=an|aus, Standard an.
 * Gelesen bei jeder Anmeldung: ein Neustart mit geänderter Umgebung reicht. Der Browser bekommt { t: "aussehen", leder }.
 */
/** Ist der Leder-Look an? Nur „aus“ schaltet ab (fehlt oder unbekannt: an) */
export const lederAn = (env: string | undefined = process.env.LEDER): boolean => (env || "").trim().toLowerCase() !== "aus";
/** Die Nachricht beim Anmelden */
export const aussehenNachricht = (env: string | undefined = process.env.LEDER): { t: "aussehen"; leder: boolean } => ({ t: "aussehen", leder: lederAn(env) });
