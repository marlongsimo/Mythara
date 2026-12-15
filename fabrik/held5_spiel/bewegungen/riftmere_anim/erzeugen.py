"""Clips erzeugen: Gangzyklen (vorwärts, rückwärts, seitwärts; Gehen und Laufen), Ruhe, Sprung, Treffer,
Winken, Aufheben, Jubeln, Sitzen. Beine über Zwei-Knochen-IK, Rest über Drehungen in Figurachsen.

Figurachsen: +X = linke Seite der Figur, -Y = vorn, +Z = oben. Drehungen als (x, y, z) in Grad:
    x > 0  oberes Ende kippt nach vorn (Rumpf, Kopf nicken); bei nach unten zeigenden Gliedern nach hinten
    y > 0  linker Arm (aus der T-Pose) senkt sich; Rumpf neigt sich nach rechts
    z > 0  Drehung nach links (Blick, Becken)
Für die rechte Seite werden Werte gespiegelt (y und z mit umgekehrtem Vorzeichen).
"""
import math
import numpy as np
from mathutils import Euler, Quaternion, Vector

from .clip import Clip, FPS, quat_stetig
from .rig import reihe_aus_pose, spiegel_quat


def E(x=0.0, y=0.0, z=0.0):
    return Euler((math.radians(x), math.radians(y), math.radians(z)), 'XYZ').to_quaternion()


