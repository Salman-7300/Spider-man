"""Freie (CC0) MakeHuman-Teile (Kleidung, Haare, Brauen) an eine Person anpassen."""
import json,numpy as np,cv2,glob,os
import scipy.sparse as sp,scipy.sparse.csgraph as cg
B='/home/claude/work/mhassets/d/package/public/data/proxies/'
def lade(art,name):
    j=json.load(open(f'{B}{art}/{name}/{name}.json')); f=j['faces']; i=0; T=[];U=[]
    while i<len(f):
        t=f[i]; n=4 if t&1 else 3; v=f[i+1:i+1+n]; i+=1+n
        if t&2: i+=1
        u=None
        if t&8: u=f[i:i+n]; i+=n
        assert not t&~0b1011,t
        for a in ((0,1,2),(0,2,3)) if n==4 else ((0,1,2),): T.append([v[k] for k in a]); U.append([u[k] for k in a])
    uv=np.array(j['uvs'][0],float).reshape(-1,2); uv[:,1]=1-uv[:,1]; T=np.array(T); U=uv[np.array(U)]; m=j['metadata']
    q=dict(T=T,U=U,ref=np.array(j['ref_vIdxs']),w=np.array(j['weights'],float),off=np.array(j['offsets'],float),weg=np.array(m['deleteVerts'],bool) if len(m['deleteVerts'])==19158 else np.zeros(19158,bool)); d=f'{B}{art}/{name}/textures/'
    for k in('mapDiffuse','mapNormal','mapAO'):
        p=j['materials'][0].get(k); q[k]=f'{B}{art}/{name}/'+p if p and os.path.exists(f'{B}{art}/{name}/'+p) else None
    if not q['mapDiffuse']: L=sorted(glob.glob(d+'*')); q['mapDiffuse']=next((x for x in L if 'normal' not in x and '_ao' not in x),None)
    return q
def passe(K,q,mass=1.):
    v=K.v.astype(float); V=(v[q['ref']]*q['w'][...,None]).sum(1)+q['off']*.1*mass; W=(K.GW[q['ref']]*q['w'][...,None]).sum(1); return V,W
def inseln(T,n):
    A=sp.coo_matrix((np.ones(len(T)*3),(T.ravel(),np.roll(T,1,1).ravel())),(n,n)); _,l=cg.connected_components(A,False); return l[T[:,0]]
if __name__=='__main__':
    from kleid import *
    K=Koerper('viktor'); F=Koerper('lena')
    for n in ['male_casualsuit0%d'%i for i in range(1,7)]+['male_elegantsuit01','male_worksuit01','female_casualsuit01','female_casualsuit02','female_elegantsuit01','female_sportsuit01','shoes01','shoes02','shoes03','shoes04','fedora']:
        q=lade('clothes',n); V,W=passe(F if n[0]=='f' and n!='fedora' else K,q); l=inseln(q['T'],len(V)); im=cv2.imread(q['mapDiffuse'],-1)[...,:3][...,::-1]; print('\n'+n,'Dreiecke',len(q['T']),'weg',q['weg'].sum(),'W0',(W.sum(1)<.5).sum(),'nor',bool(q['mapNormal']),'ao',bool(q['mapAO']))
        for c in np.argsort(-np.bincount(l))[:14]:
            i=l==c; p=V[q['T'][i]]; u=q['U'][i].mean(1); col=im[np.clip((u[:,1]%1*512).astype(int),0,511),np.clip((u[:,0]%1*512).astype(int),0,511)].mean(0); print('  ',c,i.sum(),'y %.2f-%.2f x %.2f-%.2f z %.2f-%.2f'%(p[...,1].min(),p[...,1].max(),p[...,0].min(),p[...,0].max(),p[...,2].min(),p[...,2].max()),col.astype(int))
