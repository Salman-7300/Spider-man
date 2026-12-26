/* Werkzeug fuer die Zivis: Abstandsfeld eines Netzes, Stoffsimulation, naechster Punkt, Karte */
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdio.h>
typedef float F; typedef struct{F x,y,z;}V;
#define FOR(i,n) for(int i=0;i<(n);i++)
static inline V v3(const F*p){return (V){p[0],p[1],p[2]};}
static inline V sub(V a,V b){return (V){a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V add(V a,V b){return (V){a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V mul(V a,F s){return (V){a.x*s,a.y*s,a.z*s};}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V crs(V a,V b){return (V){a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline F len(V a){return sqrtf(dot(a,a));}
static V naechst(V p,V a,V b,V c,F*u,F*v){ /* Ericson */
  V ab=sub(b,a),ac=sub(c,a),ap=sub(p,a);F d1=dot(ab,ap),d2=dot(ac,ap);
  if(d1<=0&&d2<=0){*u=0;*v=0;return a;}
  V bp=sub(p,b);F d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3){*u=1;*v=0;return b;}
  F vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){F t=d1/(d1-d3+1e-20f);*u=t;*v=0;return add(a,mul(ab,t));}
  V cp=sub(p,c);F d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6){*u=0;*v=1;return c;}
  F vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){F t=d2/(d2-d6+1e-20f);*u=0;*v=t;return add(a,mul(ac,t));}
  F va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){F t=(d4-d3)/((d4-d3)+(d5-d6)+1e-20f);*u=1-t;*v=t;return add(b,mul(sub(c,b),t));}
  F q=1/(va+vb+vc);*u=vb*q;*v=vc*q;return add(a,add(mul(ab,*u),mul(ac,*v)));}
/* Abstand im Band um das Netz; innen negativ (Flutung von aussen). tri: naechstes Dreieck je Zelle (oder NULL) */
void feld(const F*X,const int*T,int nT,const F*o,F h,int nx,int ny,int nz,F band,F weit,F*D,int*tri){
  long N=(long)nx*ny*nz;for(long i=0;i<N;i++)D[i]=1e9f;if(tri)for(long i=0;i<N;i++)tri[i]=-1;
#define ID(i,j,k) (((long)(i)*ny+(j))*nz+(k))
  FOR(t,nT){V a=v3(X+3*T[3*t]),b=v3(X+3*T[3*t+1]),c=v3(X+3*T[3*t+2]);
    int i0=floorf((fminf(a.x,fminf(b.x,c.x))-band-o[0])/h),i1=ceilf((fmaxf(a.x,fmaxf(b.x,c.x))+band-o[0])/h),j0=floorf((fminf(a.y,fminf(b.y,c.y))-band-o[1])/h),j1=ceilf((fmaxf(a.y,fmaxf(b.y,c.y))+band-o[1])/h),k0=floorf((fminf(a.z,fminf(b.z,c.z))-band-o[2])/h),k1=ceilf((fmaxf(a.z,fmaxf(b.z,c.z))+band-o[2])/h);
    if(i0<0)i0=0;if(j0<0)j0=0;if(k0<0)k0=0;if(i1>nx-1)i1=nx-1;if(j1>ny-1)j1=ny-1;if(k1>nz-1)k1=nz-1;
    for(int i=i0;i<=i1;i++)for(int j=j0;j<=j1;j++)for(int k=k0;k<=k1;k++){V p={o[0]+i*h,o[1]+j*h,o[2]+k*h};F u,v;V q=naechst(p,a,b,c,&u,&v);V e=sub(p,q);F d=dot(e,e);long id=ID(i,j,k);if(d<D[id]){D[id]=d;if(tri)tri[id]=t;}}}
  /* weiter draussen: naechstes Dreieck der Nachbarn uebernehmen */
  if(weit>band&&tri){int dx[3];for(int lauf=0;lauf<8;lauf++){int sx=lauf&1?-1:1,sy=lauf&2?-1:1,sz=lauf&4?-1:1;
    for(int i=sx>0?0:nx-1;i>=0&&i<nx;i+=sx)for(int j=sy>0?0:ny-1;j>=0&&j<ny;j+=sy)for(int k=sz>0?0:nz-1;k>=0&&k<nz;k+=sz){long id=ID(i,j,k);if(D[id]<=band*band*.8f)continue;int alt=tri[id];
      int n[3]={i-sx>=0&&i-sx<nx?tri[ID(i-sx,j,k)]:-1,j-sy>=0&&j-sy<ny?tri[ID(i,j-sy,k)]:-1,k-sz>=0&&k-sz<nz?tri[ID(i,j,k-sz)]:-1};
      FOR(q,3){int t=n[q];if(t<0||t==tri[id]||(q>0&&t==n[0])||(q>1&&t==n[1]))continue;F u,v;V p={o[0]+i*h,o[1]+j*h,o[2]+k*h},e=sub(p,naechst(p,v3(X+3*T[3*t]),v3(X+3*T[3*t+1]),v3(X+3*T[3*t+2]),&u,&v));F d=dot(e,e);if(d<D[id]&&d<weit*weit){D[id]=d;tri[id]=t;}}}}
    (void)dx;band=weit;}
  for(long i=0;i<N;i++)D[i]=D[i]>1e8f?band:sqrtf(D[i]);
  /* fluten: Zellen mit Abstand > 0.9h sind frei */
  unsigned char*S=calloc(N,1);long*st=malloc(sizeof(long)*N),n=0;st[n++]=0;S[0]=1;
  while(n){long id=st[--n];int k=id%nz,j=(id/nz)%ny,i=id/nz/ny;const int d[6][3]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};
    FOR(q,6){int a=i+d[q][0],b=j+d[q][1],c=k+d[q][2];if(a<0||b<0||c<0||a>=nx||b>=ny||c>=nz)continue;long e=ID(a,b,c);if(!S[e]&&D[e]>.87f*h){S[e]=1;st[n++]=e;}}}
  /* Grenzzellen: Seite nach der Flaechennormale bzw. nach Nachbarn */
  for(int i=0;i<nx;i++)for(int j=0;j<ny;j++)for(int k=0;k<nz;k++){long id=ID(i,j,k);if(S[id])continue;if(D[id]>.87f*h){D[id]=-D[id];continue;}
    /* Mehrheit der freien Nachbarn im Abstand 2 */
    int a=0,b=0;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++)for(int z=-2;z<=2;z++){int p=i+x,q=j+y,r=k+z;if(p<0||q<0||r<0||p>=nx||q>=ny||r>=nz)continue;long e=ID(p,q,r);if(fabsf(D[e])>.87f*h){if(S[e])a++;else b++;}}
    int innen=b>a;if(tri&&tri[id]>=0){int t=tri[id];V A=v3(X+3*T[3*t]),B=v3(X+3*T[3*t+1]),C=v3(X+3*T[3*t+2]);V m=crs(sub(B,A),sub(C,A));F u,v;V p={o[0]+i*h,o[1]+j*h,o[2]+k*h},q=naechst(p,A,B,C,&u,&v);if(u>.02f&&v>.02f&&u+v<.98f)innen=dot(sub(p,q),m)<0;}
    if(innen)D[id]=-D[id];}
  free(S);free(st);}
