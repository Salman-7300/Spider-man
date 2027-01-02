#define leib ursprung
/* Eigene Schnitte auf dem Gelenksatz von 2.2. ID 0..5 Team, 6..12 Gasse, 13..16 Bosse */
#define gitter altG
#define felder altF
#define malen altM
#define ist_visier altV
#include "koerper.c"
#undef gitter
#undef felder
#undef malen
#undef ist_visier
#undef leib
#include "anatomie25.inc"
#define stein (ID==3||ID==4||ID==10||ID==13)
#define stahl (ID==0||ID==5||ID==7||ID==14)
#define wind (ID==1||ID==9||ID==15)
#define jagd (ID==2||ID==8||ID==11||ID==16)
#define boss (ID>=13)
#define team (ID<6)
static float form(v3 p){
 float seite=p.x;p.x=fabsf(p.x);
 float x=p.x,y=p.y,z=p.z;
 float kraft=stein?(ID==4?.072:.049):stahl?.025:wind?.005:jagd?-.01:.016;
 v3 q=p;
 float rumpf=ss(1.32,1.67,y)*(1-ss(2.01,2.14,y))*(1-ss(.21,.43,x));
 q.x*=1-kraft*3*rumpf;q.z-=kraft*5*rumpf*z;
 float d=leib(q);
 if(y>2.08){
 M(ell(p,V(0,2.36,.009),V(.106+kraft*.34,.136,.128)),.021);
 M(ell(p,V(0,2.286,.051),V(.086+kraft*.36,.086,.093)),.027);
 M(kasten(sub(p,V(0,2.275,.094)),V(.067+kraft*.4,.057,.058),.034),.012);
 if(jagd||ID==6){
 M(ell(p,V(0,2.39,-.042),V(.133,.137,.171)),.013);
 M(kegel(p,V(.095,2.389,.01),V(.108,2.141,-.11),.041,.083),.027);
 M(muskel(p,V(0,2.46,.162),V(.118,2.351,.058),.033),.009);
 }
 if(stahl||ID==12){
 M(kasten(sub(p,V(.102,2.342,-.011)),V(.024,.068,.062),.017),.006);
 M(kasten(sub(p,V(.048,2.404+.22*x,.074)),V(.052,.031,.061),.021),.009);
 }
 if(wind||stein||ID==12){
 for(int i=0;i<3;i++)M(kegel(p,V(.035*i,2.445-.013*i,.03),V(.051*i,2.555-.03*i,-.133+i*.03),.048,.013),.008);
 }
 }
 if(y>1.3&&y<2.32){
 float r=.095+kraft;
 if(stahl||stein||ID==12||wind||seite>0){
 if(stein||stahl)M(kasten(sub(p,V(.288,2.002-.39*(x-.28),-.045)),V(r*1.12,r*.84,r*1.14),stein?.046:.032),.019);
 else M(ell(p,V(.29,1.99,-.048),V(.115,.108,.122)),.012);
 }
 if(wind||ID==5||ID==13)M(kegel(p,V(.29,2.025,-.09),V(.394,2.19,-.176),.061,.012),.009);
 if(jagd||wind||ID==6)M(ell(p,V(0,2.113,.002),V(.184,.082,.153)),.015);
 if(x<.245) {
 M(ell(p,V(.113,1.934-.2*x,.082+kraft*.63),V(.122+kraft,.105,.067+kraft*.38)),.018);
 M(kasten(sub(p,V(0,1.428,0)),V(.173,.046,.138),.033),.017);
 if(!team)M(kasten(sub(p,V(.133,1.401,.117)),V(.041,.065,.037),.014),.008);
 }
 if(x>.35){
 M(kegel(p,V(.558,1.74,-.023),V(.708,1.607,.111),.065+kraft,.043+kraft*.53),.011);
 if(stein||ID==5)M(kasten(sub(p,V(.616,1.677,.026)),V(.09,.095,.105),.047),.012);
 }
 }
 if(y<1.38&&x<.4){
 M(kegel(p,V(.164,.622,-.055),V(.175,.161,-.089),.078+kraft*.44,.054+kraft*.24),.012);
 M(ell(p,V(.16,.69,.006),V(.067+kraft*.4,.099,.063)),.009);
 M(kasten(sub(p,V(.181,.044,.017)),V(.073+kraft*.2,.04,.177),.03),.005);
 if(!team||stahl||stein)M(kasten(sub(p,V(.218,1.064,-.018)),V(.056+kraft*.3,.125,.082),.033),.016);
 }
 if(stein&&y>.2&&x<.72)d+=.0035*sin(71*x+32*z)*cos(53*y-36*z);
 return d;
}
void gitter(float a,float b,float c,float s,int nx,int ny,int nz,float*out){
#pragma omp parallel for schedule(dynamic,4)
 for(int i=0;i<nx;i++)for(int j=0;j<ny;j++)for(int k=0;k<nz;k++){
 float x=a+i*s,y=b+j*s,z=c+k*s;
 out[(i*ny+j)*nz+k]=(fabsf(x)>(y<1.28?.38:y>2.32?.24:.97)||fabsf(z)>.415)?.05:form(V(x,y,z));}}
