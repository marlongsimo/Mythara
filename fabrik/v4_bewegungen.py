"""Mythara Fabrik – Bewegungen für Helden v4 (ein Skelett, 43 Knochen) neu bauen.

  <blender-python> fabrik/v4_bewegungen.py -- <grundkoerper.glb> <ziel.glb> [nur=stich,angriff] [fps=30]

Jede Bewegung ist einmal beschrieben (BEWEGUNGEN unten) und wird für die übergebene Figur ausgerechnet – Mann und Frau
haben dasselbe Skelett mit eigenen Maßen. Grundlage ist die Grundhaltung (Entscheidung des Nutzers, helden.v4/README.md):
Beine wie im Idle des Modells, Arme 12° weiter vom Körper weg.

Beschreibung einer Bewegung: Schlüsselbilder (Zeit in s → Werte), dazwischen weich (Catmull-Rom). Werte sind Gelenkwinkel in Grad
gegenüber der Grundhaltung, in Körperachsen (x = links, y = hinten, z = oben), vom Rumpf zur Hand verkettet:
  becken=(vor, seit, dreh)  becken_pos=(x, y, z in m, mal Beinlänge/0,8)  ruecken=(vor, seit, dreh; verteilt auf Spine, Chest, UpperChest)
  kopf=(nick, neig, dreh)   armR/armL=(vor, seit, dreh)   ellR/ellL=(beuge, dreh)   handR/handL=(beuge, ulnar, dreh)
  faustR/faustL=0…1 (Finger schließen)   greifL=d: linke Hand fasst die Waffe der rechten, d m neben deren Faust (+ = zum Knauf)
  waffeR=(x, y, z, dx, dy, dz): Griff der rechten Hand an diesem Punkt (m, relativ zur oberen Brust, Körperachsen) und Klinge in diese Richtung –
    der Arm richtet sich per IK danach (genauer als Gelenkwinkel)
  waffeL=(x, y, z, dx, dy, dz): wie waffeR für die linke Hand (Bogen: Richtung = oberer Wurfarm)
  ellbogenR/ellbogenL=(x, y, z): Richtung, in die der Ellbogen zeigt (sonst außen-vorn-unten; ellbogenL wirkt mit greifL)
  (None schaltet greifL/zugR wieder ab)   zugR=d: rechte Hand zieht die Sehne des Bogens in der linken, d m hinter deren Faust (Arme dafür per IK)   fussR/fussL=(x, y, z in m, dreh, ferse) – Füße per Zwei-Knochen-IK, sonst stehen sie fest
„basis“: statt der festen Grundhaltung läuft eine Bewegung des Modells darunter (Idle, Walk, Run); beschriebene Gelenke liegen darüber.
"""
import math, os, sys
import bpy
from mathutils import Matrix, Vector, Quaternion, Euler

a = sys.argv[sys.argv.index("--") + 1:]; QUELLE, ZIEL = a[0], a[1]; opt = dict(x.split("=", 1) for x in a[2:] if "=" in x)
FPS = int(opt.get("fps", 30)); NUR = set(opt["nur"].split(",")) if opt.get("nur") else None
ARM_AUSSEN = 12.0                                                           # Grundhaltung: Arme so viel weiter vom Körper weg als im Idle

