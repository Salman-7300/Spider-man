/* Eigener Koerper des Technik-Anzugs als Abstandsfeld. Koordinaten:
   x quer (links positiv), y hoch, z nach vorn. Hoehe rund 2.5. */
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}v3;
static inline v3 V(float x,float y,float z){v3 r={x,y,z};return r;}
static inline v3 sub(v3 a,v3 b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline v3 mul(v3 a,float s){return V(a.x*s,a.y*s,a.z*s);}
static inline float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(v3 a){return sqrtf(dot(a,a));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float mixf(float a,float b,float t){return a+(b-a)*t;}
static inline float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
static inline float smin(float a,float b,float k){float h=cl(.5f+.5f*(b-a)/k,0,1);return mixf(b,a,h)-k*h*(1-h);}
static inline float smax(float a,float b,float k){return -smin(-a,-b,k);}
static float ell(v3 p,v3 c,v3 r){p=sub(p,c);v3 q=V(p.x/r.x,p.y/r.y,p.z/r.z),w=V(q.x/r.x,q.y/r.y,q.z/r.z);float k0=len(q),k1=len(w);return k1<1e-6f?-fminf(r.x,fminf(r.y,r.z)):k0*(k0-1)/k1;}
/* Ellipsoid, dessen Laengsachse von a nach b zeigt */
static float muskel(v3 p,v3 a,v3 b,float dick){v3 m=mul(add(a,b),.5f),d=sub(b,a);float l=len(d);d=mul(d,1/l);v3 q=sub(p,m);float u=dot(q,d);v3 s=sub(q,mul(d,u));float r=len(s),L=l*.5f;float k0=sqrtf(u*u/(L*L)+r*r/(dick*dick)),k1=sqrtf(u*u/(L*L*L*L)+r*r/(dick*dick*dick*dick));return k1<1e-6f?-dick:k0*(k0-1)/k1;}
static float kegel(v3 p,v3 a,v3 b,float ra,float rb){v3 ba=sub(b,a);float l2=dot(ba,ba),rr=ra-rb,a2=l2-rr*rr,il2=1/l2;v3 pa=sub(p,a);float y=dot(pa,ba),z=y-l2;v3 q=sub(mul(pa,l2),mul(ba,y));float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=(rr>0?1:-1)*rr*rr*x2;
  if((z>0?1:-1)*a2*z2>k)return sqrtf(x2+z2)*il2-rb;if((y>0?1:-1)*a2*y2<k)return sqrtf(x2+y2)*il2-ra;return (sqrtf(x2*a2*il2)+y*rr)*il2-ra;}
static float kasten(v3 p,v3 h,float r){v3 q=V(fabsf(p.x)-h.x+r,fabsf(p.y)-h.y+r,fabsf(p.z)-h.z+r);float a=fmaxf(q.x,fmaxf(q.y,q.z));v3 m=V(fmaxf(q.x,0),fmaxf(q.y,0),fmaxf(q.z,0));return len(m)+fminf(a,0)-r;}
/* Gelenke, linke Seite */
static const v3 SCH={.233f,2.003f,-.040f},ELL={.536f,1.756f,-.040f},HAN={.752f,1.569f,.149f},HUE={.114f,1.311f,-.005f},KNI={.161f,.696f,-.040f},KNO={.175f,.136f,-.095f};
static const v3 F[5][3]={{{.747f,1.543f,.207f},{.743f,1.522f,.254f},{.729f,1.508f,.300f}},{{.817f,1.488f,.281f},{.836f,1.468f,.307f},{.852f,1.446f,.330f}},{{.828f,1.478f,.252f},{.858f,1.453f,.277f},{.878f,1.424f,.302f}},{{.838f,1.468f,.220f},{.866f,1.442f,.240f},{.890f,1.415f,.259f}},{{.835f,1.470f,.184f},{.860f,1.441f,.197f},{.882f,1.415f,.208f}}};
/* Lage an einem Glied: t laengs 0..1, w Winkel um die Achse (0 = aussen, positiv nach vorn) */
static void lage(v3 p,v3 a,v3 b,v3 aussen,float*t,float*w,float*r){v3 d=sub(b,a);float l2=dot(d,d);*t=dot(sub(p,a),d)/l2;v3 q=sub(p,add(a,mul(d,*t)));v3 n=mul(d,1/sqrtf(l2));v3 u=sub(aussen,mul(n,dot(aussen,n)));u=mul(u,1/len(u));v3 s=V(n.y*u.z-n.z*u.y,n.z*u.x-n.x*u.z,n.x*u.y-n.y*u.x);if(s.z<0)s=mul(s,-1);*w=atan2f(dot(q,s),dot(q,u));*r=len(q);}
enum{STOFF,PLATTE,LINIE,DUNKEL,VISIER,KAPUZE,SOHLE,METALL};
static const float C[8][5]={{.050f,.056f,.066f,.80f,.05f},{.028f,.105f,.330f,.36f,.45f},{.95f,.46f,.10f,.35f,0},{.014f,.016f,.022f,.70f,.10f},{.30f,.14f,.03f,.12f,.30f},{.560f,.590f,.620f,.38f,.35f},{.060f,.064f,.072f,.85f,0},{.200f,.215f,.240f,.34f,.75f}};
typedef struct{int m;float h,l;}flaeche;   /* Material, Hoehe der Auflage, Leuchten */
/* Helm: kantiger Block, Backenplatten, Kamm nach hinten, zwei Lueftungen */
static float kopfD(v3 p){float d=ell(p,V(0,2.352f,-.004f),V(.112f,.138f,.136f));
  v3 q=V(p.x,p.y-2.285f,p.z-.030f);d=smin(d,kasten(q,V(.086f,.085f,.098f),.040f),.045f);
  q=V(p.x-.104f,p.y-2.330f,p.z+.020f);d=smin(d,kasten(q,V(.018f,.050f,.052f),.014f),.012f);
  d=smin(d,kegel(p,V(0,2.468f,.055f),V(0,2.452f,-.095f),.024f,.016f),.035f);
  float w=p.x*.80f+(p.z-.02f)*.60f;d=smax(d,w-.128f,.018f);return d;}
/* Kragenring der Ruestung */
static float kapuzeD(v3 p){float r=sqrtf(p.x*p.x+(p.z+.030f)*(p.z+.030f)*1.15f),y=p.y-2.125f-.10f*(-p.z-.03f)*1.2f;float a=fabsf(r-.106f)-.015f,b=fabsf(y)-.026f;return fminf(fmaxf(a,b),0)+sqrtf(fmaxf(a,0)*fmaxf(a,0)+fmaxf(b,0)*fmaxf(b,0))-.012f;}
/* Grundkoerper ohne Auflagen */
static float leib(v3 p){p.x=fabsf(p.x);float d;
  d=ell(p,V(0,1.865f,-.022f),V(.200f,.205f,.120f));
  d=smin(d,kegel(p,V(0,1.985f,-.040f),V(.222f,1.992f,-.040f),.090f,.074f),.07f);
  d=smin(d,ell(p,V(.092f,1.902f,.040f),V(.120f,.088f,.052f)),.050f);
  d=smin(d,muskel(p,V(.175f,1.960f,-.060f),V(.115f,1.590f,-.045f),.070f),.06f);
  d=smin(d,ell(p,V(0,1.615f,-.008f),V(.146f,.210f,.096f)),.07f);
  for(int i=0;i<3;i++){float y=1.755f-.095f*i;d=smin(d,ell(p,V(.040f,y,.070f-.004f*i),V(.038f,.044f,.026f)),.022f);}
  d=smin(d,muskel(p,V(.130f,1.680f,.030f),V(.108f,1.450f,.040f),.040f),.05f);
  d=smin(d,ell(p,V(0,1.385f,-.008f),V(.152f,.130f,.104f)),.07f);
  d=smin(d,ell(p,V(.078f,1.315f,-.068f),V(.082f,.098f,.070f)),.05f);
  d=smin(d,kegel(p,V(0,2.120f,-.050f),V(.165f,2.035f,-.050f),.056f,.050f),.06f);
  d=smin(d,kegel(p,V(0,2.020f,-.040f),V(0,2.215f,.004f),.070f,.062f),.045f);
  /* Arm */
  d=smin(d,ell(p,V(.254f,1.985f,-.040f),V(.082f,.100f,.084f)),.05f);
  float a=kegel(p,SCH,ELL,.064f,.049f);
  a=smin(a,muskel(p,V(.285f,1.975f,.000f),V(.500f,1.800f,-.012f),.052f),.03f);a=smin(a,muskel(p,V(.270f,1.965f,-.080f),V(.500f,1.765f,-.075f),.052f),.03f);
  a=smin(a,kegel(p,ELL,HAN,.048f,.032f),.03f);a=smin(a,muskel(p,V(.525f,1.780f,-.045f),V(.690f,1.622f,.075f),.056f),.035f);
  d=smin(d,a,.035f);
  /* Hand: Teller, Daumen, Finger */
  v3 M=V(.800f,1.523f,.215f);float h=kegel(p,HAN,V(.798f,1.518f,.232f),.032f,.030f);h=smin(h,kegel(p,V(.768f,1.555f,.170f),V(.826f,1.486f,.196f),.030f,.022f),.03f);h=smin(h,kegel(p,V(.770f,1.548f,.190f),V(.812f,1.494f,.270f),.029f,.023f),.03f);(void)M;
  for(int i=0;i<5;i++){float r=i==0?.021f:i==4?.0165f:.0190f;v3 s=i==0?V(.756f,1.556f,.170f):F[i][0];v3 t=add(F[i][2],mul(sub(F[i][2],F[i][1]),i==0?.75f:.95f));float f=kegel(p,s,F[i][0],r*1.15f,r);if(i)f=kegel(p,F[i][0],F[i][1],r*1.05f,r);else f=smin(f,kegel(p,F[i][0],F[i][1],r,r),.008f);f=smin(f,kegel(p,F[i][1],F[i][2],r,r*.92f),.006f);f=smin(f,kegel(p,F[i][2],t,r*.92f,r*.78f),.006f);h=smin(h,f,.013f);}
  d=smin(d,h,.02f);
  /* Bein */
  float b=kegel(p,V(.112f,1.300f,-.008f),V(.158f,.740f,-.034f),.104f,.066f);
  b=smin(b,muskel(p,V(.128f,1.270f,.042f),V(.160f,.760f,.010f),.076f),.05f);b=smin(b,muskel(p,V(.165f,1.250f,.000f),V(.185f,.800f,-.020f),.066f),.05f);b=smin(b,muskel(p,V(.118f,1.220f,-.070f),V(.152f,.760f,-.072f),.066f),.05f);
  b=smin(b,ell(p,V(.161f,.705f,-.012f),V(.056f,.066f,.056f)),.03f);
  b=smin(b,kegel(p,KNI,V(.175f,.160f,-.092f),.056f,.040f),.04f);b=smin(b,muskel(p,V(.186f,.690f,-.080f),V(.182f,.330f,-.096f),.054f),.04f);b=smin(b,muskel(p,V(.146f,.690f,-.082f),V(.160f,.300f,-.094f),.050f),.04f);
  d=smin(d,b,.045f);
  /* Schuh */
  float f=kegel(p,V(.174f,.062f,-.128f),V(.186f,.055f,.080f),.052f,.054f);f=smin(f,kegel(p,V(.186f,.055f,.080f),V(.190f,.040f,.158f),.054f,.036f),.03f);f=smin(f,kegel(p,V(.175f,.190f,-.094f),V(.176f,.085f,-.075f),.050f,.054f),.04f);f=smin(f,kegel(p,V(.176f,.140f,-.060f),V(.186f,.072f,.060f),.044f,.036f),.04f);
  f=smax(f,.004f-p.y,.012f);d=smin(d,f,.012f);
  /* Ruestungsteile: Brustkeil, Schulterschalen, Unterarmbloecke, Stiefel, Rueckentriebwerke */
  {v3 q=V(p.x,p.y-1.870f+.30f*fmaxf(0,p.x-.05f),p.z-.050f+.55f*fmaxf(0,p.x-.03f));d=smin(d,kasten(q,V(.182f,.120f,.082f),.034f),.030f);}
  {v3 q=V(p.x,p.y-1.560f,p.z-.012f);d=smin(d,kasten(q,V(.118f,.130f,.088f),.050f),.035f);}
  {v3 q=sub(p,V(.262f,2.012f,-.040f));q=V(q.x*.84f+q.y*.54f,q.y*.84f-q.x*.54f,q.z);d=smin(d,kasten(q,V(.070f,.092f,.108f),.042f),.018f);q=sub(p,V(.300f,2.075f,-.040f));q=V(q.x*.80f+q.y*.60f,q.y*.80f-q.x*.60f,q.z);d=smin(d,kasten(q,V(.018f,.066f,.082f),.012f),.012f);}
  {v3 a=ELL,b=HAN,m=add(mul(a,.46f),mul(b,.54f)),n=sub(b,a);n=mul(n,1/len(n));v3 q=sub(p,m);float l=dot(q,n);v3 r=sub(q,mul(n,l));float R=len(r);float k=fmaxf(R-.071f+.012f*l/.12f,fabsf(l)-.112f);d=smin(d,k+.0f,.014f);}
  {v3 q=sub(p,V(.176f,.360f,-.078f));float R=sqrtf(q.x*q.x+q.z*q.z);d=smin(d,fmaxf(R-.076f-.030f*q.y,fabsf(q.y)-.190f),.018f);}
  {v3 q=sub(p,V(.180f,.090f,-.040f));d=smin(d,kasten(q,V(.062f,.075f,.120f),.034f),.022f);}
  {v3 q=sub(p,V(.166f,.705f,.028f));d=smin(d,kasten(q,V(.050f,.062f,.040f),.022f),.018f);}
  {v3 q=sub(p,V(.150f,1.120f,.000f));q=V(q.x+.075f*q.y,q.y,q.z);d=smin(d,kasten(q,V(.098f,.150f,.108f),.060f),.030f);}
  {float r=kegel(p,V(.098f,1.960f,-.170f),V(.118f,1.760f,-.196f),.056f,.066f);r=smax(r,1.752f-p.y,.006f);d=smin(d,r,.016f);v3 q=sub(p,V(0,1.880f,-.130f));d=smin(d,kasten(q,V(.086f,.130f,.050f),.024f),.020f);
   /* Leitflossen */q=sub(p,V(.196f,1.900f,-.200f));q=V(q.x*.88f+q.z*.47f,q.y-.55f*q.x,q.z*.88f-q.x*.47f);d=smin(d,kasten(q,V(.092f,.050f,.010f),.008f),.010f);}
  return d;}
static float dreieck(float x){x=x-floorf(x);return fabsf(x-.5f)*2;}
/* Strecke in der Ebene */
static float strich(float x,float y,float ax,float ay,float bx,float by){float px=x-ax,py=y-ay,dx=bx-ax,dy=by-ay,h=cl((px*dx+py*dy)/(dx*dx+dy*dy),0,1);px-=dx*h;py-=dy*h;return sqrtf(px*px+py*py);}
static flaeche gewand(v3 p){p.x=fabsf(p.x);flaeche f={PLATTE,0,0};float L=1e9f;
  float dArm=kegel(p,SCH,ELL,.06f,.05f),dUn=kegel(p,ELL,HAN,.05f,.03f),dBein=kegel(p,HUE,KNI,.10f,.066f),dWade=kegel(p,KNI,KNO,.056f,.04f),dHand=kegel(p,HAN,V(.85f,1.45f,.26f),.05f,.06f);
  float mn=fminf(fminf(dArm,dUn),fminf(fminf(dBein,dWade),dHand)),t,w,r;v3 aus=V(.6f,.75f,0);
  if(p.y>2.195f){/* Helm */
    /* Lichtband aus fuenf Feldern, das um den Helm laeuft */
    float v=fmaxf(fabsf(p.y-2.345f-.16f*p.x)-.0125f,p.x-.104f);v=fmaxf(v,.0045f-fabsf(p.x-.024f));v=fmaxf(v,.0045f-fabsf(p.x-.066f));
    if(p.z>.018f&&v<0){f.m=VISIER;f.l=.55f+.45f*ss(-.002f,-.009f,v);f.h=-.004f;return f;}
    if(p.z>.018f&&v<.0055f){f.m=DUNKEL;f.h=-.002f;return f;}
    if(p.x>.112f&&fabsf(p.y-2.330f)<.034f&&fabsf(p.z+.02f)<.036f){f.m=METALL;if(dreieck((p.y-2.29f)*62)<.42f){f.m=DUNKEL;f.h=-.003f;}return f;}
    if(p.x<.022f&&p.y>2.420f&&p.z>-.115f){f.m=KAPUZE;return f;}
    float n=fabsf(p.x-.070f-.25f*(2.42f-p.y));if(p.z<.05f&&p.z>-.06f&&p.y<2.44f&&fabsf(p.z-.005f-.3f*(p.y-2.33f))<.0028f)f.m=DUNKEL;else if(p.z>.05f&&p.y>2.372f&&n<.0026f)f.m=DUNKEL;else if(p.z>.04f&&p.y<2.300f&&fabsf(p.x-.050f+.35f*(2.30f-p.y))<.0026f)f.m=DUNKEL;
    if(p.z>.04f&&p.y<2.300f&&p.x<.050f-.35f*(2.30f-p.y)){f.m=METALL;if(p.x>.010f&&p.y<2.286f&&p.y>2.235f&&dreieck((p.y-.6f*p.x)*52)<.36f){f.m=DUNKEL;f.h=-.003f;}}if(p.y<2.215f)f.m=DUNKEL;return f;}
  if(p.y>2.065f&&p.x<.165f&&dArm>.03f){f.m=METALL;if(p.y<2.092f)f.m=DUNKEL;if(p.y>2.122f&&p.y<2.130f){f.m=LINIE;f.l=1;}return f;}
  if(p.y<.225f){/* Stiefel */if(p.y<.030f){f.m=SOHLE;float q=len(V(p.x-.180f,0,p.z+.06f));if(q<.030f){f.m=LINIE;f.l=1;}return f;}if(p.y<.052f)f.m=DUNKEL;else if(p.z>.085f)f.m=KAPUZE;if(fabsf(p.z-.085f)<.003f||fabsf(p.z+.045f)<.0028f)f.m=DUNKEL;if(p.y>.175f){f.m=DUNKEL;}
    if(p.x>.225f&&fabsf(p.z+.045f)<.028f&&fabsf(p.y-.105f)<.010f){f.m=LINIE;f.l=1;}return f;}
  if(dHand<mn+.002f||(dUn<=mn&&dot(sub(p,HAN),sub(HAN,ELL))>.012f)){f.m=METALL;/* Handflaeche mit Ausstoss, Finger mit Gliedern */v3 n=V(.72f,.62f,-.30f),q=sub(p,V(.800f,1.516f,.212f));float h=dot(q,n);float e=len(sub(q,mul(n,h)));if(h<-.006f&&e<.026f){f.m=e<.019f?LINIE:DUNKEL;f.l=e<.019f?1:0;return f;}if(h>.008f&&e<.040f){f.m=PLATTE;f.h=.006f;if(e>.036f)f.m=DUNKEL;return f;}
    float b=9;for(int i=0;i<5;i++)for(int k=0;k<3;k++)b=fminf(b,len(sub(p,F[i][k])));if(b<.0195f&&b>.0165f)f.m=DUNKEL;if(b<.0165f){f.m=KAPUZE;}return f;}
  if(dUn<=mn){lage(p,ELL,HAN,aus,&t,&w,&r);if(t<.14f||t>.93f){f.m=DUNKEL;return f;}
    float k=fabsf(fabsf(w)-1.15f);if(fabsf(w)<1.15f){f.m=KAPUZE;f.h=.005f;}if(k<.05f)f.m=DUNKEL;if(fabsf(t-.27f)<.010f||fabsf(t-.82f)<.010f)f.m=DUNKEL;L=fminf(fabsf(fabsf(w)-.38f)*.07f+(t<.36f||t>.74f?9:0),fabsf(t-.36f)*.31f+(fabsf(w)>.38f?9:0));if(L<.0046f){f.m=LINIE;f.l=1;}
    if(fabsf(w)>2.2f&&t>.36f&&t<.74f&&dreieck(t*22)<.35f)f.m=DUNKEL;return f;}
  float dR=fminf(ell(p,V(0,1.86f,-.02f),V(.19f,.21f,.13f)),ell(p,V(0,1.5f,-.005f),V(.155f,.26f,.11f)));
  if(dArm<=mn&&dArm<dR+.012f){lage(p,SCH,ELL,aus,&t,&w,&r);if(t<.40f&&r>.066f){f.m=KAPUZE;/* Schulterschale mit Kante */if(fabsf(t-.055f)<.010f)f.m=DUNKEL;if(t>.30f)f.m=METALL;if(fabsf(t-.30f)<.008f)f.m=DUNKEL;L=fabsf(w)*.09f;if(t<.10f||t>.25f)L=9;if(L<.0050f){f.m=LINIE;f.l=1;}return f;}
    f.m=STOFF;if(t>.46f&&t<.84f&&fabsf(w)<1.5f){f.m=PLATTE;f.h=.007f;if(fabsf(fabsf(w)-1.5f)<.08f||fabsf(t-.65f)<.010f)f.m=DUNKEL;}else if(dreieck(t*16)<.30f)f.m=DUNKEL;return f;}
  if(dWade<=mn+.004f&&p.y<.66f){lage(p,KNI,KNO,V(1,0,0),&t,&w,&r);if(p.y>.560f){f.m=STOFF;if(dreieck(p.y*48)<.30f)f.m=DUNKEL;if(w>.5f&&w<2.6f)f.m=KAPUZE;return f;}
    if(w>.55f&&w<2.6f){f.m=KAPUZE;f.h=.006f;}if(fabsf(w-.55f)<.05f||fabsf(w-2.6f)<.05f)f.m=DUNKEL;if(fabsf(p.y-.500f)<.004f||fabsf(p.y-.265f)<.004f)f.m=DUNKEL;
    L=fabsf(w-1.57f)*.075f;if(p.y>.47f||p.y<.30f)L=9;if(L<.0046f){f.m=LINIE;f.l=1;}/* Lueftung hinten */if(w<-1.1f&&w>-2.1f&&p.y>.30f&&p.y<.46f){f.m=dreieck(p.y*46)<.42f?DUNKEL:METALL;}return f;}
  if(dBein<=mn+.004f&&p.y<1.255f-.55f*(.14f-p.x)){lage(p,HUE,KNI,V(1,0,0),&t,&w,&r);if(p.y<.780f){f.m=(w>.4f&&w<2.7f)?KAPUZE:STOFF;if(p.y>.765f||fabsf(p.y-.705f)<.005f)f.m=DUNKEL;return f;}
    if(p.y<.930f){f.m=STOFF;if(dreieck(p.y*40)<.30f)f.m=DUNKEL;return f;}if(fabsf(w)>2.55f){f.m=STOFF;return f;}
    if(fabsf(p.y-.955f)<.0045f||fabsf(w-.30f)<.028f||fabsf(w-2.2f)<.028f)f.m=DUNKEL;else if(w>.30f&&w<2.2f)f.m=PLATTE;else f.m=KAPUZE;
    L=strich(w*.10f,p.y,-.030f,1.180f,-.030f,1.020f);if(L<.0046f){f.m=LINIE;f.l=1;}return f;}
  float vorn=p.z+.02f;
  if(p.y>1.392f&&p.y<1.450f){f.m=METALL;f.h=.008f;if(p.y<1.400f||p.y>1.442f||dreieck(p.x*11)<.12f)f.m=DUNKEL;if(vorn>0&&p.x<.030f){f.m=KAPUZE;f.h=.014f;}return f;}
  if(vorn>0){if(p.y>1.752f+.10f*p.x&&p.x<.215f){/* Brust: Mittelkeil in Orange als liegendes Zeichen */
      f.m=p.y>1.955f-.35f*p.x?KAPUZE:PLATTE;if(fabsf(p.y-1.955f+.35f*p.x)<.0040f)f.m=DUNKEL;if(fabsf(p.x-.110f-.30f*(1.95f-p.y))<.0030f&&p.y<1.95f)f.m=DUNKEL;
      /* Zeichen: zwei schraege Balken und ein Punkt darunter */
      float l=strich(p.x,p.y,.014f,1.850f,.066f,1.906f);l=fminf(l,strich(p.x,p.y,.014f,1.818f,.082f,1.892f)+.0015f);if(l<.0070f){f.m=LINIE;f.l=1;return f;}if(l<.0105f){f.m=DUNKEL;return f;}
      float q=len(V(p.x,p.y-1.792f,0));if(q<.011f){f.m=LINIE;f.l=1;}else if(q<.016f)f.m=DUNKEL;return f;}
    if(p.y>1.735f&&p.x<.2f){f.m=DUNKEL;return f;}
    if(p.y>1.450f&&p.x<.088f){f.m=p.x<.040f?METALL:PLATTE;f.h=p.x<.040f?.004f:0;if(dreieck((p.y-1.45f)*10.f)<.075f||fabsf(p.x-.040f)<.0026f)f.m=DUNKEL;return f;}
    if(p.y>1.450f){f.m=KAPUZE;if(fabsf(p.x-.088f)<.003f||fabsf(p.y-1.62f+.4f*(p.x-.09f))<.0035f)f.m=DUNKEL;return f;}
    f.m=PLATTE;if(p.y<1.33f&&p.x<.05f)f.m=METALL;if(fabsf(p.x-.05f-.4f*(1.392f-p.y))<.003f)f.m=DUNKEL;return f;}
  /* Ruecken und Triebwerke */
  {float q=len(V(p.x-.119f,0,p.z+.197f));if(p.y<1.762f&&p.y>1.735f&&q<.066f&&p.z<-.13f){if(q<.046f){f.m=LINIE;f.l=1;f.h=-.006f;}else f.m=DUNKEL;return f;}
   if(p.z<-.150f&&p.y>1.75f&&p.x<.190f){f.m=KAPUZE;if(fabsf(p.y-1.800f)<.004f||fabsf(p.y-1.945f)<.004f)f.m=DUNKEL;if(p.y<1.796f)f.m=METALL;if(p.x<.030f){f.m=METALL;if(dreieck(p.y*24)<.25f)f.m=DUNKEL;}return f;}
   if(p.z<-.150f&&p.x>.190f){f.m=METALL;if(p.x>.270f){f.m=LINIE;f.l=1;}return f;}}
  f.m=p.y>1.70f?PLATTE:STOFF;if(p.x<.045f&&p.y<1.72f){f.m=METALL;if(dreieck(p.y*15)<.12f)f.m=DUNKEL;}else if(p.y<1.70f&&dreieck((p.y+p.x*.4f)*15)<.09f)f.m=DUNKEL;if(p.y<1.392f)f.m=PLATTE;return f;}
static float feld0(v3 p){v3 q=p;q.x=fabsf(q.x);float d=leib(p);d=smin(d,kopfD(q),.03f);return fminf(d,kapuzeD(q));}
static float feld(v3 p){float d=feld0(p);if(d<.03f&&d>-.03f)d-=gewand(p).h;return d;}
void felder(const float*p,int n,float*out,int auflagen){for(int i=0;i<n;i++){v3 q=V(p[3*i],p[3*i+1],p[3*i+2]);out[i]=auflagen?feld(q):feld0(q);}}
void gitter(float x0,float y0,float z0,float s,int nx,int ny,int nz,float*out){
#pragma omp parallel for schedule(dynamic,4)
  for(int i=0;i<nx;i++)for(int j=0;j<ny;j++)for(int k=0;k<nz;k++)out[(i*ny+j)*nz+k]=feld0(V(x0+i*s,y0+j*s,z0+k*s));}
/* Feines Relief: Gewebe aus kleinen Sechsecken, nur fuer die Normalen */
static float relief(v3 p,int m){if(m==STOFF){float g=m==STOFF?118.f:150.f;float a=sinf(p.x*g*.9f+p.z*g*.55f)*sinf(p.y*g);return a*(m==STOFF?.00075f:.00045f);}if(m==DUNKEL)return -.0030f;if(m==LINIE)return -.0016f;return 0;}
static float fein(v3 p){flaeche f=gewand(p);return feld0(p)-f.h-relief(p,f.m);}
static float rausch(v3 p){float n=sinf(p.x*127.1f+p.y*311.7f+p.z*74.7f)*43758.5453f;return n-floorf(n);}
/* Farbe, Leuchten, Rauheit/Metall, Normale je Punkt */
void malen(const float*P,const float*Nn,int n,float*farbe,float*licht,float*rm,float*norm){

#pragma omp parallel for schedule(dynamic,512)
  for(int i=0;i<n;i++){v3 p=V(P[3*i],P[3*i+1],P[3*i+2]),nn=V(Nn[3*i],Nn[3*i+1],Nn[3*i+2]);
    for(int k=0;k<3;k++){float d=feld0(p);p=sub(p,mul(nn,cl(d,-.01f,.01f)));}
    /* vier Proben gegen Treppchen an den Kanten */
    float e=.0011f,c[5]={0},l=0;v3 h=fabsf(nn.y)<.9f?V(0,1,0):V(1,0,0),u=V(h.y*nn.z-h.z*nn.y,h.z*nn.x-h.x*nn.z,h.x*nn.y-h.y*nn.x);u=mul(u,1/len(u));v3 w=V(nn.y*u.z-nn.z*u.y,nn.z*u.x-nn.x*u.z,nn.x*u.y-nn.y*u.x);
    for(int k=0;k<4;k++){v3 q=add(p,add(mul(u,(k&1?.5f:-.5f)*e),mul(w,(k&2?.5f:-.5f)*e)));flaeche f=gewand(q);for(int j=0;j<5;j++)c[j]+=C[f.m][j]*.25f;l+=f.l*.25f;}
    float g=.0016f;v3 gr=V(fein(V(p.x+g,p.y,p.z))-fein(V(p.x-g,p.y,p.z)),fein(V(p.x,p.y+g,p.z))-fein(V(p.x,p.y-g,p.z)),fein(V(p.x,p.y,p.z+g))-fein(V(p.x,p.y,p.z-g)));float gl=len(gr);gr=gl>1e-6f?mul(gr,1/gl):nn;
    /* Vertiefungen dunkler: Abstand ein Stueck vor der Flaeche */
    float ao=0;for(int k=1;k<=4;k++){float s=.012f*k;ao+=fmaxf(0,s-feld0(add(p,mul(nn,s))))/s*.25f;}float hell=1-.62f*cl(ao*1.3f,0,1);hell*=.97f+.06f*rausch(V(floorf(p.x*900),floorf(p.y*900),floorf(p.z*900)));
    for(int j=0;j<3;j++){farbe[3*i+j]=c[j]*hell;}licht[i]=l;rm[2*i]=c[3];rm[2*i+1]=c[4];norm[3*i]=gr.x;norm[3*i+1]=gr.y;norm[3*i+2]=gr.z;}}
/* Dreiecke in die Texturkarte zeichnen: je Bildpunkt Ort und Normale */
void karte(const float*uv,const float*pos,const float*nor,int nd,int B,float*P,float*N,int*T){
  for(int t=0;t<nd;t++){const float*a=uv+6*t;float ax=a[0]*B,ay=a[1]*B,bx=a[2]*B,by=a[3]*B,cx=a[4]*B,cy=a[5]*B,D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(fabsf(D)<1e-9f)continue;
    int x0=(int)floorf(fminf(ax,fminf(bx,cx)))-2,x1=(int)ceilf(fmaxf(ax,fmaxf(bx,cx)))+2,y0=(int)floorf(fminf(ay,fminf(by,cy)))-2,y1=(int)ceilf(fmaxf(ay,fmaxf(by,cy)))+2;
    float rand=1.6f/sqrtf(fabsf(D));
    for(int y=y0<0?0:y0;y<=y1&&y<B;y++)for(int x=x0<0?0:x0;x<=x1&&x<B;x++){float px=x+.5f,py=y+.5f,v=((px-ax)*(cy-ay)-(cx-ax)*(py-ay))/D,w=((bx-ax)*(py-ay)-(px-ax)*(by-ay))/D,u=1-v-w,in=fminf(u,fminf(v,w));if(in<-rand)continue;int k=y*B+x;if(in<-1e-4f&&T[k]>=0)continue;if(in<-1e-4f&&T[k]<=-2)continue;
      const float*p=pos+9*t,*n=nor+9*t;for(int j=0;j<3;j++){P[3*k+j]=u*p[j]+v*p[3+j]+w*p[6+j];N[3*k+j]=u*n[j]+v*n[3+j]+w*n[6+j];}T[k]=in>=-1e-4f?t:-2-t;}}}
void ist_visier(const float*p,int n,int*r){for(int i=0;i<n;i++)r[i]=gewand(V(p[3*i],p[3*i+1],p[3*i+2])).m==VISIER;}

/* Bauteile, die sich nicht verbiegen: 1 = oberer Ruecken */
void fest(const float*p,int n,int*r){for(int i=0;i<n;i++){v3 q=V(fabsf(p[3*i]),p[3*i+1],p[3*i+2]);r[i]=0;if(q.z<-.135f&&q.y>1.735f&&q.y<2.06f&&q.x<.30f)r[i]=1;if(q.y>2.075f&&q.y<2.175f&&q.x<.14f&&sqrtf(q.x*q.x+(q.z+.03f)*(q.z+.03f))>.088f)r[i]=1;}}
