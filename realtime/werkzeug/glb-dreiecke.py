# Riftmere – Dreiecke, Größe, Materialien und Erweiterungen von glb-Dateien zählen (Systeme 05.12., für deko3d/DEKO_MAX_DREIECKE).
# Aufruf: python3 realtime/werkzeug/glb-dreiecke.py img/objekte3d/deko/*.glb
import json,struct,sys
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    t=0
    for m in j['meshes']:
        for p in m['primitives']:
            a=j['accessors'][p['indices']]['count'] if 'indices' in p else j['accessors'][p['attributes']['POSITION']]['count']; t+=a//3
    print(f.split('/')[-1], len(b)//1024,'KB', t,'tris', len(j.get('materials',[])),'mat', 'ext:',j.get('extensionsUsed'))
