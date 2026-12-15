"""Trailer „Die Wacht ruft“ (Etappe 1): Schnittliste + Aufnahmeaufträge.
python3 plan.py jobs <quer|hoch> <ausgabeordner> <n>   → schreibt n Auftragsdateien (rec.cjs), je Auftrag eigener Prozess
Schnittlänge je Segment = Vielfache eines Taktschlags (B = 60/99,4 s)."""
import sys, json, os
B = 0.60333
OUT = ''
def beats(n): return round(n * B, 4)
# (id, szene, shot, ab (Handlungsbeginn in s), Schläge, Text)
QUER = [
 ("e1", "riss", "nacht", 0.0, 10, "wacht"),
 ("e2", "riss", "haende", 11.0, 7, None),
 ("e3", "riss", "saeule", 15.0, 6, None),
 ("j1", "aufbruch", "hervor", 6.0, 6, "jagd"),
 ("j2", "aufbruch", "runa", 11.0, 6, None),
 ("j3", "aufbruch", "auftrag", 15.0, 5, None),
 ("j4", "hinterhalt", "ansturm", 9.0, 4, None),
 ("j5", "hinterhalt", "erster", 11.2, 6, None),
 ("w1", "etappe1_waffen", "sichel", 0.6, 13, "sichel"),
 ("w2", "etappe1_waffen", "speer", 0.6, 13, "speer"),
 ("w3", "etappe1_waffen", "buch", 0.6, 13, "buch"),
 ("w4", "etappe1_waffen", "bogen", 0.6, 13, "bogen"),
 ("b1", "etappe1_bosse", "sand_auftritt", 0.0, 10, "bosse"),
 ("b2", "etappe1_bosse", "sand_kampf", 1.0, 13, "sand"),
 ("b3", "etappe1_bosse", "turm_auftritt", 0.0, 9, None),
 ("b4", "etappe1_bosse", "turm_kampf", 1.0, 13, "turm"),
 ("r1", "reise", "", 3.0, 10, "reise"),
 ("f1", "fuchs_erscheinen", "", 3.0, 8, "gruender"),
 ("f2", "fuchs_schluss", "", 2.0, 8, "anmelden"),
 ("z1", "riss", "weite", 24.0, 17, "ende"),
]
# Hochkant-Clips (Shorts/TikTok, 1080×1920): Hook zuerst, schnelle Schnitte, Endtafel 2,4 s
SHORTS = {
 "jagd": [("jagd1", "hinterhalt", "erster", 11.2, 6, "jagd"), ("jagd2", "aufbruch", "runa", 11.0, 5, None), ("jagd3", "aufbruch", "auftrag", 15.0, 5, None),
          ("jagd4", "hinterhalt", "ansturm", 9.0, 4, None), ("jagd5", "hinterhalt", "letzter", 17.0, 6, None), ("jagd6", "riss", "weite", 24.0, 5, "ende")],
 "waffen": [("waf1", "etappe1_waffen", "speer", 3.6, 7, "speer"), ("waf2", "etappe1_waffen", "buch", 3.6, 7, "buch"), ("waf3", "etappe1_waffen", "bogen", 3.6, 7, "bogen"),
            ("waf4", "etappe1_waffen", "sichel", 3.6, 7, "sichel"), ("waf5", "riss", "weite", 24.0, 5, "ende")],
 "bosse": [("bos1", "etappe1_bosse", "sand_kampf", 4.6, 8, "sand"), ("bos2", "etappe1_bosse", "sand_auftritt", 1.0, 6, None), ("bos3", "etappe1_bosse", "turm_kampf", 3.6, 8, "turm"),
           ("bos4", "etappe1_bosse", "turm_auftritt", 1.0, 6, None), ("bos5", "riss", "weite", 24.0, 5, "ende")] }
