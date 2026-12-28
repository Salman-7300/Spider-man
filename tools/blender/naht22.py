"""Entfernt nur einzelne Dreiecksfahnen nach der Vereinfachung."""
import numpy as np
def sauber(T,U):
    links=np.sort(np.stack((T.ravel(),np.roll(T,1,1).ravel()),1),1)
    _,inv,anz=np.unique(links,axis=0,return_inverse=True,return_counts=True)
    grad=np.sort(anz[inv].reshape(-1,3),axis=1)
    ok=~np.all(grad==[1,1,3],axis=1)
    f=T[ok]
    links=np.sort(np.stack((f.ravel(),np.roll(f,1,1).ravel()),1),1)
    assert np.all(np.unique(links,axis=0,return_counts=True)[1]==2)
    return f,U[ok]
