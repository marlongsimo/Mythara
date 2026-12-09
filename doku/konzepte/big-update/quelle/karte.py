import json,math
from PIL import Image,ImageDraw,ImageFont
A=json.load(open('abk.json'))
S=1.5  # Skalierung ggü. 0.5 px/Feld => 0.75 px/Feld
base=Image.open('/home/user/Mythara/echtzeit/welt/karte-welt.webp').convert('RGB')
W,H=int(base.width*S),int(base.height*S)
base=base.resize((W,H),Image.LANCZOS)
# leicht abdunkeln für Kontrast
base=Image.blend(base,Image.new('RGB',base.size,(10,20,30)),0.25)
fb='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda s:ImageFont.truetype(fb,s)
px=lambda x,y:((x-5952)*0.75,(y-4960)*0.75)
BAND=[(20,'1–20',(46,158,79),(255,255,255)),(40,'21–40',(242,194,0),(0,0,0)),(60,'41–60',(242,140,27),(0,0,0)),(80,'61–80',(214,51,108),(255,255,255)),(100,'81–100',(111,45,189),(255,255,255))]
def col(st):
    for m,l,c,t in BAND:
        if st<=m:return c,t
d=ImageDraw.Draw(base,'RGBA')
def txt(x,y,t,f,fill=(255,255,255),stroke=(10,15,25),sw=4,anchor='mm'):
    d.text((x,y),t,font=f,fill=fill,stroke_width=sw,stroke_fill=stroke,anchor=anchor)
# Regionsnamen
for n,x,y in [('WALDMARK',6330,6560),('FAHLE WEITEN',6330,5560),('SMARAGDKÜSTE',6420,7120),('HOCHLANDE',7250,5950),('GLUTSANDE',7120,6700),('OCKERLANDE',7230,7450),('FROSTKRONE',7000,5330),('DRACHENARM',8010,6050)]:
    a,b=px(x,y);txt(a,b,n,F(34),(255,245,210),sw=6)
# Marker mit Abstoßung
pts=[]
for r in A:
    mx,my=px((r['A'][0]+r['B'][0])/2,(r['A'][1]+r['B'][1])/2);pts.append([mx,my,mx,my,r])
R=24
for it in range(300):
    moved=False
    for i in range(len(pts)):
        for j in range(i+1,len(pts)):
            a,b=pts[i],pts[j];dx,dy=a[2]-b[2],a[3]-b[3];dd=math.hypot(dx,dy)
            if dd<2*R+6:
                if dd<0.1:dx,dy,dd=1,0,1
                s=(2*R+6-dd)/2+0.3;a[2]+=dx/dd*s;a[3]+=dy/dd*s;b[2]-=dx/dd*s;b[3]-=dy/dd*s;moved=True
    if not moved:break
for mx,my,x,y,r in pts:
    c,t=col(r['stufe'])
    if math.hypot(x-mx,y-my)>6: d.line((mx,my,x,y),fill=(255,255,255,230),width=4)
    d.ellipse((mx-5,my-5,mx+5,my+5),fill=(255,255,255),outline=(0,0,0),width=2)
    d.ellipse((x-R,y-R,x+R,y+R),fill=c,outline=(255,255,255),width=4)
    d.ellipse((x-R-2,y-R-2,x+R+2,y+R+2),outline=(0,0,0),width=2)
    txt(x,y,str(r['nr']),F(28),fill=t,stroke=(c[0]//2,c[1]//2,c[2]//2),sw=1)
# Orte
for n,x,y in [('Waldmark',6448,6432),('Weidenhain',6464,6704),('Graufurt',6720,6576),('Kielmund',6426,7314),('Grauwacht',6706,5740),('Steinhag',6990,5892),('Glutbrunn',7160,6950),('Rotlehm',6830,7340),('Rotbucht',7842,7388),('Heidrast',6596,5872),('Sandquell',7384,6740),('Schneerast',7300,7715)]:
    a,b=px(x,y);d.ellipse((a-7,b-7,a+7,b+7),fill=(255,255,255),outline=(0,0,0),width=2);left=n in('Graufurt','Grauwacht','Waldmark');txt(a-11 if left else a+11,b,n,F(22),sw=4,anchor='rm' if left else 'lm')
# Kopf + Legende unten
LH=300+ (len(A)+1)//2*46+120
out=Image.new('RGB',(W,H+LH),(14,20,32));out.paste(base,(0,0))
d=ImageDraw.Draw(out)
d.text((30,H+24),'Riftmere – Abkürzungen (28)',font=F(52),fill=(255,236,190))
d.text((30,H+96),'Zahl = Nr. in der Liste · Farbe = nötige Stufe im neuen Beruf',font=F(30),fill=(220,225,235))
x=30
for m,l,c,t in BAND:
    d.rounded_rectangle((x,H+150,x+30,H+180),6,fill=c,outline=(255,255,255),width=2);d.text((x+40,H+165),'Stufe '+l,font=F(28),fill=(255,255,255),anchor='lm');x+=330
d.text((30,H+215),'Planung, Stand 09.12.2026 – Weg aus echten Gehfeldern berechnet',font=F(24),fill=(160,170,185))
y0=H+270
nm=lambda r:f"{r['nr']:>2}  {r['name']}  ·  St {r['stufe']}"
half=(len(A)+1)//2
for i,r in enumerate(A):
    cx=30+(i//half)*(W//2);cy=y0+(i%half)*46
    c,t=col(r['stufe'])
    d.ellipse((cx,cy,cx+36,cy+36),fill=c,outline=(255,255,255),width=2)
    d.text((cx+18,cy+19),str(r['nr']),font=F(21),fill=t,anchor='mm')
    d.text((cx+48,cy+19),f"{r['name']} · St {r['stufe']}",font=F(25),fill=(240,243,248),anchor='lm')
out.save('/home/user/Mythara/doku/konzepte/big-update/abkuerzungen-karte.png',optimize=True)
print(out.size)