# Neue Shorts (Themen, Hook in den ersten Sekunden, klarer CTA am Ende); nur bestehende, bereits öffentliche Inhalte
SHORTS2 = {
 "boss": [("bo1", "grumhold", "film_hieb", 12.7, 5, "hookboss"), ("bo2", "grumhold", "ring", 8.0, 4, None), ("bo3", "grumhold", "fels", 9.0, 4, None), ("bo4", "grumhold", "nah", 13.0, 4, None),
          ("bo5", "grumhold", "film_faellt", 23.2, 8, None), ("bo6", "grumhold", "totale", 3.0, 6, "cta")],
 "magie": [("ma1", "rabe", "film_zauber", 3.0, 5, "hookmagie"), ("ma2", "rabe", "rundum", 12.0, 4, None), ("ma3", "rabe", "tief", 15.5, 4, None), ("ma4", "rabe", "erhebt", 8.4, 4, None),
           ("ma5", "rabe", "film_faellt", 23.4, 8, None), ("ma6", "rabe", "totale", 1.0, 6, "cta")],
 "welt": [("we1", "regionen", "", 14.0, 6, "hookwelt"), ("we2", "regionen", "", 0.0, 5, None), ("we3", "regionen", "", 7.0, 5, None), ("we4", "regionen", "", 21.0, 5, None), ("we5", "hauptstaedte", "", 20.0, 6, "cta")],
 "ruhe": [("ru1", "angeln", "", 6.0, 6, "hookruhe"), ("ru2", "holz", "detail", 5.6, 4, None), ("ru3", "angeln", "", 14.0, 5, None), ("ru4", "holz", "aufstieg", 9.8, 8, None), ("ru5", "angeln", "", 18.0, 6, "cta")],
 "fuchs": [("fu1", "fuchs_erscheinen", "", 2.5, 7, "hookfuchs"), ("fu2", "fuchs_abend", "", 4.0, 5, None), ("fu3", "fuchs_stein", "", 3.0, 5, None), ("fu4", "fuchs_schluss", "", 2.0, 8, "cta2")] }
# Kino-Shorts (30–38 s): Cold-Open, Filmkörnung, eigene Farbstimmung je Clip, CTA am Ende
STYLE = {
 "kino_riss":   {"grade": "eq=contrast=1.1:saturation=0.95:brightness=-0.01,colorbalance=rs=-0.05:bs=0.08:rm=-0.03:bm=0.06:rh=-0.02:bh=0.03,vignette=angle=0.5", "grain": 9, "musik": 0},
 "kino_aufbruch": {"grade": "eq=contrast=1.06:saturation=1.15:brightness=0.01,colorbalance=rs=0.04:bs=-0.05:rm=0.05:bm=-0.05:rh=0.04:bh=-0.03,vignette=angle=0.4", "grain": 6, "musik": 12},
 "kino_hinterhalt": {"grade": "eq=contrast=1.18:saturation=1.2:brightness=-0.015,colorbalance=rs=0.02:bs=-0.03:rm=0.03,vignette=angle=0.55", "grain": 4, "musik": 40},
 "kino_fuchs":  {"grade": "eq=contrast=1.05:saturation=1.25:brightness=0.015,colorbalance=rm=-0.02:bm=0.04:gm=0.02,vignette=angle=0.4", "grain": 5, "musik": 24},
 "kino_flug":   {"grade": "eq=contrast=1.04:saturation=1.1,vignette=angle=0.35", "grain": 0, "musik": 24} }
SHORTS3 = {
 "kino_riss": [("kr1", "riss", "saeule", 16.2, 4, "hookriss"), ("kr2", "riss", "nacht", 0.0, 12, None), ("kr3", "riss", "gang", 6.5, 8, "kino1"), ("kr4", "riss", "haende", 11.0, 8, None),
               ("kr5", "riss", "saeule", 15.0, 7, None), ("kr6", "riss", "ankunft", 19.0, 8, "kino2"), ("kr7", "riss", "weite", 24.5, 11, None), ("kr8", "riss", "weite", 31.2, 5, "cta")],
 "kino_aufbruch": [("ka1", "aufbruch", "fuchs", 20.0, 4, "hookaufbruch"), ("ka2", "aufbruch", "morgen", 0.0, 10, None), ("ka3", "aufbruch", "hervor", 6.0, 8, None), ("ka4", "aufbruch", "runa", 11.0, 7, "kauf1"),
                   ("ka5", "aufbruch", "auftrag", 15.0, 6, None), ("ka6", "aufbruch", "weg", 24.0, 14, "kauf2"), ("ka7", "aufbruch", "weg", 32.4, 5, "cta")],
 "kino_hinterhalt": [("kh1", "hinterhalt", "erster", 11.6, 5, "hookhinter"), ("kh2", "hinterhalt", "anmarsch", 0.0, 8, None), ("kh3", "hinterhalt", "lauschen", 6.0, 5, None), ("kh4", "hinterhalt", "ansturm", 9.0, 4, None),
                     ("kh5", "hinterhalt", "erster", 11.2, 6, None), ("kh6", "hinterhalt", "zuschauer", 13.6, 5, None), ("kh7", "hinterhalt", "letzter", 17.0, 8, None), ("kh8", "hinterhalt", "ruhe", 23.0, 6, "cta")],
 "kino_fuchs": [("kf1", "fuchs_erscheinen", "", 5.5, 7, "hookfuchs"), ("kf2", "fuchs_abend", "", 3.0, 8, None), ("kf3", "fuchs_stein", "", 4.0, 7, None), ("kf4", "fuchs_kampf", "", 8.0, 7, None), ("kf5", "fuchs_schluss", "", 2.0, 9, "cta2")],
 "kino_flug": [("kl1", "regionen", "", 14.0, 4, "hookflug"), ("kl2", "hauptstaedte", "", 0.0, 10, None), ("kl3", "hauptstaedte", "", 10.0, 10, None), ("kl4", "hauptstaedte", "", 20.0, 10, None),
               ("kl5", "regionen", "", 0.0, 8, None), ("kl6", "regionen", "", 7.0, 8, None), ("kl7", "regionen", "", 21.0, 5, "cta")] }
