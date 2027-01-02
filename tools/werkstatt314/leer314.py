"""Auch Bueros, Empfang, Wohnungen und Bar ohne Moebel (die zwoelf Laeden gibt es seit 3.13): fuer die Wand hinter Stuehlen und Schraenken.
Aufruf: python3 leer314.py <zielordner>"""
import sys, os, time
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER + '/../werkstatt312/raeume'); Z = sys.argv[1]; sys.argv = sys.argv[:1]
import bau as B
AN = [0]
class S2(B.Sammler):
    def add(s, V, F, m, glatt=False):
        if AN[0]: super().add(V, F, m, glatt)
OH = B.huelle
def huelle(*a, **k): AN[0] = 1; OH(*a, **k); AN[0] = 0
B.huelle = huelle; B.Sammler = S2; B.schrift = lambda *a, **k: None
import raeume as Q
for i, (n, f, m) in enumerate(Q.ALLE):
    z = os.path.join(Z, n)
    if i < 12 or os.path.exists(z + '.png'): continue
    t = time.time(); Q.R.seed(5 + i); B.neu(); f(); W, H, D, c = m
    B.rechne(W, H, D, c, z, px=512, py=256, proben=48, belichtung=Q.HELL.get(n, Q.HELL.get(n[:4], 0)), umwelt=Q.UMW.get(n, .35)); print(n, round(time.time() - t, 1), flush=True)
