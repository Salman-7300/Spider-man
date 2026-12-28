/* Eigene Körperform im Koordinatensystem des gemeinsamen Skeletts.
   Materialfunktionen und Bindepunkte aus dem Anzugbaukasten. */
#define leib basisLeib
#define feld0 basisFeld
#define feld basisFeldMitRand
#define felder basisFelder
#define gitter basisGitter
#define fein basisFein
#define malen basisMalen
#include "koerper.c"
#undef leib
#undef feld0
#undef feld
#undef felder
#undef gitter
#undef fein
#undef malen
#define M(shape,r) d=smin(d,(shape),r)
static float hand22(v3 p){
 float d=kegel(p,HAN,V(.791,1.52,.213),.034,.029);
 // Ballen und Mittelhandknochen. Die vier Stege laufen zu eigenen Knöcheln.
 M(muskel(p,V(.764,1.548,.165),V(.769,1.511,.242),.031),.018);
 M(muskel(p,V(.786,1.543,.168),V(.824,1.481,.19),.022),.018);
 for(int i=0;i<5;i++){
   float r=(float[]){.018,.0147,.015,.014,.012}[i];
   v3 a=F[i][0],b=F[i][1],c=F[i][2];
   v3 v=add(c,mul(sub(c,b),i==0?.62f:i==4?.74f:.86f));
   v3 h=add(HAN,V(.014,-.02,.049-.012*i));
   M(kegel(p,h,a,i?.024:.025,r*1.13),.012);
   float finger=kegel(p,a,b,r*1.06,r*.92);
   finger=smin(finger,kegel(p,b,c,r*.96,r*.81),.0025);
   finger=smin(finger,kegel(p,c,v,r*.84,r*.72),.002);
   finger=smin(finger,ell(p,b,V(r,r,r)),.0018);
   M(finger,.003);
 }
 return d;
}
static float leib(v3 p){
 p.x=fabsf(p.x);
 if(p.x>.685 && p.y>1.3 && p.y<1.68 && p.z>.114)
   return smin(hand22(p),kegel(p,ELL,HAN,.055,.034),.014);
 float d;
 if(p.y>2.16)return kegel(p,V(0,2.01,-.035),V(0,2.236,.015),.079,.066);
 if(p.y>1.115){
 d=ell(p,V(0,1.864,-.022),V(.222,.222,.134));
 M(kegel(p,V(0,2.086,-.041),SCH,.066,.081),.049);
 M(kegel(p,V(0,2.01,-.035),V(0,2.236,.015),.079,.066),.042);
 M(ell(p,V(.106,1.926,.056),V(.128,.086,.073)),.034);
 M(muskel(p,V(.192,1.991,-.088),V(.094,1.563,-.068),.076),.05);
 M(muskel(p,V(.08,2.06,-.096),V(.119,1.783,-.115),.052),.043);
 M(ell(p,V(0,1.607,-.015),V(.153,.25,.115)),.05);
 for(int j=0;j<4;j++)M(ell(p,V(.047,1.766-j*.078,.079-j*.003),V(.048,.038,.033)),.018);
 M(muskel(p,V(.145,1.791,.034),V(.118,1.45,.025),.038),.027);
 M(ell(p,V(0,1.377,-.01),V(.17,.145,.116)),.05);
 M(ell(p,V(.079,1.313,-.078),V(.094,.106,.08)),.04);
 if(p.x>.095 && p.y>1.4){
 M(ell(p,V(.27,1.988,-.045),V(.098,.101,.105)),.041);
 M(kegel(p,SCH,ELL,.073,.047),.03);
 M(muskel(p,V(.31,1.948,.002),V(.493,1.79,-.009),.065),.031);
 M(muskel(p,V(.294,1.953,-.092),V(.51,1.758,-.08),.063),.04);
 M(kegel(p,ELL,HAN,.055,.034),.022);
 M(muskel(p,V(.534,1.773,-.035),V(.689,1.617,.085),.063),.024);
 if(p.x>.62)M(hand22(p),.014);
 }
 }else d=1;
 if(p.y<1.56){
 float leg=kegel(p,HUE,KNI,.108,.063);
 leg=smin(leg,muskel(p,V(.135,1.272,.052),V(.163,.745,.01),.078),.048);
 leg=smin(leg,muskel(p,V(.177,1.239,-.016),V(.18,.801,.004),.069),.043);
 leg=smin(leg,muskel(p,V(.115,1.245,-.077),V(.145,.735,-.078),.074),.036);
 M(leg,.04);
 M(ell(p,V(.162,.69,-.009),V(.065,.07,.062)),.022);
 M(kegel(p,KNI,KNO,.061,.041),.045);
 M(muskel(p,V(.186,.648,-.08),V(.174,.264,-.122),.065),.033);
 M(muskel(p,V(.136,.654,-.071),V(.154,.352,-.122),.058),.03);
 M(kegel(p,KNO,V(.185,.066,.067),.055,.052),.032);
 M(ell(p,V(.183,.049,.03),V(.065,.056,.172)),.015);
 M(kegel(p,V(.178,.057,-.132),V(.179,.057,-.062),.055,.059),.015);
 d=smax(d,.003-p.y,.008);
 }
 return d;
}
static float feld0(v3 p){
 if(p.y<2.1)return leib(p);
 p.x=fabsf(p.x);
 float d=ell(p,V(0,2.362,.016),V(.103,.134,.125));
 M(ell(p,V(0,2.294,.047),V(.083,.092,.092)),.029);
 M(ell(p,V(0,2.25,.093),V(.059,.046,.048)),.025);
 M(leib(p),.031);
 return d;
}
static float feld(v3 p){float d=feld0(p);if(d<.03f&&d>-.03f)d-=gewand(p).h;return d;}
void felder(const float*p,int n,float*out,int auflagen){for(int i=0;i<n;i++){v3 q=V(p[3*i],p[3*i+1],p[3*i+2]);out[i]=auflagen?feld(q):feld0(q);}}
void gitter(float x0,float y0,float z0,float s,int nx,int ny,int nz,float*out){
#pragma omp parallel for schedule(dynamic,4)
  for(int i=0;i<nx;i++)for(int j=0;j<ny;j++)for(int k=0;k<nz;k++)out[(i*ny+j)*nz+k]=feld0(V(x0+i*s,y0+j*s,z0+k*s));}
static float fein(v3 p){flaeche f=gewand(p);return feld0(p)-f.h-relief(p,f.m);}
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