SHORTS2.update(SHORTS3)
# TikTok-Werbung ab 14.12.: Spielbild mit Oberfläche (ui=1), Text mittig, CTA „riftmere.de · kostenlos im Browser“ + Gründer-Hinweis
STYLE.update({k: {"grade": "eq=contrast=1.06:saturation=1.12:brightness=0.005,vignette=angle=0.38", "grain": 0, "musik": 24} for k in ("w_download", "w_boss", "w_beute", "w_fuchs")})
SHORTS4 = {
 "w_download": [("wd1", "grumhold", "ring", 9.5, 5, "hookk1"), ("wd2", "gruppenkampf", "", 10.0, 5, "hookk2"), ("wd3", "fuchs_abend", "", 6.0, 5, "hookk3"), ("wd4", "regionen", "", 14.0, 5, None), ("wd5", "gruppenkampf", "", 20.0, 6, "ctaw")],
 "w_boss": [("wb1", "etappe1_werbung", "boss", 0.0, 22, "hookboss2"), ("wb2", "etappe1_werbung", "boss", 13.2, 8, "ctaw")],
 "w_beute": [("wbe1", "etappe1_werbung", "beute", 0.0, 21, "hookbeute"), ("wbe2", "etappe1_werbung", "beute", 12.7, 5, "ctaw")],
 "w_fuchs": [("wf1", "fuchs_erscheinen", "", 5.5, 7, "hookfuchs3"), ("wf2", "fuchs_abend", "", 3.0, 6, "hookfuchs4"), ("wf3", "fuchs_stein", "", 4.0, 5, None), ("wf4", "fuchs_schluss", "", 2.0, 7, "ctaw")] }
SHORTS2.update(SHORTS4)
# Entwickler-Tagebuch (Ich-Form, Texttafeln, echtes Spielbild, Frage am Ende, kein Logo): 5 Clips geplant, 3 mit vorhandenem Material
STYLE.update({"tb1": {"grade": "eq=contrast=1.05:saturation=1.1,vignette=angle=0.3", "grain": 0, "musik": 4, "vol": 0.55},
              "tb2": {"grade": "eq=contrast=1.05:saturation=1.1,vignette=angle=0.3", "grain": 0, "musik": 4, "vol": 0.55},
              "tb3": {"grade": "eq=contrast=1.05:saturation=1.1,vignette=angle=0.3", "grain": 0, "musik": 12, "vol": 0.55}})
SHORTS5 = {
 "tb1": [("tbsplit", "split", "", 0, 30, [("tb1hook", 0, 3), ("tb1lab", 3, 22), ("tb1alt", 11, 22), ("tb1frage", 22, None)])],
 "tb2": [("tb2a", "tagebuch", "boss_modell", 0.0, 12, [("tb2hook", 0, 5), ("tb2n1", 5, 12)]), ("tb2b", "tagebuch", "boss_bewegung", 0.5, 13, [("tb2n2", 1, 13)]),
         ("tb2c", "grumhold", "ring", 8.5, 8, [("tb2n3", 1, 8)]), ("tb2d", "grumhold", "nah", 13.0, 7, None), ("tb2e", "grumhold", "film_faellt", 24.0, 8, "tb2frage")],
 "tb3": [("tb3a", "grumhold", "ring", 9.5, 4, "hooktb3"), ("tb3b", "holz", "aufstieg", 10.8, 5, "tb3n1"), ("tb3c", "angeln", "", 8.0, 5, "tb3n2"), ("tb3d", "regionen", "", 14.0, 5, "tb3n3"),
         ("tb3e", "fuchs_abend", "", 6.0, 5, "tb3n4"), ("tb3f", "gruppenkampf", "", 14.0, 5, None), ("tb3g", "gruppenkampf", "", 22.0, 7, "tb3frage")] }
