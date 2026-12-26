# REFLEX: die Prueferin. Elfenbein und Graphit, Spiegelvisier, Aufzeichnungsscheibe auf dem Ruecken, eine lange Rockbahn rechts
s=open('sehne.c').read()
def ersetze(anfang,ende,neu):
    global s
    i=s.index(anfang); j=s.index(ende,i); s=s[:i]+neu+s[j:]
def e(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
# STOFF Graphitgewebe, PLATTE Porzellan, LINIE Koralle, DUNKEL, VISIER, KAPUZE Elfenbeinstoff, SOHLE Haar, METALL dunkler Stahl, HAUT unbenutzt
ersetze("static const float C[9][5]=","typedef struct{int m;","static const float C[9][5]={{.060f,.056f,.066f,.80f,.06f},{.800f,.795f,.790f,.30f,.05f},{1.0f,.17f,.24f,.35f,0},{.013f,.012f,.015f,.70f,.10f},{.85f,.42f,.46f,.10f,.35f},{.640f,.640f,.650f,.74f,.04f},{.520f,.500f,.505f,.50f,.10f},{.110f,.108f,.120f,.34f,.80f},{.060f,.056f,.066f,.80f,.06f}};\n")
ersetze("/* Schmales Gesicht","/* Grundkoerper ohne Auflagen */","""/* Glatte Maske ohne Gesicht, Stirn und Wangen aus einem Stueck, davor ein gewoelbtes Spiegelband */
static float kopfD(v3 p){float d=ell(p,V(0,2.358f,.008f),V(.098f,.138f,.116f));d=smin(d,ell(p,V(0,2.268f,.044f),V(.056f,.062f,.066f)),.045f);d=smax(d,p.x*.62f+p.z*.78f-(p.y-2.36f)*.10f-.104f,.018f);
  {float R=sqrtf(p.x*p.x*1.12f+(p.z-.006f)*(p.z-.006f));float y=p.y-2.362f-.10f*p.x;float b=fmaxf(fabsf(R-.108f)-.010f,fabsf(y)-.030f+.10f*p.x)-.003f;if(p.z>-.01f)d=smin(d,b,.007f);}
  /* Ohrscheibe */{v3 q=sub(p,V(.096f,2.345f,.000f));float r=sqrtf(q.y*q.y+q.z*q.z);d=smin(d,fmaxf(r-.034f,fabsf(q.x)-.012f)-.003f,.006f);}
  return d;}
static float kapuzeD(v3 p){/* streng zurueckgekaemmt, Knoten am Hinterkopf, zwei gekreuzte Nadeln */
  float d=ell(p,V(0,2.392f,-.022f),V(.102f,.112f,.112f));float vorn=.050f+.95f*(p.y-2.425f);vorn=fminf(vorn,.105f);if(p.z>vorn)d=smax(d,(p.z-vorn)*.7f,.012f);if(p.y<2.330f&&p.z>-.020f)d=smax(d,p.z+.020f,.012f);
  float k=ell(p,V(0,2.440f,-.150f),V(.060f,.058f,.054f));k=smin(k,kegel(p,V(0,2.440f,-.120f),V(0,2.440f,-.090f),.030f,.044f),.012f);d=smin(d,k,.012f);
  float n=kegel(p,V(0,2.446f,-.152f),V(.128f,2.446f,-.152f),.0058f,.0044f);n=fminf(n,fmaxf(sqrtf((p.y-2.446f)*(p.y-2.446f)+(p.z+.152f)*(p.z+.152f))-.0105f,fabsf(p.x-.122f)-.009f)-.002f);return fminf(d,n);}
""")
# Kragen statt Schal
i=s.index("  /* Schal um den Hals, hinten geknotet */"); j=s.index("\n",s.index("\n",i)+1)
s=s[:i]+"""  /* Hoher Stehkragen, vorn offen */
  {float R=sqrtf(p.x*p.x*1.05f+(p.z+.022f)*(p.z+.022f)),y=p.y-2.110f;float k=fmaxf(fabsf(R-.076f-.22f*y)-.0065f,fabsf(y-.030f)-.062f);k=smax(k,-(p.x-.018f-.30f*y),.008f)*.9f;if(p.z<0)k=fmaxf(fabsf(R-.076f-.22f*y)-.0065f,fabsf(y-.030f)-.062f)*.9f;d=smin(d,k,.006f);}"""+s[j:]
# Eine Rockbahn, nur rechts und hinten; links nur ein kurzer Saum
ersetze("/* Rockplatten: vorn und hinten geteilt","/* Schulterstueck links","""/* Rockbahn: rechts lang bis unters Knie, laeuft hinten aus */
static float rockL(float w){return .10f+.62f*ss(.30f,.95f,w)*ss(2.95f,1.75f,w);}
static float rock(v3 p){float y=1.400f-p.y;if(y<-.06f||y>.84f)return 1;float w=atan2f(-p.x,p.z+.01f);/* 0 vorn, pi/2 rechts */if(w<-.9f)w+=6.2832f;float R=len(V(p.x*.90f,0,(p.z+.008f)*1.20f)),soll=.174f+.225f*y-.10f*y*y+.004f*sinf(w*8.f+y*3.f);float d=fabsf(R-soll)-.0080f;
  float lang=(w>-.2f&&w<3.3f)?rockL(w):.10f;d=smax(d,(y-lang)*.8f,.010f);d=smax(d,-.02f-y,.01f);if(y>.12f){d=smax(d,-(fabsf(w-1.42f)*soll-.005f-.028f*(y-.12f)),.008f);}return d*.75f;}
""")
# Scheibe statt Koecher
ersetze("/* Koecher schraeg auf dem Ruecken","static float dreieck(float x)","""/* Aufzeichnungsscheibe: flacher Ring auf dem Ruecken, darin drei Rillen und ein Lesearm */
static float koecher(v3 p){v3 q=sub(p,V(0,1.835f,-.176f));q.z+=.06f*q.y;float r=sqrtf(q.x*q.x+q.y*q.y);float d=fmaxf(r-.142f,fabsf(q.z)-.017f)-.004f;d=smax(d,-(fmaxf(fabsf(r-.088f)-.030f,-(q.z+.012f))),.004f);d=fminf(d,fmaxf(r-.040f,fabsf(q.z+.010f)-.022f)-.003f);
  v3 a=sub(q,V(.050f,.050f,-.020f));float c=.7071f;v3 b=V((a.x+a.y)*c,(a.y-a.x)*c,a.z);d=fminf(d,kasten(b,V(.070f,.010f,.007f),.004f));d=smin(d,kasten(sub(p,V(0,1.835f,-.135f)),V(.060f,.075f,.035f),.012f),.010f);return d;}
""")
# ---- Bemalung ----
i=s.index("  if(p.z<-.08f&&p.y>1.55f&&p.y<2.2f&&koecher(p0)<leib(p0)"); j=s.index("\n",i)
s=s[:i]+"""  if(p.z<-.08f&&p.y>1.64f&&p.y<2.03f&&koecher(p0)<leib(p0)+.0004f&&koecher(p0)<.006f){v3 q=sub(p0,V(0,1.835f,-.176f));float r=sqrtf(q.x*q.x+q.y*q.y),a=atan2f(q.y,q.x);f.m=METALL;if(r>.124f){f.m=PLATTE;if(r<.128f||r>.142f)f.m=DUNKEL;if(dreieck(a*2.546f)<.05f)f.m=DUNKEL;}else if(r>.056f){f.m=DUNKEL;for(int i=0;i<3;i++){float ri=.070f+.018f*i;if(fabsf(r-ri)<.0038f){float s0=sinf(a*(3.f+i)+i*1.7f)+.55f*sinf(a*(7.f-i)+i);if(s0>-.35f){f.m=LINIE;f.l=1;}}}}else if(r<.018f){f.m=LINIE;f.l=1;}{float c=.7071f,bx=((q.x-.05f)+(q.y-.05f))*c,by=((q.y-.05f)-(q.x-.05f))*c;if(fabsf(by)<.0125f&&fabsf(bx)<.074f&&p.z<-.190f){f.m=PLATTE;f.l=0;}}return f;}"""+s[j:]
i=s.index("  if(p.y<1.48f&&p.y>.70f&&rock(p0)"); j=s.index("\n",i)
s=s[:i]+"""  if(p.y<1.48f&&p.y>.54f&&rock(p0)<leib(p0)-.0003f&&rock(p0)<.006f){float y=1.400f-p.y,a=atan2f(-p0.x,p.z+.01f);if(a<-.9f)a+=6.2832f;float lang=(a>-.2f&&a<3.3f)?rockL(a):.10f,u=y-lang;f.m=KAPUZE;if(u>-.020f)f.m=METALL;L=fabsf(u+.046f);if(y<.07f){f.m=PLATTE;L=9;}else if(a>.9f&&a<2.f&&y>.16f&&y<.62f){/* Taktstriche auf der Bahn */float t=dreieck(y*15.f);if(t<.12f&&fabsf(a-1.70f)<.10f){f.m=LINIE;f.l=.9f;}}if(L<.0036f){f.m=LINIE;f.l=1;}return f;}"""+s[j:]
i=s.index("  if(p.y>2.165f){float kd=kapuzeD(p)"); j=s.index("  if(p.y>2.075f&&p.x<.16f&&dArm>.03f)",i)
s=s[:i]+"""  if(p.y>2.165f){float kd=kapuzeD(p),k=kopfD(p),le=leib(p);if(p.y<2.215f&&le<kd&&le<k){f.m=p.y>2.196f?METALL:KAPUZE;return f;}
    if(kd<k){f.m=SOHLE;float z=sinf(p.x*210.f+p.y*20.f);if(p.z<-.10f)z=sinf(atan2f(p.x,p.y-2.440f)*22.f+len(V(p.x,p.y-2.44f,0))*90.f);if(z<-.955f)f.m=DUNKEL;if(p.x>.066f&&p.z<-.125f&&fabsf(p.y-2.446f)<.020f){f.m=METALL;if(p.x>.112f&&p.x<.126f){f.m=LINIE;f.l=1;}}return f;}
    float R=sqrtf(p.x*p.x*1.12f+(p.z-.006f)*(p.z-.006f)),y=p.y-2.362f-.10f*p.x;{v3 q=sub(p,V(.096f,2.345f,.000f));float r=sqrtf(q.y*q.y+q.z*q.z);if(p.x>.090f&&r<.040f){f.m=METALL;if(fabsf(r-.020f)<.004f){f.m=LINIE;f.l=1;}return f;}}
    if(p.z>-.01f&&R>.098f&&fabsf(y)<.036f-.10f*p.x){f.m=METALL;if(fabsf(y)<.026f-.10f*p.x){f.m=VISIER;f.l=.10f+.10f*ss(.026f,-.026f,y);/* zwei Lesemarken statt Augen */if(fabsf(p.x-.040f)<.0042f&&fabsf(y)<.015f){f.m=LINIE;f.l=1.1f;}if(fabsf(p.x-.052f)<.0028f&&fabsf(y)<.008f){f.m=LINIE;f.l=1.1f;}}return f;}
    f.m=PLATTE;if(p.z>.03f&&p.x<.0024f&&p.y<2.318f)f.m=DUNKEL;if(p.z>.02f&&p.y<2.300f&&p.x>.016f&&p.x<.046f&&dreieck((p.y-.4f*p.x)*74.f)<.30f&&p.y>2.244f)f.m=DUNKEL;if(fabsf(p.y-2.424f-.2f*p.x)<.0026f&&p.z>.0f)f.m=DUNKEL;return f;}
"""+s[j:]
e("float r0=sqrtf(p.x*p.x+(p.z+.035f)*(p.z+.035f));(void)r0;f.m=KAPUZE;if(dreieck(atan2f(p.x,p.z+.03f)*3.1f+p.y*9.f)<.10f)f.m=DUNKEL;return f;}","f.m=KAPUZE;if(p.y>2.188f)f.m=METALL;return f;}")
e("if(p0.x<0&&t<.60f){f.m=HAUT;if(fabsf(t-.56f)<.03f)f.m=KAPUZE;if(t<.10f)f.m=STOFF;return f;}","if(p0.x<0&&t<.66f){f.m=KAPUZE;if(fabsf(t-.63f)<.025f)f.m=METALL;L=fabsf(w)*.055f;if(t<.56f&&t>.12f&&L<.0036f){f.m=LINIE;f.l=1;}return f;}")
i=s.index("    /* Koechergurt von der linken"); j=s.index("    /* Zeichen: Bogen und Sehne */",i); s=s[:i]+s[j:]
i=s.index("    /* Zeichen: Bogen und Sehne */"); j=s.index("\n",i)
s=s[:i]+"    /* Zeichen: zwei gespiegelte Boegen, dazwischen ein Strich */{float x=p0.x-.082f,y=p.y-1.945f;float a=fabsf(sqrtf((fabsf(x)-.064f)*(fabsf(x)-.064f)+y*y)-.044f);if(fabsf(x)<.050f&&fabsf(y)<.036f&&a<.0042f){f.m=LINIE;f.l=1;f.h=.004f;}if(fabsf(x)<.0024f&&fabsf(y)<.046f){f.m=LINIE;f.l=1;f.h=.004f;}}return f;}"+s[j:]
e("else if(dreieck(p.y*17)<.16f)f.m=DUNKEL;return f;}\n  if(dBein","else f.m=STOFF;return f;}\n  if(dBein")
e("if(p.y>.075f&&p.y<.20f&&dreieck(p.y*24.f)<.22f)f.m=DUNKEL;return f;}","if(p.y>.15f&&p.y<.166f)f.m=DUNKEL;return f;}")
e("if(dreieck(t*8.6f)<.42f)f.m=DUNKEL;","if(dreieck(t*3.1f)<.14f)f.m=DUNKEL;else if(t>.36f&&t<.80f)f.m=PLATTE;"); e("float w=.0035f*cosf(l*150.f);","float w=0;")
# Brust und Beine heller: Porzellanplatten statt Leder
e("f.m=KAPUZE;f.h=.004f;float na=fabsf(p.x-.082f-.10f*(p.y-1.75f));","f.m=PLATTE;f.h=.006f;float na=fabsf(p.x-.082f-.10f*(p.y-1.75f));")
e("if(q.y>1.55f&&q.y<2.2f&&koecher(q)<.004f)r[i]=1;","") if s.count("if(q.y>1.55f&&q.y<2.2f&&koecher(q)<.004f)r[i]=1;") else None
i=s.index("void fest(const float*p"); s=s[:i]+"void fest(const float*p,int n,int*r){for(int i=0;i<n;i++){v3 q=V(p[3*i],p[3*i+1],p[3*i+2]);r[i]=0;if(q.x>.12f&&q.y>1.86f&&spule(q)<.004f)r[i]=2;if(q.z<-.10f&&q.y>1.66f&&q.y<2.02f&&koecher(q)<.004f)r[i]=1;v3 a=V(fabsf(q.x),q.y,q.z);if(q.y>2.225f&&(kapuzeD(a)<.006f||kopfD(a)<.006f))r[i]=6;}}\n"
s=s.replace("static float feld0(v3 p){v3 q=p;q.x=fabsf(q.x);float d=leib(p);d=smin(d,kopfD(q),.03f);","static float feld0(v3 p){v3 q=p;q.x=fabsf(q.x);float d=leib(p);d=smin(d,kopfD(q),.012f);").replace("if(p.y<1.52f&&p.y>.68f)d=fminf(d,rock(p));","if(p.y<1.52f&&p.y>.52f)d=fminf(d,rock(p));")
s=s.replace("static const float BLANK[5]={.50f,.44f,.36f,.42f,.55f},STAUB[3]={.062f,.052f,.038f};","static const float BLANK[5]={.42f,.41f,.40f,.40f,.60f},STAUB[3]={.200f,.195f,.195f};")
open('reflex.c','w').write(s)
