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
static const float C[8][5]={{.050f,.048f,.082f,.86f,.05f},{.470f,.460f,.540f,.42f,.15f},{.62f,.50f,1.0f,.35f,0},{.018f,.016f,.028f,.72f,.10f},{.24f,.18f,.42f,.12f,.20f},{.120f,.078f,.235f,.80f,.05f},{.660f,.670f,.760f,.60f,.05f},{.420f,.215f,.105f,.36f,.75f}};
typedef struct{int m;float h,l;}flaeche;   /* Material, Hoehe der Auflage, Leuchten */
/* Glatte Maske, dahinter Haar, das wie eine Sturmboee nach hinten weht */
static float kopfD(v3 p){float d=ell(p,V(0,2.360f,.012f),V(.100f,.134f,.122f));d=smin(d,ell(p,V(0,2.285f,.050f),V(.072f,.086f,.080f)),.05f);
  v3 q=V(p.x*.90f+(p.z-.02f)*.44f,p.y,0);d=smax(d,q.x-.100f,.02f);
  /* Mittelgrat der Maske */d=smin(d,kegel(p,V(0,2.430f,.118f),V(0,2.235f,.122f),.010f,.012f),.030f);return d;}
static float kapuzeD(v3 p){/* Haarstraehnen: je ein gebogener Kegel */
  static const float H[7][9]={{0,2.455f,.060f,0,2.545f,-.110f,0,2.500f,-.300f},{.045f,2.450f,.050f,.066f,2.520f,-.120f,.050f,2.455f,-.300f},{.082f,2.410f,.030f,.118f,2.450f,-.125f,.098f,2.370f,-.285f},{.094f,2.350f,-.010f,.126f,2.355f,-.140f,.100f,2.270f,-.260f},{.030f,2.400f,-.080f,.036f,2.400f,-.220f,.030f,2.310f,-.330f},{.078f,2.290f,-.050f,.096f,2.255f,-.150f,.074f,2.165f,-.230f},{.018f,2.300f,-.090f,.020f,2.265f,-.190f,.018f,2.160f,-.260f}};
  float d=ell(p,V(0,2.380f,-.030f),V(.112f,.132f,.128f));if(p.z>.062f+.35f*(p.y-2.40f))d=fmaxf(d,p.z-(.062f+.35f*(p.y-2.40f)));
  for(int i=0;i<7;i++){const float*h=H[i];v3 a=V(h[0],h[1],h[2]),b=V(h[3],h[4],h[5]),c=V(h[6],h[7],h[8]);float r=i<4?.040f:.036f;float k=smin(kegel(p,a,b,r,r*.92f),kegel(p,b,c,r*.92f,.006f),.02f);d=smin(d,k,.018f);}return d;}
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
  /* Unterarm- und Wadenschienen */
  {v3 m=add(mul(ELL,.45f),mul(HAN,.55f)),n=sub(HAN,ELL);n=mul(n,1/len(n));v3 q=sub(p,m);float l=dot(q,n);v3 r=sub(q,mul(n,l));float R=len(r);float w=.0035f*cosf(l*150.f);d=smin(d,fmaxf(R-.059f+.10f*l-w,fabsf(l)-.088f),.010f);}
  {v3 q=sub(p,V(.176f,.350f,-.082f));float R=sqrtf(q.x*q.x+q.z*q.z);d=smin(d,fmaxf(R-.066f-.040f*q.y,fabsf(q.y)-.200f),.016f);}
  {v3 q=sub(p,V(.166f,.700f,.022f));d=smin(d,kasten(q,V(.046f,.060f,.036f),.024f),.02f);}
  /* Gurt schraeg ueber die Brust gibt es nur als Farbe; Kragen hochgestellt */
  {float r=sqrtf(p.x*p.x+(p.z+.035f)*(p.z+.035f)),y=p.y-2.130f+.16f*(p.z+.035f);float a=fabsf(r-.100f-.22f*y)-.008f,b=fabsf(y)-.052f;float k=fminf(fmaxf(a,b),0)+sqrtf(fmaxf(a,0)*fmaxf(a,0)+fmaxf(b,0)*fmaxf(b,0))-.005f;k=smax(k,p.z-.030f-.25f*fabsf(p.x),.01f);d=smin(d,k,.012f);}
  return d;}