SHORTS2.update(SHORTS5)
def jobs_tb():
    J = []
    for L in SHORTS5.values():
        for (i, sz, sh, ab, nb, tx) in L:
            if sz == "split": continue
            J.append(dict({"szene": sz, "format": "hoch", "ui": 0 if sz in ("regionen", "tagebuch") else 1, "fps": 30, "sek": beats(nb) + 0.4, "auf": 1.0, "ab": ab, "out": f"{OUT}/{i}-hoch"}, **({"shot": sh} if sh else {})))
    for nm, ex in (("tbalt", "alt=1"), ("tbneu", "")):
        J.append(dict({"szene": "tagebuch", "format": "quer", "ui": 0, "fps": 30, "sek": beats(30) + 0.4, "auf": 1.0, "ab": 0.0, "shot": "modell", "out": f"{OUT}/{nm}-quer"}, **({"extra": ex} if ex else {})))
    return J
STYLE.update({k: {"grade": "eq=contrast=1.05:saturation=1.1,vignette=angle=0.3", "grain": 0, "musik": 4, "vol": 0.55} for k in ("tb4", "tb5")})
SHORTS6 = {
 "tb4": [("tg1", "tagebuch2", "i_strand", 1.0, 5, "hooksack"), ("tg2", "tagebuch2", "i_arvid", 2.0, 5, "sack1"), ("tg3", "tagebuch2", "i_tod", 0.8, 9, [("sack2a", 0, 4), ("sack2b", 4, 9)]),
         ("tg4", "tagebuch2", "i_hauke", 2.0, 5, "sack3"), ("tg5", "tagebuch2", "i_arvid", 4.5, 5, "sack4"), ("tg6", "tagebuch2", "i_merle", 2.0, 5, "sack5"), ("tg7", "tagebuch2", "i_telse", 2.0, 5, "sack6"),
         ("tg8", "tagebuch2", "i_strand", 4.0, 5, "sack7"), ("tg9", "tagebuch2", "i_strand", 6.0, 4, "sack8"), ("tg10", "tagebuch2", "i_telse", 5.0, 6, "sackfrage")],
 "tb5": [("ts1", "plan", "", 0, 11, "hookstadt"), ("ts2", "tagebuch2", "s_kran", 0.0, 14, "stadt1"), ("ts3", "tagebuch2", "s_nah", 1.0, 13, [("stadt2", 0, 6), ("stadtfrage", 6, None)])] }
SHORTS2.update(SHORTS6)
def jobs_tb2():
    return [{"szene": sz, "format": "hoch", "ui": 0, "fps": 30, "sek": beats(nb) + 0.4, "auf": 1.0, "ab": ab, "shot": sh, "out": f"{OUT}/{i}-hoch"} for L in SHORTS6.values() for (i, sz, sh, ab, nb, tx) in L if sz != "plan"]
# Nachtläufe (ab 10.12.): je Clip eigene Einträge, hier die Clips des 10.12.
STYLE.update({"n1011": {"grade": "eq=contrast=1.06:saturation=1.1,vignette=angle=0.35", "grain": 0, "musik": 12, "vol": 0.7},
              "n1012": {"grade": "eq=contrast=1.06:saturation=1.12,vignette=angle=0.35", "grain": 0, "musik": 24, "vol": 0.7}})
SHORTS7 = {
 "n1011": [("fb1", "nacht_boss", "boss", 0.0, 30, [("hookfrost", 0, 4), ("frost1", 4, 8), ("frost2", 8.5, 12.5), ("frost3", 20.5, 26)]), ("fb2", "nacht_boss", "boss", 18.1, 15, "ctaf")],
 "n1012": [("kc1", "kochen", "", 2.0, 8, "hookkoch"), ("kc2", "kochen", "", 5.0, 7, "koch1"), ("kc3", "kochen", "", 9.0, 6, None), ("kc4", "kochen", "", 14.5, 8, "koch2"), ("kc5", "kochen", "", 19.0, 7, "koch3"), ("kc6", "kochen", "", 17.5, 9, "ctaf")] }
SHORTS2.update(SHORTS7)
# Levelguide Kochen (Wiki wiki/levelguide/kochen.html, Stufen und Orte aus den Spieldaten; XP/h absichtlich nicht gezeigt)
STYLE["n1012b"] = {"grade": "eq=contrast=1.06:saturation=1.1,vignette=angle=0.35", "grain": 0, "musik": 12, "vol": 0.7}
SHORTS7["n1012b"] = [("kc3", "kochen", "", 9.0, 4, "hooklg"), ("kc1", "kochen", "", 2.0, 5, "lg1"), ("kc2", "kochen", "", 5.0, 5, "lg2"), ("kc4", "kochen", "", 14.5, 5, "lg3"), ("kc5", "kochen", "", 19.0, 5, "lg4"),
                     ("kc3", "kochen", "", 9.0, 5, "lg5"), ("kc1", "kochen", "", 2.0, 5, "lg6"), ("kc2", "kochen", "", 5.0, 5, "lgtip"), ("kc6", "kochen", "", 17.5, 7, "ctaf")]
