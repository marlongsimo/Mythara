"""Erzeugt realtime/welt/bibliothek/stile.json (Design-Overhaul, Pakete 5 und 6).
Aufruf: python3 -I werkzeug/welt/stile_erzeugen.py <pfad-zu-stile.json> <castle-models-ordner> <nature-gltf-ordner> <props-gltf-ordner>"""
import json, os, sys
ziel, CG, NAT, FP = sys.argv[1:5]
inv = {'cg': sorted(f"{d}/{f[:-4]}" for d in os.listdir(CG) if os.path.isdir(os.path.join(CG, d)) for f in os.listdir(os.path.join(CG, d)) if f.endswith('.glb')),
       'nat': sorted(f[:-5] for f in os.listdir(NAT) if f.endswith('.gltf')),
       'fp': sorted(f[:-5] for f in os.listdir(FP) if f.endswith('.gltf'))}
S = {
 'grenzland':   {'name': 'Grenzland / Waldlande', 'wand': 'fachwerk', 'putz': 'CG_Plaster_Cream', 'holz': 'CG_Timber_Brown', 'dach': 'Red_Tile', 'dach_klein': 'Red_Tile', 'zaun': 'cg:Fortifications/CG_Palisade_4m'},
 'moor':        {'name': 'Moor (Rabenmoor)', 'wand': 'fachwerk', 'putz': 'CG_Plaster_Sage', 'holz': 'CG_Timber_Dark', 'dach': 'Thatch', 'dach_klein': 'Thatch', 'zaun': 'cg:Village_Props/CG_Fence_Wood_2m'},
 'kueste':      {'name': 'Smaragdküste', 'wand': 'stein', 'putz': 'CG_Plaster_White', 'stein': 'CG_Stone_Light', 'dach': 'Slate', 'dach_klein': 'Slate', 'zaun': 'cg:Village_Props/CG_Fence_Picket_2m'},
 'fahle_weiten':{'name': 'Fahle Weiten', 'wand': 'fachwerk', 'putz': 'CG_Plaster_White', 'holz': 'CG_Timber_Brown', 'dach': 'Shingle', 'dach_klein': 'Shingle', 'zaun': 'cg:Village_Props/CG_Fence_Wood_2m'},
 'hochlande':   {'name': 'Hochlande', 'wand': 'stein', 'stein': 'CG_Stone', 'dach': 'Slate', 'dach_klein': 'Slate', 'zaun': 'cg:Village_Props/CG_Fence_Stone_Low_2m'},
 'kahle_berge': {'name': 'Kahle Berge', 'wand': 'stein', 'stein': 'CG_Stone_Warm', 'dach': 'Thatch', 'dach_klein': 'Thatch', 'zaun': 'cg:Village_Props/CG_Fence_Stone_Low_2m'},
 'glutsande':   {'name': 'Glutsande', 'wand': 'stein', 'stein': 'CG_Plaster_Cream', 'dach': 'flach', 'dach_klein': 'flach', 'zaun': None},
 'blumeninsel': {'name': 'Blumeninsel', 'wand': 'stein', 'stein': 'CG_Stone_Light', 'dach': 'Red_Tile', 'dach_klein': 'Red_Tile', 'zaun': 'cg:Village_Props/CG_Fence_Picket_2m'},
 'ockerlande':  {'name': 'Ockerlande', 'wand': 'stein', 'stein': 'CG_Plaster_Ochre', 'dach': 'Brown_Scale', 'dach_klein': 'Brown_Scale', 'zaun': 'cg:Village_Props/CG_Fence_Stone_Low_2m'},
}
FAM = {'dorf': 'grenzland', 'weidenhain': 'grenzland', 'waldmark': 'grenzland', 'graufurt': 'grenzland', 'moor': 'moor', 'kueste': 'kueste', 'kielmund': 'kueste',
       'hoch': 'hochlande', 'hochland': 'hochlande', 'grauwacht': 'fahle_weiten', 'kahl': 'kahle_berge', 'wueste': 'glutsande', 'lehm': 'ockerlande', 'ocker': 'ockerlande', 'blume': 'blumeninsel'}
