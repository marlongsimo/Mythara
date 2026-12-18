"""Erzeugt realtime/welt/bibliothek/stile.json (Design-Overhaul): Stil je Region (Wand, Deckung der eigenen
Gebäudepipeline), Bauplan-Familien und die Zuordnung Objektart -> Modell aus den eigenen Pipelines
(Natur, Props, Mauer- und Brückenbaukasten; werkzeug/welt/stil_huellen/objekte_zuordnung.py).
Aufruf: python3 -I werkzeug/welt/stile_erzeugen.py <pfad-zu-stile.json> <objekt_alle.json aus objekte_zuordnung.py>"""
import json, sys
ziel, ZU = sys.argv[1:3]
S = {  # Häuser aus der eigenen Gebäudepipeline (Julian 15.12.: je Region einheitlich eine Wandart und eine Deckung)
 'grenzland':   {'name': 'Grenzland / Waldlande', 'wand': 'holz', 'dach': 'ziegel', 'dach_klein': 'ziegel', 'zaun': None},
 'moor':        {'name': 'Moor (Rabenmoor)', 'wand': 'holz', 'dach': 'ziegel', 'dach_klein': 'ziegel', 'zaun': None},
 'kueste':      {'name': 'Smaragdküste', 'wand': 'putz', 'dach': 'ziegel', 'dach_klein': 'ziegel', 'zaun': None},
 'fahle_weiten':{'name': 'Fahle Weiten', 'wand': 'fachwerk', 'dach': 'schindel', 'dach_klein': 'schindel', 'zaun': None},
 'hochlande':   {'name': 'Hochlande', 'wand': 'stein', 'dach': 'schiefer', 'dach_klein': 'schiefer', 'zaun': None},
 'kahle_berge': {'name': 'Kahle Berge', 'wand': 'stein', 'dach': 'stroh', 'dach_klein': 'stroh', 'zaun': None},
 'glutsande':   {'name': 'Glutsande', 'wand': 'putz', 'dach': 'ziegel_braun', 'dach_klein': 'ziegel_braun', 'zaun': None},
 'blumeninsel': {'name': 'Blumeninsel', 'wand': 'stein', 'dach': 'ziegel', 'dach_klein': 'ziegel', 'zaun': None},
 'ockerlande':  {'name': 'Ockerlande', 'wand': 'backstein', 'dach': 'ziegel_braun', 'dach_klein': 'ziegel_braun', 'zaun': None},
}
FAM = {'ws': None,  # Haus-Generator der Werkstatt (ws_haus_…): Stil der Region, in der das Haus steht
       'dorf': 'grenzland', 'weidenhain': 'grenzland', 'waldmark': 'grenzland', 'graufurt': 'grenzland', 'moor': 'moor', 'kueste': 'kueste', 'kielmund': 'kueste',
       'hoch': 'hochlande', 'hochland': 'hochlande', 'grauwacht': 'fahle_weiten', 'kahl': 'kahle_berge', 'wueste': 'glutsande', 'lehm': 'ockerlande', 'ocker': 'ockerlande', 'blume': 'blumeninsel',
       'sandwaage': 'glutsande'}   # Handelskontor Sandwaage (Großmarkt, 16.12.)
ZUORD = json.load(open(ZU))
O = {k: ('bruecke:' + e['bruecke']['art'] if e.get('bruecke') else e['modell']) for k, e in ZUORD.items() if '@' not in k}
O.update({'ocker_akazie': 'snat:CommonTree_3', 'hand_kessel_01': 'fp:Cauldron'})  # Quaternius Stylized Nature / Fantasy Props (CC0), bis eigene Fassungen kommen
for k in ('moor_nebel_01', 'stil_moorlicht_01', 'moor_menhir_01', 'moor_menhir_02', 'moor_schrein_01', 'wegrand_bildstock', 'wegrand_wegkreuz_holz', 'wegrand_wegkreuz_stein',
          'ocker_dornenhecke', 'sueden_vogelscheuche', 'wald_meiler_01', 'hand_herd_01', 'k_truemmer', 'k_ruine_saeule_ganz', 'hoehle_federn_01', 'hoehle_steinsaeule_01',
          'welt_spuren_01', 'wegrand_ruine_bogen', 'dorf_wehr_01', 'graufurt_faehre_01',
          'dorf_festfeuer_01', 'moor_feuerkorb_01', 'hoehle_felswand_01', 'wegrand_lesesteinhaufen', 'wegrand_karren_heu',
          'palisade_2m'):   # Mauerbaukasten (#499): eigenes Modell
    O.setdefault(k, 'eigen')  # bleiben eigene Modelle und werden Stück für Stück verbessert
inv = {}
for m in O.values():
    if m != 'eigen':
        q, n = m.split(':', 1); inv.setdefault(q, set()).add(n)
inv = {q: sorted(v) for q, v in inv.items()}
out = {'hinweis': 'Design-Overhaul (Julian, 14./15.12.): Stil je Region (Wandart und Deckung der eigenen Gebäudepipeline) und Zuordnung der Objektarten zu den Modellen '
       'der eigenen Pipelines: nat = Naturpipeline, prop = Props, mauer/mauer2 = Mauerbaukasten, bruecke = Brückenbaukasten; snat/fp = Quaternius Stylized Nature / Fantasy Props (CC0, je ein Modell). '
       '"eigen" heißt: unser bisheriges Modell bleibt und wird Stück für Stück verbessert; nicht aufgeführte Objektarten ebenso. '
       'familien: Präfix der Bauplan-Kennung -> Stil. inventar: die verwendeten Modellnamen je Quelle (Test gegen Tippfehler).',
       'stile': S, 'familien': FAM, 'objekte': O, 'inventar': inv}
json.dump(out, open(ziel, 'w'), ensure_ascii=False, indent=1)
print('geschrieben', ziel, len(O), 'Objektarten', sum(len(v) for v in inv.values()), 'Modellnamen')
