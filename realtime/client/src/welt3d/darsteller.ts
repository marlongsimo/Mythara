/*
 * DARSTELLER – feste Schnittstelle zwischen Spiellogik (JS, Original-Client) und Darstellung der Welt.
 * Stand 11.12.2026 (Godot-Brücke, claude/godot-webview 7808b751). Hier am Ziel-Ort; Änderungen nur in Absprache mit Godot-Brücke.
 *
 * Zielbild (KANON 11.12.): auf allen Geräten zeichnet Godot die Welt, das HUD ist das Original in einer WebView.
 * Die Spiellogik von welt3d (spielwelt.ts, quest3d, sammeln3d, handwerk3d, kampf3d, mitspieler, schiffe3d …) bleibt JS und spricht
 * NUR noch mit dieser Schnittstelle. Zwei Umsetzungen:
 *   - DreiDarsteller  (Web, heute: motor.ts + held3d/npc3d/… – nur umhängen, Verhalten gleich)
 *   - GodotDarsteller (App: jede Methode = eine Nachricht über die Brücke, siehe PROTOKOLL unten)
 *
 * Grundregeln
 *  1. Koordinaten: Weltfelder wie heute (x = Ost, y/z = Süd, 1 Feld = 1 m). Höhe y rechnet der Darsteller (hoehe()).
 *  2. Synchron nur, was der Darsteller ohne Rückfrage weiß: hoehe() (Chunkdaten liegen auch im JS), gieren/neigen/abstand (Godot meldet je Bild).
 *     Treffertests am Bildschirm (boden, figurenAm) beantwortet GodotDarsteller aus dem TREFFER-PAKET, das Godot mit jeder Geste schickt.
 *  3. Figuren-Griffe haben dieselben Methoden wie heute FigurArt (held3d.ts: Held3D | FigurLeinwand) – die Aufrufer ändern sich nicht.
 *  4. Godot bewegt nichts selbst (ARCHITEKTUR 4a): Stellen kommen von JS (die wiederum vom Server), Godot interpoliert nur.
 *  5. HTML über der Welt (Schilder, Splats, Blasen) bleibt HTML in .ez-ebene3d; Lage über aufEbene() (Godot schickt die Kamera je Bild).
 *     Ausweichlösung (falls es hinkt): schild*-Befehle, Godot zeichnet im Original-Stil (LIESMICH 6).
 */

/** Bildschirm in CSS-Pixeln der Seite (= UIKit-Punkte); null = hinter der Kamera / außerhalb */
export type Punkt = { x: number; y: number } | null;
export type Zustand = "ruhe" | "laufen" | "rennen" | "block" | "schild_laufen";

/** Eine Figur in der Welt – Methoden 1:1 wie FigurArt (held3d.ts), damit spielwelt/kampf3d/mitspieler/npc3d unverändert aufrufen */
export interface Figur {
  readonly blickWinkel: number;
  /** Modell geladen (Godot: nach „fertig“) – spielwelt wartet beim Start auf die eigene Figur */
  readonly geladen: boolean;
  /** kann Werkzeug schwingen (beilHieb, angeln …)? fehlt = ja; false: Sprite-Figur ohne Werkzeug-Bewegungen */
  readonly werkzeug?: boolean;
  stelle(x: number, y: number, z: number): void;     // y wird vom Darsteller ignoriert bzw. selbst gerechnet (Regel 1)
  blick(wx: number, wz: number): void;
  richten(wx: number, wz: number): void;
  setze(z: Zustand): void;
  angriff(): void;
  bewegungEinmal(name: string, vorlauf?: number): void;
  spezialBewegung(name: string): boolean;
  flugSetzen(an: boolean): void;
  beilHieb(url: string, clipWahl?: string): number;   // Rückgabe: Dauer in ms (Godot kennt die Clip-Länge → kommt mit „figur_bereit“, bis dahin Schätzwert)
  werken(wahl: string[], url?: string, links?: string): number;
  beilWeg(): void;
  angeln(url: string, phase: "auswerfen" | "warten" | "einholen"): boolean;
  aufladen(an: boolean, rest?: number): void;
  trinken(): number;
  sterben(): number;
  teleport(): number;
  ankunft(): void;
  sichtbar(an: boolean): void;
  /** angelegte Teile wechseln, ohne die Figur neu anzulegen (Rüstung, Waffe); heißt nicht „teile“, weil die three-Figur intern eine Tabelle dieses Namens hat (Tests) */
  ausruesten(teile: string[]): void;
  /** sichtbarer Angriffsstil (kampf3d), optional */
  stil?(nr: number): void;
  schritt(dtMs: number, gieren: number): void;      // GodotDarsteller: nichts (Godot animiert selbst)
  entfernen(): void;
}

