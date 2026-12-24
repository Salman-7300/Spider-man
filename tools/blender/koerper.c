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
typedef struct{int m;float h,l;}flaeche;   /* Material, Hoehe der Auflage, Leuchten */
static float kopfD(v3 p){float d=ell(p,V(0,2.365f,.020f),V(.100f,.135f,.122f));d=smin(d,ell(p,V(0,2.285f,.052f),V(.074f,.088f,.082f)),.05f);d=smin(d,ell(p,V(0,2.245f,.098f),V(.036f,.030f,.030f)),.04f);
  /* Wangen etwas flacher, Kinn kantig */
  v3 q=V(p.x*.93f+(p.z-.02f)*.36f,p.y,0);d=smax(d,q.x-.096f,.03f);return d;}
static float kapRand(v3 p){return p.z-(.086f+.075f*ss(2.375f,2.44f,p.y)-.050f*ss(.075f,.135f,p.x)-.075f*ss(2.33f,2.20f,p.y));}
static float kapuzeD(v3 p){float a=ell(p,V(0,2.356f,-.016f),V(.131f,.150f,.150f));a=smin(a,ell(p,V(0,2.392f,.036f),V(.112f,.124f,.120f)),.05f);a=smin(a,kegel(p,V(0,2.440f,-.070f),V(0,2.400f,-.150f),.050f,.030f),.10f);
  a=smin(a,ell(p,V(0,2.235f,-.060f),V(.100f,.090f,.080f)),.06f);
  float schale=fmaxf(a,-(a+.016f));schale=smax(schale,kapRand(p),.010f);
  /* Stoff, der um Hals und Schultern faellt: hinten hoch, vorn als V */
  float k=kegel(p,V(0,2.150f,-.082f),V(.088f,2.118f,-.030f),.050f,.034f);k=smin(k,kegel(p,V(.088f,2.118f,-.030f),V(.060f,2.066f,.050f),.034f,.024f),.03f);k=smin(k,kegel(p,V(.060f,2.066f,.050f),V(.006f,2.006f,.088f),.024f,.012f),.03f);
  k+=.0016f*sinf(p.y*60.f+p.x*70.f+p.z*40.f);
  return smin(smax(schale,2.190f-p.y,.02f),k,.045f);}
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
  return d;}
