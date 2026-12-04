import json
V="/tmp/claude-0/-home-user-Mythara/e7bfec4c-6d02-58ab-be3f-3cc2bede7605/scratchpad/video"
ui1=[("rabe","erhebt",2.6),("grumhold","ring",2.2),("holz","nah",3.0),("holz","detail",2.2),("holz","aufstieg",3.2),("schmiede","riss",2.2),("schmiede","amboss",3.0),("markt","handel",5.5),("markt","abschluss",2.8),("grumhold","fels",2.6),("grumhold","nah",3.0),("rabe","rundum",2.6),("rabe","tief",2.6),("grumhold","faellt",3.2,60),("rabe","faellt",3.2,60)]
ui0h=[("fern","totale",5.6),("schmiede","esse",5.0),("grumhold","totale",5.6),("montur","orbit",5.6),("pet","orbit",5.6)]
jobs=[]
for s in ui1: jobs.append(dict(szene=s[0],shot=s[1],format="hoch",ui=1,fps=s[3] if len(s)>3 else 30,sek=s[2],vor=0.1,auf=0.7,out=f"{V}/roh/{s[0]}-{s[1]}-hoch-ui1"))
for s in ui0h: jobs.append(dict(szene=s[0],shot=s[1],format="hoch",ui=0,fps=30,sek=s[2],vor=0.1,auf=0.75,out=f"{V}/roh/{s[0]}-{s[1]}-hoch-ui0"))
for f in ["quer","hoch"]: jobs.append(dict(szene="markt",shot="orbit",format=f,ui=0,fps=30,sek=5.6,vor=0.1,auf=0.75,out=f"{V}/roh/markt-orbit-{f}-ui0"))
for s in ui1: jobs.append(dict(szene=s[0],shot=s[1],format="quer",ui=1,fps=s[3] if len(s)>3 else 30,sek=s[2],vor=0.1,auf=0.7,out=f"{V}/roh/{s[0]}-{s[1]}-quer-ui1"))
w=[[],[],[]]; load=[0,0,0]
for j in jobs:
  k=load.index(min(load)); w[k].append(j); load[k]+=j["sek"]*j["fps"]+20
for k in range(3): json.dump(w[k],open(f"{V}/neu{k}.json","w"))
print(load)