SHORTS2.update(SHORTS7)
# Levelguide Kochen 1–100 an fünf Feuerstellen (echte Kochbewegung, Szene kochorte; Stufen/Fische aus wiki/levelguide/kochen.html, Maximalstufe 100)
STYLE["n1012c"] = {"grade": "eq=contrast=1.06:saturation=1.12,vignette=angle=0.35", "grain": 0, "musik": 12, "vol": 0.7}
KOCH = [("lk1", "feuer_rabenmoor", "fisch_bachling_gebraten"), ("lk2", "feuer_ankerholm", "fisch_muehlbarsch_gebraten"), ("lk3", "feuer_moewenbucht", "fisch_moorhecht_gebraten"),
        ("lk4", "feuer_osthang", "fisch_wels_gebraten"), ("lk5", "feuer_weidenhain", "fisch_glutwels_gebraten"), ("lk6", "feuer_weidenhain", "fisch_glutwels_gebraten")]
SHORTS7["n1012c"] = [("lk1", "kochorte", "", 0.5, 9, [("hooklg2", 0, 5), ("lkk1", 5, 9)]), ("lk2", "kochorte", "", 0.5, 9, "lkk2"), ("lk3", "kochorte", "", 0.5, 9, "lkk3"), ("lk4", "kochorte", "", 0.5, 9, "lkk4"),
                     ("lk5", "kochorte", "", 0.5, 9, "lkk5"), ("lk6", "kochorte", "", 5.0, 7, "ctaf")]
SHORTS2.update(SHORTS7)
def jobs_koch():
    return [{"szene": "kochorte", "format": "hoch", "ui": 1, "fps": 30, "sek": 9 * B + 0.4 if i != "lk6" else 7 * B + 0.4, "auf": 1.0, "ab": 0.5 if i != "lk6" else 5.0, "extra": f"ort={o}&rezept={r}", "out": f"{OUT}/{i}-hoch"} for (i, o, r) in KOCH]
# Tagebuch 11.12.: „Ich habe Weltobjekte abgespeckt“ (#355, Dreieckszahlen aus den glb-Dateien gemessen): Holzstapel 5.955→1.500, Kutsche 5.884→2.500, Fähre 12.536→3.000
STYLE["n1101"] = {"grade": "eq=contrast=1.05:saturation=1.1,vignette=angle=0.3", "grain": 0, "musik": 4, "vol": 0.55}
SHORTS7["n1101"] = [("tgA", "split", "", 0, 10, [("tg_hook", 0, 5), ("lab_holz", 0, 10), ("tg_jetzt", 5, 7.5), ("tg_gleich", 7.5, 10)]), ("tgB", "split", "", 0, 10, [("tg_draht", 0, 10), ("lab_holz", 0, 10)]),
                    ("tgC", "split", "", 0, 10, [("lab_kutsche", 0, 10), ("tg_kutsche", 0, 4)]), ("tgD", "split", "", 0, 14, [("lab_faehre", 0, 14), ("tg_faehre", 0, 4), ("tg_16", 4.5, 9), ("tgfrage", 9.5, None)])]
SHORTS2.update(SHORTS7)
OBJ = [("hsa", "holzstapel_alt", ""), ("hsn", "holzstapel_neu", ""), ("hda", "holzstapel_alt", "&draht=1"), ("hdn", "holzstapel_neu", "&draht=1"), ("kda", "kutsche_alt", "&draht=1"), ("kdn", "kutsche_neu", "&draht=1"),
       ("fda", "faehre_alt", "&draht=1"), ("fdn", "faehre_neu", "&draht=1")]
def jobs_obj():
    return [{"szene": "modellschau", "shot": "modell", "format": "quer", "ui": 0, "fps": 30, "sek": (14 if i.startswith("fd") else 10) * B + 0.4, "auf": 1.0, "ab": 1.0, "extra": f"glb=medien/tmp/{g}.glb{d}", "out": f"{OUT}/{i}-quer"} for (i, g, d) in OBJ]