static F tri3(const F*D,const F*o,F h,const int*n,V p,V*g){
  F x=(p.x-o[0])/h,y=(p.y-o[1])/h,z=(p.z-o[2])/h;x=fminf(fmaxf(x,0),n[0]-1.001f);y=fminf(fmaxf(y,0),n[1]-1.001f);z=fminf(fmaxf(z,0),n[2]-1.001f);
  int i=x,j=y,k=z;F a=x-i,b=y-j,c=z-k;int ny=n[1],nz=n[2];
  F q[8]={D[ID(i,j,k)],D[ID(i,j,k+1)],D[ID(i,j+1,k)],D[ID(i,j+1,k+1)],D[ID(i+1,j,k)],D[ID(i+1,j,k+1)],D[ID(i+1,j+1,k)],D[ID(i+1,j+1,k+1)]};
  F e0=q[0]+(q[1]-q[0])*c,e1=q[2]+(q[3]-q[2])*c,e2=q[4]+(q[5]-q[4])*c,e3=q[6]+(q[7]-q[6])*c,f0=e0+(e1-e0)*b,f1=e2+(e3-e2)*b;
  if(g){g->x=(f1-f0)/h;g->y=((e1-e0)*(1-a)+(e3-e2)*a)/h;F z0=(q[1]-q[0])*(1-b)+(q[3]-q[2])*b,z1=(q[5]-q[4])*(1-b)+(q[7]-q[6])*b;g->z=(z0*(1-a)+z1*a)/h;}
  return f0+(f1-f0)*a;}
