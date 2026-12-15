"""Zuordnung Objektart -> Modell aus den eigenen Pipelines (Natur, Props, Mauerbaukasten, Brückenbaukasten).
Schreibt /tmp/claude-0/srv/vorschau/objekt_alle.json (Eingabe für objekte_neu.html)."""
import json

E = {}
def baum(typ, modell, **kw): E[typ] = dict(modell=modell, baum=True, **kw)
def reihe(typ, modell, **kw): E[typ] = dict(modell=modell, reihe=True, **kw)
def ding(typ, modell, **kw): E[typ] = dict(modell=modell, **kw)

# Bäume, Büsche, Schilf, Obst
B = {'stil_eiche_01': 'Laubbaum_1_Sommer', 'stil_eiche_02': 'Laubbaum_2_Sommer', 'stil_linde_01': 'Laubbaum_3_Sommer',
     'stil_herbst_01': 'Laubbaum_4_Herbst', 'stil_laub_gold': 'Laubbaum_2_Herbst', 'stil_laub_oliv': 'Laubbaum_3_Fruehling',
     'stil_laub_dunkel': 'Laubbaum_1_Sommer', 'stil_birke_01': 'Birke_1_Sommer', 'stil_tanne_01': 'Kiefer_1', 'stil_tanne_02': 'Kiefer_2',
     'stil_erle_tot_01': 'Totbaum_1', 'stil_erle_tot_02': 'Totbaum_2', 'stil_tot_01': 'Totbaum_1',
     'wald_baum1': 'Laubbaum_1_Sommer', 'wald_baum2': 'Laubbaum_2_Sommer', 'wald_baum3': 'Kiefer_3', 'wald_baum4': 'Laubbaum_3_Sommer',
     'wald_baum5': 'Birke_2_Sommer', 'wald_baum6': 'Laubbaum_4_Sommer', 'stil_busch_01': 'Busch_1', 'stil_busch_02': 'Busch_2'}
for t, m in B.items(): baum(t, 'nat:' + m)
E['stil_laub_dunkel']['farbe'] = [0.72, 0.8, 0.72]
baum('stil_schilf_01', 'prop:natur/Schilf_A'); baum('stil_schilf_02', 'prop:natur/Schilf_B')
baum('stil_apfel_01', 'prop:natur/Obstbaum_A'); baum('stil_apfel_02', 'prop:natur/Obstbaum_B')
# je Region
V = {'kahle_berge': {'stil_tanne_01': 'Kiefer_1_Schnee', 'stil_tanne_02': 'Kiefer_2_Schnee', 'wald_baum3': 'Kiefer_3_Schnee'},
     'fahle_weiten': {'stil_eiche_01': 'Laubbaum_1_Herbst', 'stil_eiche_02': 'Laubbaum_2_Herbst', 'stil_linde_01': 'Laubbaum_3_Herbst', 'stil_birke_01': 'Birke_1_Herbst', 'stil_busch_01': 'Busch_Herbst_1'},
     'blumeninsel': {'stil_eiche_01': 'Laubbaum_1_Fruehling', 'stil_eiche_02': 'Laubbaum_2_Fruehling', 'stil_linde_01': 'Laubbaum_3_Fruehling', 'stil_birke_01': 'Birke_1_Fruehling', 'stil_busch_01': 'Busch_Bluetenrosa_1', 'stil_busch_02': 'Busch_Bluetenweiss_1'},
     'glutsande': {'stil_eiche_01': 'Laubbaum_1_Herbst', 'stil_eiche_02': 'Laubbaum_2_Herbst', 'stil_linde_01': 'Laubbaum_3_Herbst', 'stil_birke_01': 'Birke_2_Herbst', 'stil_busch_01': 'Busch_Herbst_1'},
     'ockerlande': {'stil_eiche_01': 'Laubbaum_1_Rot', 'stil_eiche_02': 'Laubbaum_2_Rot', 'stil_linde_01': 'Laubbaum_3_Rot', 'stil_birke_01': 'Birke_1_Rot', 'stil_busch_01': 'Busch_Herbst_1'}}