/** Was die Figur ist – reicht Godot, um Modell, Größe, Farben, Teile zu wählen (FigurenFabrik.gd) */
export type FigurArt =
  | { art: "held"; ich: boolean; typ: string; aussehen: unknown; waffe: string; teile: string[] }   // typ = Satz (schildwaechter|kopfgeldjaeger|elementarist)       // eigener Held / Mitspieler (shared/aussehen.ts Held + angelegte Teile)
  | { art: "gegner"; typ: string; variante?: string; teile?: string[] }                     // shared/config MONSTER bzw. gegnerDef
  | { art: "npc"; datei: string; name?: string }                                             // npc3d NPC3D / Händler / Bank / Kapitän
  | { art: "pet"; id: string } | { art: "tier"; datei: string };

/** Optionen einer Stelle. url/leerUrl: heutige Modell-URL (DreiDarsteller); die übrigen sind Darstellungs-Hinweise der Spiellogik (Godot nimmt sie aus den shared-Daten der Kennung und darf sie ignorieren). */
export interface StelleOptionen { leer?: boolean; leerModell?: string; url?: string; leerUrl?: string; dreh?: number; hoch?: number;
  /** Größe im Spiel: Höhe (massArt „hoehe“, Baum) bzw. längste Seite („laenge“, Ader) in Feldern */ mass?: number; massArt?: "hoehe" | "laenge"; /** so hoch über dem Boden (Seelenlicht) */ schweben?: number; /** Tönung (Waldstein) */ farbe?: number;
  /** selbst gezeichnet statt Modell: Wellenkreise auf dem Wasser (Fangstelle) oder Erdhäufchen (Wurmacker) */ form?: "wellen" | "erde" | "zaun" | "ruten" | "ring" | "stamm"; /** Krone wird durchsichtig, wenn der Held darunter steht */ durchsicht?: boolean;
  /** Modell in Originalgröße, ohne Zufallsgröße (Segelschiff) */ nativ?: boolean; /** steht auf dem Wasserspiegel statt auf dem Grund (Segelschiff) */ wasser?: boolean }
