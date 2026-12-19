/** Die Prozessgrenze gilt unabhängig von Anfragen und der gewählten Spielwelt. */
export const ADMIN_PROZESS = [process.env.WELT, process.env.WELT_NAME]
  .some(w => w?.trim().toLowerCase() === "admin");

type Rest = (pfad: string, init?: RequestInit) => Promise<unknown>;
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const rolle = new RegExp("^/rest/v1/rpg_admins\\?select=user_id&user_id=eq\\.(" + uuid + ")$", "i");
const profil = new RegExp("^/rest/v1/rpg_profiles\\?user_id=eq\\.(" + uuid + ")&select=handle$", "i");
const stand = new RegExp("^/rest/v1/rpg_admin_stand\\?user_id=eq\\.(" + uuid + ")&select=stand$", "i");
const speichern = "/rest/v1/rpg_admin_stand?on_conflict=user_id";

function gesperrt(): never { throw new Error("Datenzugriff im Adminprozess gesperrt"); }

/** Hinter der virtuellen Weiche: Nur diese konkreten Abfragen dürfen die Datenbank erreichen.
 * Keine fremden Header, Methoden, Umleitungen oder Filter zum Dienst durchreichen. */
export function adminRest(roh: Rest): Rest {
  const admins = new Set<string>(), geladen = new Set<string>();
  return async (pfad, init = {}) => {
    if ((!init.method || init.method === "GET") && init.body == null) {
      const id = rolle.exec(pfad)?.[1];
      if (id) {
        const zeilen = await roh(pfad, { redirect: "error" });
        if (Array.isArray(zeilen) && zeilen.length === 1 && zeilen[0]?.user_id === id) {
          admins.add(id);
          return zeilen;
        }
        admins.delete(id);
        return [];
      }
      const konto = profil.exec(pfad)?.[1];
      if (konto && admins.has(konto)) return roh(pfad, { redirect: "error" });
      const nutzer = stand.exec(pfad)?.[1];
      if (nutzer && admins.has(nutzer)) {
        geladen.delete(nutzer);
        const zeilen = await roh(pfad, { redirect: "error" });
        if (!Array.isArray(zeilen) || zeilen.length > 1 || (zeilen.length && zeilen[0]?.stand?.v !== 1)) gesperrt();
        geladen.add(nutzer);
        return zeilen;
      }
    }
    if (pfad === speichern && init.method === "POST" && typeof init.body === "string") {
      const d = JSON.parse(init.body);
      if (!d || !admins.has(d.user_id) || !geladen.has(d.user_id) || d.stand?.v !== 1 || !d.stand.held) gesperrt();
      // Auch bei einer langen Sitzung muss die Rolle beim Schreiben noch bestehen.
      const aktuell = await roh("/rest/v1/rpg_admins?select=user_id&user_id=eq." + d.user_id, { redirect: "error" });
      if (!Array.isArray(aktuell) || aktuell.length !== 1 || aktuell[0]?.user_id !== d.user_id) {
        admins.delete(d.user_id);
        return gesperrt();
      }
      return roh(speichern, { method: "POST", redirect: "error",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: d.user_id, stand: d.stand }) });
    }
    return gesperrt();
  };
}
