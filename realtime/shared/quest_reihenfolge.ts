/*
 * Riftmere – empfohlene Reihenfolge der Quests (Leitstelle 02.12., für die Sortierung „Empfohlene Reihenfolge“ im Questbuch; die Sortierung baut die Oberfläche).
 * Nach Voraussetzungen (jede Quest steht hinter allen, die sie verlangt), dann nach Heldenlevel und Berufsstufen, dann nach Weg und Region:
 * Waldmark und Umgebung → Weidenhain und Süden → Küste und Kielmund → Raben-Trilogie → Graufurt, Ostufer, Grauwacht → Glutsande → Hochlande und Steinhag → Ockerlande.
 * Einsteiger-Aufgaben (QuestDef.einsteiger, Ankerholm) zählen nicht als Quest und stehen nicht in der Liste. Test: test/reihenfolge.test.mjs.
 */
export const EMPFOHLEN: string[] = [
  /* Waldmark: Einstieg und erste Berufe */
  "die_gesperrte_strasse", "nordwald_waldsaebel", "waldmark_sehnen_fuer_den_wachturm", "osthof_die_muehle_steht_still", "osthof_der_stille_rain",
  "nordwald_das_wappen_mit_dem_turm",
  /* Weidenhain und der nahe Süden (Berufe bis Stufe 15) */
  "weidenhain_schilf_und_schnur", "waldmark_miras_rezeptbuch", "heckenhof_schafe_zaehlen", "heckenhof_saat_und_kraehen", "weidenhain_wasser_auf_die_muehle",
  "weidenhain_der_wegstein", "weidenhain_fuer_die_wacht", "waldmark_die_taverne_oeffnet", "summweide_der_verschwundene_stock", "kreuzstein_licht_am_kreuzstein", "schilfsee_der_alte_hecht",
  "erlengrund_klemmende_saege", "lehmfurt_die_furt", "weidenhain_briefe_nach_sueden",
  /* Westmark und Küste (Heldenlevel 15–25) */
  "obstwiesen_fallobst", "kueste_die_suedstrasse", "westmark_das_rote_banner", "kueste_der_kraeuterhof", "kueste_netze_fuer_die_moewenbucht",
  "kielmund_lichter_im_nebel", "kielmund_brief_des_ratsherrn", "kielmund_kiel_auf_stapel", "kielmund_suppe_fuer_die_altstadt", "kueste_das_leuchtfeuer",
  "erlengrund_der_graupelz", "nordwald_hartwigs_eibenbogen", "weidenhain_der_stab_der_linde",
  /* Raben-Trilogie (Heldenlevel 30) und das Wrack */
  "rabenmoor_schwarze_federn", "rabenmoor_was_die_lichter_wissen" /* Etappe 2: Lichtergrotte */, "aschenwerth_gesang_der_spiralsteine", "rabengrund_der_oberste", "kueste_was_das_wrack_verschweigt",
  /* Graufurt, Ostufer, Grauwacht (Heldenlevel 35–45) */
  "graufurt_die_faehrkette", "graufurt_wels_im_trueben", "ostufer_das_gruene_licht", "festland_karte_des_boten", "grauwacht_der_weg", "heidrast_mettes_schafe",
  "pechtann_drei_wildschweine", "pechtann_die_verlorenen_harzeimer", "grauwacht_ruhelose_graeber", "grauwacht_die_glocke",
  /* Glutsande und das Ende der Grauwacht-Geschichte */
  "glutsande_ende_des_grases", "grauwacht_fahnenflucht", "grauwacht_grab_des_hauptmanns", "glutsande_salz_und_feuer",
  /* Hochlande und Steinhag (Heldenlevel 45) */
  "hochlande_ueber_den_pass", "steinhag_dieb_vom_bergmarkt", "steinhag_die_burgwache", "steinhag_eintopf_fuer_die_kumpel", "hochlande_kaese_fuer_die_passwacht",
  /* Ockerlande, Tempel und die schweren Hochland-Quests (Heldenlevel 45–55) */
  "ockerlande_die_karawanenstrasse", "glutsande_versandeter_tempel", "hochlande_tiefer_als_erlaubt", "hochlande_einsiedler_vom_spiegelsee",
  "ockerlande_wasser_fuer_dornhag", "ockerlande_der_tafelberg", "hochlande_hueter_der_hochlande", "glutsande_der_strom_traegt",
];
/** Platz in der empfohlenen Reihenfolge (1 = zuerst); Quests, die (noch) nicht in der Liste stehen, kommen ans Ende */
export const empfohlen = (id: string): number => { const i = EMPFOHLEN.indexOf(id); return i < 0 ? EMPFOHLEN.length + 1 : i + 1; };