export interface Darsteller {
  /* ── Welt und Kamera ── */
  start(behaelter: HTMLElement, x: number, y: number): Promise<void>;
  springen(x: number, y: number): void;               // Held versetzt (Teleport, Ausgang): Chunks nachladen, Kamera nachziehen
  mitte(x: number, y: number): void;                   // je Bild: wo der eigene Held steht (Kamera folgt) – heute motor.held
  readonly gieren: number; readonly neigen: number; readonly abstand: number;
  hoehe(x: number, y: number): number;
  /** nur Godot: die Logik liefert die Geländehöhe aus den Chunkdaten (Godot rechnet seine eigene); three rechnet selbst im Motor */
  /** Höhe des Bodens unter einer Figur in Godots Welt (id wie bei figur()); null = unbekannt → hoehe(). Nur Godot */
  fussHoehe?(id: string): number | null;
  hoeheQuelle?: ((x: number, y: number) => number) | null;
  stimmung(ebene: string): void;                       // Oberwelt / Untergrund (Licht, Nebel)
  ausbauDa: (marke: string) => boolean;                // Stadtstufen: welche Ausbauten sichtbar (heute motor.ausbauDa)
  ausbauNeu(): void;
  dachAus(an: boolean): void;                          // Einstellung „Dächer ausblenden“
  ladeschirm: boolean;
  /** Welt um den Helden im Radius (Chunks) fertig? (heute motor.nahGebaut) */
  bereit(radius: number): boolean;
  /** Shader/Modelle vorbereiten (heute uebersetzen/vorwaermen); Godot: sofort erledigt */
  vorbereiten(dateien?: string[]): Promise<void>;
  /** nur Web: WebGL-Kontext für die Bildzeit-Statistik; Godot: null */
  readonly bildzeitKontext: unknown | null;
  /* ── Bildschirm ── */
  boden(px: number, py: number): { x: number; z: number } | null;
  aufEbene(x: number, y: number, z: number): Punkt;     // für schildAn(): HTML über Weltpunkten (Pixel der Ebene .ez-ebene3d)
  aufSeite(x: number, y: number, z: number): Punkt;     // dasselbe in Seiten-CSS-Pixeln (kampf3d/mitspieler Schilder, stelleAmSchirm)
  readonly schilder: HTMLElement;                      // .ez-ebene3d
  figurenAm(px: number, py: number): { art: string; id: string | number }[];  // ganze Figur getroffen (stelleAmSchirm, kampfAmSchirm, spielerBei)
  beimBild: ((dt: number) => void) | null;
  beimKlick: ((x: number, z: number) => void) | null;  // Tipp auf Boden
  beimTipp: ((px: number, py: number) => void) | null;   // kurzer Tipp (Bildschirmpunkt): die Logik fragt danach boden()/figurenAm(); Godot ruft das statt beimKlick, three nutzt es nicht (die Seite hört selbst auf die Zeiger)
  beimLang: ((px: number, py: number) => void) | null; // langes Drücken (menueBei)
  /* ── Figuren ── */
  figur(id: string, art: FigurArt, hoehe: number): Figur;
  /* ── Dinge und Stellen ── */
  /** modell = „<bereich>:<art>“ mit Daten-id aus shared (z. B. „holz:eiche“, „berg:kupfer“, „werkstatt:esse“), Leer-Modell „…:leer“;
   *  url/leerUrl = heutige Modell-URL (Rückfall, DreiDarsteller). id = Daten-id der Stelle, eindeutig je Welt (Entscheidung 11.12.) */
  stelle(id: string, modell: string, x: number, y: number, o?: StelleOptionen): void;
  stelleZustand(id: string, z: { leer?: boolean; moment?: boolean; aktiv?: boolean }): void;   // Moment-Leuchten (uKern), verloschen, in Arbeit
  stelleWeg(id: string): void;
  /** Abstand Stammmitte → Standplatz in Feldern (heute Raycast auf die Krone, sammeln3d); null = noch unbekannt → bisheriger Rückfallwert */
  /** wie tief die Klinge in die Rinde reicht (Felder ab der Stammachse), gesehen aus Richtung (px, py); null = noch nicht geladen. DreiDarsteller: Strahl auf die Krone; Godot: stelle_bereit {versatz} */
  stelleVersatz(id: string, px?: number, py?: number): number | null;
  /** Modell der Stelle geladen? (Tests, Ladeanzeige; Godot: stelle_bereit) */
  stelleGeladen(id: string): boolean;
  bodenDing(id: number, bild: string | null, modell: string | null, x: number, y: number): void;   // Beute am Boden: bild/modell = Gegenstands-id g (kein Pfad); Name bleibt HTML-Schild
  bodenDingWeg(id: number): void;
  marke(x: number, y: number): void; markeWeg(): void; // Laufmarke
  /* ── Effekte ── */
  geschoss(art: "pfeil" | "bolzen" | "zauber" | "feuer", von: string, nach: string, ms: number): void;
  effekt(art: string, x: number, y: number, o?: Record<string, unknown>): void;  // spezialfx (wirbelwind, arkansiegel …), Boss-Ansagen, Lichtsäule, Splitter
  wackeln(staerke: number): void;
  wetter(art: "schnee" | "aus", staerke?: number): void;
  /* ── Minikarte ── */
  /** Untergrund der Minikarte in diese Leinwand (heute motor.karteZeichnen). Drei: malt die Welt von oben hinein.
   *  Godot: leert die Leinwand (durchsichtig), meldet karte{r: Rechteck des Kreises .rund, felder: felder/1,5} und zeichnet den Untergrund
   *  darunter; Symbole/Marken malt JS danach wie heute auf dieselbe Leinwand (danach()), Drehung per CSS wie heute (Entscheidung 11.12.). */
  karteZeichnen(ziel: HTMLCanvasElement, felder: number, danach?: () => void): void;
}

