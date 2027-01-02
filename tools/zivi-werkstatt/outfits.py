"""Kleidung je Person. bau(name) -> dict Netz-Name -> (V,F) und Angaben"""
from kleider import *
import pickle,os
def offenV(K,oben,knopf,wo,unten=.05,wu=.012):
    """vorn offenes Teil: oben breit bis zum Knopf, darunter leicht auseinander"""
    yo=K.hals-.03; yk=K.hals-knopf; return lambda y: np.where(y>yk,wu+(oben-wu)*np.clip((y-yk)/(yo-yk),0,1.3)**.85,wu+unten*np.clip((yk-y)/.45,0,1)**1.3)
OFF=dict(lena=lambda K:offenV(K,.062,.30,0,unten=.075,wu=.030),viktor=lambda K:offenV(K,.070,.34,0,unten=.045,wu=.004),rosa=lambda K:offenV(K,.060,.26,0,unten=.03,wu=.004),bruno=lambda K:(lambda y:.050+.045*np.clip((K.hals-.1-y)/.5,0,1)+.02*np.clip((y-K.hals+.12)/.1,0,1)))
def bau(name,neu=False):
    f=f'/home/claude/work/zivi/lager/{name}.pkl'; os.makedirs(os.path.dirname(f),exist_ok=True); K=Koerper(name); t=time.time(); D={}; M={}; E_={}
    H=lambda *a,**k: (lambda r:(D.__setitem__('hose',r[:2]),M.__setitem__('hose',r[3]),r[2])[2])(hose(K,*a,**k))
    def O(n,**k): r=oberteil(K,**k); D[n]=r[:2]; M[n]=r[3]; E_[n]=r[2]; return r[2]
    def S_(art): V,F,m=schuhe(K,art); D['schuh']=(V,F); M['schuh']=m
    ag=K.armmasse()[1]
    if name=='mika':
        h=H(weit=.85,stau=.16,k_ob=.20,k_un=.12); O('oben',unter=h,brust=.016,taille=.030,saumw=.034,saum=K.huefte+.005,buend=.05,aerw=.013,aere=.015,arm_laengs=.11,laengs=.04,quer=.03,steif=4e-7,hals=dict(vorn=.035,mehr=.020)); D['kapuze']=kapuze(K,E_['oben'],M['oben']['linie']); S_('sneaker')
    if name=='lena':
        h=H(weit=.45,stau=.05,k_ob=.26,k_un=.15,saum=K.knoechel+.012); i=O('innen',unter=h,brust=.006,taille=.012,saumw=.014,saum=K.huefte+.02,aermel=.10,hals=dict(vorn=.075)); O('oben',unter=np.minimum(i,h),brust=.010,taille=.014,saumw=.022,saum=K.huefte-.05,aerw=.012,aere=.012,form=.03,offen=OFF[name](K),hals=dict(vorn=.03,mehr=.020,hinten=.024),quer=.02,laengs=.02,arm_laengs=.07,steif=3e-7,kh=.16); S_('halb')
    if name=='otto':
        h=H(weit=.70,stau=.10,k_ob=.18,k_un=.10,falten=.8,bund=K.huefte+.13); i=O('innen',unter=h,brust=.009,taille=.016,saumw=.012,saum=K.huefte+.09,aerw=.013,aere=.013,hals=dict(vorn=.040,hinten=.018,mehr=.006)); O('oben',unter=np.minimum(i,h),brust=.013,taille=.022,saumw=.022,saum=K.huefte-.02,aermel=.016,aere=.005,hals=dict(v=.17,vb=.070,vorn=.05,mehr=.022),quer=.02,laengs=.03,buend=.045,buendw=.012,steif=5e-7); V,F=kragen(K,K.D-.002,M['innen']['linie'],np.minimum(K.D,i)); D['kragen']=(V,F); S_('halb')
    if name=='yuna':
        h=H(weit=.48,stau=.05,k_ob=.22,k_un=.07,falten=.7,bund=K.huefte+.135,saum=K.knoechel+.02); O('oben',unter=h,brust=.014,taille=.030,saumw=.032,saum=K.huefte-.01,aermel=.185,aerw=.016,aere=.022,quer=.035,laengs=.02,glatt=5.); S_('sneaker')
    if name=='viktor':
        h=H(weit=.62,stau=.07,k_ob=.18,k_un=.10,falten=.55); i=O('innen',unter=h,brust=.007,taille=.012,saumw=.010,saum=K.huefte+.10,aerw=.009,aere=.010,hals=dict(vorn=.040,hinten=.018,mehr=.006)); O('oben',unter=np.minimum(i,h),brust=.013,taille=.016,saumw=.022,saum=K.huefte-.13,aerw=.013,aere=.013,aermel=ag-.018,offen=OFF[name](K),hals=dict(vorn=.03,mehr=.020,hinten=.026),quer=.015,laengs=.018,arm_laengs=.06,steif=2e-7,form=.04,kh=.17,halts=.5); V,F=kragen(K,K.D-.002,M['innen']['linie'],np.minimum(K.D,i)); D['kragen']=(V,F); S_('halb')
    if name=='rosa':
        h=H(weit=.55,stau=.06,k_ob=.2,k_un=.14); i=O('innen',unter=h,brust=.008,taille=.014,saumw=.014,saum=K.huefte+.03,aermel=.12,hals=dict(vorn=.035,mehr=.010)); O('oben',unter=np.minimum(i,h),brust=.016,taille=.026,saumw=.040,saum=K.knie+.05,form=.012,aerw=.019,aere=.021,offen=OFF[name](K),hals=dict(vorn=.03,mehr=.020,hinten=.026),quer=.035,laengs=.015,arm_laengs=.07,steif=3e-7,kh=.06,halts=.5); S_('stiefel')
    if name=='bruno':
        h=H(weit=.9,stau=.14,k_ob=.16,k_un=.10,bund=K.huefte+.10); i=O('innen',unter=h,brust=.010,taille=.020,saumw=.024,saum=K.huefte-.02,aermel=.16,hals=dict(vorn=.052)); O('oben',unter=np.minimum(i,h),brust=.013,taille=.022,saumw=.028,saum=K.huefte-.05,aerw=.012,aere=.011,offen=OFF[name](K),hals=dict(vorn=.05,mehr=.018,hinten=.022),quer=.03,laengs=.02,arm_laengs=.09,steif=1e-6); S_('stiefel')
    if name=='amara':
        O('oben',brust=.006,taille=.006,saumw=.060,saum=K.knie+.03,aermel=.13,aerw=.012,aere=.016,hals=dict(vorn=.080,mehr=.018),kh=.42,rock=.05,glatt=5.5,quer=.07,laengs=.02,steif=1.5e-6); S_('flach')
    import re
    off=OFF.get(name); D['oben']=aussen(K,*D['oben']); 
    if 'innen' in D:
        D['innen']=aussen(K,*D['innen'])
        Mo=M['oben']; V,F=D['innen']; b=innen_sichtbar(K,V,off(K) if off else None,Mo['linie'],Mo['saum'],Mo['aermel'],ganz_arm=name=='otto',rand=.045 if name!='otto' else .0,hals_ab=.075 if name!='otto' else .20)
        if name=='otto': b|=(V[:,2]>K.G['Spine1'][2])&(abs(V[:,0])<.07)&(V[:,1]>K.hals-.23)
        if name=='viktor': D['krawatte']=krawatte(K,V,F,M['innen']['linie'],K.hals-.40)
        D['_innen']=(V,F); D['innen']=ausduennen(V,F,b)
    V,F=D['oben']
    if name in('lena','viktor','rosa'):
        yk={'lena':K.hals-.30,'viktor':K.hals-.34,'rosa':K.hals-.26}[name]; D['revers']=revers(K,V,F,M['oben']['linie'],off(K),yk,breite={'lena':.062,'viktor':.080,'rosa':.095}[name],hinten={'lena':.048,'viktor':.050,'rosa':.075}[name])
    if name=='bruno': D['revers']=revers(K,V,F,M['oben']['linie'],off(K),K.hals-.10,breite=.055,hinten=.050,kerbe=False)
    if name=='viktor' or name=='rosa':
        ys=[K.hals-.355,K.hals-.455] if name=='viktor' else [K.hals-.28,K.hals-.38,K.hals-.48,K.hals-.58]; P=np.array([[-.022,y,K.G['Neck'][2]+.25] for y in ys]); Q=strahl(V,F,P,[0,0,-1.]); D['knopf']=knopf(Q,np.tile([0,0,1.],(len(Q),1)),r=.0095 if name=='viktor' else .013)
    print(name,'Kleidung %.0fs'%(time.time()-t),{k:len(v[1]) for k,v in D.items()},flush=True)
    for k in('hose','oben','innen','_innen','schuh','krawatte'):
        if k in D: D[k]=aussen(K,*D[k])
    D['haut']=(K.v,K.T); pickle.dump((D,{k:{a:b for a,b in m.items() if a!='offen'} for k,m in M.items()}),open(f,'wb')); return K,D,M
if __name__=='__main__':
    for n in (sys.argv[1].split(',') if len(sys.argv)>1 else leute8.P): bau(n)