static float dreieck(float x){x=x-floorf(x);return fabsf(x-.5f)*2;}
/* Strecke in der Ebene */
static float strich(float x,float y,float ax,float ay,float bx,float by){float px=x-ax,py=y-ay,dx=bx-ax,dy=by-ay,h=cl((px*dx+py*dy)/(dx*dx+dy*dy),0,1);px-=dx*h;py-=dy*h;return sqrtf(px*px+py*py);}
static flaeche gewand(v3 p){float s=p.x<0?-1:1;p.x=fabsf(p.x);flaeche f={STOFF,0,0};float L=1e9f;   /* Abstand zur naechsten Leuchtlinie */
  float dArm=kegel(p,SCH,ELL,.06f,.05f),dUn=kegel(p,ELL,HAN,.05f,.03f),dBein=kegel(p,HUE,KNI,.10f,.066f),dWade=kegel(p,KNI,KNO,.056f,.04f),dHand=kegel(p,HAN,V(.85f,1.45f,.26f),.05f,.06f);
  float dRumpf=fminf(ell(p,V(0,1.86f,-.02f),V(.19f,.21f,.13f)),ell(p,V(0,1.5f,-.005f),V(.155f,.26f,.11f)));
  int kopf=p.y>2.16f,schuh=p.y<.235f;float mn=fminf(fminf(dArm,dUn),fminf(fminf(dBein,dWade),dHand));
  float kd=p.y>1.97f?kapuzeD(p):1,kk=p.y>2.0f?kopfD(p):1,ld=kopf||kd<.02f?leib(p):0;
  if(kd<kk&&kd<ld+.0005f){f.m=KAPUZE;if(p.y>2.215f){float rand=kapRand(p);if(rand>-.018f)f.m=PLATTE;L=fabsf(rand+.022f);if(p.y<2.235f)L=1;if(p.x<.0035f&&p.z<-.02f)f.m=DUNKEL;if(L<.0040f){f.m=LINIE;f.l=1;}}return f;}
  if(kopf&&(ld<kk||p.y<2.222f)){f.m=DUNKEL;return f;}
  if(kopf){
    /* Maske mit durchgehendem Visier, aussen hochgezogen */
    float mitte=2.352f+.10f*p.x+.9f*p.x*p.x,ob=mitte+.036f-.10f*p.x,un=mitte-.030f+.16f*p.x;
    if(p.z>.028f&&p.y<ob&&p.y>un&&p.x<.098f){f.m=VISIER;float e=fminf(ob-p.y,p.y-un);f.l=.38f+.62f*ss(.013f,.003f,e);f.h=-.003f;return f;}
    if(p.z>.028f&&p.y<ob+.008f&&p.y>un-.008f&&p.x<.106f){f.m=DUNKEL;return f;}
    f.m=PLATTE;/* Mundschutz mit drei Schlitzen */if(p.y<2.292f){f.m=METALL;float y=(2.282f-p.y)/.017f;if(y>0&&y<3&&p.x<.032f&&p.z>.07f&&dreieck(y)<.38f){f.m=DUNKEL;f.h=-.003f;}}if(fabsf(p.y-2.292f)<.0028f)f.m=DUNKEL;return f;}
  if(p.y>2.075f&&p.x<.075f&&p.z>-.062f){f.m=DUNKEL;return f;}
  if(schuh){f.m=PLATTE;if(p.y<.034f){f.m=SOHLE;if(p.y>.026f){f.m=LINIE;f.l=.9f;}else if(dreieck(p.z*22)<.22f)f.m=DUNKEL;return f;}
    if(p.y>.205f){f.m=DUNKEL;return f;}if(p.z>.112f){f.m=METALL;f.h=.003f;}if(fabsf(p.z-.112f)<.003f)f.m=DUNKEL;
    float l=strich(p.z,p.y,-.15f,.075f,-.03f,.075f);l=fminf(l,strich(p.z,p.y,-.03f,.075f,.055f,.112f));if(p.x>.185f&&l<.0042f){f.m=LINIE;f.l=1;}
    if(p.x<.215f&&p.x>.150f&&p.z>-.02f&&p.z<.09f&&p.y>.07f&&dreieck((p.z+.4f)*30)<.30f)f.m=DUNKEL;return f;}
  float t,w,r;v3 aus=V(.6f,.75f,0);
  if(dHand<mn+.002f||(dUn<=mn&&dot(sub(p,HAN),sub(HAN,ELL))>0)){f.m=DUNKEL;/* Handruecken mit Platte, Fingerkuppen hell */v3 n=V(.72f,.62f,-.30f);v3 q=sub(p,V(.802f,1.520f,.222f));float hoch=dot(q,n);if(hoch>.010f&&len(sub(q,mul(n,hoch)))<.040f){f.m=PLATTE;f.h=.004f;if(len(sub(q,mul(n,hoch)))<.010f){f.m=LINIE;f.l=1;}}for(int i=1;i<5;i++)if(len(sub(p,F[i][0]))<.024f&&hoch>.004f){f.m=METALL;f.h=.003f;}return f;}
  if(dUn<=mn&&dUn<dRumpf){lage(p,ELL,HAN,aus,&t,&w,&r);/* Armschiene */if(t>.20f&&t<.90f){f.m=PLATTE;f.h=.007f;if(fabsf(w)<2.2f&&t>.28f&&t<.84f){f.m=METALL;f.h=.012f;}float k=fabsf(fabsf(w)-2.2f);if(k<.10f&&t>.26f&&t<.86f)f.m=DUNKEL;L=fminf(fabsf(w)*.045f,fabsf(t-.76f)*.34f+(fabsf(w)>1.2f?9:0));if(t<.34f||t>.80f)L=9;}
    else if(t>=.90f){f.m=DUNKEL;f.h=.003f;}else if(t<.10f&&fabsf(w)<1.f){f.m=PLATTE;f.h=.005f;}
    if(fabsf(t-.20f)<.012f||fabsf(t-.90f)<.012f)f.m=DUNKEL;if(L<.0044f){f.m=LINIE;f.l=1;}return f;}
  if(dArm<=mn&&dArm<dRumpf+.004f){lage(p,SCH,ELL,aus,&t,&w,&r);/* Schulterkappe und Streifen */if(t<.34f&&fabsf(w)<1.45f+.4f*ss(.2f,0,t)){f.m=PLATTE;f.h=.009f;float k=fmaxf(t-.30f,(fabsf(w)-1.38f)*.08f);if(k>0)f.m=DUNKEL;L=fabsf(t-.245f)*.39f;if(fabsf(w)>.95f)L=9;}
    else {if(w>.7f&&w<2.5f&&t>.34f&&t<.86f){f.m=KAPUZE;}L=fabsf(w+.05f)*.055f;if(t<.42f||t>.88f)L=9;if(fabsf(t-.66f)<.03f)L=9;}
    if(L<.0040f){f.m=LINIE;f.l=1;}return f;}
  if(dWade<=mn+.004f&&p.y<.66f){lage(p,KNI,KNO,V(1,0,0),&t,&w,&r);/* Schienbeinschutz */if(w>.35f&&w<2.75f&&t>.10f&&t<.86f){f.m=METALL;f.h=.010f;float k=fminf(fminf(w-.35f,2.75f-w)*.05f,fminf(t-.10f,.86f-t)*.56f);if(k<.004f){f.m=DUNKEL;f.h=.003f;}L=fabsf(w-1.55f)*.05f;if(t<.18f||t>.62f)L=9;}else{f.m=t>.62f?PLATTE:STOFF;if(fabsf(t-.62f)<.006f)f.m=DUNKEL;L=fabsf(w+.35f)*.05f;if(t<.14f||t>.60f)L=9;}
    if(L<.0040f){f.m=LINIE;f.l=1;}return f;}
  if(dBein<=mn+.004f&&p.y<1.235f-.55f*(.14f-p.x)){lage(p,HUE,KNI,V(1,0,0),&t,&w,&r);if(t>.84f){/* Knie */if(w>.45f&&w<2.65f){f.m=PLATTE;f.h=.010f;float k=fminf(w-.45f,2.65f-w)*.06f;if(k<.005f){f.m=DUNKEL;f.h=.003f;}if(fabsf(t-.985f)<.012f)f.m=DUNKEL;}return f;}
    if(fabsf(w)<.62f&&t>.12f&&t<.76f){f.m=PLATTE;f.h=.006f;if(fabsf(w)>.56f||t<.135f||t>.745f)f.m=DUNKEL;L=fabsf(w)*.085f;if(t<.20f||t>.68f)L=9;}
    else if(w>.62f&&w<2.6f&&t>.10f&&t<.74f){float z=dreieck(t*9+.5f);if(z<.055f)f.m=DUNKEL;}
    else if(fabsf(w)>2.6f)f.m=KAPUZE;
    if(L<.0042f){f.m=LINIE;f.l=1;}return f;}
  /* Rumpf */
  float vorn=p.z+.02f;
  if(p.y>1.395f&&p.y<1.452f){f.m=METALL;f.h=.010f;if(p.y<1.402f||p.y>1.445f)f.m=DUNKEL;if(vorn>0&&p.x<.036f){f.m=PLATTE;f.h=.017f;if(p.x<.020f&&fabsf(p.y-1.4235f)<.0045f){f.m=LINIE;f.l=1;}}else if(dreieck(p.x*13)<.18f)f.m=DUNKEL;return f;}
  if(vorn>0){/* Brustplatte: Keil, der zum Guertel laeuft */float k=.198f-.30f*(1.93f-p.y);if(p.y>1.735f&&p.x<.205f){f.m=PLATTE;f.h=.007f;float u=1.735f+.10f*p.x;if(p.y<u+.006f){f.m=DUNKEL;f.h=0;}if(p.x<.0045f)f.m=DUNKEL;}
    else if(p.x<fmaxf(.030f,k*.55f)){f.m=KAPUZE;if(dreieck((p.y-1.45f)*10.5f)<.075f)f.m=DUNKEL;}else if(p.x>.105f){float z=dreieck((p.y+p.x*.5f)*16);if(z<.07f)f.m=DUNKEL;}
    /* Zeichen: offenes Sechseck mit Pfeil, eigene Form */
    float x=p.x,y=p.y-1.872f,hx=fmaxf(x*.866f+fabsf(y)*.5f,fabsf(y));L=fabsf(hx-.036f);if(x<.012f&&y<0)L=9;float pf=strich(x,y,0,-.046f,.017f,.004f);pf=fminf(pf,strich(x,y,.0f,-.012f,.010f,.016f));L=fminf(L,pf);
    /* Linien vom Zeichen ueber die Brust zur Schulter und an der Flanke hinab */
    float l=strich(p.x,p.y,.046f,1.886f,.090f,1.930f);l=fminf(l,strich(p.x,p.y,.090f,1.930f,.158f,1.930f));l=fminf(l,strich(p.x,p.y,.150f,1.700f,.118f,1.600f));l=fminf(l,strich(p.x,p.y,.118f,1.600f,.118f,1.480f));L=fminf(L,l);
    if(L<.0040f){f.m=LINIE;f.l=1;}return f;}
  /* Ruecken: Wirbelplatten, Schulterblaetter, zwei Linien */
  if(p.x<.040f&&p.y>1.48f&&p.y<2.03f){f.m=METALL;f.h=.012f;float z=(p.y-1.48f)*14.5f;if(dreieck(z)<.10f){f.m=DUNKEL;f.h=.002f;}if(p.x>.034f)f.m=DUNKEL;if(p.x<.0055f&&dreieck(z)>.45f){f.m=LINIE;f.l=1;}return f;}
  if(p.y>1.745f+.25f*fabsf(p.x-.10f)&&p.x<.200f){f.m=PLATTE;f.h=.007f;}
  L=strich(p.x,p.y,.062f,1.965f,.150f,1.880f);L=fminf(L,strich(p.x,p.y,.150f,1.880f,.128f,1.690f));if(L<.0040f){f.m=LINIE;f.l=1;}
  if(p.y<1.38f&&fabsf(p.x-.012f)<.0f)f.m=DUNKEL;return f;}