/*
 * PROTOKOLL GodotDarsteller (JSON-Text, je Bild gebündelt in EINER Nachricht {"b":[Befehl,…]}; Umsetzung: godot/godotdarsteller.ts)
 *
 * Seite → Godot  (postMessage)
 *   {t:"start", x,y}  {t:"springen", x,y}  {t:"mitte", x,y}  {t:"stimmung", e}  {t:"dach", an}  {t:"ausbau", marken:[…]}
 *   {t:"fig", id, a:FigurArt, h}  {t:"fs", id, x,y}  {t:"fb", id, wx,wz}  {t:"fz", id, z}  {t:"fa", id, was:"angriff"|"einmal"|"spezial"|"beil"|"werken"|"angeln"|"trinken"|"sterben"|"teleport"|"ankunft"|"aufladen"|"richten"|"flug"|"beilweg"|"teile"{teile}|"stil"{nr}, …}
 *   {t:"fsicht", id, an}  {t:"fweg", id}
 *   {t:"st", id, m, x,y, …}  {t:"stz", id, leer,moment,aktiv}  {t:"stweg", id}  {t:"bd", id, bild, modell, x,y}  {t:"bdweg", id}
 *   Quest-Dinge (App): st-Kennungen „quest:stamm“ (Sperrstamm, mass = Länge, dreh), „quest:zaun“/„quest:ruten“/„quest:ring“ (form; stz leer = geflickt, aktiv = leuchtet), „deko:<id>“ (glb url, Maßstab mass, schweben = Höhe an der Wand); Effekt fx „pfeil“ {an, winkel, abstand} am Fuß des Helden (Zielpfeil der Quest)
 *   {t:"marke", x,y | null}  {t:"gesch", art, von, nach, ms}  {t:"fx", art, x,y, o}  {t:"wackeln", s}  {t:"wetter", art, s}  {t:"karte", r:[x,y,b,h]|null, felder}
 *
 * Godot → Seite  (js("__darsteller.…"))
 *   bild({g, n, a, kam:[16], w, h})    je Bild: gieren, neigen, abstand, Sicht-Projektion (kam[i*4+j] = Spalte i, Zeile j von
 *                                      cam.get_camera_projection() * Projection(cam.get_camera_transform().affine_inverse())), w/h = Seitengröße in CSS-Pixeln
 *                                      → aufEbene() rechnet in JS (geprüft gleich Camera3D.unproject_position)
 *   tipp({px,py, boden:{x,z}|null, fig:[{art,id}]})      Tipp in die Welt → beimKlick bzw. Ziel (Treffer-Paket)
 *   lang({px,py, boden, fig})          langes Drücken ≥ 450 ms, < 10 px → beimLang → menueBei() Original
 *   fertig({id, dauer:{clip:ms}})      Figur geladen: Clip-Längen (für beilHieb/werken/sterben-Rückgaben), setzt Figur.geladen
 *   stelle_bereit({id, versatz})       Stelle geladen: Abstand Stamm → Standplatz in Feldern (stelleVersatz)
 *   geladen({weit})                    Chunks um den Helden fertig (ladeschirm aus)
 *
 * Treffer-Paket: Godot macht den Strahltest im selben Bild, in dem der Finger lag; GodotDarsteller legt es ab, und boden()/figurenAm()
 * antworten für genau diesen (px,py) daraus. So bleibt menueBei() in spielwelt.ts wortgleich.
 *
 * Verteilung (Vorschlag)
 *   A  Systeme/Client:  DreiDarsteller herauslösen (spielwelt.ts, quest3d, sammeln3d, handwerk3d, kampf3d, mitspieler, schiffe3d → nur Darsteller); Web unverändert, Tests grün
 *   B  Godot-WebView:   GodotDarsteller + Bündelung + App-Fassung des Clients (build.mjs-Eintrag) + Plugin iOS
 *   C  Godot-Lead:      Empfänger in Godot (welt/figuren): Nachrichten → vorhandene Figuren, Stellen, Effekte; Treffer-Paket; bild()-Takt
 *   D  Godot-HUD:       Minikarte im Rechteck; Ausweich-Schilder im Original-Stil
 *   E  Android / Desktop (Mac WebKit, Windows WebView2): Plugin je Plattform mit derselben GDScript-Schnittstelle wie WebAnsicht
 */