def glatt(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * (3 - 2 * u)


class Bauer:
    """Hilft beim Setzen einer Pose Bild für Bild."""

    def __init__(self, rig, sohle=None):
        self.rig = rig
        # Bodenregel: Sohle auf z = 0 (sohle = Höhe des Ballen-Knochens über der Sohle, aus rig_info)
        self.boden = (sohle - rig.kopf['ball_l'].z) if sohle is not None else 0.0
        self.pose = rig.ruhepose()
        self.W = rig.welt(self.pose)

    def neu(self):
        self.pose = self.rig.ruhepose()
        self.W = self.rig.welt(self.pose)

    def dreh(self, name, x=0.0, y=0.0, z=0.0, beide=False):
        """Drehung in Figurachsen (mit dem Elternknochen mitgeführt); beide=True setzt links und rechts."""
        r = self.rig
        namen = [name]
        if beide:
            namen = [name + '_l', name + '_r']
        for n in namen:
            if n not in r.index:
                continue
            q = E(x, y, z)
            if n.endswith('_r') or n.startswith('Right'):
                q = spiegel_quat(q)
            ort = self.pose[n][0]
            self.pose[n] = (ort, r.figur_drehung(n, q))
            r._aktualisiere(self.pose, self.W, n)

    def becken(self, versatz=(0, 0, 0), x=0.0, y=0.0, z=0.0):
        """Becken verschieben (Welt, relativ zur Ruhelage) und drehen."""
        r = self.rig
        D = E(x, y, z)
        ziel = r.kopf['pelvis'] + Vector(versatz) + Vector((0, 0, self.boden))
        r.setze_welt_delta(self.pose, self.W, 'pelvis', D, ort_welt=ziel)

    def fuss(self, s, ballen, nick=0.0, gier=0.0, zehe=0.0):
        """Fuß so stellen, dass der Ballen-Knochen bei 'ballen' (Welt) liegt; nick > 0 hebt die Ferse."""
        r = self.rig
        D = E(nick, 0, gier)
        a_r, b_r = r.kopf[f'foot_{s}'], r.kopf[f'ball_{s}']
        knoechel = Vector(ballen) + Vector((0, 0, self.boden)) + D @ (a_r - b_r)
        H = self.W[f'thigh_{s}'].translation
        vorn = (self.rig.welt_delta(self.W, 'pelvis') @ Vector((0, -1, 0)))
        seite = Vector((1 if s == 'l' else -1, 0, 0)) * 0.08
        pol = (H + knoechel) * 0.5 + vorn * 0.6 + seite
        fehlt = r.zwei_knochen_ik(self.pose, self.W, f'thigh_{s}', f'calf_{s}', knoechel, pol)
        r.setze_welt_delta(self.pose, self.W, f'foot_{s}', D)
        # Zehen: flach am Boden, wenn die Ferse hoch ist
        Dz = E(zehe, 0, gier) if zehe else E(0, 0, gier)
        r.setze_welt_delta(self.pose, self.W, f'ball_{s}', Dz if nick > 0 else D @ E(zehe))
        return fehlt

    def arm_ik(self, s, ziel, pol):
        return self.rig.zwei_knochen_ik(self.pose, self.W, f'upperarm_{s}', f'lowerarm_{s}', Vector(ziel), Vector(pol))

    def finger(self, krumm=15.0, daumen=8.0):
        for s in ('l', 'r'):
            for f in ('index', 'middle', 'ring', 'pinky'):
                for k in (1, 2, 3):
                    self.dreh(f'{f}_0{k}_{s}', 0, krumm * (0.8 if k == 1 else 1.0), 0)
            for k in (1, 2, 3):
                self.dreh(f'thumb_0{k}_{s}', 0, daumen * 0.5, -daumen)

    def reihe(self):
        return reihe_aus_pose(self.rig, self.pose)


def _ballen_ruhe(rig, s):
    return rig.kopf[f'ball_{s}'].copy()


def _arme_haengen(b, senken=72.0, ellbogen=14.0, vor=0.0, schwung_l=0.0, schwung_r=0.0, ell_l=0.0, ell_r=0.0):
    """Arme aus der T-Pose seitlich herab; schwung > 0 = Arm nach vorn."""
    for s, sw, el in (('l', schwung_l, ell_l), ('r', schwung_r, ell_r)):
        b.dreh(f'clavicle_{s}', 0, 4.0, 0)
        # erst senken (um Y), dann vor/zurück (um X in Figurachsen, Vorzeichen: Arm nach vorn = -X)
        q_senk = E(0, senken, 0)
        q_vor = E(-(vor + sw), 0, 0)
        q = q_vor @ q_senk
        if s == 'r':
            q = spiegel_quat(q)
        n = f'upperarm_{s}'
        b.pose[n] = (b.pose[n][0], b.rig.figur_drehung(n, q))
        b.rig._aktualisiere(b.pose, b.W, n)
        b.dreh(f'lowerarm_{s}', 0, 0, -(ellbogen + el))


def _becken_senken(rig, D, fehlt, schleife):
    """Zweiter Durchgang: Becken um die fehlende Reichweite senken (geglättet)."""
    from .verbessern import _glatt1d
    if fehlt.max() < 1e-4:
        return None
    return _glatt1d(fehlt * 1.1 + 0.002 * (fehlt > 0), 1.5, schleife)


# ---------------- Gangzyklus ----------------
GANG = {
    'gehen': dict(tempo=1.45, bilder=24, stand=0.62, hub=0.075, wippen=0.022, tiefe=0.035, kipp=4.0,
                  becken_gier=6.0, becken_roll=3.0, arm_schwung=18.0, ellbogen=14.0, ell_schwung=10.0,
                  ferse=24.0, zeh_auf=12.0, lehne=3.0),
    'laufen': dict(tempo=3.6, bilder=16, stand=0.36, hub=0.20, wippen=0.045, tiefe=0.085, kipp=0.0,
                   becken_gier=9.0, becken_roll=4.0, arm_schwung=34.0, ellbogen=78.0, ell_schwung=18.0,
                   ferse=32.0, zeh_auf=8.0, lehne=9.0),
}


def gangzyklus(rig, sohle=None, art='gehen', richtung=(0.0, -1.0), name=None, **anders):
    """Schleife auf der Stelle (Laufband). richtung: Bewegungsrichtung in xy, (0,-1) vorwärts,
    (0,1) rückwärts, (1,0) seitwärts nach links, (-1,0) nach rechts."""
    p = dict(GANG[art])
    p.update(anders)
    d = Vector((richtung[0], richtung[1], 0)).normalized()
    vor = -d.y          # Anteil vorwärts (1 vorwärts, -1 rückwärts)
    seit = abs(d.x)
    if seit > 0.5:
        p['tempo'] *= 0.55          # seitwärts kürzer
        p['arm_schwung'] *= 0.35
        p['becken_gier'] *= 0.3
        p['hub'] *= 0.8
    if vor < -0.5:
        p['tempo'] *= 0.7           # rückwärts langsamer
        p['lehne'] = -1.0
    N = p['bilder']
    T = N / FPS
    S = p['tempo'] * T * p['stand']        # Weg des Fußes relativ zum Körper während des Kontakts
    beta = p['stand']
    b = Bauer(rig, sohle)
    fps = FPS
    bilder = []
    rest_ball = {s: _ballen_ruhe(rig, s) for s in ('l', 'r')}
    huefte_z = rig.kopf['pelvis'].z
    fehlt_alle = np.zeros(N + 1)
    for durchgang in (0, 1):
        bilder = []
        for f in range(N + 1):
            phi = (f % N) / N
            b.neu()
            # Becken: zwei Wippbewegungen je Zyklus (beim Gehen hoch in der Standmitte, beim Laufen tief)
            wip = math.cos(4 * math.pi * (phi - beta / 2))
            dz = -p['tiefe'] + (p['wippen'] * 0.5 * wip if art == 'gehen' else -p['wippen'] * 0.5 * wip)
            if durchgang == 1:
                dz -= senk[f]
            seitwippen = 0.018 * math.sin(2 * math.pi * (phi - beta / 2)) * (1 if art == 'gehen' else 0.4)
            gier = p['becken_gier'] * math.cos(2 * math.pi * phi) * vor
            roll = p['becken_roll'] * math.sin(2 * math.pi * (phi - 0.25))
            b.becken((seitwippen, 0, dz), x=p['lehne'] * 0.4, y=roll, z=gier)
            # Wirbelsäule dreht gegen, Kopf hält den Blick
            b.dreh('spine_01', p['lehne'] * 0.3, -roll * 0.4, -gier * 0.4)
            b.dreh('spine_02', p['lehne'] * 0.3 + p['kipp'] * 0.1 * math.cos(4 * math.pi * phi), -roll * 0.3, -gier * 0.5)
            b.dreh('spine_03', p['lehne'] * 0.2, -roll * 0.2, -gier * 0.4)
            b.dreh('neck_01', -p['lehne'] * 0.4, 0, -gier * 0.1)
            b.dreh('Head', -p['lehne'] * 0.4, roll * 0.2, 0)
            # Arme gegengleich zu den Beinen
            sw = math.cos(2 * math.pi * phi) * vor
            _arme_haengen(b, senken=74.0 if art == 'gehen' else 66.0, ellbogen=p['ellbogen'],
                          schwung_l=-p['arm_schwung'] * sw, schwung_r=p['arm_schwung'] * sw,
                          ell_l=p['ell_schwung'] * max(0, -sw), ell_r=p['ell_schwung'] * max(0, sw))
            b.finger(18 if art == 'gehen' else 45, 10)
            # Beine
            fehlt_max = 0.0
            for s, ph0 in (('l', 0.0), ('r', 0.5)):
                ph = (phi + ph0) % 1.0
                rb = rest_ball[s].copy()
                if ph < beta:
                    u = ph / beta
                    weg = (0.5 - u) * S
                    hoehe = 0.0
                    nick = 0.0
                    # Ferse löst sich im letzten Drittel des Kontakts
                    if u > 0.62:
                        nick = p['ferse'] * glatt((u - 0.62) / 0.38)
                    # Aufsetzen über die Ferse (Zehe kurz hoch)
                    if u < 0.12 and vor > 0.5:
                        nick = -p['zeh_auf'] * (1 - glatt(u / 0.12))
                else:
                    u = (ph - beta) / (1 - beta)
                    # Hermite-Bogen: Anfangs- und Endgeschwindigkeit = Laufband (keine Knicke beim Aufsetzen)
                    m = -S * (1 - beta) / beta
                    h00, h10 = 2 * u ** 3 - 3 * u ** 2 + 1, u ** 3 - 2 * u ** 2 + u
                    h01, h11 = -2 * u ** 3 + 3 * u ** 2, u ** 3 - u ** 2
                    weg = h00 * (-0.5 * S) + h10 * m + h01 * (0.5 * S) + h11 * m
                    hoehe = p['hub'] * math.sin(math.pi * u) ** (1.4 if art == 'gehen' else 1.0)
                    nick = p['ferse'] * (1 - glatt(u / 0.45)) - p['zeh_auf'] * glatt((u - 0.6) / 0.4) * (vor > 0.5)
                    if art == 'laufen':
                        hoehe += 0.12 * math.sin(math.pi * min(1, u * 1.6)) * (vor > 0.5)  # Ferse zum Gesäß
                ball = rb + d * weg + Vector((0, 0, hoehe))
                if nick < 0:  # Zehe hoch: Drehpunkt ist die Ferse, der Ballen hebt sich
                    a_r = rig.kopf[f'foot_{s}']
                    ferse_r = Vector((a_r.x, a_r.y + 0.02, rb.z))
                    hebel = rb - ferse_r
                    ball += E(nick) @ hebel - hebel
                fehlt = b.fuss(s, ball, nick=nick)
                fehlt_max = max(fehlt_max, fehlt)
            fehlt_alle[f] = fehlt_max
            bilder.append(b.reihe())
        if durchgang == 0:
            senk = _becken_senken(rig, None, fehlt_alle, True)
            if senk is None:
                break
    D = np.array(bilder)
    D[-1] = D[0]
    D = quat_stetig(D)
    name = name or art
    cl = Clip(name, D, FPS, schleife=True, typ='fortbewegung',
              info=dict(erzeugt=True, tempo_ms=round(S / (T * beta), 3),
                        laufband=[round(-d.x * S / (T * beta) / FPS, 5), round(-d.y * S / (T * beta) / FPS, 5)]))
    return cl


# ---------------- Ruhe ----------------
def ruhe(rig, sohle=None, name='ruhe_neu', dauer=4.0):
    N = int(dauer * FPS)
    b = Bauer(rig, sohle)
    out = []
    for f in range(N + 1):
        t = f / N
        b.neu()
        atem = math.sin(2 * math.pi * t * 2)          # zwei Atemzüge
        wieg = math.sin(2 * math.pi * t)              # Gewicht von links nach rechts
        b.becken((0.012 * wieg, 0, -0.012 + 0.003 * atem), y=1.2 * wieg)
        b.dreh('spine_01', 0, -0.8 * wieg, 0)
        b.dreh('spine_02', -0.6 * atem, -0.4 * wieg, 0)
        b.dreh('spine_03', -0.8 * atem, 0, 0)
        b.dreh('neck_01', 0.6 * atem, 0, 0)
        b.dreh('Head', 2 + 1.0 * math.sin(2 * math.pi * t + 1), 0, 6 * math.sin(2 * math.pi * t * 1 + 0.5))
        _arme_haengen(b, 76 + 1.2 * atem, 12, vor=2.0)
        b.finger(16, 10)
        for s in ('l', 'r'):
            b.fuss(s, _ballen_ruhe(rig, s))
        out.append(b.reihe())
    D = quat_stetig(np.array(out))
    D[-1] = D[0]
    return Clip(name, D, FPS, True, 'stand', info=dict(erzeugt=True))


# ---------------- Einmal-Clips ----------------
def _schluessel(t, schl):
    """Lineare Kette aus (zeit, wert) mit weichem Übergang."""
    for (t0, v0), (t1, v1) in zip(schl[:-1], schl[1:]):
        if t0 <= t <= t1:
            u = glatt((t - t0) / max(t1 - t0, 1e-6))
            return np.asarray(v0, float) * (1 - u) + np.asarray(v1, float) * u
    return np.asarray(schl[-1][1] if t > schl[-1][0] else schl[0][1], float)


def treffer(rig, sohle=None, name='treffer', dauer=0.5):
    N = int(dauer * FPS)
    b = Bauer(rig, sohle)
    out = []
    for f in range(N + 1):
        t = f / FPS
        k = _schluessel(t, [(0, 0), (0.08, 1.0), (0.2, 0.8), (0.5, 0)])
        b.neu()
        b.becken((0, 0.03 * k, -0.012 - 0.02 * k), x=-4 * k)
        b.dreh('spine_02', -8 * k, 0, 3 * k)
        b.dreh('spine_03', -6 * k, 0, 2 * k)
        b.dreh('Head', -14 * k, 0, -6 * k)
        _arme_haengen(b, 76 - 12 * k, 12 + 45 * k, vor=2 + 35 * k)
        b.finger(16 + 25 * k, 10)
        for s in ('l', 'r'):
            b.fuss(s, _ballen_ruhe(rig, s))
        out.append(b.reihe())
    return Clip(name, quat_stetig(np.array(out)), FPS, False, 'stand', info=dict(erzeugt=True))


def springen(rig, sohle=None, name='springen'):
    """Sprung auf der Stelle: Ausholen, Absprung, Flug, Landung, Aufrichten (1,25 s). Die Hüfte verlässt
    den Boden mit derselben Geschwindigkeit, mit der der Abdruck endet (keine Knicke in der Bahn)."""
    N = 30
    b = Bauer(rig, sohle)
    out = []
    g = 9.81
    t_hock, t_ab, tief, ab_z = 0.30, 0.42, -0.17, -0.025
    v0 = 2 * (ab_z - tief) / (t_ab - t_hock)          # Endgeschwindigkeit des Abdrucks (u²)
    t_land = t_ab + 2 * v0 / g
    t_fang, fang = t_land + 0.12, -0.14
    for f in range(N + 1):
        t = f / FPS
        b.neu()
        if t <= t_hock:
            dz = tief * glatt(t / t_hock)
        elif t <= t_ab:
            u = (t - t_hock) / (t_ab - t_hock)
            dz = tief + (ab_z - tief) * u * u
        elif t <= t_land:
            tt = t - t_ab
            dz = ab_z + v0 * tt - 0.5 * g * tt * tt
        elif t <= t_fang:
            u = (t - t_land) / (t_fang - t_land)
            dz = ab_z + (fang - ab_z) * u * (2 - u)
        else:
            dz = fang * (1 - glatt((t - t_fang) / (1.25 - t_fang)))
        hocke = max(0.0, -dz) / 0.17
        b.becken((0, 0.02 * hocke, dz - 0.012), x=14 * hocke)
        b.dreh('spine_02', 10 * hocke, 0, 0)
        b.dreh('Head', -10 * hocke, 0, 0)
        arm = float(_schluessel(t, [(0, 0), (t_hock, -1.0), (t_ab + 0.08, 1.0), (t_land, 0.5), (t_fang + 0.05, -0.2), (1.25, 0)]))
        _arme_haengen(b, 74 - 8 * max(0, arm), 18 + 20 * max(0, arm), vor=65 * arm)
        b.finger(20, 10)
        luft = t_ab < t < t_land
        zieh = math.sin(math.pi * (t - t_ab) / (t_land - t_ab)) * 0.10 if luft else 0.0
        for s in ('l', 'r'):
            ball = _ballen_ruhe(rig, s)
            if luft:
                ball.z += max(0.0, dz - ab_z) + zieh * 0.3
                b.fuss(s, ball, nick=30 * (1 - zieh / 0.10) * 0.7)
            elif t <= t_ab:
                ab = ((t - t_hock) / (t_ab - t_hock)) ** 2 if t > t_hock else 0.0
                b.fuss(s, ball, nick=30 * ab * 0.7)
            else:
                # Landung über den Ballen: Ferse senkt sich in 0,1 s
                b.fuss(s, ball, nick=21 * (1 - glatt((t - t_land) / 0.1)))
        out.append(b.reihe())
    return Clip(name, quat_stetig(np.array(out)), FPS, False, 'frei',
                info=dict(erzeugt=True, flug_m=round(v0 * v0 / (2 * g), 3), flug_s=round(t_land - t_ab, 3)))


def winken(rig, sohle=None, name='winken', dauer=2.0):
    N = int(dauer * FPS)
    b = Bauer(rig, sohle)
    out = []
    for f in range(N + 1):
        t = f / FPS
        heb = float(_schluessel(t, [(0, 0), (0.35, 1.0), (1.6, 1.0), (2.0, 0)]))
        b.neu()
        b.becken((0.008 * heb, 0, -0.012), y=1.5 * heb)
        b.dreh('spine_03', 0, 2 * heb, 0)
        b.dreh('Head', 2, -2 * heb, -5 * heb)
        _arme_haengen(b, 76, 12, vor=2)
        # rechter Arm hoch, Unterarm winkt
        wink = math.sin(2 * math.pi * 2.2 * max(0, t - 0.35)) * heb
        q = E(-15 * heb, 76 * (1 - heb) - 50 * heb, 0)
        b.pose['upperarm_r'] = (b.pose['upperarm_r'][0], rig.figur_drehung('upperarm_r', spiegel_quat(q)))
        rig._aktualisiere(b.pose, b.W, 'upperarm_r')
        b.dreh('lowerarm_r', 0, -(70 * heb) - 22 * wink, -12 - 10 * heb)
        b.dreh('hand_r', 0, 0, 8 * wink)
        b.finger(10, 6)
        for s in ('l', 'r'):
            b.fuss(s, _ballen_ruhe(rig, s))
        out.append(b.reihe())
    return Clip(name, quat_stetig(np.array(out)), FPS, False, 'stand', info=dict(erzeugt=True))


def jubeln(rig, sohle=None, name='jubeln', dauer=1.5):
    N = int(dauer * FPS)
    b = Bauer(rig, sohle)
    out = []
    for f in range(N + 1):
        t = f / FPS
        heb = float(_schluessel(t, [(0, 0), (0.25, 1.0), (1.2, 1.0), (1.5, 0)]))
        hops = max(0.0, math.sin(2 * math.pi * 2 * max(0, t - 0.25))) * heb * 0.05 if 0.25 < t < 1.15 else 0.0
        b.neu()
        b.becken((0, 0, -0.012 + hops - 0.03 * heb * (1 - hops / 0.05 if hops else 1)), x=-3 * heb)
        b.dreh('spine_03', -6 * heb, 0, 0)
        b.dreh('Head', -12 * heb, 0, 0)
        _arme_haengen(b, 76 - 76 * heb - 55 * heb, 12 + 25 * heb, vor=-5 * heb)
        b.finger(16 + 30 * heb, 10 + 8 * heb)
        for s in ('l', 'r'):
            ball = _ballen_ruhe(rig, s)
            ball.z += hops
            b.fuss(s, ball, nick=18 * hops / 0.05 if hops else 0.0)
        out.append(b.reihe())
    return Clip(name, quat_stetig(np.array(out)), FPS, False, 'frei', info=dict(erzeugt=True))


def aufheben(rig, sohle=None, name='aufheben', dauer=1.8, ziel=(-0.16, -0.32, 0.05)):
    """In die Hocke, rechte Hand greift zum Boden vor dem rechten Fuß, Aufrichten."""
    N = int(dauer * FPS)
    b = Bauer(rig, sohle)
    out = []
    H = rig.kopf['Head'].z
    s_ = H / 1.6
    ziel = Vector(ziel) * s_
    for f in range(N + 1):
        t = f / FPS
        k = float(_schluessel(t, [(0, 0), (0.6, 1.0), (1.0, 1.0), (1.6, 0), (1.8, 0)]))
        b.neu()
        b.becken((0, 0.06 * k, -0.012 - 0.33 * k), x=24 * k, z=-6 * k)
        b.dreh('spine_01', 10 * k, 0, 0)
        b.dreh('spine_02', 12 * k, 0, -4 * k)
        b.dreh('spine_03', 8 * k, 0, 0)
        b.dreh('Head', -18 * k, 0, 0)
        _arme_haengen(b, 76, 14 + 20 * k, vor=2 + 25 * k)
        b.finger(16, 10)
        for s in ('l', 'r'):
            ball = _ballen_ruhe(rig, s)
            b.fuss(s, ball)
        # Greifen: Handgelenk zum Ziel (während k > 0,4)
        g = glatt((k - 0.4) / 0.6)
        if g > 0:
            hand = b.W['hand_r'].translation.lerp(ziel + Vector((0, 0, 0.06)), g)
            sch, ell, hg = (b.W[n].translation for n in ('upperarm_r', 'lowerarm_r', 'hand_r'))
            pol = ell + (ell - (sch + hg) * 0.5) * 2.0 + Vector((-0.02, 0.02, 0))
            b.arm_ik('r', hand, pol)
            greif = float(_schluessel(t, [(0.6, 0), (0.85, 1.0), (1.2, 1.0), (1.4, 0)]))
            for fi in ('index', 'middle', 'ring', 'pinky'):
                for kk in (1, 2, 3):
                    b.dreh(f'{fi}_0{kk}_r', 0, 16 + 50 * greif * g, 0)
        out.append(b.reihe())
    return Clip(name, quat_stetig(np.array(out)), FPS, False, 'stand', info=dict(erzeugt=True))


def sitzen(rig, sohle=None, name='sitzen', dauer=4.0, sitzhoehe=0.46):
    """Sitzen auf einer Bank oder einem Stuhl (Sitzfläche sitzhoehe m), atmend, Schleife."""
    N = int(dauer * FPS)
    b = Bauer(rig, sohle)
    out = []
    s_ = rig.kopf['Head'].z / 1.6
    for f in range(N + 1):
        t = f / N
        atem = math.sin(2 * math.pi * t * 2)
        b.neu()
        hz = sitzhoehe * s_ + 0.09 * s_
        b.becken((0, 0.10 * s_, hz - rig.kopf['pelvis'].z), x=-6)
        b.dreh('spine_02', 8 - 0.6 * atem, 0, 0)
        b.dreh('spine_03', 4 - 0.8 * atem, 0, 0)
        b.dreh('Head', 4 + 2 * math.sin(2 * math.pi * t), 0, 8 * math.sin(2 * math.pi * t + 1))
        _arme_haengen(b, 70, 55, vor=28)
        b.finger(20, 10)
        for s in ('l', 'r'):
            ball = _ballen_ruhe(rig, s)
            ball.y -= 0.42 * s_
            ball.x *= 1.25
            b.fuss(s, ball)
        out.append(b.reihe())
    D = quat_stetig(np.array(out))
    D[-1] = D[0]
    return Clip(name, D, FPS, True, 'frei', info=dict(erzeugt=True, sitzhoehe_m=sitzhoehe))


def standardsatz(rig, sohle=None):
    """Alle erzeugbaren Clips. Für eine Figur ohne eigene Clips liefert das einen spielbaren Grundsatz."""
    out = [
        ruhe(rig, sohle),
        gangzyklus(rig, sohle, 'gehen', (0, -1), 'gehen_neu'),
        gangzyklus(rig, sohle, 'laufen', (0, -1), 'laufen_neu'),
        gangzyklus(rig, sohle, 'gehen', (0, 1), 'gehen_rueckwaerts'),
        gangzyklus(rig, sohle, 'gehen', (1, 0), 'gehen_links'),
        gangzyklus(rig, sohle, 'gehen', (-1, 0), 'gehen_rechts'),
        gangzyklus(rig, sohle, 'laufen', (0, 1), 'laufen_rueckwaerts'),
        gangzyklus(rig, sohle, 'laufen', (1, 0), 'laufen_links'),
        gangzyklus(rig, sohle, 'laufen', (-1, 0), 'laufen_rechts'),
        springen(rig, sohle), treffer(rig, sohle), winken(rig, sohle), aufheben(rig, sohle), jubeln(rig, sohle), sitzen(rig, sohle),
    ]
    # einzelne Ausreißer (Kontaktwechsel, Landung) wie bei importierten Clips nachglätten
    from .verbessern import glaetten
    bein = [rig.index[n] for n in rig.namen if n.split('_')[0] in ('root', 'pelvis', 'thigh', 'calf', 'foot', 'ball')]
    return [glaetten(c, sigma=0.8, nur_spitzen=True, ohne=bein if c.typ == 'fortbewegung' else None) for c in out]