# Tagebuch 15.12. abends: Wegelagerer-Schleuderer 12.034→1.092 und Schlammkröte 14.015→996 Dreiecke (gemessen aus den glb-Dateien, alt aus Commit 6666b48e43), Szene modellschau
STYLE["n1502"] = {"grade": "eq=contrast=1.05:saturation=1.1,vignette=angle=0.3", "grain": 0, "musik": 4, "vol": 0.55}
SHORTS7["n1502"] = [("tgA", "split", "", 0, 10, [("t2_hook", 0, 5), ("lab_weg", 0, 10), ("t2_jetzt", 5, 7.5), ("t2_warum", 7.5, 10)]), ("tgB", "split", "", 0, 10, [("tg_draht", 0, 10), ("lab_weg", 0, 10)]),
                    ("tgC", "split", "", 0, 10, [("lab_kroete", 0, 10), ("t2_kroete", 0, 4)]), ("tgD", "split", "", 0, 12, [("lab_kroete", 0, 12), ("tg_draht", 0, 4), ("t2frage", 5, None)])]
SHORTS2.update(SHORTS7)
OBJ2 = [("wa", "wegelagerer_schleuder3d_alt", ""), ("wn", "wegelagerer_schleuder3d_neu", ""), ("wda", "wegelagerer_schleuder3d_alt", "&draht=1"), ("wdn", "wegelagerer_schleuder3d_neu", "&draht=1"),
        ("ka", "schlammkroete3d_alt", ""), ("kn", "schlammkroete3d_neu", ""), ("kda", "schlammkroete3d_alt", "&draht=1"), ("kdn", "schlammkroete3d_neu", "&draht=1")]
def jobs_obj2():
    return [{"szene": "modellschau", "shot": "modell", "format": "quer", "ui": 0, "fps": 30, "sek": 12 * B + 0.4, "auf": 1.0, "ab": 1.0, "extra": f"glb=medien/tmp/{g}.glb{d}", "out": f"{OUT}/{i}-quer"} for (i, g, d) in OBJ2]
# Filmischer Clip 11.12. abends: Wegstein-Reise und Stufenaufstieg (Schau-Szenen reise, levelup)
STYLE["n1102"] = {"grade": "eq=contrast=1.07:saturation=1.12,colorbalance=rm=0.02:bm=-0.02,vignette=angle=0.4", "grain": 5, "musik": 0, "vol": 0.7}
SHORTS7["n1102"] = [("fk1", "reise", "", 8.0, 4, "hookfilm"), ("fk2", "reise", "", 0.0, 14, [("film1", 1, 8)]), ("fk3", "levelup", "", 2.0, 10, [("film2", 1, 8)]), ("fk4", "levelup", "", 8.0, 8, None), ("fk6", "levelup", "", 12.0, 8, "ctaf")]
SHORTS2.update(SHORTS7)
def jobs_f():
    return [{"szene": sz, "format": "hoch", "ui": 0, "fps": 30, "sek": nb * B + 0.4, "auf": 1.0, "ab": ab, "out": f"{OUT}/{i}-hoch"} for (i, sz, sh, ab, nb, tx) in SHORTS7["n1102"]]
# Werbe-Clip 12.12. morgens: „Zeig, was du trägst“ (Mitspieler sehen die Ausrüstung, #383), Szene parade
STYLE["n1201"] = {"grade": "eq=contrast=1.06:saturation=1.12,vignette=angle=0.38", "grain": 0, "musik": 24, "vol": 0.7}
SHORTS7["n1201"] = [("pa1", "parade", "parade", 0.0, 35, [("hookparade", 0, 4), ("parade1", 5, 12), ("parade2", 12.5, 20)]), ("pa2", "parade", "parade", 21.0, 10, "ctaf")]
SHORTS2.update(SHORTS7)
def jobs_p():
    return [{"szene": "parade", "shot": "parade", "format": "hoch", "ui": 0, "fps": 30, "sek": nb * B + 0.4, "auf": 1.0, "ab": ab, "out": f"{OUT}/{i}-hoch"} for (i, sz, sh, ab, nb, tx) in SHORTS7["n1201"]]
# Tagebuch 12.12. abends: „Ich habe die ganze Welt neu geordnet“ (#377), Überflüge über neue Orte auf der Blumeninsel (Szene flugort); Ortsnamen sind vorläufig und werden nicht genannt
STYLE["n1202"] = {"grade": "eq=contrast=1.05:saturation=1.1,vignette=angle=0.3", "grain": 0, "musik": 4, "vol": 0.55}
FLUG = [("fl1", 7735, 5586, 0.0, 9), ("fl2", 7452, 5812, 0.0, 9), ("fl3", 7328, 5823, 0.0, 9), ("fl4", 7498, 5739, 0.0, 9), ("fl5", 7735, 5586, 4.0, 7)]
SHORTS7["n1202"] = [("fl1", "flugort", "flug", 0.0, 9, "hooktd"), ("fl2", "flugort", "flug", 0.0, 9, "td2"), ("fl3", "flugort", "flug", 0.0, 9, "td3"), ("fl4", "flugort", "flug", 0.0, 9, "td4"), ("fl5", "flugort", "flug", 4.0, 7, "tdfrage")]
SHORTS2.update(SHORTS7)
def jobs_td():
    return [{"szene": "flugort", "shot": "flug", "format": "hoch", "ui": 0, "fps": 30, "sek": nb * B + 0.4, "auf": 1.0, "ab": ab, "extra": f"x={x}&z={z}", "out": f"{OUT}/{i}-hoch"} for (i, x, z, ab, nb) in FLUG]
