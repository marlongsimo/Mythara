"""Hohe Ebene: Figur laden, riggen, Clips setzen/erzeugen/verbessern, prüfen, exportieren.

    from riftmere_anim import pipeline as P
    fig = P.laden('held5_mann.glb')                       # Armature, Netze, Clips, rig_info
    clips = P.verbessern(fig)                              # alle Clips der Datei
    clips += P.erzeugen(fig)                               # Gang in 4 Richtungen, Sprung, Treffer ...
    P.exportieren(fig, clips, 'held5_mann_anim.glb')

    # neue Figur ohne Skelett:
    fig2 = P.riggen(netze, P.VORLAGEN['held5_mann'])       # Skelett einpassen + Gewichte
    clips2 = P.uebertragen(fig, fig2, clips)               # Clips der Vorlage übernehmen
"""
import os
import bpy

from . import rig as R, clip as C, skelett as S, gewichte as G, verbessern as V, erzeugen as E
from . import uebertragen as U, qa as Q, export as X, katalog as K, griffe as GR

HIER = os.path.dirname(__file__)
VORLAGEN = {n: os.path.join(HIER, 'vorlagen', f'{n}.json') for n in ('held5_mann', 'held5_frau')}
STARR = ('haar', 'bart', 'augen', 'brauen', 'hair', 'beard', 'eye', 'helm', 'hut')


class Figur:
    def __init__(self, arm, netze, clips=None, name=None):
        self.arm = arm
        self.netze = netze
        self.rig = R.Rig(arm)
        self.clips = clips or []
        self.name = name or arm.name
        fuesse = [o for o in netze if 'fuesse' in o.name or 'feet' in o.name.lower()] or S.koerper_netze(netze)
        self.info = dict(sohle=V.sohle_messen(arm, fuesse))


def laden(pfad, praefix='', griffe=True):
    alt = set(bpy.data.objects)
    alt_a = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=pfad)
    neu = [o for o in bpy.data.objects if o not in alt]
    arm = next(o for o in neu if o.type == 'ARMATURE')
    netze = [o for o in neu if o.type == 'MESH' and o.parent == arm]
    for o in neu:
        if o.type == 'MESH' and o.parent is None and len(o.data.vertices) < 100:
            o.hide_render = True  # lose Hilfsobjekte (Icosphere)
    if arm.animation_data:
        for tr in list(arm.animation_data.nla_tracks):
            arm.animation_data.nla_tracks.remove(tr)
    if griffe:
        GR.anlegen(arm, next((a for a in bpy.data.actions if a not in alt_a and a.name in GR.FAUST_CLIPS), None))
    fig = Figur(arm, netze, name=os.path.splitext(os.path.basename(pfad))[0])
    for a in list(bpy.data.actions):
        if a in alt_a:
            continue
        if praefix:
            a.name = praefix + a.name
        sl, typ = K.art(a.name[len(praefix):])
        c = C.lesen(fig.rig, a, sl, typ)
        c.name = a.name[len(praefix):]
        fig.clips.append(c)
    return fig


def riggen(netze, vorlage_pfad, name='Rig', starr_namen=STARR):
    """Skelett aus Vorlage einpassen, Körper automatisch gewichten, Haare/Bärte/Augen starr am Kopf."""
    v = S.laden(vorlage_pfad)
    koerper = [o for o in netze if not any(s in o.name.lower() for s in starr_namen)]
    rest = [o for o in netze if o not in koerper]
    e = S.einpassen(v, koerper)
    arm = S.armature_bauen(v, e['kopf'], name, e['massstab'])
    for o in netze:
        o.modifiers.clear()
        o.vertex_groups.clear()
        o.parent = None
    _, info = G.automatisch(arm, [o for o in koerper if len(o.data.vertices) >= 100])
    for o in rest:
        G.starr(o, arm, 'Head')
    fig = Figur(arm, netze, name=name)
    fig.einpassen = e
    fig.heat = info
    return fig


def verbessern(fig, clips=None, glaetten=True):
    out, berichte = [], {}
    for c in (clips or fig.clips):
        n, b = V.alles(fig.rig, c, fig.info, glaetten_an=glaetten)
        out.append(n)
        berichte[c.name] = b
    fig.verbessert = berichte
    return out


def erzeugen(fig):
    return E.standardsatz(fig.rig, fig.info['sohle'])


def uebertragen(quelle, ziel, clips, verbessern_an=True):
    karte = U.zuordnung(quelle.rig.namen, ziel.rig.namen)
    out = []
    for c in clips:
        n = U.clip_uebertragen(quelle.rig, ziel.rig, c, karte)
        if verbessern_an:
            n, _ = V.alles(ziel.rig, n, ziel.info)
        out.append(n)
    return out


def pruefen(fig, clips):
    r = {}
    for c in clips:
        b = Q.clip(fig.rig, c, fig.info)
        b['_ok'] = Q.bestanden(b)
        r[c.name] = b
    return r


def exportieren(fig, clips, pfad, netze=None, reduzieren=True):
    akt, stat = X.aktionen_schreiben(fig.rig, clips, reduzieren=reduzieren)
    groesse = X.glb(pfad, fig.arm, netze or fig.netze, akt)
    return akt, stat, groesse