/* Rockplatten: vorn und hinten geteilt, seitlich lang. Eigenes Feld, damit sie frei haengen. */
static float rock(v3 p){p.x=fabsf(p.x);float y=1.392f-p.y;if(y<-.06f||y>.70f)return 1;float w=atan2f(p.x-.02f,p.z+.01f);/* 0 vorn, pi hinten */
  float R=len(V(p.x*.90f,0,(p.z+.008f)*1.22f)),soll=.176f+.31f*y-.10f*y*y;float dick=.0085f;float d=fabsf(R-soll)-dick;float lang=.36f+.26f*ss(.5f,1.6f,w)-.06f*ss(2.2f,3.0f,w);
  float unten=y-lang+.10f*fabsf(sinf(w*2.f+.6f))*ss(.2f,.5f,y);d=smax(d,unten,.012f);d=smax(d,-.02f-y,.01f);
  /* Schlitze zwischen den Platten */float s1=fabsf(w-.62f)*soll-.010f-.05f*y,s2=fabsf(w-2.30f)*soll-.010f-.05f*y,s3=p.x-.006f-.04f*y;if(y>.05f){d=smax(d,-s1,.01f);d=smax(d,-s2,.01f);if(p.z>0||y>.16f)d=smax(d,-s3,.01f);}return d*.8f;}
