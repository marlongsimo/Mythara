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
def jobs_hoch2():
    J = []
    for L in SHORTS2.values():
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
        fmt, out, n = sys.argv[2], sys.argv[3], int(sys.argv[4]); OUT = out; J = (jobs_hoch2() if os.environ.get("NEU") else jobs_hoch()) if fmt == "hoch" else jobs(fmt, out, n)
        J.sort(key=lambda j: -j["sek"]); buckets = [[] for _ in range(n)]; last = [0] * n
        for j in J: k = last.index(min(last)); buckets[k].append(j); last[k] += j["sek"] + 15
        for k, b in enumerate(buckets): json.dump(b, open(f"{out}/jobs{k}.json", "w"), indent=1)
        print([round(x) for x in last])