void felder(const float*p,int n,float*out,int decor){for(int i=0;i<n;i++)out[i]=form(V(p[3*i],p[3*i+1],p[3*i+2]));}
static int auge(float x,float y,float z){return z>.088&&x<.094&&fabsf(y-2.331-.29*x)<.014&&(x>.012||stahl);}
#if ID<6 || ID>=13
void ist_visier(const float*p,int n,int*r){for(int i=0;i<n;i++)r[i]=auge(fabsf(p[i*3]),p[i*3+1],p[i*3+2]);}
#endif
// In linearem Farbraum: Stoff, Keramik, Einfassungen und lokales Leuchten.
void malen(const float*P,const float*Nn,int n,float*farbe,float*licht,float*rm,float*norm){
 const int farben[]={0x165bd3,0x522698,0x116c4b,0x403536,0x603828,0x38647b,0xba3e28,0x976220,0x18847c,0x82419c,0x942322,0x285795,0xa81347,0xad4f14,0x801322,0x176c83,0x391666};
 int rgb=farben[ID];
#pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<n;i++){
 v3 p=V(P[3*i],P[3*i+1],P[3*i+2]),nn=V(Nn[i*3],Nn[i*3+1],Nn[i*3+2]);
 float x=fabsf(p.x),y=p.y,z=p.z;
 float noise=rausch(V(floorf(530*x),floorf(530*y),floorf(530*z)));
 float motif=ID%4==0?fabsf(y-1.812-.69*x):ID%4==1?fabsf(y-1.9+.55*x+.038*sinf(x*35)):ID%4==2?fabsf(x-.84*fabsf(y-1.879)):fabsf(y-1.976+.68*x);
 float bord=fabsf(fmodf(y+x*.31+1,.108)-.054);
 int mat=0;float l=0;
 if(y>2.201){
 mat=(z>.083&&y<2.393)?0:1;
 if(y>2.39&&fabsf(x-.036)<.009)mat=2;
 if(z>.089&&y<2.318){
 if(stahl){mat=x>.05?2:1;if(y<2.296&&x<.045&&fmodf(x,.014)<.007)mat=0;}
 if(stein)mat=fabsf(sinf(70*x+22*y))<.2?2:1;
 if(wind&&x>.034&&y>2.26+.54*x)mat=2;
 if(jagd&&x>.03&&fabsf(y-2.251-.71*x)<.008)mat=1;
 }
 if(auge(x,y,z)){mat=3;l=1;}
 if(y>2.49&&wind){mat=2;l=.29;}
 }else if(y>1.32){
 if(x<.252){
 if(y>2.065)mat=jagd?1:0;
 else if(y>1.775){
 mat=motif<.099?1:0;
 if(motif<.012){mat=3;l=.62;}
 else if(fabsf(motif-.07)<.008)mat=2;
 if(z>.11&&x+fabsf(y-1.91)<.056){mat=3;l=1;}
 }else if(y>1.48){mat=(x>.096&&bord>.012)?1:0;}
 else mat=(fabsf(y-1.43)<.012)?2:0;
 }else{
 float u=.79*x-.61*(y-2);
 mat=(u<.36||u>.6&&u<.81)?1:0;
 if(fabsf(u-.335)<.018||fabsf(u-.676)<.009)mat=2;
 if(fabsf(u-.72)<.009||fabsf(u-.28)<.008){mat=3;l=.48;}
 }
 }else{
 mat=(y<.69&&y>.145&&z>-.104)||x>.206&&y>1.0?1:0;
 if(fabsf(y-.63-.42*fabsf(x-.16))<.012||fabsf(y-1.14+.43*x)<.014)mat=2;
 if((fabsf(x-.169)<.006&&y<.63&&y>.21&&z>-.04)||fabsf(y-.046)<.006){mat=3;l=.32;}
 }
 float fiss=fabsf(sinf(46*y+3*sin(24*x)+2*sin(z*33))+cos(36*x+29*z)*.6);
 if(stein&&y<2.18&&fiss<.081&&mat!=2){l=.68;mat=3;}
 if(y>.14&&y<1.334){
 float u=fabsf(x-.16);
 if(y>.78&&y<1.29&&u<.079&&z>.003){
   if(u+.19*fabsf(y-1.09)<.081)mat=1;
   if(fabsf(u-.049)<.006&&y<1.16)mat=2;
 }
 if(fabsf(y-.686)+.67*u<.079&&z>-.015)mat=stahl?2:1;
 if(y<.61&&z>-.034&&u<.045&&fabsf(y-.35)<.206)mat=1;
 }
 if(y>1.45&&y<1.76&&x<.148){
 float b=fmodf(y-.4*x,.074);
 mat=b<.011?0:(x>.108?1:0);
 if(x<.012&&b>.016){mat=1;l=.17;}
 }
 if(stein&&y>1.335&&y<2.16&&x<.71&&fiss<.11){mat=3;l=.68;}
 float ao=1;
 for(int k=1;k<=3;k++){float s=.019*k;ao-=.16*cl(1-form(add(p,mul(nn,s)))/s,0,1);}
 float tissu=.93+.065*sin(600*x+530*y)*cos(480*z-550*y);
 float f=ao*(.93+.1*noise)*(mat==0?tissu:1);
 float rayon=hypotf(x-.161,z+.045);
 float jonc=fabsf(fmodf(y+.28*x+.09*z,.043)-.0215);
 if(mat==1&&y<2.09&&jonc<.003)f*=.54;
 if(mat==0&&y<2.12&&y>.16&&jonc<.002)f*=1.6;
 if(stein&&mat!=3)f*=.7+.58*fabsf(sinf(floorf(37*x)*48+floorf(38*y+cos(34*x))*76+floorf(31*z)*13));
 for(int j=0;j<3;j++){
 float c=((rgb>>(16-8*j))&255)/255.f;
 float metal=stahl?(.54+.055*j):wind?(.63+.04*j):(.76-.27*j);
 farbe[3*i+j]=f*(mat==0?.029+j*.009:mat==1?c*c:mat==2?metal:.26);
 norm[3*i+j]=Nn[3*i+j]+.039*sin(360*y+(j+1)*470*x+430*z);
 }
 licht[i]=l;rm[2*i]=mat==0?.73:mat==1?.41:.28;rm[2*i+1]=mat==2?.68:mat==1&&stahl?.49:.08;
 }}