static float feld0(v3 p){v3 q=p;q.x=fabsf(q.x);float d=leib(p);d=smin(d,kopfD(q),.03f);return fminf(d,kapuzeD(q));}
static float feld(v3 p){float d=feld0(p);if(d<.03f&&d>-.03f)d-=gewand(p).h;return d;}
void felder(const float*p,int n,float*out,int auflagen){for(int i=0;i<n;i++){v3 q=V(p[3*i],p[3*i+1],p[3*i+2]);out[i]=auflagen?feld(q):feld0(q);}}
void gitter(float x0,float y0,float z0,float s,int nx,int ny,int nz,float*out){
#pragma omp parallel for schedule(dynamic,4)
  for(int i=0;i<nx;i++)for(int j=0;j<ny;j++)for(int k=0;k<nz;k++)out[(i*ny+j)*nz+k]=feld0(V(x0+i*s,y0+j*s,z0+k*s));}
/* Feines Relief: Gewebe aus kleinen Sechsecken, nur fuer die Normalen */
static float relief(v3 p,int m){if(m==STOFF||m==KAPUZE){float g=m==STOFF?118.f:150.f;float a=sinf(p.x*g*.9f+p.z*g*.55f)*sinf(p.y*g);return a*(m==STOFF?.00075f:.00045f);}if(m==DUNKEL)return -.0030f;if(m==LINIE)return -.0016f;return 0;}
static float fein(v3 p){flaeche f=gewand(p);return feld0(p)-f.h-relief(p,f.m);}
static float rausch(v3 p){float n=sinf(p.x*127.1f+p.y*311.7f+p.z*74.7f)*43758.5453f;return n-floorf(n);}
/* Farbe, Leuchten, Rauheit/Metall, Normale je Punkt */
void malen(const float*P,const float*Nn,int n,float*farbe,float*licht,float*rm,float*norm){
  static const float C[8][5]={{.060f,.070f,.086f,.82f,.05f},{.165f,.182f,.208f,.48f,.35f},{.10f,.80f,.78f,.35f,0},{.020f,.023f,.030f,.70f,.10f},{.030f,.115f,.130f,.12f,.30f},{.105f,.112f,.126f,.90f,0},{.070f,.076f,.086f,.85f,0},{.255f,.275f,.305f,.34f,.75f}};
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