# Skilling-Guide 14.12.: Holzfällerei, fünf Bäume an fünf Orten (Szene holzorte; Level aus shared/holz.ts, Orte aus wiki/levelguide/holzfaellerei.html; Tannen fehlen, weil sie die Kamera verdecken)
STYLE["n1401"] = {"grade": "eq=contrast=1.06:saturation=1.12,vignette=angle=0.35", "grain": 0, "musik": 12, "vol": 0.7}
HOLZ = [("wk1", "eiche", 6499, 6381, 10, "w=4.0"), ("wk2", "eibe", 6212, 7141, 35, ""), ("wk3", "moorweide", 6333, 6692, 45, ""), ("wk4", "kernbaum", 7207, 6935, 65, ""), ("wk5", "weltenbaum", 6399, 7011, 100, ""), ("wk6", "weltenbaum", 6399, 7011, 100, "w=3.2")]
SHORTS7["n1401"] = [("wk1", "holzorte", "", 3.0, 9, [("hooklh", 0, 5), ("lh1", 5, 9)]), ("wk2", "holzorte", "", 3.0, 9, "lh2"), ("wk3", "holzorte", "", 3.0, 9, "lh3"), ("wk4", "holzorte", "", 3.0, 9, "lh4"), ("wk5", "holzorte", "", 3.0, 9, "lh5"), ("wk6", "holzorte", "", 8.0, 7, "ctaf")]
SHORTS2.update(SHORTS7)
def jobs_h():
    return [{"szene": "holzorte", "format": "hoch", "ui": 1, "fps": 30, "sek": (7 if i == "wk6" else 9) * B + 0.4, "auf": 1.0, "ab": 8.0 if i == "wk6" else 3.0, "extra": f"art={a}&x={x}&y={y}&stufe={st}" + ("&" + w if w else ""), "out": f"{OUT}/{i}-hoch"} for (i, a, x, y, st, w) in HOLZ]
# Skilling-Guide 15.12. morgens: Fischen, fünf Fische an fünf Orten (Szene fischorte; Level aus shared/fischen.ts, Orte aus wiki/levelguide/fischen.html; nur Angelrute, Reusen-Fische fehlen)
STYLE["n1501"] = {"grade": "eq=contrast=1.06:saturation=1.12,vignette=angle=0.35", "grain": 0, "musik": 12, "vol": 0.7}
FISCH = [("fi1", "muehlgraben_1", "bachling", 1), ("fi2", "muehlgraben_unten_1", "muehlbarsch", 10), ("fi3", "leuchtturm_klippe_1", "klippenbarsch", 35), ("fi4", "faehrhafen_1", "wels", 45), ("fi5", "fischerzunft_silberbarsch_1", "silberbarsch", 70)]
SHORTS7["n1501"] = [("fi1", "fischorte", "", 4.0, 10, [("hooklf", 0, 5), ("lf1", 5, 10)]), ("fi2", "fischorte", "", 4.0, 9, "lf2"), ("fi3", "fischorte", "", 4.0, 9, "lf3"), ("fi4", "fischorte", "", 4.0, 9, "lf4"), ("fi5", "fischorte", "", 4.0, 9, "lf5"), ("fi6", "fischorte", "", 21.0, 7, "ctaf")]
SHORTS2.update(SHORTS7)
def jobs_fi():
    J = [{"szene": "fischorte", "format": "hoch", "ui": 1, "fps": 30, "sek": (10 if i == "fi1" else 9) * B + 0.4, "auf": 1.0, "ab": 4.0, "extra": f"stelle={s}&fisch={f}&stufe={st}", "out": f"{OUT}/{i}-hoch"} for (i, s, f, st) in FISCH]
    J.append({"szene": "fischorte", "format": "hoch", "ui": 1, "fps": 30, "sek": 7 * B + 0.4, "auf": 1.0, "ab": 21.0, "extra": "stelle=fischerzunft_silberbarsch_1&fisch=silberbarsch&stufe=70", "out": f"{OUT}/fi6-hoch"}); return J