for st, m in V.items():
    for t, n in m.items(): baum(t + '@' + st, 'nat:' + n)
# Felsen
for t, m, sk in (('k_fels_klein', 'Fels_Mittel_1', 1.6), ('k_fels_breit', 'Fels_Mittel_2', 1.8), ('k_fels_gross', 'Fels_Gross_1', 0.8),
             ('wegrand_feldstein_1', 'Fels_Klein_2', 1), ('wegrand_feldstein_2', 'Fels_Klein_3', 1.6), ('wegrand_feldstein_3', 'Fels_Mittel_2', 1)):
    baum(t, 'nat:' + m, skala=sk)
# Zäune und Mauern (Reihe)
for t, m in {'dorf_palisade_01': 'mauer2:palisade/Palisade_Feld_2m', 'dorf_palisade_02': 'mauer2:palisade/Palisade_Feld_2m',
             'dorf_zaun_01': 'mauer2:koppelzaun/Koppelzaun_Feld_2m', 'k_zaun': 'mauer2:lattenzaun/Lattenzaun_Feld_2m',
             'wegrand_zaun_latten': 'mauer2:lattenzaun/Lattenzaun_Feld_2m', 'wegrand_zaun_flecht': 'mauer2:flechtzaun/Flechtzaun_Feld_2m',
             'k_hecke': 'prop:zaun/Hecke_Feld_2m', 'wegrand_zaun_stein': 'prop:zaun/Steinzaun_Feld_2m', 'wall_planken_gerade': 'prop:zaun/Plankenwand_Feld_2m',
             'burg_mauer_quer': 'mauer2:quader/MauerQuader_Mauer_2m', 'burg_mauer_laengs': 'mauer2:quader/MauerQuader_Mauer_2m',
             'wall_sandstein_gerade': 'mauer2:lehm/MauerLehm_Mauer_2m'}.items():
    reihe(t, m)
ding('dorf_tor_01', 'mauer2:palisade/Palisade_Tor_8m', oeffnen=90)
ding('burg_eckturm', 'mauer2:quader/MauerQuader_Turm'); ding('burg_torhaus', 'prop:burg/Torhaus')
# Props
for t, m in {'dorf_holzstapel_01': 'dorf/Holzstapel', 'k_faesser': 'dorf/Faesser', 'dorf_kiste_01': 'dorf/Kiste', 'k_kiste': 'dorf/Kiste',
             'dorf_laterne_01': 'dorf/Laterne', 'dorf_fass_01': 'dorf/Fass', 'dorf_marktstand_01': 'dorf/Marktstand_A', 'dorf_marktstand_02': 'dorf/Marktstand_B',
             'dorf_marktstand_03': 'dorf/Marktstand_C', 'dorf_heuballen_01': 'dorf/Heuballen', 'wegrand_heuballen_rund': 'dorf/Heuballen_Rund',
             'wegrand_heuhaufen': 'dorf/Heuhaufen', 'dorf_bank_01': 'dorf/Bank', 'dorf_brunnen_01': 'dorf/Brunnen_Dach', 'ocker_ziehbrunnen': 'dorf/Brunnen_Zieh',
             'wegrand_brunnen_feld': 'dorf/Brunnen_Zieh', 'welt_wegweiser_01': 'dorf/Wegweiser', 'ocker_zelt_rund': 'dorf/Zelt_Rund', 'ocker_zelt_gross': 'dorf/Zelt_Rund_Gross',
             'welt_zelt_01': 'dorf/Zelt_Giebel', 'k_grabstein_rund': 'friedhof/Grabstein_Rund', 'k_grabstein_breit': 'friedhof/Grabstein_Breit',
             'k_grabstein_zerbrochen': 'friedhof/Grabstein_Zerbrochen', 'k_grabstein_kreuz': 'friedhof/Grabkreuz',
             'k_ruine_mauer': 'burg/Ruine_Mauer_4m', 'k_ruine_halbmauer': 'burg/Ruine_Halbmauer_4m', 'burg_turm_01': 'burg/Burgturm'}.items():
    ding(t, 'prop:' + m)