/* Spule auf der linken Schulter (nur eine Seite) */
static float spule(v3 p){v3 a=V(.292f,2.030f,-.045f),n=V(.62f,.785f,0);v3 q=sub(p,a);float l=dot(q,n);v3 r=sub(q,mul(n,l));float R=len(r);float d=fmaxf(R-.088f+.030f*ss(.02f,.09f,l),fabsf(l-.018f)-.040f)-.006f;for(int i=0;i<3;i++){float y=l-.002f-.030f*i,x=R-(.086f-.012f*i);d=smin(d,sqrtf(x*x+y*y)-.0125f,.006f);}d=smin(d,len(sub(q,mul(n,.098f)))-.030f,.012f);return d;}
static float dreieck(float x){x=x-floorf(x);return fabsf(x-.5f)*2;}
/* Strecke in der Ebene */
static float strich(float x,float y,float ax,float ay,float bx,float by){float px=x-ax,py=y-ay,dx=bx-ax,dy=by-ay,h=cl((px*dx+py*dy)/(dx*dx+dy*dy),0,1);px-=dx*h;py-=dy*h;return sqrtf(px*px+py*py);}
static flaeche gewand(v3 p0){v3 p=p0;p.x=fabsf(p.x);flaeche f={STOFF,0,0};float L=1e9f;
  float dArm=kegel(p,SCH,ELL,.06f,.05f),dUn=kegel(p,ELL,HAN,.05f,.03f),dBein=kegel(p,HUE,KNI,.10f,.066f),dWade=kegel(p,KNI,KNO,.056f,.04f),dHand=kegel(p,HAN,V(.85f,1.45f,.26f),.05f,.06f);
  float mn=fminf(fminf(dArm,dUn),fminf(fminf(dBein,dWade),dHand)),t,w,r;v3 aus=V(.6f,.75f,0);
  if(p0.x>.15f&&p.y>1.90f){float sp=spule(p0);if(sp<leib(p0)+.0005f&&sp<.006f){v3 q=sub(p0,V(.292f,2.030f,-.045f)),n=V(.62f,.785f,0);float l=dot(q,n);f.m=METALL;if(l>.072f){f.m=LINIE;f.l=1;}else if(dreieck((l-.002f)/.030f+.5f)<.40f)f.m=DUNKEL;return f;}}
  if(p.y<1.48f&&p.y>.70f&&rock(p0)<leib(p0)-.0003f&&rock(p0)<.006f){float y=1.392f-p.y,a=atan2f(p.x-.02f,p.z+.01f),lang=.36f+.26f*ss(.5f,1.6f,a)-.06f*ss(2.2f,3.0f,a),u=y-lang+.10f*fabsf(sinf(a*2.f+.6f))*ss(.2f,.5f,y);if(u<.010f){f.m=KAPUZE;if(u>-.030f)f.m=METALL;if(u>-.036f&&u<-.030f)f.m=DUNKEL;L=fabsf(u+.060f);if(y<.10f)L=9;if(L<.0036f){f.m=LINIE;f.l=1;}return f;}}
  if(p.y>2.165f){float kd=kapuzeD(p),k=kopfD(p);if(p.y<2.235f&&kd>.0035f&&k>.0035f&&sqrtf(p.x*p.x+(p.z+.035f)*(p.z+.035f))>.090f){f.m=p.y+.16f*(p.z+.035f)>2.166f?METALL:KAPUZE;return f;}if(kd<k){f.m=SOHLE;float z=sinf(p.x*160.f+sinf(p.z*22.f)*2.5f+p.y*90.f);if(z>.72f)f.m=PLATTE;return f;}
    if(p.y<2.215f&&p.z<.06f){f.m=DUNKEL;return f;}
    /* Maske: helles Porzellan, Augen als schmale Blitze, ein Riss in Licht (nur links) */
    f.m=PLATTE;float a=strich(p.x,p.y,.022f,2.338f,.052f,2.350f);a=fminf(a,strich(p.x,p.y,.052f,2.350f,.046f,2.362f));a=fminf(a,strich(p.x,p.y,.046f,2.362f,.080f,2.378f));
    if(p.z>.03f&&a<.0072f){f.m=VISIER;f.l=.6f+.4f*ss(.006f,.001f,a);f.h=-.002f;return f;}if(p.z>.03f&&a<.0120f){f.m=DUNKEL;return f;}
    if(p0.x>0&&p.z>.02f){float b=strich(p.x,p.y,.060f,2.326f,.048f,2.300f);b=fminf(b,strich(p.x,p.y,.048f,2.300f,.062f,2.290f));b=fminf(b,strich(p.x,p.y,.062f,2.290f,.044f,2.246f));if(b<.0028f){f.m=LINIE;f.l=.9f;return f;}}
    /* Atemschlitze: zwei schraege Striche je Seite */float at=fminf(strich(p.x,p.y,.012f,2.268f,.026f,2.280f),strich(p.x,p.y,.014f,2.252f,.030f,2.266f));if(p.z>.05f&&at<.0024f)f.m=DUNKEL;if(p.y>2.425f)f.m=METALL;return f;}
  if(p.y>2.075f&&p.x<.16f&&dArm>.03f){float r0=sqrtf(p.x*p.x+(p.z+.035f)*(p.z+.035f));if(r0>.088f){f.m=KAPUZE;if(p.y+.16f*(p.z+.035f)>2.166f){f.m=METALL;}}else f.m=DUNKEL;return f;}
  if(p.y<.235f){/* Stiefel */f.m=KAPUZE;if(p.y<.032f)f.m=DUNKEL;else if(p.z>.105f){f.m=METALL;}if(fabsf(p.z-.105f)<.003f)f.m=DUNKEL;if(p.y>.205f)f.m=METALL;L=strich(p.z,p.y,-.13f,.070f,-.02f,.105f);L=fminf(L,strich(p.z,p.y,-.02f,.105f,.02f,.080f));L=fminf(L,strich(p.z,p.y,.02f,.080f,.07f,.110f));if(p.x>.185f&&L<.0038f){f.m=LINIE;f.l=1;}return f;}
  if(dHand<mn+.002f||(dUn<=mn&&dot(sub(p,HAN),sub(HAN,ELL))>.004f)){f.m=DUNKEL;for(int i=1;i<5;i++){float a=len(sub(p,F[i][0])),b=len(sub(p,F[i][2]));if(fabsf(a-.012f)<.004f||fabsf(b-.010f)<.003f){f.m=METALL;f.h=.002f;}}return f;}
  if(dUn<=mn){lage(p,ELL,HAN,aus,&t,&w,&r);if(t<.22f){f.m=DUNKEL;return f;}if(t>.92f){f.m=METALL;return f;}f.m=METALL;if(dreieck(t*8.6f)<.42f)f.m=DUNKEL;if(fabsf(w)<.26f){f.m=KAPUZE;f.h=.006f;L=fabsf(w)*.055f;}if(t<.30f||t>.84f)L=9;if(L<.0042f){f.m=LINIE;f.l=1;}return f;}
  float dR=fminf(ell(p,V(0,1.86f,-.02f),V(.19f,.21f,.13f)),ell(p,V(0,1.5f,-.005f),V(.155f,.26f,.11f)));
  if(dArm<=mn&&dArm<dR+.004f){lage(p,SCH,ELL,aus,&t,&w,&r);if(p0.x<0&&t<.36f&&fabsf(w)<1.5f){f.m=PLATTE;f.h=.010f;if(t>.32f||fabsf(w)>1.42f)f.m=DUNKEL;if(fabsf(t-.17f)<.010f)f.m=DUNKEL;return f;}f.m=STOFF;
    /* Blitz auf dem Oberarm */float x=w*.055f,y=(t-.62f)*.39f;L=strich(x,y,-.012f,-.075f,.012f,-.028f);L=fminf(L,strich(x,y,.012f,-.028f,-.010f,-.006f));L=fminf(L,strich(x,y,-.010f,-.006f,.012f,.062f));if(t<.40f||t>.86f)L=9;if(L<.0036f){f.m=LINIE;f.l=1;}else if(fabsf(t-.90f)<.02f||fabsf(t-.40f)<.012f)f.m=METALL;return f;}
  if(dWade<=mn+.004f&&p.y<.66f){lage(p,KNI,KNO,V(1,0,0),&t,&w,&r);if(p.y>.545f){f.m=(w>.45f&&w<2.7f)?PLATTE:STOFF;return f;}f.m=KAPUZE;if(p.y>.525f||fabsf(p.y-.165f)<.012f)f.m=METALL;if(w>.5f&&w<2.65f&&p.y<.50f&&p.y>.20f){f.m=PLATTE;f.h=.006f;if(fabsf(w-.5f)<.06f||fabsf(w-2.65f)<.06f||p.y>.490f||p.y<.210f)f.m=DUNKEL;}else if(dreieck(p.y*17)<.16f)f.m=DUNKEL;return f;}
  if(dBein<=mn+.004f&&p.y<1.245f-.55f*(.14f-p.x)){lage(p,HUE,KNI,V(1,0,0),&t,&w,&r);if(t>.86f&&w>.4f&&w<2.7f){f.m=PLATTE;f.h=.004f;return f;}f.m=STOFF;if(fabsf(w)<.5f&&t>.10f&&t<.80f)f.m=KAPUZE;if(fabsf(fabsf(w)-.5f)<.03f&&t<.80f)f.m=DUNKEL;if(fabsf(t-.62f)<.018f)f.m=METALL;return f;}
  float vorn=p.z+.02f;
  if(p.y>1.388f&&p.y<1.458f){f.m=METALL;f.h=.010f;if(p.y<1.396f||p.y>1.450f)f.m=DUNKEL;if(vorn>0&&p.x<.040f){f.m=DUNKEL;f.h=.016f;float a=fmaxf(p.x*.866f+fabsf(p.y-1.423f)*.5f,fabsf(p.y-1.423f));if(a<.020f){f.m=LINIE;f.l=1;}}return f;}
  if(vorn>0){/* Schuppenpanzer, darueber eine schraege Schaerpe, Zeichen: Wirbel aus drei Boegen */
    if(p.y>1.70f&&p.x<.205f){f.m=PLATTE;f.h=.005f;float zy=(p.y-1.70f)*17.f,re=floorf(zy),zx=p.x*13.f+(fmodf(re,2.f)>.5f?.5f:0);float sx=zx-floorf(zx)-.5f,sy=zy-re;float b=sy-(.18f+.75f*sx*sx*1.6f);if(fabsf(b)<.09f)f.m=DUNKEL;if(p.y<1.712f){f.m=METALL;}}
    else if(p.x<.030f)f.m=DUNKEL;else {f.m=STOFF;float z=dreieck((p.y-.6f*p.x)*14);if(z<.08f)f.m=METALL;}
    float sch=(p0.x*.60f+(p.y-1.72f)*.80f);if(fabsf(sch)<.030f&&p.y>1.46f&&p.y<2.05f){f.m=KAPUZE;f.h=.010f;if(fabsf(fabsf(sch)-.027f)<.004f)f.m=METALL;}
    float x=p0.x-.0f,y=p.y-1.905f,R=sqrtf(x*x+y*y);if(R<.060f){f.m=DUNKEL;f.h=.010f;float a=atan2f(y,x)-R*38.f,k=dreieck(a/(2*3.14159265f)*3.f);if(k<.34f&&R>.010f&&R<.053f){f.m=LINIE;f.l=1;}if(R>.055f)f.m=METALL;}return f;}
  if(p.x<.030f&&p.y>1.47f&&p.y<2.04f){f.m=METALL;f.h=.008f;if(dreieck(p.y*17)<.14f)f.m=DUNKEL;return f;}
  if(p.y>1.76f&&p.x<.20f){f.m=KAPUZE;/* Blitz ueber den Ruecken */L=strich(p.x,p.y,.150f,2.000f,.085f,1.930f);L=fminf(L,strich(p.x,p.y,.085f,1.930f,.120f,1.905f));L=fminf(L,strich(p.x,p.y,.120f,1.905f,.055f,1.790f));if(L<.0040f){f.m=LINIE;f.l=1;}return f;}
  f.m=STOFF;if(dreieck((p.y+.5f*p.x)*14)<.08f)f.m=METALL;return f;}
static float feld0(v3 p){v3 q=p;q.x=fabsf(q.x);float d=leib(p);d=smin(d,kopfD(q),.03f);d=fminf(d,kapuzeD(q));if(p.y<1.52f&&p.y>.68f)d=fminf(d,rock(p));if(p.x>.12f&&p.y>1.86f)d=fminf(d,spule(p));return d;}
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

void fest(const float*p,int n,int*r){for(int i=0;i<n;i++){v3 q=V(p[3*i],p[3*i+1],p[3*i+2]);r[i]=0;if(spule(q)<.004f)r[i]=2;if(q.y>2.08f&&q.y<2.20f&&fabsf(q.x)<.15f&&sqrtf(q.x*q.x+(q.z+.035f)*(q.z+.035f))>.090f&&q.z>-.20f&&kapuzeD(V(fabsf(q.x),q.y,q.z))>.004f)r[i]=1;}}
