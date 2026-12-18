"""Gemeinsames NPC-Skelett (31 Knochen, wie npc_baukasten): baut die Armatur aus einem Gelenk-Dict (Format von gelenke.json)."""
import bpy
from mathutils import Vector
def baue_skelett(GJ, name='skelett', rock_verformt=True):
    KX = Vector(GJ['X']['kopf']); KH = GJ['X']['hals_oben'][2]; KT = GJ['X']['hoehe'][2]
    LL = {S: {k: Vector(v) for k, v in GJ[S].items()} for S in 'LR'}
    HUE = LL['L']['huefte'].z; SCH = LL['L']['schulter'].z; M = HUE / 0.96            # Massstab relativ zum Mann
    A = bpy.data.objects.new(name, bpy.data.armatures.new(name)); bpy.context.collection.objects.link(A)
    for o in list(bpy.context.view_layer.objects):
        if o: o.select_set(False)
    bpy.context.view_layer.objects.active = A; A.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); E = A.data.edit_bones
    def kn(n, k, e, el=None, verf=True):
        b = E.new(n); b.head = Vector(k); b.tail = Vector(e); b.parent = E[el] if el else None; b.use_connect = False; b.use_deform = verf; return b
    zb = HUE + 0.02 * M; zbr = zb + (SCH - zb) * 0.45
    kn('boden', (0, 0, 0), (0, 0, 0.2 * M), verf=False); kn('wurzel', (0, 0, zb - 0.1 * M), (0, 0, zb), 'boden', verf=False)
    kn('becken', (0, 0, zb), (0, 0, zb + 0.12 * M), 'wurzel'); kn('bauch', (0, 0, zb + 0.12 * M), (0, 0, zbr), 'becken'); kn('brust', (0, 0, zbr), (0, 0, SCH), 'bauch')
    kn('hals', (0, 0.0, SCH), (0, KX.y, KH), 'brust'); kn('kopf', (0, KX.y, KH), (0, KX.y, KT), 'hals')
    kn('rock_v', (0, -0.1 * M, zb - 0.04 * M), (0, -0.16 * M, zb * 0.15), 'becken', verf=rock_verformt)
    kn('rock_h', (0, 0.1 * M, zb - 0.04 * M), (0, 0.16 * M, zb * 0.15), 'becken', verf=rock_verformt)
    for S, sx in (('L', 1), ('R', -1)):
        J = LL[S]; d = (J['hand'] - J['handgelenk']).normalized()
        kn('schulter.' + S, J['schulter0'], J['schulter'], 'brust'); kn('oberarm.' + S, J['schulter'], J['ellbogen'], 'schulter.' + S)
        kn('unterarm.' + S, J['ellbogen'], J['handgelenk'], 'oberarm.' + S); kn('hand.' + S, J['handgelenk'], J['hand'], 'unterarm.' + S)
        kn('finger_a.' + S, J['hand'], J['hand'] + d * 0.08 * M, 'hand.' + S)
        kn('daumen.' + S, J['handgelenk'].lerp(J['hand'], 0.5) + Vector((-sx * 0.02, -0.02, 0)) * M, J['hand'] + Vector((-sx * 0.025, -0.05, -0.02)) * M, 'hand.' + S)
        kn('oberschenkel.' + S, J['huefte'], J['knie'], 'becken'); kn('unterschenkel.' + S, J['knie'], J['knoechel'], 'oberschenkel.' + S)
        kn('fussziel.' + S, J['knoechel'], J['knoechel'] + Vector((0, -0.2 * M, 0)), 'boden', verf=False)
        kn('fuss.' + S, J['knoechel'], J['zehen'], 'fussziel.' + S); kn('zehen.' + S, J['zehen'], J['zehenspitze'], 'fuss.' + S)
    bpy.ops.object.mode_set(mode='OBJECT'); return A