# Bosskampf 14.12. morgens: Grauer Hauptmann (Gruft), Szene nacht_boss ?boss=grauer_hauptmann
STYLE["n1402"] = {"grade": "eq=contrast=1.06:saturation=1.1,vignette=angle=0.35", "grain": 0, "musik": 12, "vol": 0.7}
SHORTS7["n1402"] = [("gh1", "nacht_boss", "boss", 0.0, 30, [("hookgh", 0, 4), ("gh1", 4, 8), ("gh2", 20.5, 26)]), ("gh2", "nacht_boss", "boss", 18.1, 15, "ctaf")]
SHORTS2.update(SHORTS7)
def jobs_gh():
    return [{"szene": "nacht_boss", "shot": "boss", "format": "hoch", "ui": 1, "fps": 30, "sek": nb * B + 0.4, "auf": 1.0, "ab": ab, "extra": "boss=grauer_hauptmann", "out": f"{OUT}/{i}-hoch"} for (i, sz, sh, ab, nb, tx) in SHORTS7["n1402"]]
def jobs_n():
    return [dict({"szene": sz, "format": "hoch", "ui": 1, "fps": 30, "sek": beats(nb) + 0.4, "auf": 1.0, "ab": ab, "out": f"{OUT}/{i}-hoch"}, **({"shot": sh} if sh else {})) for L in SHORTS7.values() for (i, sz, sh, ab, nb, tx) in L]
def jobs_hoch4():
    return [dict({"szene": sz, "format": "hoch", "ui": 0 if sz == "regionen" else 1, "fps": 30, "sek": beats(nb) + 0.4, "auf": 1.0, "ab": ab, "out": f"{OUT}/{i}-hoch"}, **({"shot": sh} if sh else {}))
            for L in SHORTS4.values() for (i, sz, sh, ab, nb, tx) in L if sz != "phone"]
def jobs_hoch2():
    J = []
    for L in (SHORTS3 if os.environ.get('NEU') == '3' else SHORTS2).values():
        for (i, sz, sh, ab, nb, tx) in L:
            j = {"szene": sz, "format": "hoch", "ui": 0, "fps": 30, "sek": beats(nb) + 0.4, "auf": 1.0, "ab": ab, "out": f"{OUT}/{i}-hoch"}
            if sh: j["shot"] = sh
            J.append(j)
    return J
def jobs_hoch():
    return [{"szene": sz, "format": "hoch", "ui": 0, "fps": 30, "sek": beats(nb) + 0.4, "auf": 1.0, "ab": ab, "shot": sh, "extra": "hfov=1.7", "out": f"{OUT}/{i}-hoch"} for L in SHORTS.values() for (i, sz, sh, ab, nb, tx) in L]
def jobs(fmt, out, n):
    J = []
    for (i, sz, sh, ab, nb, tx) in QUER:
        j = {"szene": sz, "format": fmt, "ui": 0, "fps": 30, "sek": beats(nb) + 0.4, "auf": 1.0, "out": f"{out}/{i}-{fmt}", "ab": ab}
        if sh: j["shot"] = sh
        J.append(j)
    return J
if __name__ == "__main__":
    if sys.argv[1] == "jobs":
        fmt, out, n = sys.argv[2], sys.argv[3], int(sys.argv[4]); OUT = out; J = (jobs_fi() if os.environ.get("NEU") == "16" else jobs_obj2() if os.environ.get("NEU") == "15" else jobs_gh() if os.environ.get("NEU") == "14" else jobs_h() if os.environ.get("NEU") == "13" else jobs_td() if os.environ.get("NEU") == "12" else jobs_p() if os.environ.get("NEU") == "11" else jobs_f() if os.environ.get("NEU") == "10" else jobs_obj() if os.environ.get("NEU") == "9" else jobs_koch() if os.environ.get("NEU") == "8" else jobs_n() if os.environ.get("NEU") == "7" else jobs_tb2() if os.environ.get("NEU") == "6" else jobs_tb() if os.environ.get("NEU") == "5" else jobs_hoch4() if os.environ.get("NEU") == "4" else jobs_hoch2() if os.environ.get("NEU") else jobs_hoch()) if fmt == "hoch" else jobs(fmt, out, n)
        J.sort(key=lambda j: -j["sek"]); buckets = [[] for _ in range(n)]; last = [0] * n
        for j in J: k = last.index(min(last)); buckets[k].append(j); last[k] += j["sek"] + 15
        for k, b in enumerate(buckets): json.dump(b, open(f"{out}/jobs{k}.json", "w"), indent=1)
        print([round(x) for x in last])
