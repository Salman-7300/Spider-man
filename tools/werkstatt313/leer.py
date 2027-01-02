"""Dieselben Raeume ohne Moebel: fuer Boden und Waende hinter Dingen, die umgefallen oder weg sind"""
import sys; import os; HIER=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HIER+'/../werkstatt312/raeume')
import bau as B
AN=[0]
class S2(B.Sammler):
    def add(s,V,F,m,glatt=False):
        if AN[0]: super().add(V,F,m,glatt)
OH=B.huelle
def huelle(*a,**k): AN[0]=1; OH(*a,**k); AN[0]=0
B.huelle=huelle; B.Sammler=S2; B.schrift=lambda *a,**k: None
import raeume as Q
import os
for i,(n,f,m) in enumerate(Q.ALLE[:12]):
    z=HIER+f'/aus/leer/{n}'
    if os.path.exists(z+'.png'): continue
    Q.R.seed(5+i); B.neu(); f(); W,H,D,c=m if len(m)==4 else (8,3.2,6,6)
    print(n,m,flush=True); B.rechne(W,H,D,c,z,px=768,py=384,proben=64,belichtung=Q.HELL.get(n,0),umwelt=Q.UMW.get(n,.35))
