"""近年の歩兵装備を着けた全身マネキン。体 (figure)・服 (uniform)・縫い付け (g3)・装備 (gear) を順に重ねる"""
import numpy as np
from figure import boots_part, hands_part, head_part
from g3 import sleeves, trousers
from amp import headset
from fast import fast_helmet
from gear import belt, glasses
from jpc import carrier, tighten
from lib import Build
from surface import tree_of
from uniform import pants, pants_details, shirt, shirt_details


def mannequin(out):
    B = Build(coarse=True)
    head_part(B)
    hands_part(B)
    boots_part(B)
    s, p = shirt(), pants()
    tighten(s)
    for g, details in ((s, shirt_details), (p, pants_details)):
        g.emit(B)
        details(B, g)
    sleeves(B, s)
    trousers(B, p)
    torso = np.vstack([s.w[r[3] + r[0]] for m, r in s.rng.items() if m in ("F", "B")])
    belt(B, tree_of(np.vstack([p.X, s.X]), np.vstack([p.WF, torso + len(p.X)])))
    fast_helmet(B)
    headset(B, carrier(B, s))
    glasses(B)
    B.bake_ao(rays=64, dist=0.14)
    B.write(out)
    return B