O = {  # Objektart -> Modell; "eigen" = bleibt unser Modell und wird Stück für Stück verbessert
 'stil_busch_02': 'cg:Bushes_and_Plants/CG_Bush_Round_A', 'stil_busch_01': 'cg:Bushes_and_Plants/CG_Bush_Round_B', 'stil_tanne_01': 'nat:Pine_5', 'stil_tanne_02': 'nat:Pine_4',
 'ocker_akazie': 'cg:Trees/CG_Tree_Umbrella_A', 'stil_eiche_02': 'nat:CommonTree_3', 'stil_eiche_01': 'nat:CommonTree_5', 'stil_birke_01': 'cg:Trees/CG_Tree_Birch', 'stil_linde_01': 'nat:CommonTree_4',
 'stil_laub_oliv': 'nat:CommonTree_1', 'stil_laub_gold': 'cg:Trees/CG_Tree_Autumn_A', 'stil_herbst_01': 'cg:Trees/CG_Tree_Autumn_B', 'stil_laub_dunkel': 'nat:CommonTree_2',
 'wald_baum1': 'nat:CommonTree_1', 'wald_baum2': 'nat:CommonTree_2', 'wald_baum3': 'nat:CommonTree_3', 'wald_baum5': 'nat:Pine_2', 'wald_baum6': 'nat:Pine_3',
 'stil_erle_tot_01': 'nat:DeadTree_1', 'stil_erle_tot_02': 'nat:DeadTree_2', 'stil_tot_01': 'cg:Trees/CG_Tree_Dead', 'stil_apfel_01': 'cg:Trees/CG_Tree_Fruit', 'stil_apfel_02': 'cg:Trees/CG_Tree_Fruit',
 'stil_schilf_01': 'cg:Bushes_and_Plants/CG_Reeds', 'stil_schilf_02': 'cg:Bushes_and_Plants/CG_Reeds', 'k_hecke': 'cg:Bushes_and_Plants/CG_Hedge_2m',
 'wald_baumstamm_01': 'cg:Trees/CG_Log_Fallen', 'wald_baumstamm_02': 'cg:Trees/CG_Log_Fallen',
 'k_fels_klein': 'cg:Rocks/CG_Rock_Small_A', 'k_fels_breit': 'cg:Rocks/CG_Rock_Large_B', 'k_fels_gross': 'cg:Rocks/CG_Rock_Large_A', 'wegrand_feldstein_1': 'cg:Rocks/CG_Rock_Medium_A',
 'wegrand_feldstein_2': 'cg:Rocks/CG_Rock_Small_B', 'wegrand_feldstein_3': 'cg:Rocks/CG_Rock_Medium_B', 'wegrand_lesesteinhaufen': 'cg:Rocks/CG_Boulder_Pile',
 'dorf_zaun_01': 'cg:Village_Props/CG_Fence_Wood_2m', 'k_zaun': 'cg:Village_Props/CG_Fence_Picket_2m', 'wegrand_zaun_latten': 'cg:Village_Props/CG_Fence_Picket_2m', 'wegrand_zaun_stein': 'cg:Village_Props/CG_Fence_Stone_Low_2m',
 'dorf_palisade_01': 'cg:Fortifications/CG_Palisade_4m', 'dorf_palisade_02': 'cg:Fortifications/CG_Palisade_4m',
 'burg_mauer_quer': 'cg:Castle_Walls/CG_Wall_Straight_4m', 'burg_mauer_laengs': 'cg:Castle_Walls/CG_Wall_Straight_4m', 'k_ruine_mauer': 'cg:Castle_Walls/CG_Wall_Ruined_4m',
 'welt_zelt_01': 'cg:Military_Camp/CG_Tent', 'moor_feuerkorb_01': 'cg:Military_Camp/CG_Brazier', 'turm_signalfeuer_01': 'cg:Military_Camp/CG_Brazier', 'dorf_festfeuer_01': 'cg:Lighting/CG_Campfire',
 'dorf_laterne_01': 'cg:Lighting/CG_Lamp_Post', 'dorf_brunnen_01': 'cg:Civic_Buildings/CG_Well_Covered', 'ocker_ziehbrunnen': 'cg:Village_Props/CG_Well_Bucket',
 'k_kiste': 'cg:Village_Props/CG_Crate_Stack', 'dorf_kiste_01': 'cg:Village_Props/CG_Crate', 'k_faesser': 'cg:Village_Props/CG_Barrel_Stack', 'dorf_fass_01': 'cg:Village_Props/CG_Barrel',
 'dorf_holzstapel_01': 'cg:Village_Props/CG_Woodpile', 'dorf_heuballen_01': 'cg:Village_Props/CG_Hay_Bale', 'wegrand_heuballen_rund': 'cg:Village_Props/CG_Hay_Bale_Round', 'wegrand_heuhaufen': 'cg:Village_Props/CG_Haystack_Small',
 'wegrand_karren_heu': 'cg:Village_Props/CG_Cart_Hay', 'welt_wegweiser_01': 'cg:Village_Props/CG_Signpost', 'dorf_bank_01': 'cg:Village_Props/CG_Bench', 'hoehle_leiter_01': 'cg:Village_Props/CG_Ladder',
 'dorf_marktstand_01': 'cg:Market/CG_Market_Stall_A', 'dorf_marktstand_02': 'cg:Market/CG_Market_Stall_B', 'dorf_marktstand_03': 'cg:Market/CG_Market_Stall_C',
 'k_grabstein_rund': 'cg:Graveyard/CG_Gravestone_A', 'k_grabstein_breit': 'cg:Graveyard/CG_Gravestone_B', 'k_grabstein_zerbrochen': 'cg:Graveyard/CG_Gravestone_C', 'k_grabstein_kreuz': 'cg:Graveyard/CG_Celtic_Cross',
 'steinhag_bankkiste': 'fp:Chest_Wood', 'hand_kessel_01': 'fp:Cauldron',
 # bleiben eigene Modelle
 'dorf_bruecke_01': 'eigen', 'dorf_bruecke_02': 'eigen', 'moor_nebel_01': 'eigen', 'stil_moorlicht_01': 'eigen', 'moor_menhir_01': 'eigen', 'moor_menhir_02': 'eigen', 'moor_schrein_01': 'eigen',
 'wegrand_bildstock': 'eigen', 'wegrand_wegkreuz_holz': 'eigen', 'wegrand_wegkreuz_stein': 'eigen', 'wall_sandstein_gerade': 'eigen', 'wall_planken_gerade': 'eigen', 'ocker_dornenhecke': 'eigen',
 'ocker_zelt_rund': 'eigen', 'sueden_vogelscheuche': 'eigen', 'wald_meiler_01': 'eigen', 'wegrand_zaun_flecht': 'eigen', 'hand_herd_01': 'eigen', 'burg_eckturm': 'eigen', 'k_truemmer': 'eigen', 'k_ruine_halbmauer': 'cg:Castle_Walls/CG_Wall_Ruined_4m', 'hoehle_felswand_01': 'cg:Rocks/CG_Rock_Cliff_A', 'k_ruine_saeule_ganz': 'eigen', 'hoehle_federn_01': 'eigen', 'hoehle_steinsaeule_01': 'eigen', 'welt_spuren_01': 'eigen', 'wegrand_ruine_bogen': 'eigen',
}
alle = set(inv['cg']) | {'nat:' + n for n in inv['nat']}
out = {'hinweis': 'Design-Overhaul (Julian, 14.12.): Stil je Region und Zuordnung der Objektarten zu den Modellen aus Castle Grounds (cg), Stylized Nature (nat) und Fantasy Props (fp). '
       '"eigen" heißt: unser Modell bleibt und wird Stück für Stück verbessert. Nicht aufgeführte Objektarten bleiben vorerst ebenfalls eigen. Wände 3,0 m, Türöffnung 2,3 m (Held 1,75 m). '
       'familien: Präfix der Bauplan-Kennung -> Stil (null = noch offen). inventar: Modellnamen der Pakete, damit Tests Tippfehler finden; die Modelle selbst liegen erst nach der Lizenzklärung im Repo.',
       'stile': S, 'familien': FAM, 'objekte': O, 'inventar': inv}
json.dump(out, open(ziel, 'w'), ensure_ascii=False, indent=1)
print('geschrieben', ziel, len(O), 'Objektarten', sum(len(v) for v in inv.values()), 'Modellnamen')