for t in ('k_ruine_mauer_tief', 'k_ruine_halbmauer_tief'): ding(t, E[t.replace('_tief', '')]['modell'], dreh=90)
# Brücken (aus Modulen zusammengesetzt; Lauffläche auf Geländehöhe, Mitte wie der Steg in natur.ts)
ding('dorf_bruecke_01', 'bruecke', bruecke=dict(art='holz_B2', laenge=6, mitte=[0, -1.3], hoehe=0.85, skala_x=6.4 / 6))
ding('dorf_bruecke_02', 'bruecke', bruecke=dict(art='holz_B2', laenge=5, mitte=[0, -2.55], hoehe=0.85, skala_x=5.3 / 5, quer=True))
ding('moor_bruecke_alt_01', 'bruecke', bruecke=dict(art='moor_B2', laenge=6, mitte=[0, -1.3], hoehe=0.85, skala_x=6.4 / 6))
ding('moor_bruecke_alt_02', 'bruecke', bruecke=dict(art='moor_B2', laenge=6, mitte=[0, -1.3], hoehe=0.85, skala_x=6.4 / 6, gebrochen=[['rechts', 2]]))
ding('moor_bruecke_alt_03', 'bruecke', bruecke=dict(art='moor_B2', laenge=6, mitte=[0, -1.3], hoehe=0.85, skala_x=6.4 / 6, gelaender=[]))
ding('moor_bruecke_morsch_01', 'bruecke', bruecke=dict(art='moor_B2', laenge=6, mitte=[0, -1.3], hoehe=0.85, skala_x=6.4 / 6, morsch=[2]))
for t, sk in {'burg_eckturm': 0.75, 'burg_turm_01': 0.65, 'k_ruine_mauer': 0.75, 'k_ruine_halbmauer': 0.75, 'k_ruine_mauer_tief': 0.75, 'k_ruine_halbmauer_tief': 0.75,
              'ocker_zelt_rund': 0.75, 'ocker_zelt_gross': 0.65, 'welt_zelt_01': 0.65, 'ocker_ziehbrunnen': 0.6, 'wegrand_brunnen_feld': 0.6, 'wegrand_heuballen_rund': 1.3}.items():
    E[t]['skala'] = sk
for e in E.values():
    if e['modell'].startswith('nat:'): e['tex'] = 256
# Glieder für Ketten und Stege (werkzeug/welt/bruecken_ketten.py): links = Westende, rechts = Ostende
G = dict(laenge=6, mitte=[0, -1.3], hoehe=0.85, skala_x=6.4 / 6)
for t, art, li, re in (('bruecke_holz_anfang_w', 'holz_B2', 'kopf', 'offen'), ('bruecke_holz_anfang_o', 'holz_B2', 'offen', 'kopf'), ('bruecke_holz_mitte', 'holz_B2', 'offen', 'offen'),
                       ('steg_holz_kurz_w', 'steg_B2', 'kopf', 'ende'), ('steg_holz_kurz_o', 'steg_B2', 'ende', 'kopf'), ('steg_holz_anfang_w', 'steg_B2', 'kopf', 'offen'),
                       ('steg_holz_anfang_o', 'steg_B2', 'offen', 'kopf'), ('steg_holz_mitte', 'steg_B2', 'offen', 'offen'), ('steg_holz_ende_w', 'steg_B2', 'offen', 'ende'), ('steg_holz_ende_o', 'steg_B2', 'ende', 'offen')):
    ding(t, 'bruecke', bruecke=dict(G, art=art, links=li, rechts=re))
json.dump(E, open('/tmp/claude-0/srv/vorschau/objekt_alle.json', 'w'), ensure_ascii=False, indent=0)
print(len(E))