# ───────────────────────── Bewegungen ─────────────────────────
# (name, dauer in s, schleife, basis, [Schlüsselbilder (t, {werte})]) – Werte bleiben bis zur nächsten Änderung stehen
def K(t, **w): return (t, w)
BEREIT = dict(waffeR=(-0.25, -0.22, -0.14, 0, -0.8, 0.6), faustR=1, ellbogenR=(-0.5, 0.5, -0.8))          # Einhandwaffe locker vor der rechten Hüfte, Spitze schräg nach vorn oben
# Bogen (Entscheidung des Nutzers): starr in der linken Hand. Im Stehen und Laufen hängt der Arm, der Bogen liegt parallel zum Boden;
# zum Schießen hebt sich der gestreckte Arm gerade nach vorn bis in die Waagerechte, der Bogen steht dann senkrecht.
# Speer und Stab (Entscheidung des Nutzers 30.11.: Spitze nicht in den Boden): in Ruhe, beim Gehen und Laufen aufrecht neben dem Körper, Spitze nach oben
AUFRECHT = dict(waffeR=(-0.25, -0.24, -0.18, 0, -0.15, 1), ellbogenR=(-0.5, 0.7, -0.6), faustR=1)
BOGEN = dict(waffeL=(0.27, -0.12, -0.36, 0, -1, 0), ellbogenL=(0.3, 0.9, -0.3), faustL=1)
NULL = dict(becken=(0, 0, 0), becken_pos=(0, 0, 0), ruecken=(0, 0, 0), kopf=(0, 0, 0), fussL=(0, 0, 0, 0, 0), fussR=(0, 0, 0, 0, 0))
BEWEGUNGEN = [
    ("ruhe", None, True, "Idle", []),
    ("gehen", None, True, "Walk", []),
    ("laufen", None, True, "Run", []),
    # Einhandschwert: Hand an die rechte Seite zurück, Ausfallschritt, gerader Stoß nach vorn, zurück
    ("stich", 1.0, False, None, [
        K(0.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.24, ellbogenR=(-0.5, 0.8, -0.5), becken=(0, 0, -16), becken_pos=(0, 0.03, -0.02), ruecken=(3, 0, -20), kopf=(0, 0, 28), waffeR=(-0.30, -0.08, -0.04, 0, -1, 0.2), armL=(24, 8, 0), ellL=(45, 0), fussL=(0, -0.06, 0, 0, 0)),
        K(0.42, becken=(6, 0, 20), becken_pos=(0, -0.16, -0.07), ruecken=(10, 0, 24), kopf=(-4, 0, -30), ellbogenR=(-0.7, 0.2, -0.8), waffeR=(-0.17, -0.44, 0.10, 0, -1, 0.42), armL=(-28, 16, 0), ellL=(35, 0), fussL=(0, -0.34, 0, 0, 0), fussR=(0, 0.04, 0, 12, 18)),
        K(0.56, waffeR=(-0.17, -0.45, 0.10, 0, -1, 0.42)),
        K(1.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
    ]),
    # Einhandschwert (Wunsch des Nutzers 1.12.): seitlicher Hieb – Oberkörper nach rechts eindrehen, Schwert rechts auf Schulterhöhe ausholen,
    # mit Ausfallschritt waagerecht vor dem Körper nach links durchziehen, zurück (der Dolch behält „stich“)
    ("hieb1h", 1.0, False, None, [
        K(0.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.28, becken=(0, 0, -14), becken_pos=(0, 0.03, 0), ruecken=(-4, 0, -22), kopf=(0, 0, 26), ellbogenR=(-0.7, 0.4, -0.5), waffeR=(-0.32, -0.16, 0.08, -0.7, 0.4, 0.6), armL=(8, 6, 0), ellL=(30, 0), fussL=(0, -0.05, 0, 0, 0)),
        K(0.46, becken=(6, 0, 12), becken_pos=(0, -0.12, -0.08), ruecken=(10, 0, 16), kopf=(-4, 0, -14), ellbogenR=(-0.6, 0.2, -0.8), waffeR=(-0.10, -0.50, 0.06, 0.4, -0.9, 0.05), armL=(-6, 8, 0), ellL=(25, 0), fussL=(0, -0.32, 0, 0, 0), fussR=(0, 0.04, 0, 12, 16)),
        K(0.60, becken=(10, 0, 20), becken_pos=(0, -0.12, -0.09), ruecken=(16, 0, 26), kopf=(-6, 0, -24), waffeR=(0.0, -0.40, 0.0, 0.6, -0.8, 0.0)),
        K(1.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
    ]),
    # Streitkolben (Wunsch des Nutzers 1.12.): Körper nach links eindrehen, rechte Hand holt links unten aus, Schlag schräg von links unten
    # nach rechts oben (Rückhand), zurück
    ("hieb_kolben", 1.0, False, None, [
        K(0.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.30, becken=(2, 0, 16), becken_pos=(0, 0.02, -0.02), ruecken=(4, 0, 24), kopf=(0, 0, -26), ellbogenR=(-0.6, -0.5, -0.6), waffeR=(0.0, -0.42, -0.18, 0.5, -0.3, -0.8), armL=(8, 6, 0), ellL=(30, 0), fussL=(0, -0.04, 0, 0, 0)),
        K(0.48, becken=(-4, 0, -6), becken_pos=(0, -0.10, -0.06), ruecken=(-6, 0, -10), kopf=(2, 0, 8), ellbogenR=(-0.7, 0.2, -0.7), waffeR=(-0.12, -0.40, 0.0, -0.4, -0.7, 0.6), armL=(-6, 8, 0), ellL=(25, 0), fussL=(0, -0.30, 0, 0, 0), fussR=(0, 0.04, 0, 12, 16)),
        K(0.60, becken=(-6, 0, -16), becken_pos=(0, -0.10, -0.07), ruecken=(-8, 0, -22), kopf=(4, 0, 20), waffeR=(-0.30, -0.32, 0.24, -0.5, -0.2, 0.85)),
        K(1.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
    ]),
    # Beil, Spitzhacke, Streitkolben: rechts neben dem Kopf ausholen, schräg nach vorn unten schlagen
    ("angriff", 1.0, False, None, [
        K(0.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.30, becken=(-3, 0, -12), becken_pos=(0, 0.03, 0), ruecken=(-6, -3, -16), kopf=(4, 0, 20), waffeR=(-0.30, -0.06, 0.34, 0, 0.45, 0.9), armL=(28, 10, 0), ellL=(50, 0), fussL=(0, -0.05, 0, 0, 0)),
        K(0.50, becken=(9, 0, 14), becken_pos=(0, -0.10, -0.07), ruecken=(18, 2, 18), kopf=(-10, 0, -18), waffeR=(-0.19, -0.42, 0.08, 0, -0.75, 0.65), armL=(-22, 14, 0), ellL=(40, 0), fussL=(0, -0.24, 0, 0, 0), fussR=(0, 0.03, 0, 10, 12)),
        K(0.62, becken=(12, 0, 16), becken_pos=(0, -0.10, -0.10), ruecken=(24, 2, 20), kopf=(-12, 0, -20), waffeR=(-0.17, -0.40, -0.12, 0, -0.9, -0.45)),
        K(1.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
    ]),
]
LOCKER = dict(faustR=0.85, faustL=0.45, handR=(0, 22, 0))                   # Grundbewegungen des Modells: rechte Hand hält, linke locker, Klinge leicht gesenkt
for i_, b_ in enumerate(BEWEGUNGEN):
    if b_[3] and not b_[4]: BEWEGUNGEN[i_] = (b_[0], b_[1], b_[2], b_[3], [K(0, **LOCKER)])
# Zweihänder in Ruhe, Gehen, Laufen (Wunsch des Nutzers 1.12.: wie ein großes Zweihandschwert vor dem Körper getragen): beide Hände am Griff
# auf Bauchhöhe, linke über der rechten, Klinge senkrecht vor der rechten Brust
ZWEIHAND_HALT = dict(waffeR=(-0.09, -0.40, -0.08, -0.12, -0.1, 1.0), faustR=1, faustL=1, greifL=-0.09, ellbogenR=(-0.8, -0.2, -0.5), ellbogenL=(0.8, -0.2, -0.5))
BEWEGUNGEN += [
    # Zweihandschwert (Wunsch des Nutzers 1.12., seitlicher Schwung): aus der Haltung den Oberkörper nach rechts eindrehen (Schwert rechts
    # auf Schulterhöhe), dann mit der Drehung nach links waagerecht vor dem Körper durchschwingen; die Hände bleiben vor der Brust
    ("hieb2h", 1.0, False, None, [
        K(0.00, **ZWEIHAND_HALT, **NULL),
        K(0.30, becken=(0, 0, -14), becken_pos=(0, 0.02, 0), ruecken=(-4, 0, -20), kopf=(0, 0, 30), waffeR=(-0.30, -0.34, 0.08, -0.6, 0.45, 0.65), fussL=(0, -0.04, 0, 0, 0)),
        K(0.48, becken=(6, 0, 8), becken_pos=(0, -0.13, -0.10), ruecken=(8, 0, 10), kopf=(-4, 0, -10), waffeR=(-0.06, -0.52, 0.0, 0.3, -0.95, 0.05), fussL=(0, -0.36, 0, 0, 0), fussR=(0, 0.06, 0, 12, 18)),
        K(0.60, becken=(10, 0, 16), becken_pos=(0, -0.13, -0.11), ruecken=(14, 0, 20), kopf=(-6, 0, -28), waffeR=(0.02, -0.34, 0.06, 0.7, -0.5, 0.1)),
        K(0.80, becken=(4, 0, 8), becken_pos=(0, -0.04, -0.04), ruecken=(6, 0, 10), kopf=(-2, 0, -8), waffeR=(0.0, -0.42, -0.08, 0.2, -0.3, 0.9)),   # Klinge wieder aufrichten
        K(1.00, **ZWEIHAND_HALT, **NULL),
    ]),
    # Schild heben und halten (bleibt am Ende stehen)
    ("block", 0.35, False, None, [
        K(0.00, **BEREIT),
        K(0.35, becken=(4, 0, 12), becken_pos=(0, 0.02, -0.07), ruecken=(8, 0, 10), kopf=(-4, 0, -18), armL=(42, 10, 100), ellL=(92, 0), handL=(0, 0, 0), faustL=1, waffeR=(-0.30, -0.14, -0.14, 0, -0.6, 0.8), fussL=(0, -0.12, 0, 0, 0), fussR=(0, 0.06, 0, 14, 0)),
    ]),
    # Bogen: seitlich drehen, Bogenarm heben, Sehne zur Wange ziehen, lösen, senken
    ("bogen", 1.0, False, None, [
        K(0.00, **BOGEN, faustR=0.6),
        K(0.15, waffeL=(0.25, -0.34, -0.26, 0, -0.7, 0.7)),
        K(0.28, becken=(0, 0, -6), ruecken=(-2, 0, -6), kopf=(0, 0, 8), waffeL=(0.21, -0.54, 0.05, 0, 0, 1), fussR=(0, 0.16, 0, 30, 0), fussL=(0, -0.10, 0, 0, 0), armR=(60, 20, 0), ellR=(110, 0), zugR=0.30),
        K(0.55, ruecken=(-4, 0, -8), zugR=0.9),
        K(0.66, zugR=0.9),
        K(0.72, zugR=None, armR=(40, 40, -10), ellR=(115, 0), faustR=0.2),
        K(0.80, waffeL=(0.21, -0.54, 0.05, 0, 0, 1)),
        K(0.90, waffeL=(0.25, -0.34, -0.26, 0, -0.7, 0.7)),
        K(1.00, **NULL, **BOGEN, armR=(0, 0, 0), ellR=(0, 0), faustR=0.6),
    ]),
]

# Steingolem-Bogen: steiler Schuss in den Himmel, lange gehalten (der Bogen glüht), lösen – der Stein fällt von oben auf den Gegner (wirkt 1,0 s nach Beginn)
BEWEGUNGEN += [
    ("spezial_bogen", 2.0, False, None, [                                # tief in die Knie, steil nach oben zielen, lange halten (Bogen lädt sich auf, 0,45–1,3 s), lösen bei 1,36 s
        K(0.00, **BOGEN, faustR=0.6),
        K(0.20, waffeL=(0.25, -0.34, -0.20, 0, -0.5, 0.86), becken_pos=(0, 0.02, -0.08)),
        K(0.45, becken=(-6, 0, -10), becken_pos=(0, 0.08, -0.20), ruecken=(-10, 0, -8), kopf=(-24, 0, 8), waffeL=(0.18, -0.40, 0.30, 0, 0.42, 0.91), fussR=(0, 0.26, 0, 34, 0), fussL=(0, -0.20, 0, 0, 0), armR=(80, 20, 0), ellR=(110, 0), zugR=0.30),
        K(0.80, ruecken=(-12, 0, -10), zugR=1.0),
        K(1.30, ruecken=(-13, 0, -10), becken_pos=(0, 0.09, -0.22), zugR=1.02),
        K(1.36, zugR=None, armR=(70, 50, -10), ellR=(100, 0), faustR=0.1),
        K(1.55, waffeL=(0.18, -0.40, 0.30, 0, 0.42, 0.91)),
        K(1.75, waffeL=(0.25, -0.34, -0.20, 0, -0.5, 0.86), becken_pos=(0, 0.02, -0.06)),
        K(2.00, **NULL, **BOGEN, armR=(0, 0, 0), ellR=(0, 0), faustR=0.6),
    ]),
]

HAMMER_HALT = dict(waffeR=(-0.09, -0.40, -0.10, -0.12, -0.1, 1.0), faustR=1, faustL=1, greifL=0.18, ellbogenR=(-0.8, -0.2, -0.5), ellbogenL=(0.8, -0.2, -0.5))   # Kriegshammer vor dem Körper, Kopf oben, linke Hand unter der rechten
RING_HALT = dict(waffeR=(-0.27, -0.18, -0.18, 0, -1, 0.2), faustR=1, ellbogenR=(-0.5, 0.5, -0.8))         # Wurfring an der rechten Hüfte, Steg nach vorn
BUCH_DREH = -90                                                              # Unterarm so weit nach außen gedreht, dass die Handfläche (mit dem Buch) nach oben zeigt
BUCH_HALT = dict(armR=(18, 14, 0), ellR=(74, BUCH_DREH), handR=(0, 0, 0), faustR=0.0)                   # Zauberbuch schwebt über der offenen, nach oben gedrehten Handfläche vor der rechten Brust (Finger gestreckt)
SCHULTER = dict(waffeR=(-0.25, -0.05, 0.13, 0, 0.72, 0.7), faustR=1, faustL=0.45)   # Zweihänder liegt auf der rechten Schulter
ANGEL = (-0.22, -0.36, -0.02, 0, -0.75, 0.66)                                # Angel schräg nach vorn oben
SCHILD = dict(armL=(24, 10, 100), ellL=(80, 0), handL=(0, 0, 0), faustL=1)   # Schild beim Gehen vor Brust und Bauch, Oberkante unter dem Kinn
BEWEGUNGEN += [
    ("ruhe_2h", None, True, "Idle", [K(0, **ZWEIHAND_HALT)]),
    ("gehen_2h", None, True, "Walk", [K(0, **ZWEIHAND_HALT)]),
    ("laufen_2h", None, True, "Run", [K(0, **ZWEIHAND_HALT)]),
    ("ruhe_aufrecht", None, True, "Idle", [K(0, **AUFRECHT)]),
    ("gehen_aufrecht", None, True, "Walk", [K(0, **AUFRECHT)]),
    ("laufen_aufrecht", None, True, "Run", [K(0, **AUFRECHT)]),
    ("ruhe_buch", None, True, "Idle", [K(0, **BUCH_HALT)]),
    ("gehen_buch", None, True, "Walk", [K(0, **BUCH_HALT)]),
    ("laufen_buch", None, True, "Run", [K(0, **BUCH_HALT)]),
    ("ruhe_bogen", None, True, "Idle", [K(0, **BOGEN)]),
    ("gehen_bogen", None, True, "Walk", [K(0, **BOGEN)]),
    ("laufen_bogen", None, True, "Run", [K(0, **BOGEN)]),
    ("schild_laufen", None, True, "Walk", [K(0, **SCHILD, faustR=0.85, handR=(0, 22, 0))]),
    # Speer (Wunsch des Nutzers 1.12.): aus der aufrechten Haltung nach vorn kippen, linke Hand greift den Schaft, zurückziehen, gerade nach vorn
    # stoßen, zurück und wieder aufrichten
    ("stich2h", 1.0, False, None, [
        K(0.00, **AUFRECHT, **NULL, greifL=None, faustL=0.45, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.16, waffeR=(-0.22, -0.16, -0.14, 0.4, -0.75, 0.55), ellbogenR=(-0.7, 0.6, -0.1), armL=(28, 12, 0), ellL=(55, 0), faustL=0.6),
        K(0.20, waffeR=(-0.18, -0.16, -0.14, 0.45, -0.85, 0.2), ellbogenR=(-0.7, 0.6, -0.1), ellbogenL=(0.7, 0.4, -0.6), greifL=-0.24, faustR=1, faustL=1),
        K(0.32, becken=(0, 0, -12), becken_pos=(0, 0.03, -0.02), ruecken=(2, 0, -12), kopf=(0, 0, 20), waffeR=(-0.22, -0.09, -0.14, 0.45, -0.85, 0.2), ellbogenR=(-0.7, 0.6, -0.1), ellbogenL=(0.7, 0.4, -0.6), greifL=-0.24, fussL=(0, -0.06, 0, 0, 0)),
        K(0.48, becken=(6, 0, 14), becken_pos=(0, -0.16, -0.07), ruecken=(10, 0, 16), kopf=(-4, 0, -20), waffeR=(-0.06, -0.24, -0.08, -0.1, -0.93, 0.3), ellbogenR=(-0.7, 0.6, -0.1), ellbogenL=(0.7, 0.4, -0.6), greifL=-0.12, fussL=(0, -0.34, 0, 0, 0), fussR=(0, 0.04, 0, 12, 18)),
        K(0.60, waffeR=(-0.06, -0.25, -0.08, -0.1, -0.93, 0.3), ellbogenR=(-0.7, 0.6, -0.1), ellbogenL=(0.7, 0.4, -0.6), greifL=-0.12),
        K(0.80, waffeR=(-0.18, -0.16, -0.14, 0.45, -0.85, 0.2), ellbogenR=(-0.7, 0.6, -0.1), ellbogenL=(0.7, 0.4, -0.6), greifL=-0.24, **NULL),
        K(0.84, waffeR=(-0.22, -0.16, -0.14, 0.4, -0.75, 0.55), ellbogenR=(-0.7, 0.6, -0.1), greifL=None, armL=(28, 12, 0), ellL=(55, 0), faustL=0.6),
        K(1.00, **AUFRECHT, armL=(0, 0, 0), ellL=(0, 0), faustL=0.45),
    ]),
    # Armbrust: mit der rechten Hand heben, linke stützt, Schuss mit kleinem Rückstoß, senken
    ("armbrust1h", 1.0, False, None, [
        K(0.00, waffeR=(-0.24, -0.24, -0.12, 0, -0.5, 0.86), faustR=1, faustL=0.4, armL=(0, 0, 0), ellL=(0, 0), **NULL),
        K(0.30, ruecken=(-2, 0, -6), kopf=(2, 0, 6), waffeR=(-0.12, -0.36, 0.10, 0, -0.08, 1), armL=(52, -28, 0), ellL=(58, 0), faustL=0.6, fussR=(0, 0.12, 0, 24, 0), fussL=(0, -0.08, 0, 0, 0)),
        K(0.50, waffeR=(-0.12, -0.36, 0.10, 0, -0.08, 1)),
        K(0.57, ruecken=(-5, 0, -6), waffeR=(-0.12, -0.33, 0.13, 0, 0.12, 1)),
        K(0.72, waffeR=(-0.12, -0.36, 0.10, 0, -0.06, 1)),
        K(1.00, waffeR=(-0.24, -0.24, -0.12, 0, -0.5, 0.86), armL=(0, 0, 0), ellL=(0, 0), faustL=0.4, **NULL),
    ]),
    # Zauber mit Stab: Stab anheben, mit der freien Hand nach vorn stoßen, Stab folgt
    ("zauber_stab", 1.0, False, None, [
        K(0.00, waffeR=(-0.28, -0.18, -0.08, 0, -0.12, 1), ellbogenR=(-0.5, 0.5, -0.8), faustR=1, faustL=0.2, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.30, becken_pos=(0, 0.02, 0.0), ruecken=(-6, 0, -10), kopf=(4, 0, 10), waffeR=(-0.30, -0.08, 0.22, 0, 0.25, 1), armL=(30, 20, 0), ellL=(80, 0), fussL=(0, -0.05, 0, 0, 0)),
        K(0.48, becken_pos=(0, -0.08, -0.04), ruecken=(10, 0, 12), kopf=(-6, 0, -12), waffeR=(-0.20, -0.38, 0.14, 0, -0.7, 0.7), armL=(82, 6, 0), ellL=(8, 0), faustL=0, fussL=(0, -0.22, 0, 0, 0), fussR=(0, 0.03, 0, 8, 10)),
        K(0.66, waffeR=(-0.20, -0.39, 0.14, 0, -0.7, 0.7), armL=(84, 6, 0), ellL=(6, 0)),
        K(1.00, waffeR=(-0.28, -0.18, -0.08, 0, -0.12, 1), ellbogenR=(-0.5, 0.5, -0.8), faustL=0.2, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
    ]),
    # Spezialangriffe der Beute (Etappe 2, 03.12.): der Treffer-Effekt am Gegner (fabrik/spezial_effekte.py) beginnt bei „wirkt“
    # Waldgott-Stab: Stab hoch über den Kopf, dann mit dem Fuß voran in den Boden rammen, freie Hand zum Gegner – Ranken wachsen dort (wirkt 0,62 s)
    ("spezial_stab", 2.0, False, None, [                                 # hoch in die Luft, halten (Spitze lädt sich auf, 0,35–1,15 s), auf den Gegner schleudern (wirkt 1,3 s)
        K(0.00, waffeR=(-0.28, -0.18, -0.08, 0, -0.12, 1), ellbogenR=(-0.5, 0.5, -0.8), faustR=1, faustL=0.2, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.35, becken_pos=(0, 0.02, 0.01), ruecken=(-12, 0, 0), kopf=(22, 0, 0), waffeR=(-0.12, -0.06, 0.52, 0, 0.05, 1), ellbogenR=(-0.7, 0.2, 0.3), armL=(110, 35, 0), ellL=(40, 0), faustL=0.1, fussL=(0, -0.06, 0, 0, 0)),
        K(0.75, ruecken=(-14, 0, 2), kopf=(24, 0, 2), waffeR=(-0.11, -0.05, 0.56, 0, 0.03, 1), armL=(118, 38, 0)),
        K(1.15, ruecken=(-16, 0, 0), kopf=(26, 0, 0), waffeR=(-0.12, -0.05, 0.57, 0, 0.0, 1), armL=(120, 40, 0)),
        K(1.32, becken=(6, 0, 0), becken_pos=(0, -0.08, -0.10), ruecken=(16, 0, 4), kopf=(-8, 0, -4), waffeR=(-0.20, -0.40, 0.12, 0, -0.75, 0.66), ellbogenR=(-0.6, 0.4, -0.6), armL=(82, 10, 0), ellL=(6, 0), faustL=0, fussL=(0, -0.26, 0, 0, 0), fussR=(0, 0.06, 0, 10, 14)),
        K(1.55, waffeR=(-0.20, -0.41, 0.12, 0, -0.75, 0.66), armL=(84, 10, 0)),
        K(2.00, waffeR=(-0.28, -0.18, -0.08, 0, -0.12, 1), ellbogenR=(-0.5, 0.5, -0.8), faustL=0.2, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
    ]),
    # Nischenwaffen 40–65 (Nutzer 3.12., Konzept doku/konzepte/waffen-spezial.md): normale Angriffe
    # Steingolem-Kriegshammer: beide Hände am Stiel (linke unter der rechten), über die rechte Schulter hoch ausholen, mit Ausfallschritt vor sich auf den Boden schmettern
    ("hieb_hammer", 1.0, False, None, [
        K(0.00, **HAMMER_HALT, **NULL),
        K(0.34, becken=(-4, 0, -10), becken_pos=(0, 0.04, 0.0), ruecken=(-12, 0, -14), kopf=(6, 0, 14), waffeR=(-0.16, -0.10, 0.30, -0.2, 0.6, 0.75), ellbogenR=(-0.8, 0.3, 0.2), ellbogenL=(0.6, 0.2, 0.3), fussL=(0, -0.05, 0, 0, 0)),
        K(0.44, waffeR=(-0.14, -0.06, 0.36, -0.15, 0.75, 0.6)),
        K(0.56, becken=(10, 0, 8), becken_pos=(0, -0.14, -0.16), ruecken=(14, 0, 8), kopf=(-10, 0, -8), waffeR=(-0.06, -0.52, -0.18, 0, -0.97, 0.08), ellbogenR=(-0.7, 0.4, -0.6), ellbogenL=(0.7, 0.4, -0.6), fussL=(0, -0.34, 0, 0, 0), fussR=(0, 0.06, 0, 12, 18)),
        K(0.62, waffeR=(-0.06, -0.52, -0.18, 0, -0.97, 0.08)),
        K(0.72, waffeR=(-0.06, -0.50, -0.15, 0, -0.97, 0.16)),
        K(1.00, **HAMMER_HALT, **NULL),
    ]),
    # Seelenschnitter (Glefe): aus der aufrechten Haltung mit beiden Händen fassen, über die rechte Schulter ausholen, schräg von rechts oben nach links unten durchziehen
    ("hieb_glefe", 1.0, False, None, [
        K(0.00, **AUFRECHT, **NULL, greifL=None, faustL=0.45, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.16, waffeR=(-0.20, -0.18, -0.05, -0.2, 0.3, 0.93), greifL=-0.30, faustL=1, ellbogenR=(-0.7, 0.4, -0.4), ellbogenL=(0.7, 0.2, -0.5)),
        K(0.34, becken=(0, 0, -18), ruecken=(-8, 0, -24), kopf=(2, 0, 30), waffeR=(-0.24, -0.06, 0.16, -0.45, 0.55, 0.70), fussL=(0, -0.05, 0, 0, 0)),
        K(0.52, becken=(8, 0, 14), becken_pos=(0, -0.14, -0.10), ruecken=(14, 0, 18), kopf=(-6, 0, -16), waffeR=(-0.04, -0.46, -0.04, 0.55, -0.70, -0.45), fussL=(0, -0.34, 0, 0, 0), fussR=(0, 0.05, 0, 12, 18)),
        K(0.64, becken=(10, 0, 22), ruecken=(16, 0, 26), waffeR=(0.08, -0.36, -0.10, 0.85, -0.25, -0.45)),
        K(0.84, waffeR=(-0.20, -0.18, -0.05, -0.2, 0.3, 0.93), **NULL),
        K(0.88, greifL=None, armL=(28, 12, 0), ellL=(55, 0), faustL=0.6),
        K(1.00, **AUFRECHT, armL=(0, 0, 0), ellL=(0, 0), faustL=0.45),
    ]),
    # Donnerrad (Wurfring): Rückhand-Wurf – Oberkörper nach links eindrehen, Ring vor die linke Brust, mit der Drehung nach rechts vorn schleudern
    # und loslassen (das Spiel blendet den Ring in der Hand aus, solange er fliegt), offene Hand fängt ihn wieder
    ("wurf_ring", 1.0, False, None, [
        K(0.00, **RING_HALT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.30, becken=(2, 0, 18), ruecken=(4, 0, 28), kopf=(0, 0, -26), waffeR=(0.10, -0.26, -0.02, -0.2, -0.4, 0.9), ellbogenR=(-0.3, 0.2, -0.9), armL=(20, 6, 0), ellL=(30, 0), fussL=(0, -0.05, 0, 0, 0)),
        K(0.44, becken=(4, 0, -14), becken_pos=(0, -0.10, -0.05), ruecken=(8, 0, -20), kopf=(-4, 0, 18), waffeR=(-0.28, -0.50, 0.04, 0, -0.3, 0.95), ellbogenR=(-0.6, 0.3, -0.7), faustR=0.4, armL=(-14, 12, 0), ellL=(30, 0), fussL=(0, -0.24, 0, 0, 0), fussR=(0, 0.03, 0, 10, 12)),
        K(0.56, waffeR=(-0.40, -0.38, 0.02, -0.3, -0.3, 0.9), faustR=0.0),
        K(0.80, **{**RING_HALT, "faustR": 0.2}, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.92, faustR=1),
        K(1.00, faustR=1),
    ]),
    # Arkanum (Zauberbuch, rechte Hand – Nutzer 3.12.: der Zauber kommt aus dem Buch): Buch zum Lesen anheben, die linke Hand fährt über die Seiten,
    # dann das Buch mit Ausfallschritt nach vorn stoßen, die Seiten zum Gegner – dort bricht der Zauber heraus (0,48 s)
    ("zauber_buch", 1.0, False, None, [
        K(0.00, **BUCH_HALT, **NULL, armL=(0, 0, 0), ellL=(0, 0), faustL=0.4),
        K(0.30, armR=(30, 12, 0), ellR=(92, BUCH_DREH), kopf=(18, 0, 0), ruecken=(-4, 0, -6), armL=(40, -14, 0), ellL=(85, 0), faustL=0.1),
        K(0.48, armR=(78, 4, 0), ellR=(20, BUCH_DREH), handR=(-30, 0, 0), ruecken=(10, 0, 8), becken_pos=(0, -0.08, -0.04), kopf=(-6, 0, 0), armL=(-10, 16, 0), ellL=(30, 0), fussL=(0, -0.22, 0, 0, 0), fussR=(0, 0.03, 0, 8, 10)),
        K(0.66, armR=(79, 4, 0)),
        K(1.00, **BUCH_HALT, **NULL, armL=(0, 0, 0), ellL=(0, 0), faustL=0.4),
    ]),
    # Spezialangriffe der Nischenwaffen 40–65 (Konzept waffen-spezial.md, Nutzer 3.12.), je 2 s; die Effekte (fabrik/spezial_effekte.py) beginnen bei „wirkt“
    # Wüstenwind „Wirbelwind“: Speer vor dem Körper zweimal kreisen lassen (Sand wirbelt, 0,24–0,85 s), mit beiden Händen fassen, zwei Stöße kurz hintereinander (wirkt 0,98 und 1,24 s)
    ("spezial_speer", 2.0, False, None, [
        K(0.00, **AUFRECHT, **NULL, greifL=None, faustL=0.45, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.16, waffeR=(-0.08, -0.42, 0.02, 0, -0.15, 1), ellbogenR=(-0.7, 0.3, -0.6), armL=(30, 24, 0), ellL=(40, 0), faustL=0.5, fussL=(0, -0.10, 0, 0, 0), becken_pos=(0, 0, -0.06)),
        K(0.24, waffeR=(-0.08, -0.42, 0.02, -1.00, -0.15, 0.00)),
        K(0.32, waffeR=(-0.08, -0.42, 0.02, -0.00, -0.15, -1.00)),
        K(0.40, waffeR=(-0.08, -0.42, 0.02, 1.00, -0.15, -0.00)),
        K(0.48, waffeR=(-0.08, -0.42, 0.02, 0.00, -0.15, 1.00)),
        K(0.56, waffeR=(-0.08, -0.42, 0.02, -1.00, -0.15, 0.00)),
        K(0.64, waffeR=(-0.08, -0.42, 0.02, -0.00, -0.15, -1.00)),
        K(0.72, waffeR=(-0.08, -0.42, 0.02, 1.00, -0.15, -0.00)),
        K(0.80, waffeR=(-0.08, -0.42, 0.02, 0.00, -0.15, 1.00)),
        K(0.88, waffeR=(-0.18, -0.16, -0.14, 0.45, -0.85, 0.2), ellbogenR=(-0.7, 0.6, -0.1), ellbogenL=(0.7, 0.4, -0.6), greifL=-0.24, faustR=1, faustL=1),
        K(0.98, becken=(6, 0, 14), becken_pos=(0, -0.16, -0.09), ruecken=(10, 0, 16), kopf=(-4, 0, -20), waffeR=(-0.06, -0.24, -0.08, -0.1, -0.93, 0.3), greifL=-0.12, fussL=(0, -0.36, 0, 0, 0), fussR=(0, 0.04, 0, 12, 18)),
        K(1.10, becken=(0, 0, -10), becken_pos=(0, -0.04, -0.07), ruecken=(2, 0, -10), kopf=(0, 0, 18), waffeR=(-0.22, -0.09, -0.14, 0.45, -0.85, 0.2), greifL=-0.24, fussL=(0, -0.20, 0, 0, 0), fussR=(0, 0.02, 0, 6, 8)),
        K(1.24, becken=(6, 0, 14), becken_pos=(0, -0.16, -0.09), ruecken=(10, 0, 16), kopf=(-4, 0, -20), waffeR=(-0.06, -0.24, -0.08, -0.1, -0.93, 0.3), greifL=-0.12, fussL=(0, -0.36, 0, 0, 0), fussR=(0, 0.04, 0, 12, 18)),
        K(1.40, waffeR=(-0.06, -0.25, -0.08, -0.1, -0.93, 0.3)),
        K(1.62, waffeR=(-0.18, -0.16, -0.14, 0.45, -0.85, 0.2), ellbogenR=(-0.7, 0.6, -0.1), ellbogenL=(0.7, 0.4, -0.6), greifL=-0.24, faustR=1, faustL=1, **NULL),
        K(1.70, greifL=None, armL=(28, 12, 0), ellL=(55, 0), faustL=0.6),
        K(2.00, **AUFRECHT, armL=(0, 0, 0), ellL=(0, 0), faustL=0.45),
    ]),
    # Steingolem-Kriegshammer „Erdbrecher“: Hammer senkrecht hoch über den Kopf, breitbeinig halten (Steine heben sich, der Kopf glüht, 0,35–1,12 s), tief in die Knie schmettern (wirkt 1,3 s)
    ("spezial_hammer", 2.0, False, None, [
        K(0.00, **HAMMER_HALT, **NULL),
        K(0.35, waffeR=(-0.08, -0.10, 0.42, 0, 0.15, 1), ellbogenR=(-0.8, 0.2, 0.3), ellbogenL=(0.8, 0.2, 0.3), ruecken=(-12, 0, 0), kopf=(14, 0, 0), becken_pos=(0, 0.02, -0.06), fussL=(0, -0.10, 0, 0, 0), fussR=(0, 0.06, 0, 0, 0)),
        K(0.75, waffeR=(-0.08, -0.09, 0.44, 0, 0.12, 1), becken_pos=(0, 0.02, -0.09)),
        K(1.12, waffeR=(-0.08, -0.10, 0.45, 0, 0.18, 1), ruecken=(-14, 0, 0), becken_pos=(0, 0.03, -0.10)),
        K(1.30, becken=(10, 0, 8), becken_pos=(0, -0.16, -0.20), ruecken=(14, 0, 8), kopf=(-10, 0, -8), waffeR=(-0.06, -0.52, -0.18, 0, -0.97, 0.14), ellbogenR=(-0.7, 0.4, -0.6), ellbogenL=(0.7, 0.4, -0.6), fussL=(0, -0.38, 0, 0, 0), fussR=(0, 0.06, 0, 12, 18)),
        K(1.40, waffeR=(-0.06, -0.52, -0.18, 0, -0.97, 0.14)),
        K(1.55, waffeR=(-0.06, -0.50, -0.15, 0, -0.97, 0.22)),
        K(2.00, **HAMMER_HALT, **NULL),
    ]),
    # Seelenschnitter „Seelenbrand“: Glefe mit beiden Händen hoch über die rechte Schulter, halten (die Klinge brennt grün, 0,45–1,1 s), gewaltiger Schrägschlag (wirkt 1,28 s)
    ("spezial_glefe", 2.0, False, None, [
        K(0.00, **AUFRECHT, **NULL, greifL=None, faustL=0.45, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.16, waffeR=(-0.20, -0.18, -0.05, -0.2, 0.3, 0.93), greifL=-0.30, faustL=1, ellbogenR=(-0.7, 0.4, -0.4), ellbogenL=(0.7, 0.2, -0.5)),
        K(0.45, becken=(0, 0, -10), becken_pos=(0, 0.02, -0.04), ruecken=(-10, 0, -14), kopf=(10, 0, 16), waffeR=(-0.14, -0.10, 0.36, -0.35, 0.45, 0.82), fussL=(0, -0.08, 0, 0, 0)),
        K(0.80, waffeR=(-0.14, -0.09, 0.37, -0.33, 0.46, 0.82), becken_pos=(0, 0.02, -0.06)),
        K(1.10, waffeR=(-0.15, -0.08, 0.38, -0.36, 0.50, 0.79), ruecken=(-12, 0, -18), becken_pos=(0, 0.03, -0.07)),
        K(1.28, becken=(12, 0, 16), becken_pos=(0, -0.18, -0.14), ruecken=(18, 0, 20), kopf=(-8, 0, -18), waffeR=(-0.02, -0.48, -0.10, 0.55, -0.70, -0.45), fussL=(0, -0.38, 0, 0, 0), fussR=(0, 0.05, 0, 12, 18)),
        K(1.42, becken=(14, 0, 24), ruecken=(18, 0, 28), waffeR=(0.10, -0.36, -0.14, 0.85, -0.25, -0.45)),
        K(1.75, waffeR=(-0.20, -0.18, -0.05, -0.2, 0.3, 0.93), **NULL),
        K(1.80, greifL=None, armL=(28, 12, 0), ellL=(55, 0), faustL=0.6),
        K(2.00, **AUFRECHT, armL=(0, 0, 0), ellL=(0, 0), faustL=0.45),
    ]),
    # Donnerrad „Kugelblitz“: Ring waagerecht über den Kopf heben, Blick nach oben, aufladen (Blitze, 0,3–1,0 s), über Kopf nach vorn schleudern (los 1,1 s);
    # das Spiel lässt den Ring fliegen: Treffer hin (1,35 s) und zurück (1,62 s), die offene Hand fängt ihn (1,9 s)
    ("spezial_ring", 2.0, False, None, [
        K(0.00, **RING_HALT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.30, waffeR=(-0.16, -0.12, 0.50, 0, -0.3, 0.95), ellbogenR=(-0.8, 0.3, 0.2), kopf=(-14, 0, 0), ruecken=(-6, 0, 0), armL=(40, 30, 0), ellL=(50, 0), faustL=0.1, becken_pos=(0, 0, -0.04), fussL=(0, -0.08, 0, 0, 0)),
        K(0.70, waffeR=(-0.15, -0.12, 0.51, 0, -0.28, 0.96)),
        K(1.00, waffeR=(-0.16, -0.06, 0.48, 0, 0.1, 0.99), ruecken=(-10, 0, 4), kopf=(-6, 0, -4)),
        K(1.10, becken=(8, 0, -10), becken_pos=(0, -0.12, -0.06), ruecken=(14, 0, -14), kopf=(-4, 0, 12), waffeR=(-0.22, -0.52, 0.12, 0, -0.6, 0.8), faustR=0.3, fussL=(0, -0.28, 0, 0, 0), fussR=(0, 0.04, 0, 10, 14), armL=(-14, 12, 0), ellL=(30, 0)),
        K(1.22, waffeR=(-0.20, -0.44, -0.10, 0, -0.7, -0.3), faustR=0.0),
        K(1.60, **{**RING_HALT, "faustR": 0.2}, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(1.85, faustR=0.2),
        K(1.92, faustR=1),
        K(2.00, faustR=1),
    ]),
    # Arkanum „Arkan-Siegel“: Buch auf Augenhöhe heben, die linke Hand beschwört es (Seiten und Kristall leuchten, Kreis unter den Füßen, 0,35–1,1 s), Buch nach vorn stoßen (wirkt 1,22 s: Siegel unter dem Gegner)
    ("spezial_buch", 2.0, False, None, [
        K(0.00, **BUCH_HALT, **NULL, armL=(0, 0, 0), ellL=(0, 0), faustL=0.4),
        K(0.35, armR=(62, 10, 0), ellR=(50, BUCH_DREH), handR=(-10, 0, 0), armL=(70, -20, 0), ellL=(40, 0), faustL=0, kopf=(4, 0, 0), fussL=(0, -0.10, 0, 0, 0), becken_pos=(0, 0, -0.04)),
        K(0.75, armR=(64, 10, 0), armL=(72, -22, 0)),
        K(1.10, armR=(62, 10, 0), armL=(70, -18, 0), becken_pos=(0, 0, -0.06)),
        K(1.22, armR=(84, 4, 0), ellR=(10, BUCH_DREH), handR=(-40, 0, 0), ruecken=(10, 0, 8), becken_pos=(0, -0.10, -0.06), kopf=(-6, 0, 0), armL=(-14, 18, 0), ellL=(30, 0), faustL=0.3, fussL=(0, -0.28, 0, 0, 0), fussR=(0, 0.03, 0, 8, 10)),
        K(1.45, armR=(85, 4, 0)),
        K(2.00, **BUCH_HALT, **NULL, armL=(0, 0, 0), ellL=(0, 0), faustL=0.4),
    ]),
    # Eisenwacht „Eisenschuss“: breiter Stand, Schildbogen gerade vor sich (der Schild deckt), lange ziehen und aufladen (0,45–1,2 s), lösen bei 1,26 s;
    # trifft der Pfeil (1,45 s), legt sich ein eiserner Schutz um den Helden (Abwehr-Wirkung)
    ("spezial_schildbogen", 2.0, False, None, [
        K(0.00, **BOGEN, faustR=0.6),
        K(0.20, waffeL=(0.25, -0.34, -0.20, 0, -0.5, 0.86), becken_pos=(0, 0.02, -0.06)),
        K(0.45, becken=(0, 0, -8), becken_pos=(0, 0.05, -0.14), ruecken=(-2, 0, -8), kopf=(0, 0, 10), waffeL=(0.21, -0.56, 0.05, 0, 0, 1), fussR=(0, 0.22, 0, 32, 0), fussL=(0, -0.16, 0, 0, 0), armR=(60, 20, 0), ellR=(110, 0), zugR=0.30),
        K(0.85, ruecken=(-4, 0, -10), zugR=1.0),
        K(1.20, zugR=1.02),
        K(1.26, zugR=None, armR=(40, 40, -10), ellR=(115, 0), faustR=0.2),
        K(1.45, waffeL=(0.21, -0.56, 0.05, 0, 0, 1)),
        K(1.75, waffeL=(0.25, -0.34, -0.20, 0, -0.5, 0.86), becken_pos=(0, 0.02, -0.06)),
        K(2.00, **NULL, **BOGEN, armR=(0, 0, 0), ellR=(0, 0), faustR=0.6),
    ]),
    # Dolchwurf: Hand neben den Kopf, nach vorn werfen und loslassen
    ("dolchwurf", 1.0, False, None, [
        K(0.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
        K(0.30, becken=(-2, 0, -14), ruecken=(-5, 0, -18), kopf=(3, 0, 26), waffeR=(-0.28, 0.00, 0.28, 0, 0.6, 0.8), armL=(40, 8, 0), ellL=(30, 0), fussL=(0, -0.06, 0, 0, 0)),
        K(0.46, becken=(6, 0, 14), becken_pos=(0, -0.10, -0.05), ruecken=(12, 0, 20), kopf=(-6, 0, -26), waffeR=(-0.18, -0.42, 0.14, 0, -1, 0.1), faustR=0.5, armL=(-20, 14, 0), ellL=(35, 0), fussL=(0, -0.24, 0, 0, 0), fussR=(0, 0.03, 0, 10, 12)),
        K(0.60, waffeR=(-0.14, -0.40, -0.08, 0, -0.8, -0.6), faustR=0.0),
        K(1.00, **BEREIT, **NULL, armL=(0, 0, 0), ellL=(0, 0)),
    ]),
    # Tod: in die Knie sinken, nach vorn fallen, liegen bleiben
    ("tod", 1.3, False, None, [
        K(0.00, **NULL, armR=(0, 0, 0), ellR=(0, 0), armL=(0, 0, 0), ellL=(0, 0), faustR=0.6, faustL=0.4),
        K(0.35, becken=(14, 0, 0), becken_pos=(0, -0.04, -0.34), ruecken=(26, 4, 0), kopf=(22, 0, 0), armR=(20, 10, 0), ellR=(30, 0), armL=(24, 10, 0), ellL=(34, 0), faustR=0.2, faustL=0.2),
        K(0.70, becken=(52, 0, 0), becken_pos=(0, -0.22, -0.60), ruecken=(18, 0, 0), kopf=(10, 0, 0), armR=(70, 20, 0), ellR=(40, 0), armL=(80, 20, 0), ellL=(50, 0), fussL=(0, 0.20, 0, 0, 40), fussR=(0, 0.24, 0, 0, 40)),
        K(1.00, becken=(86, 0, 0), becken_pos=(0, -0.36, -0.79), ruecken=(4, 0, 6), kopf=(-6, 0, 40), armR=(120, 30, 0), ellR=(50, 0), armL=(150, 24, 0), ellL=(30, 0), fussL=(0.04, 0.42, 0.02, 20, 70), fussR=(-0.04, 0.44, 0.02, 20, 70)),
        K(1.30, becken=(86, 0, 0), becken_pos=(0, -0.36, -0.80)),
    ]),
    # Trinken: Flasche zum Mund, Kopf in den Nacken, absetzen
    ("trinken", 1.5, False, None, [
        K(0.00, armR=(0, 0, 0), ellR=(0, 0), handR=(0, 0, 0), faustR=0.8, kopf=(0, 0, 0), ruecken=(0, 0, 0)),
        K(0.40, armR=(58, 14, 0), ellR=(128, 0), handR=(0, -10, 0), kopf=(-6, 0, 0)),
        K(0.60, armR=(72, 18, 0), ellR=(132, 0), handR=(0, -24, 0), kopf=(-20, 0, 0), ruecken=(-5, 0, 0)),
        K(1.05, armR=(74, 18, 0), ellR=(132, 0), handR=(0, -28, 0), kopf=(-22, 0, 0), ruecken=(-6, 0, 0)),
        K(1.50, armR=(0, 0, 0), ellR=(0, 0), handR=(0, 0, 0), kopf=(0, 0, 0), ruecken=(0, 0, 0)),
    ]),
    # Teleport: kurz ducken, dann strecken, Arme hoch, auf die Zehenspitzen (bleibt am Ende stehen)
    ("teleport_weg", 0.9, False, None, [
        K(0.00, **NULL, armR=(0, 0, 0), ellR=(0, 0), armL=(0, 0, 0), ellL=(0, 0), faustR=0.3, faustL=0.3),
        K(0.30, becken=(8, 0, 0), becken_pos=(0, 0, -0.18), ruecken=(14, 0, 0), kopf=(12, 0, 0), armR=(-10, 14, 0), ellR=(40, 0), armL=(-10, 14, 0), ellL=(40, 0)),
        K(0.60, becken=(-3, 0, 0), becken_pos=(0, 0, 0.05), ruecken=(-10, 0, 0), kopf=(-22, 0, 0), armR=(150, 24, 0), ellR=(14, 0), armL=(150, 24, 0), ellL=(14, 0), faustR=0, faustL=0, fussL=(0, 0, 0, 0, 30), fussR=(0, 0, 0, 0, 30)),
        K(0.90, becken_pos=(0, 0, 0.06), kopf=(-24, 0, 0), armR=(156, 26, 0), armL=(156, 26, 0)),
    ]),
    # Handwerk (Schleifen): leicht vorgebeugt am Arbeitsplatz
    ("werk_hammer", 1.1, True, None, [
        K(0.00, ruecken=(4, 0, -6), kopf=(10, 0, 4), waffeR=(-0.27, -0.10, 0.38, 0, 0.35, 0.94), faustR=1, armL=(38, 0, 0), ellL=(62, 0), faustL=0.8),
        K(0.40, ruecken=(18, 0, 6), kopf=(16, 0, -4), waffeR=(-0.17, -0.38, -0.10, 0, -0.96, 0.28)),
        K(0.50, ruecken=(18, 0, 6), waffeR=(-0.17, -0.38, -0.07, 0, -0.92, 0.4)),
        K(1.10, ruecken=(4, 0, -6), kopf=(10, 0, 4), waffeR=(-0.27, -0.10, 0.38, 0, 0.35, 0.94)),
    ]),
    ("werk_ofen", 2.0, True, None, [
        K(0.00, ruecken=(10, 0, 0), kopf=(10, 0, 0), armR=(44, 0, 0), ellR=(44, 0), armL=(44, 0, 0), ellL=(44, 0), faustR=0.9, faustL=0.9, becken_pos=(0, 0, -0.03)),
        K(1.00, ruecken=(18, 0, 0), armR=(62, 0, 0), ellR=(14, 0), armL=(62, 0, 0), ellL=(14, 0), becken_pos=(0, -0.04, -0.06)),
        K(2.00, ruecken=(10, 0, 0), armR=(44, 0, 0), ellR=(44, 0), armL=(44, 0, 0), ellL=(44, 0), becken_pos=(0, 0, -0.03)),
    ]),
    ("werk_schnitzen", 1.2, True, None, [
        K(0.00, ruecken=(8, 0, 0), kopf=(20, 0, 8), armL=(36, -10, 0), ellL=(96, 0), faustL=0.9, waffeR=(-0.13, -0.29, -0.04, 0.6, -0.6, 0.4), faustR=1),
        K(0.55, waffeR=(-0.07, -0.33, -0.08, 0.6, -0.65, 0.3)),
        K(1.20, waffeR=(-0.13, -0.29, -0.04, 0.6, -0.6, 0.4)),
    ]),
    # Arbeiten aus dem Rucksack (#221, Wunsch des Nutzers 1.12.), im Stehen, 1,2 s = 2 Ticks, Schleife:
    # Schnitzen – Werkstück (Stamm/Rohling) in der linken Hand vor der Brust, das Messer in der rechten schabt am Werkstück entlang, Blick auf die Hände
    ("schnitzen", 1.2, True, None, [
        K(0.00, ruecken=(12, 0, 4), kopf=(26, 0, 6), waffeL=(0.06, -0.30, -0.16, -0.55, -0.45, 0.7), faustL=1, waffeR=(-0.02, -0.27, -0.12, 0.75, -0.45, 0.35), faustR=1),
        K(0.55, waffeR=(0.06, -0.33, -0.05, 0.75, -0.5, 0.3)),
        K(0.75, waffeR=(0.07, -0.34, -0.04, 0.75, -0.5, 0.3)),
        K(1.20, waffeR=(-0.02, -0.27, -0.12, 0.75, -0.45, 0.35)),
    ]),
    # Bogen spannen – Bogen senkrecht vor dem Körper in der linken Hand, unteres Ende am vorgestellten linken Bein; die rechte Hand führt die Sehne zur oberen Spitze und hängt sie ein (gilt sinngemäß für die Armbrust)
    ("bogen_spannen", 1.2, True, None, [
        K(0.00, becken=(6, 0, 0), ruecken=(14, 0, 0), kopf=(16, 0, 0), fussL=(0, -0.14, 0, 0, 0), waffeL=(0.10, -0.38, -0.06, 0.0, 0.1, 1.0), faustL=1, waffeR=(0.08, -0.36, 0.06, 0.0, -0.1, 1.0), faustR=0.55),
        K(0.50, ruecken=(18, 0, 0), kopf=(6, 0, 0), waffeR=(0.10, -0.32, 0.30, 0.0, -0.1, 1.0), faustR=0.8),
        K(0.75, waffeR=(0.10, -0.31, 0.32, 0.0, -0.1, 1.0), faustR=0.95),
        K(1.20, ruecken=(14, 0, 0), kopf=(16, 0, 0), waffeR=(0.08, -0.36, 0.06, 0.0, -0.1, 1.0), faustR=0.55),
    ]),
    ("werk_weben", 1.6, True, None, [
        K(0.00, ruecken=(8, 0, 0), kopf=(12, 0, 0), armR=(48, 4, 0), ellR=(54, 0), armL=(60, 4, 0), ellL=(24, 0), faustR=0.6, faustL=0.6),
        K(0.80, armR=(60, 4, 0), ellR=(24, 0), armL=(48, 4, 0), ellL=(54, 0)),
        K(1.60, armR=(48, 4, 0), ellR=(54, 0), armL=(60, 4, 0), ellL=(24, 0)),
    ]),
    ("werk_fuegen", 1.4, True, None, [
        K(0.00, ruecken=(8, 0, 0), kopf=(18, 0, 0), armR=(40, -6, 0), ellR=(88, 0), handR=(0, 0, -15), armL=(40, -6, 0), ellL=(88, 0), handL=(0, 0, -15), faustR=0.8, faustL=0.8),
        K(0.70, armR=(44, -8, 0), ellR=(80, 0), handR=(0, 0, 20), armL=(38, -8, 0), ellL=(92, 0), handL=(0, 0, 20)),
        K(1.40, armR=(40, -6, 0), ellR=(88, 0), handR=(0, 0, -15), armL=(40, -6, 0), ellL=(88, 0), handL=(0, 0, -15)),
    ]),
    # Schneiderei (Big Update, Wunsch des Nutzers 09.12.): nähen – die linke Hand hält den Stoff vor dem Bauch, die rechte sticht die Nadel hinein
    # und zieht den Faden in einem langen Bogen nach rechts oben heraus, dann zurück zum nächsten Stich; Blick auf die Hände
    ("werk_naehen", 1.6, True, None, [
        K(0.00, ruecken=(12, 0, 0), kopf=(26, 0, 4), waffeL=(0.11, -0.29, -0.18, -1.0, -0.2, 0.1), faustL=0.75, waffeR=(-0.05, -0.30, -0.14, 0.2, -0.3, -0.9), faustR=0.9),
        K(0.30, waffeR=(-0.01, -0.31, -0.20, 0.2, -0.3, -0.9)),
        K(0.55, waffeR=(-0.10, -0.30, -0.10, -0.3, -0.2, 0.9), kopf=(22, 0, -2)),
        K(0.90, waffeR=(-0.32, -0.26, 0.10, -0.6, 0.0, 0.8), kopf=(14, 0, -14), ruecken=(9, 0, -5)),
        K(1.15, waffeR=(-0.28, -0.27, 0.05, -0.6, 0.0, 0.8)),
        K(1.60, ruecken=(12, 0, 0), kopf=(26, 0, 4), waffeR=(-0.05, -0.30, -0.14, 0.2, -0.3, -0.9)),
    ]),
    # Gaunerei (Big Update 09.12.): schleichen (geduckter Gang, Schleife), stehlen (Griff in die Tasche des Ziels, 1,5 s), knacken (Hocke am Schloss, Dietrich in der Rechten, Schleife)
    ("schleichen", 1.2, True, None, [
        K(0.00, becken=(10, 0, 0), becken_pos=(0, 0, -0.17), ruecken=(20, 0, 0), kopf=(-14, 0, 0), armR=(24, 12, 0), ellR=(56, 0), armL=(30, 12, 0), ellL=(50, 0), faustR=0.4, faustL=0.4,
          fussL=(0, -0.16, 0, 0, 0), fussR=(0, 0.16, 0, 0, 20)),
        K(0.30, becken_pos=(0, 0, -0.15), fussL=(0, 0, 0, 0, 0), fussR=(0, 0, 0.09, 0, 0), armR=(30, 12, 0), armL=(24, 12, 0)),
        K(0.60, becken_pos=(0, 0, -0.17), fussL=(0, 0.16, 0, 0, 20), fussR=(0, -0.16, 0, 0, 0), armR=(34, 12, 0), armL=(20, 12, 0)),
        K(0.90, becken_pos=(0, 0, -0.15), fussL=(0, 0, 0.09, 0, 0), fussR=(0, 0, 0, 0, 0), armR=(30, 12, 0), armL=(24, 12, 0)),
        K(1.20, becken_pos=(0, 0, -0.17), fussL=(0, -0.16, 0, 0, 0), fussR=(0, 0.16, 0, 0, 20), armR=(24, 12, 0), armL=(30, 12, 0)),
    ]),
    ("stehlen", 1.5, False, None, [
        K(0.00, **NULL, armR=(0, 0, 0), ellR=(0, 0), armL=(0, 0, 0), ellL=(0, 0), faustR=0.3, faustL=0.3),
        K(0.35, becken=(8, 0, 0), becken_pos=(0, -0.04, -0.06), ruecken=(16, 0, -8), kopf=(14, 0, 10), armR=(48, 6, 0), ellR=(30, 0), handR=(-20, 0, 0), faustR=0.0,
          armL=(-12, 18, 0), ellL=(40, 0), fussR=(0, -0.12, 0, 0, 0)),
        K(0.70, armR=(56, 4, 0), ellR=(22, 0), handR=(-30, 0, 0), faustR=0.0),
        K(0.85, faustR=1.0),
        K(1.15, becken=(2, 0, 0), becken_pos=(0, 0, -0.02), ruecken=(4, 0, 4), kopf=(2, 0, -6), armR=(10, 14, 0), ellR=(70, 0), handR=(0, 0, 0), armL=(0, 0, 0), ellL=(10, 0), fussR=(0, 0, 0, 0, 0)),
        K(1.50, **NULL, armR=(0, 0, 0), ellR=(0, 0), armL=(0, 0, 0), ellL=(0, 0), faustR=0.3, faustL=0.3),
    ]),
    ("knacken", 1.6, True, None, [
        K(0.00, becken=(18, 0, 0), becken_pos=(0, 0.04, -0.36), ruecken=(22, 0, 0), kopf=(24, 0, 0), fussL=(0.02, -0.16, 0, 0, 0), fussR=(-0.02, 0.18, 0, 0, 40),
          armR=(52, 8, 0), ellR=(60, 0), handR=(10, 0, -20), armL=(50, -4, 0), ellL=(64, 0), handL=(0, 0, 10), faustR=1.0, faustL=0.85),
        K(0.40, handR=(14, 0, 10), armR=(54, 8, 0)),
        K(0.80, handR=(8, 0, -24), armR=(52, 8, 0)),
        K(1.10, handR=(16, 0, 14)),
        K(1.60, handR=(10, 0, -20), armR=(52, 8, 0)),
    ]),
    # Angeln: auswerfen (über die Schulter zurück, nach vorn), warten (Schleife), einholen
    ("angeln", 2.5, False, None, [
        K(0.00, waffeR=(-0.24, -0.26, -0.10, 0, -0.5, 0.86), faustR=1, **NULL),
        K(0.45, waffeR=(-0.31, -0.16, 0.10, 0, 0.0, 1)),
        K(0.80, ruecken=(-6, 0, -12), kopf=(4, 0, 14), waffeR=(-0.29, -0.02, 0.28, 0, 0.62, 0.78), fussL=(0, -0.05, 0, 0, 0)),
        K(1.15, becken_pos=(0, -0.06, -0.03), ruecken=(12, 0, 12), kopf=(-6, 0, -12), waffeR=(-0.20, -0.42, 0.10, 0, -0.85, 0.5), fussL=(0, -0.18, 0, 0, 0)),
        K(1.60, becken_pos=(0, -0.03, -0.01), ruecken=(4, 0, 4), kopf=(0, 0, 0), waffeR=ANGEL),
        K(2.50, **NULL, waffeR=ANGEL),
    ]),
    ("angeln_warten", 2.0, True, None, [
        K(0.00, waffeR=ANGEL, faustR=1, ruecken=(2, 0, 0), kopf=(4, 0, 0)),
        K(1.00, waffeR=(-0.22, -0.36, -0.01, 0, -0.72, 0.69), ruecken=(3, 0, 2), kopf=(5, 0, -3)),
        K(2.00, waffeR=ANGEL, ruecken=(2, 0, 0), kopf=(4, 0, 0)),
    ]),
    ("angeln_einholen", 1.0, False, None, [
        K(0.00, waffeR=ANGEL, faustR=1, ruecken=(2, 0, 0), armL=(0, 0, 0), ellL=(0, 0), faustL=0.4),
        K(0.45, ruecken=(-6, 0, 0), kopf=(-4, 0, 0), waffeR=(-0.24, -0.20, 0.20, 0, 0.05, 1), armL=(44, -10, 0), ellL=(98, 0), faustL=0.8),
        K(1.00, ruecken=(-4, 0, 0), waffeR=(-0.24, -0.22, 0.18, 0, -0.05, 1), armL=(46, -10, 0), ellL=(96, 0)),
    ]),
]

# ───────────────────────── Figur laden, Grundhaltung ─────────────────────────
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(QUELLE))
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); sc = bpy.context.scene; sc.render.fps = FPS
for o in [o for o in bpy.data.objects if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
KNOCHEN = [b.name for b in arm.data.bones]                                   # Eltern vor Kindern
ELTERN = {b.name: (b.parent.name if b.parent else None) for b in arm.data.bones}
REST = {b.name: b.matrix_local.copy() for b in arm.data.bones}
MODELL = {x.name: x for x in bpy.data.actions}; QFPS = 24.0                  # die Bewegungen des Modells sind mit 24 Bildern/s gebaut
def R(achse, grad): return Matrix.Rotation(math.radians(grad), 4, achse)
def rot(M): return M.to_quaternion().to_matrix().to_4x4()
def posen_lesen(aktion, bild):
    arm.animation_data_create(); arm.animation_data.action = aktion; sc.frame_set(int(bild), subframe=bild - int(bild)); bpy.context.view_layer.update()
    return {n: arm.pose.bones[n].matrix.copy() for n in KNOCHEN}
def arme_aussen(P):
    """Arme an der Schulter um ARM_AUSSEN nach außen drehen (um die Vorwärtsachse); Kinder gehen mit"""
    P = dict(P)
    for seite, vz in (("Left", -1), ("Right", 1)):
        h = P[seite + "UpperArm"].to_translation(); D = Matrix.Translation(h) @ R("Y", ARM_AUSSEN * vz) @ Matrix.Translation(-h)
        for n in KNOCHEN:
            k = n
            while k and k != seite + "UpperArm": k = ELTERN[k]
            if k: P[n] = D @ P[n]
    return P
def basis_pose(name, t):
    """Pose einer Modell-Bewegung zur Zeit t (s), mit der Arm-Grundhaltung"""
    ak = MODELL[name]; f0, f1 = ak.frame_range; n = f1 - f0
    return arme_aussen(posen_lesen(ak, f0 + (t * QFPS) % n))
G = arme_aussen(posen_lesen(MODELL["Idle"], MODELL["Idle"].frame_range[0]))  # Grundhaltung
GR = {n: rot(G[n]) for n in KNOCHEN}; GP = {n: G[n].to_translation() for n in KNOCHEN}
BEIN = (GP["LeftLowerLeg"] - GP["LeftUpperLeg"]).length + (GP["LeftFoot"] - GP["LeftLowerLeg"]).length; MASS = BEIN / 0.80
NEIG = 25.0                                                                  # die Faust hält die Waffe nicht rechtwinklig: Klinge so viel zur Unterarmlinie hin gekippt
GRIFF = {}
for seite in ("Right", "Left"):
    b1 = sum((GP[seite + f + "1"] for f in ("Index", "Middle", "Ring", "Little")), Vector()) / 4; b2 = sum((GP[seite + f + "2"] for f in ("Index", "Middle", "Ring", "Little")), Vector()) / 4
    reihe = (GP[seite + "Little1"] - GP[seite + "Index1"]).normalized(); laengs = (b1 - GP[seite + "Hand"]).normalized()
    knauf = Matrix.Rotation(math.radians(-NEIG), 3, reihe.cross(laengs).normalized()) @ reihe; inv = G[seite + "Hand"].inverted()
    GRIFF[seite] = (inv @ (b1 * 0.6 + b2 * 0.4), inv.to_3x3() @ knauf, inv.to_3x3() @ laengs)          # Griffmitte und Waffenachse (zum Knauf) im Raum der Hand
arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_mode = "QUATERNION"; pb.matrix_basis.identity()

# ───────────────────────── Auswertung ─────────────────────────
def lokal(n): p = ELTERN[n]; return (G[p].inverted() @ G[n]) if p else G[n].copy()   # Lage in der Grundhaltung relativ zum Elternknochen
def zwei_knochen(huefte, ziel, l1, l2, vorn):
    """Kniepunkt für Hüfte→Knöchel; vorn: Richtung, in die das Knie zeigt"""
    d = ziel - huefte; L = min(d.length, (l1 + l2) * 0.999); L = max(L, abs(l1 - l2) + 1e-4); e = d.normalized()
    a_ = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0.0, l1 * l1 - a_ * a_)); q = (vorn - e * vorn.dot(e)); q = q.normalized() if q.length > 1e-6 else Vector((0, -1, 0))
    return huefte + e * a_ + q * h, huefte + e * L
RUMPF = (0.15 * MASS, -0.19 * MASS, 0.16 * MASS)                              # halbe Breite und Tiefe (vorn, hinten) des Rumpfs um die obere Brust
ZEIT = [0.0]
KNICK, ENTLAST = 35.0, 70.0                                                  # Handgelenk: ab diesem Winkel gibt die Waffe nach, um höchstens so viel
ZUG = []                                                                     # Bogen: (Zeit, Abstand der Zughand von der Bogenfaust in m bei Beinlänge 0,8) – für die Sehne
STRECK = {}                                                                  # größte Armstreckung je Bewegung (1 = ganz gestreckt: der Arm läuft dann gerade, oft durch den Körper)
def beste_hand(seite, achse, griffpunkt, pol, schulter):
    """Drehung der Hand um die Waffenachse (achse zeigt zum Knauf) so, dass das Handgelenk möglichst wenig knickt.
    Alle Drehungen um die Achse werden durchprobiert (die Lage des Handgelenks und damit des Ellbogens hängt selbst von der Drehung ab)."""
    a_l, l_l = GRIFF[seite][1].normalized(), GRIFF[seite][2]; o, u, h = seite + "UpperArm", seite + "LowerArm", seite + "Hand"
    def rahmen(a_, l_):
        l2 = (l_ - a_ * l_.dot(a_)).normalized(); return Matrix((a_, l2, a_.cross(l2))).transposed()
    quer = achse.cross(Vector((0, 0, 1)) if abs(achse.z) < 0.9 else Vector((1, 0, 0))).normalized(); lokal_ = rahmen(a_l, l_l).transposed()
    def probe(grad):
        Rh = rahmen(achse, Matrix.Rotation(math.radians(grad), 3, achse) @ quer) @ lokal_
        ell, hg = zwei_knochen(schulter, griffpunkt - Rh @ GRIFF[seite][0], (GP[u] - GP[o]).length, (GP[h] - GP[u]).length, pol)
        return (hg - ell).normalized().angle((Rh @ l_l).normalized()), Rh
    best = min(range(0, 360, 10), key=lambda g_: probe(g_)[0])
    best = min((best + d_ for d_ in range(-9, 10)), key=lambda g_: probe(g_)[0])
    return probe(best)[1].to_4x4()
def auswerten(werte, B):
    """werte: Gelenkwerte (fehlend = Grundhaltung bzw. Basis), B: Basis-Pose (Matrizen) → Matrizen aller Knochen (Armaturraum)"""
    WB = {n: rot(B[n]) @ GR[n].inverted() for n in KNOCHEN}                 # Weltdrehung der Basis gegenüber der Grundhaltung
    g = lambda k, d: werte.get(k, d); W = {}; M = {}
    def D(n):
        if n == "Hips" and "becken" in werte: v, s, d = werte["becken"]; return R("Z", d) @ R("Y", s) @ R("X", v)
        if n in ("Spine", "Chest", "UpperChest") and "ruecken" in werte: v, s, d = werte["ruecken"]; return R("Z", d / 3) @ R("Y", s / 3) @ R("X", v / 3)
        if n in ("Neck", "Head") and "kopf" in werte: v, s, d = werte["kopf"]; f = 0.4 if n == "Neck" else 0.6; return R("Z", d * f) @ R("Y", s * f) @ R("X", v * f)
        for seite, kz, vz in (("Right", "R", 1), ("Left", "L", -1)):
            if n == seite + "UpperArm" and "arm" + kz in werte: v, s, d = werte["arm" + kz]; return R("Y", s * vz) @ R("X", -v) @ R("Z", d * vz)
            if n == seite + "LowerArm" and "ell" + kz in werte: b, d = werte["ell" + kz]; return R("X", -b) @ R("Z", d * vz)
            if n == seite + "Hand" and "hand" + kz in werte: b, u, d = werte["hand" + kz]; return R("X", u) @ R("Y", -b * vz) @ R("Z", d * vz)
        return None
    for n in KNOCHEN:
        p = ELTERN[n]; d = D(n)
        if p is None: W[n] = d if d is not None else WB[n]
        else: W[n] = W[p] @ (d if d is not None else WB[p].inverted() @ WB[n])
        if n == "Hips" or p is None:
            pos = B[n].to_translation()
            if n == "Hips" and "becken_pos" in werte: pos = pos + Vector(werte["becken_pos"]) * MASS
        else: pos = (M[p] @ lokal(n)).to_translation()
        M[n] = Matrix.Translation(pos) @ W[n] @ GR[n]
    for seite, kz in (("Right", "R"), ("Left", "L")):                        # Beine: Füße stehen fest oder folgen fuss<Seite>, sobald das Becken beschrieben ist
        if not ({"becken", "becken_pos", "fussR", "fussL"} & set(werte)): continue
        o, u, f, z = seite + "UpperLeg", seite + "LowerLeg", seite + "Foot", seite + "Toes"
        x, y, zz, dreh, ferse = g("fuss" + kz, (0, 0, 0, 0, 0)); hp = M[o].to_translation()
        ziel = GP[f] + Vector((x, y, zz)) * MASS + Vector((0, 0, math.sin(math.radians(ferse)) * (GP[f] - GP[z]).length * 0.9))
        vorn = (R("Z", dreh * (1 if kz == "R" else -1)) @ W["Hips"]).to_3x3() @ Vector((0, -1, 0)) + Vector((0.25 if kz == "L" else -0.25, 0, 0))
        knie, kn = zwei_knochen(hp, ziel, (GP[u] - GP[o]).length, (GP[f] - GP[u]).length, vorn)
        M[o] = Matrix.Translation(hp) @ (GP[u] - GP[o]).rotation_difference(knie - hp).to_matrix().to_4x4() @ GR[o]
        M[u] = Matrix.Translation(knie) @ (GP[f] - GP[u]).rotation_difference(kn - knie).to_matrix().to_4x4() @ GR[u]
        M[f] = Matrix.Translation(kn) @ R("Z", dreh * (1 if kz == "R" else -1)) @ R("X", ferse) @ GR[f]
        M[z] = Matrix.Translation((M[f] @ lokal(z)).to_translation()) @ R("Z", dreh * (1 if kz == "R" else -1)) @ GR[z]
    def finger_mit(seite):                                                   # Finger starr mitnehmen (werden unten ggf. geschlossen)
        for n in KNOCHEN:
            if n.startswith(seite) and ELTERN[n] and any(x in n for x in ("Index", "Middle", "Ring", "Little", "Thumb")): M[n] = M[ELTERN[n]] @ lokal(n)
    def arm_ik(seite, hand_dreh, griffpunkt, ellbogen):
        o, u, h = seite + "UpperArm", seite + "LowerArm", seite + "Hand"; Rw = hand_dreh.to_3x3()
        handgelenk = griffpunkt - Rw @ GRIFF[seite][0]                         # M[h] = T(Handgelenk) @ hand_dreh; die Griffmitte liegt im Raum der Hand
        sp = M[o].to_translation(); STRECK[seite] = max(STRECK.get(seite, 0), (handgelenk - sp).length / ((GP[u] - GP[o]).length + (GP[h] - GP[u]).length))
        ell, hg = zwei_knochen(sp, handgelenk, (GP[u] - GP[o]).length, (GP[h] - GP[u]).length, ellbogen)
        M[o] = Matrix.Translation(sp) @ (GP[u] - GP[o]).rotation_difference(ell - sp).to_matrix().to_4x4() @ GR[o]
        M[u] = Matrix.Translation(ell) @ (GP[h] - GP[u]).rotation_difference(hg - ell).to_matrix().to_4x4() @ GR[u]
        M[h] = Matrix.Translation(hg) @ hand_dreh
        knick = math.degrees((hg - ell).normalized().angle((hand_dreh.to_3x3() @ GRIFF[seite][2]).normalized()))   # Winkel zwischen Unterarm und Hand
        if knick > STRECK.get("Handgelenk " + seite, (0, 0))[0]: STRECK["Handgelenk " + seite] = (round(knick), round(ZEIT[0], 2))
        for f_ in (0.0, 0.35, 0.7):                                          # läuft der Unterarm durch den Rumpf? (Punkte im Raum der oberen Brust)
            q_ = M["UpperChest"].inverted() @ (ell + (hg - ell) * f_); q_ = M["UpperChest"].to_3x3() @ q_   # zurück in Körperachsen relativ zur Brust
            q_ = W["UpperChest"].to_3x3().inverted() @ (ell + (hg - ell) * f_ - M["UpperChest"].to_translation())
            if (q_.x / (RUMPF[0] * 1.15)) ** 2 + (q_.y / (RUMPF[1] if q_.y < 0 else RUMPF[2])) ** 2 < 1 and -0.45 * MASS < q_.z < 0.12 * MASS: STRECK["im Rumpf " + seite] = 1.0; STRECK.setdefault("_wo", []).append((round(ZEIT[0], 2), round(f_, 2), round(q_.x, 2), round(q_.y, 2), round(q_.z, 2)))
        finger_mit(seite)
    if werte.get("waffeR") is not None:                                                    # rechte Hand: Griffpunkt und Klingenrichtung vorgegeben
        x, y, z, dx, dy, dz = werte["waffeR"]; C = W["UpperChest"].to_3x3(); P = M["UpperChest"].to_translation() + C @ (Vector((x, y, z)) * MASS)
        a_w = -(C @ Vector((dx, dy, dz))).normalized()
        pol = C @ Vector(werte.get("ellbogenR", (-0.9, -0.35, -0.7)))               # Ellbogen nach außen, vorn und unten: der Unterarm läuft nie durch den Rumpf
        Rh = beste_hand("Right", a_w, P, pol, M["RightUpperArm"].to_translation()); arm_ik("Right", Rh, P, pol)
        ua_ = (M["RightHand"].to_translation() - M["RightLowerArm"].to_translation()).normalized(); lw = (Rh.to_3x3() @ GRIFF["Right"][2]).normalized(); knick = lw.angle(ua_); ax_ = lw.cross(ua_)
        if knick > math.radians(KNICK) and ax_.length > 1e-6 and werte.get("greifL") is None:   # (nicht bei zwei Händen an der Waffe: dort muss die Richtung stimmen)                # Handgelenk entlasten: knickt es trotz bester Drehung zu stark, gibt die Waffe nach –
            nach = min(knick - math.radians(KNICK), math.radians(ENTLAST))   # die Hand dreht sich am (festen) Handgelenk zum Unterarm zurück, Klinge und Griffpunkt gehen mit
            M["RightHand"] = Matrix.Translation(M["RightHand"].to_translation()) @ Matrix.Rotation(nach, 4, ax_.normalized()) @ Rh; finger_mit("Right")
            STRECK["Handgelenk Right"] = (round(math.degrees(knick - nach)), round(ZEIT[0], 2))
            if math.degrees(nach) > STRECK.get("Waffe gibt nach", (0, 0))[0]: STRECK["Waffe gibt nach"] = (round(math.degrees(nach)), round(ZEIT[0], 2))
    if werte.get("waffeL") is not None:                                      # linke Hand: Griffpunkt und Richtung der Waffe vorgegeben (Bogen: Richtung = oberer Wurfarm)
        x, y, z, dx, dy, dz = werte["waffeL"]; C = W["UpperChest"].to_3x3(); PL = M["UpperChest"].to_translation() + C @ (Vector((x, y, z)) * MASS)
        polL = C @ Vector(werte.get("ellbogenL", (0.9, -0.35, -0.7)))
        aL = -(C @ Vector((dx, dy, dz))).normalized(); sL = M["LeftUpperArm"].to_translation(); lang = (GP["LeftLowerArm"] - GP["LeftUpperArm"]).length + (GP["LeftHand"] - GP["LeftLowerArm"]).length
        for _ in range(4):                                                   # außer Reichweite (kürzere Arme): Griffpunkt zur Schulter holen, bis der Arm zu 95 % gestreckt ist
            RhL = beste_hand("Left", aL, PL, polL, sL); hgL = PL - RhL.to_3x3() @ GRIFF["Left"][0]; zuviel = (hgL - sL).length - 0.95 * lang
            if zuviel <= 0.002: break
            PL = PL - (PL - sL).normalized() * zuviel
        arm_ik("Left", RhL, PL, polL)
    if werte.get("greifL") is not None:                                                    # linke Hand an die Waffe der rechten: fester Punkt am Griff, Hand in Verlängerung des Unterarms
        PR = M["RightHand"] @ GRIFF["Right"][0]; achse = (M["RightHand"].to_3x3() @ GRIFF["Right"][1]).normalized(); PL = PR + achse * werte["greifL"] * MASS
        polL = W["UpperChest"].to_3x3() @ Vector(werte.get("ellbogenL", (0.9, -0.35, -0.7)))
        arm_ik("Left", beste_hand("Left", achse, PL, polL, M["LeftUpperArm"].to_translation()), PL, polL)
    if werte.get("zugR") is not None:                                                      # rechte Hand zieht die Sehne: hinter die Bogenfaust, entlang des linken Unterarms
        PL = M["LeftHand"] @ GRIFF["Left"][0]; anker = M["Head"].to_translation() + W["Head"].to_3x3() @ Vector((-0.08, -0.05, -0.05)) * MASS   # Ankerpunkt an der rechten Wange
        weg = anker - PL; d_ = min(werte["zugR"] * MASS, weg.length)
        ZUG.append((ZEIT[0], d_ / MASS))
        arm_ik("Right", rot(M["RightHand"]), PL + weg.normalized() * d_, W["UpperChest"].to_3x3() @ Vector((-0.5, 0.8, 0.3)))
        ua_ = (M["RightHand"].to_translation() - M["RightLowerArm"].to_translation()).normalized(); lw = (M["RightHand"].to_3x3() @ GRIFF["Right"][2]).normalized()   # Zughand gerade in Verlängerung des Unterarms
        M["RightHand"] = Matrix.Translation(M["RightHand"].to_translation()) @ lw.rotation_difference(ua_).to_matrix().to_4x4() @ rot(M["RightHand"]); finger_mit("Right")
    SP = Matrix.Diagonal((-1, 1, 1, 1))                                       # Spiegelung links ↔ rechts
    for seite, kz in (("Right", "R"), ("Left", "L")):                        # Finger schließen: an der rechten Hand eingestellt, links gespiegelt
        fz = g("faust" + kz, None)
        if fz is None: continue
        Hrel = rot(M[seite + "Hand"]) @ GR[seite + "Hand"].inverted()        # Drehung der Hand gegenüber der Grundhaltung
        def delta(nr):                                                       # Drehung des rechten Fingerknochens gegenüber der Grundhaltung, im Raum der Figur
            finger = any(x in nr for x in ("Index", "Middle", "Ring", "Little"))
            if finger: D_ = R("Z", (80 if nr.endswith("1") else 95) * fz)
            elif nr.endswith("1"): D_ = Euler((math.radians(-40 * fz), math.radians(-40 * fz), math.radians(30 * fz))).to_matrix().to_4x4()   # Daumen legt sich über die Finger
            else: D_ = R("Z", 70 * fz)
            eigen = GR[nr] @ D_ @ GR[nr].inverted()
            return eigen if nr.endswith("1") else delta(nr[:-1] + "1") @ eigen
        for n in KNOCHEN:
            if not n.startswith(seite) or not any(x in n for x in ("Index", "Middle", "Ring", "Little", "Thumb")): continue
            d_ = delta("Right" + n[len(seite):])
            if seite == "Left": d_ = SP @ d_ @ SP
            M[n] = Matrix.Translation((M[ELTERN[n]] @ lokal(n)).to_translation()) @ Hrel @ d_ @ GR[n]
    return M
def basis_matrizen(M):
    """Armaturraum-Matrizen → matrix_basis je Knochen"""
    out = {}
    for n in KNOCHEN:
        p = ELTERN[n]
        out[n] = (REST[n].inverted() @ M[n]) if p is None else ((REST[p].inverted() @ REST[n]).inverted() @ M[p].inverted() @ M[n])
    return out
def catmull(p0, p1, p2, p3, u): return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)
def werte_zur_zeit(keys, t, schleife, dauer):
    """Schlüsselbilder → Werte zur Zeit t; Werte gelten weiter, bis sie geändert werden"""
    if not keys: return {}
    voll = []; akt = {}
    for kt, w in keys: akt = {**akt, **w}; voll.append((kt, dict(akt)))
    namen = set().union(*[set(w) for _, w in voll])
    for i, (kt, w) in enumerate(voll):                                       # fehlende frühere Werte: 0 (Grundhaltung)
        for k in namen:
            if k not in w: voll[i][1][k] = None if k.startswith(("greif", "zug", "waffe")) else 0.0 if k.startswith("faust") else tuple(0.0 for _ in next(x[1][k] for x in voll if k in x[1] and x[1][k] is not None))
    zeiten = [k[0] for k in voll]; i = max(j for j in range(len(zeiten)) if zeiten[j] <= t + 1e-9) if t >= zeiten[0] else 0
    i = min(i, len(voll) - 2) if len(voll) > 1 else 0
    if len(voll) == 1: return voll[0][1]
    t1, t2 = zeiten[i], zeiten[i + 1]; u = min(1.0, max(0.0, (t - t1) / max(1e-6, t2 - t1))); res = {}
    def k(j): return voll[min(max(j, 0), len(voll) - 1)][1]
    for name in namen:
        v0, v1, v2, v3 = k(i - 1)[name], k(i)[name], k(i + 1)[name], k(i + 2)[name]
        if v1 is None or v2 is None: continue                                # None: dieser Wert ist hier abgeschaltet (z. B. Hand lässt los)
        v0 = v1 if v0 is None else v0; v3 = v2 if v3 is None else v3
        if isinstance(v1, (int, float)): res[name] = catmull(v0, v1, v2, v3, u); res[name] = min(1.0, max(0.0, res[name])) if name.startswith("faust") else res[name]
        else: res[name] = tuple(catmull(v0[c], v1[c], v2[c], v3[c], u) for c in range(len(v1)))
    return res

# ───────────────────────── Backen und Export ─────────────────────────
fertig = []
for name, dauer, schleife, basis, keys in BEWEGUNGEN:
    if NUR and name not in NUR: continue
    if dauer is None: f0, f1 = MODELL[basis].frame_range; dauer = (f1 - f0) / QFPS
    n = max(2, round(dauer * FPS)); posen = []
    for i in range(n + 1):
        t = dauer * i / n; B = basis_pose(basis, t) if basis else G; ZEIT[0] = t
        posen.append(basis_matrizen(auswerten(werte_zur_zeit(keys, t, schleife, dauer), B)))
    fertig.append((name, posen))
    if ZUG:
        import json; json.dump(dict(bewegung=name, dauer=dauer, zug=[[round(t_, 4), round(d_, 4)] for t_, d_ in ZUG]), open(os.path.splitext(os.path.abspath(ZIEL))[0] + "." + name + ".sehne.json", "w")); ZUG.clear()
    if STRECK: wo = STRECK.pop("_wo", []); print("v4_bewegungen:", name, "Armstreckung", {k: (v if isinstance(v, tuple) else round(v, 2)) for k, v in STRECK.items()}, wo[:1], wo[len(wo) // 2:len(wo) // 2 + 1], wo[-1:], "← ZU WEIT" if max(v for k, v in STRECK.items() if k in ("Right", "Left")) > 0.96 else "", "← ARM IM RUMPF" if any(k.startswith("im") for k in STRECK) else ""); STRECK.clear()
for x in list(bpy.data.actions): bpy.data.actions.remove(x)
arm.animation_data_create()
for name, posen in fertig:
    ak = bpy.data.actions.new(name); ak.use_fake_user = True; arm.animation_data.action = ak
    letzte = {}
    for i, P in enumerate(posen):
        for nme in KNOCHEN:
            pb = arm.pose.bones[nme]; loc, q, _ = P[nme].decompose()
            if nme in letzte and letzte[nme].dot(q) < 0: q = -q                # Quaternionen ohne Vorzeichensprung
            letzte[nme] = q.copy(); pb.rotation_quaternion = q; pb.keyframe_insert("rotation_quaternion", frame=i)
            if ELTERN[nme] is None or nme == "Hips": pb.location = loc; pb.keyframe_insert("location", frame=i)
    print(f"v4_bewegungen: {name} {len(posen) - 1} Bilder ({(len(posen) - 1) / FPS:.2f} s)")
arm.animation_data.action = bpy.data.actions.get("ruhe") or bpy.data.actions[0]
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ZIEL), export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS",
                          export_force_sampling=True, export_frame_range=False, export_skins=True, export_image_format="WEBP")
print("v4_bewegungen:", ZIEL)