void probe(const F*D,const F*o,F h,const int*n,const F*P,int m,F*r,F*g){FOR(i,m){V q;r[i]=tri3(D,o,h,n,v3(P+3*i),&q);if(g){g[3*i]=q.x;g[3*i+1]=q.y;g[3*i+2]=q.z;}}}
/* Nach unten hängen: D[y] = min(D[y], D[y+1] + k*h), oben -> unten. maske: Zellen, die nicht hängen (Wert>0 dazu) */
void haengen(F*D,int nx,int ny,int nz,F h,const F*k){for(int i=0;i<nx;i++)for(int j=ny-2;j>=0;j--)for(int q=0;q<nz;q++){F a=D[ID(i,j+1,q)]+k[j]*h;long id=ID(i,j,q);if(a<D[id])D[id]=a;}}
/* ---- Stoff (XPBD). E: Kanten (i,j), L0 Ruhelaengen, a: Nachgiebigkeit je Kante (gross = weich). B/BL/ba: Biegepaare.
   ziel/zk: weicher Halt an der Ausgangslage. D: Abstandsfeld des Koerpers darunter, dick: Mindestabstand je Ecke */
void stoff(F*X,int n,const int*E,const F*L0,const F*a,int nE,const int*B,const F*BL,const F*ba,int nB,const F*ziel,const F*zk,const F*D,const F*o,F h,const int*ng,const F*dick,int schritte,int iter,F dt,const F*schwere,F daempf,F reib,int selbst,F selbstr){
  F*Pv=malloc(sizeof(F)*3*n),*Vv=calloc(3*n,sizeof(F)),*mz=malloc(sizeof(F)*n);
  int*kopf=NULL,*nxt=NULL;int HN=1<<18;if(selbst){kopf=malloc(sizeof(int)*HN);nxt=malloc(sizeof(int)*n);}
  F*R0=NULL;if(selbst){R0=malloc(sizeof(F)*3*n);memcpy(R0,X,sizeof(F)*3*n);}
  FOR(s,schritte){
    FOR(i,n){FOR(c,3){Vv[3*i+c]=(Vv[3*i+c]+dt*schwere[3*i+c])*daempf;Pv[3*i+c]=X[3*i+c];X[3*i+c]+=dt*Vv[3*i+c];}}
    FOR(it,iter){
      FOR(e,nE){int i=E[2*e],j=E[2*e+1];V p=v3(X+3*i),q=v3(X+3*j),d=sub(p,q);F l=len(d);if(l<1e-9f)continue;F C=l-L0[e],w=2+a[e]/(dt*dt);F la=-C/(w*l);X[3*i]+=la*d.x;X[3*i+1]+=la*d.y;X[3*i+2]+=la*d.z;X[3*j]-=la*d.x;X[3*j+1]-=la*d.y;X[3*j+2]-=la*d.z;}
      FOR(e,nB){int i=B[2*e],j=B[2*e+1];V p=v3(X+3*i),q=v3(X+3*j),d=sub(p,q);F l=len(d);if(l<1e-9f)continue;F C=l-BL[e];if(C>0)continue;F w=2+ba[e]/(dt*dt);F la=-C/(w*l);X[3*i]+=la*d.x;X[3*i+1]+=la*d.y;X[3*i+2]+=la*d.z;X[3*j]-=la*d.x;X[3*j+1]-=la*d.y;X[3*j+2]-=la*d.z;}
      FOR(i,n)if(zk[i]>0)FOR(c,3)X[3*i+c]+=(ziel[3*i+c]-X[3*i+c])*zk[i];
      if(D)FOR(i,n){V g;V p=v3(X+3*i);F d=tri3(D,o,h,ng,p,&g);F q=dick[i]-d;if(q>0){F l=len(g);if(l<.1f)continue;p=add(p,mul(g,q/l));V al=v3(Pv+3*i),m=sub(p,al);g=mul(g,1/l);V t=sub(m,mul(g,dot(m,g)));p=sub(p,mul(t,reib));X[3*i]=p.x;X[3*i+1]=p.y;X[3*i+2]=p.z;}}
    }
    if(selbst&&s%selbst==0){ /* Abstossen naher, im Schnitt nicht benachbarter Ecken */
      memset(kopf,255,sizeof(int)*HN);F z=selbstr;
#define HK(a,b,c) ((unsigned)((a)*73856093^(b)*19349663^(c)*83492791)&(HN-1))
      FOR(i,n){int a_=floorf(X[3*i]/z),b_=floorf(X[3*i+1]/z),c_=floorf(X[3*i+2]/z);unsigned k=HK(a_,b_,c_);nxt[i]=kopf[k];kopf[k]=i;}
      FOR(i,n){V p=v3(X+3*i);int a_=floorf(p.x/z),b_=floorf(p.y/z),c_=floorf(p.z/z);
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int w=-1;w<=1;w++)for(int j=kopf[HK(a_+x,b_+y,c_+w)];j>=0;j=nxt[j]){if(j<=i)continue;V d=sub(p,v3(X+3*j));F l=len(d);if(l>=z||l<1e-7f)continue;V r=sub(v3(R0+3*i),v3(R0+3*j));F lr=len(r);if(lr<z*2.2f)continue;F k=(z-l)/l*.25f;FOR(c,3){F t=(c==0?d.x:c==1?d.y:d.z)*k;X[3*i+c]+=t;X[3*j+c]-=t;}p=v3(X+3*i);}}
    }
    FOR(i,3*n)Vv[i]=(X[i]-Pv[i])/dt;
  }
  free(Pv);free(Vv);free(mz);if(selbst){free(kopf);free(nxt);free(R0);}}
