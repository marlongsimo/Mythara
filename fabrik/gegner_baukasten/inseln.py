import bpy, sys, bmesh
bpy.ops.wm.open_mainfile(filepath=sys.argv[sys.argv.index('--')+1]); o=bpy.data.objects['koerper']; me=o.data
bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); seen=set(); out=[]
for v in bm.verts:
    if v.index in seen: continue
    st=[v]; comp=[]; seen.add(v.index)
    while st:
        a=st.pop(); comp.append(a)
        for e in a.link_edges:
            b=e.other_vert(a)
            if b.index not in seen: seen.add(b.index); st.append(b)
    xs=[c.co.x for c in comp]; ys=[c.co.y for c in comp]; zs=[c.co.z for c in comp]
    out.append((len(comp),min(xs),max(xs),min(zs),max(zs),min(ys),max(ys)))
out.sort(reverse=True)
print(len(out),'Inseln')
for n,x0,x1,z0,z1,y0,y1 in out[:14]: print(f'{n:4d} x[{x0:+.2f},{x1:+.2f}] y[{y0:+.2f},{y1:+.2f}] z[{z0:.2f},{z1:.2f}]')
