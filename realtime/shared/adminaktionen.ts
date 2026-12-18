/*
 * Riftmere – Werkzeuge im Admin-Menü (Wunsch des Nutzers 17.12.): die Liste liefert der Server ({ t: "admin_aktionen" }), ausgeführt wird über
 * { t: "admin_aktion", id } – nur Admins in Riftmere Admin (rpg_admins, server/src/welt.ts). So sind neue Werkzeuge reine Server-Änderungen (Grundsatz: ohne Build).
 * Die App zeigt die Liste im Reiter „Werkzeuge“, gruppiert nach kategorie; text ist ein kurzer Hinweis unter dem Knopf.
 */
export interface AdminAktion { id: string; name: string; kategorie: string; text?: string }
export const ADMIN_AKTIONEN: AdminAktion[] = [
  { id: "ladungen_auffuellen", name: "Ladungen auffüllen", kategorie: "Inventar",
    text: "Angelegte Waffe, Wegstein und Reise-Schmuck (angelegt, Rucksack, Bank) auf die Höchstzahl." },
  { id: "fenster_probe", name: "Server-Fenster ausprobieren", kategorie: "Werkzeuge", text: "Zeigt ein Beispiel-Fenster mit allen Bausteinen (Server-Fenster, 17.12.)." },
];
export const adminAktion = (id: string): AdminAktion | undefined => ADMIN_AKTIONEN.find((a) => a.id === id);