/* Naechstes Dreieck zu Punkten (Gitter). nor: Normale des Punkts, Dreiecke mit Gegenrichtung zaehlen nicht */
void nahe(const F*X,const int*T,int nT,const F*NT,const F*P,const F*PN,int m,F z,F maxd,int*rt,F*rb){
  F lo[3]={1e9,1e9,1e9},hi[3]={-1e9,-1e9,-1e9};FOR(t,nT*3)FOR(c,3){F q=X[3*T[t]+c];if(q<lo[c])lo[c]=q;if(q>hi[c])hi[c]=q;}
  int n[3];FOR(c,3)n[c]=(hi[c]-lo[c])/z+1;long N=(long)n[0]*n[1]*n[2];int*anf=calloc(N+1,sizeof(int));int*li=NULL;
  for(int lauf=0;lauf<2;lauf++){FOR(t,nT){int a[3],b[3];FOR(c,3){F mi=1e9,ma=-1e9;FOR(q,3){F w=X[3*T[3*t+q]+c];if(w<mi)mi=w;if(w>ma)ma=w;}a[c]=(mi-lo[c])/z;b[c]=(ma-lo[c])/z;if(b[c]>n[c]-1)b[c]=n[c]-1;}
      for(int i=a[0];i<=b[0];i++)for(int j=a[1];j<=b[1];j++)for(int k=a[2];k<=b[2];k++){long id=((long)i*n[1]+j)*n[2]+k;if(!lauf)anf[id+1]++;else li[anf[id]++]=t;}}
    if(!lauf){for(long i=0;i<N;i++)anf[i+1]+=anf[i];li=malloc(sizeof(int)*(anf[N]+1));}else{for(long i=N;i>0;i--)anf[i]=anf[i-1];anf[0]=0;}}
  int R=ceilf(maxd/z);
  FOR(i,m){V p=v3(P+3*i);int c0[3];FOR(c,3){c0[c]=floorf((P[3*i+c]-lo[c])/z);}F best=maxd*maxd;rt[i]=-1;
    for(int r=0;r<=R;r++){if(r>1&&(r-1)*z*(r-1)*z>best)break;
      for(int a=-r;a<=r;a++)for(int b=-r;b<=r;b++)for(int c=-r;c<=r;c++){if(abs(a)!=r&&abs(b)!=r&&abs(c)!=r)continue;int x=c0[0]+a,y=c0[1]+b,w=c0[2]+c;if(x<0||y<0||w<0||x>=n[0]||y>=n[1]||w>=n[2])continue;long id=((long)x*n[1]+y)*n[2]+w;
        for(int q=anf[id];q<anf[id+1];q++){int t=li[q];if(PN&&NT[3*t]*PN[3*i]+NT[3*t+1]*PN[3*i+1]+NT[3*t+2]*PN[3*i+2]<.15f)continue;F u,v;V s=naechst(p,v3(X+3*T[3*t]),v3(X+3*T[3*t+1]),v3(X+3*T[3*t+2]),&u,&v);V d=sub(p,s);F e=dot(d,d);if(e<best){best=e;rt[i]=t;rb[3*i]=1-u-v;rb[3*i+1]=u;rb[3*i+2]=v;}}}}}
  free(anf);free(li);}
