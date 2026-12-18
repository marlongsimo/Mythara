import json,copy
L=[('dorf_haus_holz_01','haus_05','Wohnhaus'),('dorf_haus_holz_02','langhaus_01','Langhaus'),('dorf_haus_holz_03','haus_06','Kleines Haus'),
   ('dorf_schuppen_holz_01','schuppen_01','Schuppen'),('dorf_scheune_holz_01','scheune_01','Scheune'),('dorf_schmiede_01','schmiede_01','Schmiede'),
   ('dorf_taverne_01','taverne_01','Taverne'),('dorf_baeckerei_01','baeckerei_01','Bäckerei'),('dorf_huette_holz_01','huette_01','Hütte'),
   ('moor_fischer_01','fischer_01','Fischerhütte'),('moor_kate_02','kate_02','Kate'),('dorf_kraeuterhaus_01','kraeuterhaus_01','Kräuterhaus')]
R=[('wueste','wueste.py','wueste','Wüste'),('lehm','lehm.py','lehm','Lehmregion'),('hoch','hoch.py','hoch','Hochlande'),
   ('blume','blume.py','reich','Blumeninsel'),('kahl','kahl.py','kahl','Kahle Berge')]
ALLE=[]; Q={}
for pre,datei,fn,region in R:
    src=open(datei).read(); src=src[:src.index('\nN=[')]
    ns={}; exec(src,ns)
    for s,k,n in L:
        neu=f'{pre}_{k}'; p=ns[fn](s,neu,f'{n} ({region})')
        orig={x['id']:x for x in ns['B'][s]['koerper']} if False else {x['id']:x for x in ns['B'][s]['koerper']}
        for kk in p['koerper']:
            if orig[kk['id']].get('wand')=='stein': kk['wand']='stein'
        if pre in ('wueste','kahl'):
            K={x['id']:x for x in p['koerper']}; k0=p['koerper'][0]
            p['fenster']=[f for f in p.get('fenster',[]) if f.get('z',1)+f.get('h',1) <= K.get(f.get('koerper'),k0)['h']+0.05]
        ALLE.append(p); Q[neu]=s
json.dump(ALLE,open('alle12_plaene.json','w'),ensure_ascii=False,indent=1)
json.dump(Q,open('alle12_quellen.json','w'))
json.dump([[p['id'],p] for p in ALLE],open('alle12.json','w'))
print(len(ALLE))