/* UV-Dreiecke in ein Bild: Dreiecksnummer und Gewichte je Bildpunkt, mit etwas Rand */
void karte(const F*U,int nT,int B,int*I,F*W){for(long i=0;i<(long)B*B;i++)I[i]=-1;
  for(int lauf=0;lauf<2;lauf++)FOR(t,nT){const F*u=U+6*t;F ax=u[0]*B,ay=u[1]*B,bx=u[2]*B,by=u[3]*B,cx=u[4]*B,cy=u[5]*B,det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(fabsf(det)<1e-9f)continue;F r=lauf?1.5f:0;
    int x0=floorf(fminf(ax,fminf(bx,cx))-r),x1=ceilf(fmaxf(ax,fmaxf(bx,cx))+r),y0=floorf(fminf(ay,fminf(by,cy))-r),y1=ceilf(fmaxf(ay,fmaxf(by,cy))+r);if(x0<0)x0=0;if(y0<0)y0=0;if(x1>B-1)x1=B-1;if(y1>B-1)y1=B-1;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){long id=(long)y*B+x;if(lauf&&I[id]!=-1&&I[id]>=0&&I[id]<1<<30)continue;F px=x+.5f,py=y+.5f,b=((px-ax)*(cy-ay)-(cx-ax)*(py-ay))/det,c=((bx-ax)*(py-ay)-(px-ax)*(by-ay))/det,a=1-b-c;
      if(!lauf){if(a>=-1e-4f&&b>=-1e-4f&&c>=-1e-4f){I[id]=t;W[3*id]=a;W[3*id+1]=b;W[3*id+2]=c;}}
      else{V p={px,py,0};F uu,vv;V q=naechst(p,(V){ax,ay,0},(V){bx,by,0},(V){cx,cy,0},&uu,&vv);F d=len(sub(p,q));if(d<=r&&I[id]==-1){I[id]=(1<<30)|t;W[3*id]=1-uu-vv;W[3*id+1]=uu;W[3*id+2]=vv;}}}}
  for(long i=0;i<(long)B*B;i++)if(I[i]>=0)I[i]&=~(1<<30);}
