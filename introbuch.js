/* Gegenverkehr am Kraftwerk. Regie, Bewegung und Dialoge auf einer Zeitachse.
   Das Set liegt oberhalb der Stadt. Die Ortsangaben der Kameras und Spuren
   sind Meter ab der Schwelle des Führerstands, +z weist zum Bahnsteig. */
(function(){
  'use strict';
  window.CITY_INTROBUCH=function(T,w){
    const {V,klemm,weich}=w, H={...window.CITY_INTROBUCH.haltung()};
    const Y=324, DAUER=71.2, OST=Math.PI/2, S=[-125,0,54];
    const T1=(von,rate,extra)=>({nimm:'T1',fig:['salto'],von,rate,...extra});
    // Monotone kubische Interpolation mit gemeinsamen Tangenten. Auch über
    // einen Schnitt hinweg bleibt der Bewegungsvektor derselbe. Am Umkehrpunkt
    // ist die Ableitung null, sodass ein Fuß nicht durch den Boden schießt.
    function spur(L,t){
      let j=0;
      while(j+2<L.length && t>L[j+1][0])j++;
      const a=L[j], b=L[j+1]||a, h=b[0]-a[0], u=h?klemm((t-a[0])/h,0,1):0;
      const p=L[j-1]||a, n=L[j+2]||b;
      const m=(x,y)=>x*y>0?2*x*y/(x+y):0;
      return get=>{
        const x=get(a), y=get(b), d=y-x;
        if(!d)return x;
        const v=m(d,(x-get(p))*h/(a[0]-p[0]||1)), z=m(d,(get(n)-y)*h/(n[0]-b[0]||1));
        return x+d*u*u*(3-2*u)+u*(1-u)*((1-u)*v-u*z);
      };
    }
    // Animationskurven aus tools/spannung-blender.py, ohne Laufzeit-Abhängigkeit.
    function kraftSpur(werte){
      return t=>{
        if(t<=werte[0][0])return werte[0][1];
        let i=1;
        while(i<werte.length&&t>werte[i][0])i++;
        if(i===werte.length)return werte[i-1][1];
        const a=werte[i-1],b=werte[i],u=(t-a[0])/(b[0]-a[0]),v=1-u;
        return v*v*v*a[1]+3*v*v*u*a[3]+3*v*u*u*b[2]+u*u*u*b[1];
      };
    }
    // BEGINN KRAFTKURVEN
    const anprall = kraftSpur([[20.48,0,0.0,0.0],[20.94,0.04,-0.0,0.05435],[21.105,1,1.0,1.0],[21.3,0.46,0.46,0.46],[21.46,0.6,0.6,0.6],[21.79,0.16,0.16,0.16],[21.99,0.41,0.41,0.41],[22.33,0.06,0.06,0.06],[22.7,0.26,0.26,0.26],[26,0.1,0.1,0.1],[31.7,0.24,0.1,0.27193],[33,0.49,0.49,0.49],[39,0.18,0.23143,0.12],[46,0.12,0.12,0.12],[49.87,0.53,0.53,0.53],[50.36,0.19,0.19,0.19],[51.2,0.6,0.6,0.6],[51.86,0.13,0.13,0.13],[52.52,0.38,0.38,0.38],[53.6,0.02,0.02,0.02]]);
    const seilzug = kraftSpur([[23.7,0,0.0,0.0],[24.43,0,0.0,0.0],[24.59,0.23,0.23,0.23],[24.71,0.11,0.11,0.11],[25.08,0.44,0.44,0.44],[25.38,0.13,0.13,0.13],[25.83,0.41,0.41,0.41],[25.96,0.29,0.29,0.29],[26.33,0.66,0.66,0.66],[26.64,0.21,0.21,0.21],[27.06,0.54,0.54,0.54],[27.17,0.38,0.38,0.38],[27.55,1,1.0,1.0],[27.82,0.7,0.7,0.7],[28.18,0.88,0.88,0.88],[28.86,0.54,0.54,0.54],[29.29,0.97,0.97,0.97],[29.63,0.69,0.69,0.69],[30.21,0.84,0.84,0.84],[31.6,0.61,0.61,0.61],[35,0.75,0.75,0.75],[38.4,0.51,0.51,0.51],[44,0.7,0.7,0.7],[49.77,0.57,0.57,0.57],[51.24,0.92,0.92,0.92],[52.22,0.55,0.55,0.55],[52.68,0.78,0.78,0.78],[53.12,0,0.0,0.0]]);
    const stemmen = kraftSpur([[42.3,0.2,0.2,0.2],[43.32,0.53,0.34447,0.5973],[43.69,0.67,0.67,0.67],[43.96,0.14,0.14,0.14],[44.17,0.26,0.26,0.26],[44.43,0.04,0.04,0.04],[44.74,0.56,0.38265,0.74307],[45.06,0.75,0.75,0.75],[45.39,0.51,0.63497,0.46077],[45.52,0.41,0.41,0.41],[46.02,0.79,0.79,0.79],[46.23,0.74,0.74,0.74],[46.89,1,1.0,1.0],[47.08,0.86,0.86,0.86],[47.44,0.98,0.98,0.98],[50.12,0.97,0.98,0.96858],[50.5,0.67,0.67,0.67],[51.05,0.94,0.94,0.94],[51.4,0.72,0.72,0.72],[52.34,0.98,0.98,0.98],[54,0.94,0.94,0.94]]);
    // ENDE KRAFTKURVEN
    const rampe=(a,b,t)=>weich(klemm((t-a)/(b-a),0,1));
    const stoss=(a,b,c,t)=>rampe(a,b,t)*(1-rampe(b,c,t));
    function spiele(v,t,L,atem=1,basis=0,fein){
      const f=spur(L,t), P={geh:0,quer:0,b:f(r=>H[r[1]].b||0)};
      for(const [k,l] of [['h',6],['s',3],['k',2],['hl',3],['hr',3],['fl',4],['fr',4]]){
        P[k]=Array.from({length:l},(_,i)=>f(r=>H[r[1]][k]?.[i]||0));
      }
      const q=atem*Math.sin(t*2.7+v.root.id)*(1-P.b);
      P.h[2]+=.006*q; P.s[0]+=.019*q; P.k[1]+=.024*q;
      P.hl[2]+=.009*q; P.hr[2]+=.009*q; P.kopf=P.k;
      const ort=V(f(r=>r[2][0]),basis+f(r=>r[2][1]),f(r=>r[2][2])),w=f(r=>r[3]);
      if(fein)fein(P,t,ort,w);
      v.marionette(P,ort,w,1);
    }
    const HAELT = { b: 0, h: [0, 0, .90, 0, .15, 0], s: [0, .1, 0], k: [-.05, -.15], hl: [.10, .34, .92], hr: [.30, -.40, 1.06], fl: [.12, .20, .1, 0], fr: [-.12, -.21, .1, .05] }, RECKT = { b: 0, h: [0, 0, .95, -.10, 0, 0], s: [-.14, 0, 0], k: [-.30, 0], hl: [.02, .52, 1.16], hr: [.10, -.22, 2.02], fl: [.16, .22, .1, 0], fr: [-.16, -.23, .1, .1] }, BRICHT = { b: 0, h: [.02, 0, .60, .30, .2, 0], s: [.2, .1, 0], k: [-.3, 0], hl: [.42, .42, .5], hr: [.20, -.30, 1.95], fl: [.32, .26, .1, 0], fr: [-.36, -.28, .13, .8] }, STEMMT = { b: 0, h: [0, 0, .78, .16, 0, 0], s: [.12, 0, 0], k: [-.1, 0], hl: [.24, .60, 1.22], hr: [.24, -.60, 1.22], fl: [.28, .28, .1, 0], fr: [-.32, -.30, .11, .3] }, HUEFTE = { b: 0, h: [0, 0, .90, 0, 0, 0], s: [-.03, .12, 0], k: [-.03, -.1], hl: [.04, .25, 1.02], hr: [.04, -.25, 1.02], fl: [.10, .21, .1, 0], fr: [-.08, -.21, .1, 0] }, LAUERT = { b: 0, h: [-.02, 0, .47, .34, .1, 0], s: [.30, .1, 0], k: [-.50, -.05], hl: [.44, .10, .10], hr: [.30, -.42, .56], fl: [.24, .22, .1, .05], fr: [-.20, -.26, .13, .7] }, LAESSIG = { b: 0, h: [0, .03, .90, 0, -.25, .03], s: [0, -.1, .03], k: [-.02, .25], hl: [.22, .34, .94], hr: [.02, -.30, .88], fl: [.14, .17, .1, 0], fr: [-.10, -.13, .1, .1] }, BREIT = { b: 0, h: [0, 0, .90, .02, 0, 0], s: [.02, 0, 0], k: [-.02, 0], hl: [.10, .46, .92], hr: [.10, -.46, .92], fl: [.12, .24, .1, 0], fr: [-.12, -.25, .1, .05] };
    Object.assign(H, { introHaelt: HAELT, introReckt: RECKT, introBricht: BRICHT, introStemmt: STEMMT, introBreit: BREIT, introHuefte: HUEFTE, introLauert: LAUERT, introKauert: { b: 0, h: [-.10, 0, .40, .50, .12, 0], s: [.34, .10, 0], k: [-.62, -.05], hl: [.40, .30, .62], hr: [.36, -.12, .09], fl: [.22, .26, .1, .02], fr: [-.10, -.27, .13, .55] }, introLaessig: LAESSIG });
    const pose=(id,quelle,werte)=>H[id]={...H[quelle],...werte};
    pose('notruf','gerade',{hl:[.132,.296,.925],hr:[.06,-.178,1.49],s:[.035,-.08,-.05],k:[.03,-.08]});
    pose('lesen','notruf',{hr:[.34,-.16,1.19],k:[.36,-.22],hl:[.03,.28,.91]});
    pose('horchen','notruf',{s:[.08,.07,-.04],k:[-.061,.159],hl:[.236,.304,1.026]});
    pose('schau','gerade',{s:[-.06,.24,.05],k:[-.26,.38],hl:[.24,.35,.98],hr:[.11,-.33,1.2]});
    pose('stemmen','stand',{hl:[.16,.31,1.86],hr:[.14,-.33,1.85],k:[-.29,.02],h:[-.05,0,.8,-.13,0,0]});
    pose('last','stemmen',{h:[0,0,.595,.04,0,0],hl:[.22,.31,1.55],hr:[.21,-.31,1.55],k:[-.44,0],s:[.07,0,0]});
    pose('heben','stemmen',{h:[0,0,.966,-.04,0,0],hl:[.09,.29,2.035],hr:[.13,-.30,2.03],k:[-.39,.02]});
    pose('rolle','springt',{h:[0,0,.9,.42,0,0],fl:[.39,.13,.57,.53],fr:[.37,-.14,.55,.44],hl:[.39,.32,.91],hr:[.43,-.31,.87],k:[.38,0],s:[.32,.08,0]});
    pose('fangen','gerade',{h:[0,0,.84,.04,0,0],hl:[.31,.275,1.37],hr:[.35,-.3,1.25],s:[.12,0,0],k:[-.09,.06]});
    pose('umarmt','gerade',{hl:[.406,.113,1.358],hr:[.39,-.093,1.104],s:[.055,.035,-.08],k:[.08,.41],h:[0,0,.927,0,0,-.116]});
    pose('befreit','gerade',{s:[.05,0,.025],k:[.027,-.17],hr:[.37,-.24,1.36],hl:[.375,.195,1.085]});
    const ort=[-140.95,54.41,-88], ansTelefon=(v,t,A)=>spiele(v,A.t,[
      [0,'lesen',ort,1.17],[2.5,'lesen',ort,1.16],[3.1,'notruf',ort,1.2],[4.4,'horchen',ort,1.33],
      [11.95,'notruf',ort,1.11],[13.2,'horchen',ort,1.32],[14.78,'notruf',ort,1.39],[15.4,'lesen',ort,1.55]]);
    const rolle=(...L)=>(v,t,A)=>spiele(v,A.t,L,1,Y);
    // Die x-Werte sind die Spitzen der beiden Züge. Schnellfahrt und Zeitlupe
    // werden für Personen, Wagen, Licht und Kamera genau einmal abgetastet.
    const u1=[[-10,-364],[0,-288],[20,-137],[25,-100],[30,-72],[39,-36],[47,-11.8],[51,-3.3],[54.1,1.52]];
    const u2=[[-10,332],[0,273],[20,159],[36,70],[45,31],[48.48,15.7],[51.36,0],[53.42,-10],[58,-28],[63.6,-40]];
    const abzweig=x=>-1.42-6.92*weich(klemm((15.5-x)/20,0,1));
    function route(t){
      const a=spur(u1,t)(k=>k[1]), b=spur(u2,t)(k=>k[1]);
      const hub=-2.36*(1-.39*rampe(44.51,45.10,t)+.087*rampe(45.10,45.47,t)-.697*rampe(45.47,46.97,t));
      return {a,b,z:abzweig(b),hub:t>=46.97?0:hub,druckHoehe:1.377+.387*stemmen(t),
        stoss:anprall(t),zug:seilzug(t),
        weiche:weich(klemm((t-47.86)/.5,0,1)), strom:1-weich(klemm((t-36.91)/1.34,0,1)),
        tuer:weich(klemm((t-54.13)/.72,0,1))};
    }
    // Volle Wagenlänge entlang der Kurve, auch während das vordere
    // Drehgestell schon abgebogen ist und das hintere noch geradeaus läuft.
    function wagen(r,n){
      if(!n)return {x:r.a,z:-1.42,w:0};
      let x=r.b,z=r.z;
      for(let i=1;i<=n;i++){
        let dx=11.6;
        for(let j=0;j<10;j++)dx=Math.sqrt(11.6**2-(abzweig(x+dx)-z)**2);
        if(i===n)return {x,z,w:Math.PI-Math.atan2(abzweig(x+dx)-z,dx)};
        x+=dx;z=abzweig(x);
      }
    }
    const beiA=t=>[route(t).a,0],beiB=t=>{const r=route(t);return [r.b,r.z+1.42]};
    function mitfahrt(v,t,L,x,z=0,w=0,fein){
      spiele(v,t,L,.67,Y,fein);
      const p=v.root.position,u=p.x,d=p.z;
      p.x=x+u*Math.cos(w)+d*Math.sin(w);p.z=z+d*Math.cos(w)-u*Math.sin(w);
      v.root.rotation.y+=w;v.root.updateMatrixWorld(true);
    }
    pose('fuehrt','notruf',{h:[0,0,.604,.05,0,0],fl:[.43,.18,.135,.02],fr:[.372,-.184,.12,.02],
      hl:[.488,.265,1.015],hr:[.42,-.22,.96],k:[.083,0]});
    pose('meldet','fuehrt',{hr:[.05,-.164,1.18],k:[.087,-.19],s:[.03,-.08,-.06]});
    pose('sieht','meldet',{k:[-.067,.062],s:[.16,.06,-.035]});
    pose('bremst','fuehrt',{h:[.05,0,.656,.24,0,0],s:[.16,0,0],hl:[.27,.262,.97],hr:[.38,.054,1.01],k:[-.24,0]});
    pose('horcht','meldet',{k:[.145,-.31],s:[.21,-.18,.023],h:[.019,0,.605,.08,-.035,.04]});
    pose('alarm','meldet',{h:[.053,.046,.621,.187,.041,-.052],k:[-.267,.29],s:[.243,.056,-.08]});
    pose('reisst','bremst',{h:[-.053,.029,.622,-.107,-.038,.052],s:[.126,-.13,-.112],hr:[.348,-.263,1.174],k:[.12,.14]});
    pose('greift','fuehrt',{h:[.067,-.019,.637,.21,-.102,.04],s:[.113,-.23,-.032],hr:[.685,-.397,.88],k:[.139,-.223]});
    pose('staunen','fuehrt',{h:[.033,.012,.629,.173,.07,.07],s:[.047,.18,.04],k:[-.321,.13],hr:[.38,-.2,1.11]});
    pose('warten','fangen',{h:[-.011,0,.775,.152,-.35,.04],k:[-.126,.29],hl:[.18,.411,.898],hr:[.245,-.34,1.094]});
    pose('stolpert','fangen',{h:[.032,0,.739,.208,.119,-.135],s:[.188,-.263,.084],k:[-.282,.27],
      hl:[.54,.375,1.047],hr:[.348,-.464,1.294]});
    pose('blickkontakt','befreit',{h:[0,0,.849,.09,.16,.03],s:[.045,.087,.072],k:[-.081,-.32],hl:[.434,.277,1.15],hr:[.478,-.22,1.313]});
    pose('atemlos','befreit',{h:[.04,0,.797,.16,.04,-.048],s:[.125,-.025,-.03],k:[.16,.025],hl:[.374,.194,1.164],hr:[.402,-.2,1.266]});
    pose('lehnen','umarmt',{h:[.02,-.05,.884,.087,.045,.086],k:[.036,-.474],
      hl:[.514,.236,1.282],hr:[.395,-.262,1.372],s:[.04,.02,.082]});
    pose('haelt','umarmt',{h:[.019,-.041,.889,.033,-.027,.081],k:[.041,-.516],s:[.03,-.05,.09],
      hl:[.432,.304,1.417],hr:[.47,-.263,1.092]});
    const sitz=[-1.52,0,-1.45];
    function mira(v,dt,A){
      if(A.t>=54.1)return ausstieg(v,dt,A);
      mitfahrt(v,A.t,[[0,'fuehrt',sitz,OST],[1.3,'meldet',sitz,OST],[2.43,'horcht',sitz,OST],
        [4.79,'meldet',sitz,OST],[5.49,'horcht',sitz,OST],[5.92,'alarm',sitz,OST],[6.38,'sieht',sitz,OST],
        [7.05,'horcht',sitz,OST],[7.38,'alarm',sitz,OST],[8,'meldet',sitz,OST],[9.1,'alarm',sitz,OST],
        [9.58,'sieht',sitz,OST],[10.23,'alarm',sitz,OST],[12.35,'sieht',sitz,OST],[14,'fuehrt',sitz,OST],
        [23.38,'fuehrt',sitz,OST],[23.58,'staunen',sitz,OST],[25.56,'fuehrt',sitz,OST],[27.83,'staunen',sitz,OST],
        [28.21,'bremst',sitz,OST],[28.73,'reisst',sitz,OST],[29.21,'bremst',sitz,OST],
        [29.46,'greift',sitz,OST],[29.69,'greift',sitz,OST],[30.13,'staunen',sitz,OST],
        [46,'fuehrt',sitz,OST],[50,'bremst',sitz,OST],[52.15,'fuehrt',sitz,OST],[53,'staunen',sitz,OST],
        [53.76,'gerade',[-1.43,0,-1.04],.25],[54.1,'gerade',[-1.52,0,-1.03],0]],route(A.t).a,0,0,(p,t)=>{
          // Erst die Strecke, dann die rote Tafel. Der Ruck trifft den
          // Körper vor dem Kopf, die linke Hand bleibt am Bremshebel.
          const stutz=stoss(5.83,6.12,6.45,t)+.7*stoss(9,9.24,9.72,t);
          const blick=stoss(6.26,6.88,7.44,t)+stoss(8.7,9.12,10.36,t);
          const last=stoss(28.61,29.26,30.27,t);
          const zug=last*(window.ATEM175?.brace[Math.min(119,Math.floor(Math.max(0,t-28.78)*86))]??0);
          p.h[0]+=.076*last;p.s[0]+=.153*last+.058*zug;p.s[1]-=.092*last;
          p.k[0]-=.12*zug;
          p.s[0]+=.091*stutz;p.h[3]-=.088*stutz;
          // Blick zum Signal, Gegenbewegung bei der Bremsung. Der Griff bleibt durch die IK fixiert.
          const warnung=stoss(5.44,5.76,6.16,t);
          p.k[1]-=.162*warnung;
          p.k[0]+=.076*warnung;
          p.s[2]+=.085*stutz-.032*warnung;
          p.k[0]-=.088*stoss(5.98,6.27,6.66,t);
          p.k[0]-=.133*stutz;p.k[1]-=.18*blick;p.s[1]-=.083*blick;
        });
    }
    const M=[0,0,-1.03],weg=[[54.1,'gerade',M,0],[54.8,'gerade',M,0],
      [55.44,'fangen',[.015,0,-.196],-.105],[55.83,'stolpert',[.02,0,.48],-.225],
      [56.19,'fangen',[-.032,0,1.023],-.492],[56.59,'stolpert',[-.194,0,1.509],-1.19],
      [56.91,'blickkontakt',[-.323,0,1.65],-1.54],[57.38,'befreit',[-.29,0,1.65],-1.576],
      [58.22,'blickkontakt',[-.34,0,1.65],-1.57],[58.95,'befreit',[-.316,0,1.65],-1.57],
      [59.24,'lehnen',[-.43,0,1.65],-1.62],[59.67,'haelt',[-.454,0,1.65],-1.59],
      [60.59,'lehnen',[-.433,0,1.65],-1.58],[62.73,'haelt',[-.44,0,1.65],-1.59],[65,'haelt',[-.44,0,1.65],-1.59]];
    // Schritte im Bahnsteigsystem. Während der Stützphase bleibt das Ziel
    // im Raum stehen. Nur der freie Fuß bekommt einen Bogen über die Schwelle.
    const tritte=[
      [[54.8,.12,-.98],[55.24,.134,-.421],[56.02,.198,.996],[56.77,-.285,1.754]],
      [[54.8,-.12,-1.08],[55.64,-.115,.292],[56.42,-.266,1.418],[57.08,-.196,1.50]]
    ];
    function fussPlan(p,L,t,ort,w,dauer){
      const x=Math.sin(w),z=Math.cos(w);
      for(const [j,l] of L.entries()){
        let i=1;
        while(i<l.length-1&&t>l[i][0])i++;
        const [an,a,b]=l[i-1],[ab,c,d]=l[i],u=rampe(Math.max(an,ab-dauer),ab,t);
        const dx=a+(c-a)*u-ort.x,dz=b+(d-b)*u-ort.z,luft=Math.sin(u*Math.PI);
        p[j?'fr':'fl']=[x*dx+z*dz,z*dx-x*dz,.099+.155*luft,.52*luft];
        p.h[2]-=.026*(1-luft);
        p.h[1]+=(j?1:-1)*.037*luft;
      }
    }
    const ausstieg=(v,dt,A)=>spiele(v,A.t,weg,1,Y,(p,t,ort,w)=>{
      fussPlan(p,tritte,t,ort,w,.43);
      // Sie prüft erst seine Hände. Beim Wiedersehen folgt der Blick.
      const hand=stoss(56.86,57.47,58.4,t),seufzen=stoss(58.53,59.16,60.73,t);
      p.k[0]+=.193*hand-.081*seufzen;p.s[0]+=.082*hand;
      p.h[3]+=.056*seufzen;p.s[2]-=.05*seufzen;
      if(t<56.82){
        const g=rampe(54.78,55.22,t)*rampe(56.82,56.43,t);
        p.s[1]+=.145*g*Math.sin((t-54.91)*8.21);
        p.k[1]-=.17*g;
      }
    });
    const dreh=mira;
    const abfangen=[[55.2,'warten',[-1.14,.018,2],2.42],[55.72,'warten',[-1.223,0,1.894],2.03],
      [56.19,'fangen',[-1.107,0,1.771],1.788],[56.58,'blickkontakt',[-.97,0,1.66],1.61],
      [56.88,'atemlos',[-1.043,0,1.66],1.59],[57.44,'blickkontakt',[-1.026,0,1.66],1.591],
      [58.47,'atemlos',[-1.035,0,1.66],1.57],[59.27,'blickkontakt',[-1.015,0,1.66],1.57],
      [59.69,'lehnen',[-.902,0,1.65],1.56],[60.12,'haelt',[-.85,0,1.65],1.565],
      [61.6,'lehnen',[-.841,0,1.65],1.568],[62.36,'haelt',[-.858,0,1.65],1.551],[65,'haelt',[-.86,0,1.65],1.57]];
    const stuetz=[[[55.2,-1.195,1.82],[56.48,-.795,1.467],[59.88,-.719,1.457]],
      [[55.2,-1.34,2.1],[56.92,-1.177,1.821],[60.24,-1.022,1.81]]];
    const retten=(v,dt,A)=>spiele(v,A.t,abfangen,1,Y,(p,t,ort,w)=>{
      fussPlan(p,stuetz,t,ort,w,.39);
      const zittern=.013*rampe(60,58.8,t);
      const atem=stoss(56.97,57.72,58.96,t);
      p.s[0]+=.109*atem;p.k[0]+=.13*atem;
      p.s[1]-=.059*stoss(58.14,58.64,59.48,t);
      p.hr[2]+=zittern*Math.sin(37*t);p.hl[2]+=zittern*Math.sin(34*t);
    });
    // Beiden Sohlen bleibt auf der Frontstufe Platz. Die eigentliche Last
    // läuft vom Zug durch Hüfte und Brust und erst dann zu den Armen.
    const nase=[.443,.111,-1.42];
    const abschuss=[24.18,24.63,25.49,25.92,26.73,27.1];
    const fuesse={fl:[.149,.276,.101,0],fr:[-.118,-.27,.102,0]};
    pose('abrollen','rolle',{b:0,h:[.034,.01,.64,.41,.13,-.15],hl:[.12,.34,.43],hr:[-.34,-.54,1.04],...fuesse});
    pose('feder','landet',{h:[.082,.074,.401,.48,.21,.08],hl:[.226,.32,.073],hr:[-.36,-.46,.92],s:[.55,-.24,.05],...fuesse});
    pose('zielen','stand',{h:[-.055,-.068,.66,.1,-.38,-.13],hl:[.016,.26,1.234],hr:[.06,-.53,.929],s:[.16,-.18,.03],k:[-.23,.48],...fuesse});
    pose('zug','stand',{h:[0,0,.802,-.04,0,0],hl:[.245,.49,1.26],hr:[.25,-.495,1.191],k:[.09,.08],s:[.08,0,0],...fuesse});
    const netz=[[21.86,'springt',[2,5,-1],-OST],[22.75,'rolle',[.84,2.4,-1.37],-OST],
      [23.19,'abrollen',[.523,.87,-1.42],-OST],[23.36,'abrollen',nase,-OST],
      [23.49,'feder',nase,-OST],[23.72,'abrollen',nase,-OST],[24.02,'zielen',nase,-OST]];
    // Höhe, Auslage, Schulterdrehung und führendes Bein wechseln pro Wurf.
    const wuerfe=[
      [.423,.52,1.583,.048,.077,.78,.18,.27], [.366,.548,1.264,-.01,.102,.69,.07,.39],
      [.318,.604,1.146,.035,.114,.59,.22,.38], [.393,.44,1.66,.044,.063,.831,.07,.23],
      [.425,.41,1.407,.024,.061,.704,.11,.41], [.327,.558,1.52,-.014,.098,.758,.05,.33]
    ];
    wuerfe.forEach(([x,z,y,vor,quer,hoehe,neig,dreh],i)=>{
      const s=i%2?-1:1, t=abschuss[i],arm=s>0?'hl':'hr',gegen=s>0?'hr':'hl';
      const n='wurf'+i;
      pose(n,'zug',{h:[vor,s*quer,hoehe,neig,s*dreh,.083*s],s:[.064,s*.214,-.036*s],
        [arm]:[x,z*s,y],[gegen]:[.102,-s*(.316+.043*i),1.16+.125*Math.cos(i*2)],k:[-.16-(y-1.35)*.39,.31*s]});
      pose(n+'ein','zug',{h:[-.023,-s*.038,hoehe-.069,.085,-s*.18,-s*.056],
        [arm]:[.168,s*.273,1.076+.067*(i%3)],[gegen]:[.233,-s*.514,1.18+.081*Math.sin(i)],k:[-.035,s*.37]});
      if(i)netz.push([t-.166,n+'ein',nase,-OST]);
      netz.push([t,n,nase,-OST],[t+.101,n,nase,-OST]);
      if(i===1||i===3)netz.push([t+.416,'zug',nase,-OST]);
    });
    pose('stemmtNetz','zug',{h:[.008,0,.824,.015,0,0],hl:[.24,.52,1.31],hr:[.2,-.515,1.25]});
    pose('loest','zug',{h:[-.044,.04,.68,.26,.198,.064],s:[.21,.13,0],hl:[.35,.364,1.012],hr:[.238,-.327,.93],k:[-.36,.23]});
    pose('abstoss','abrollen',{h:[-.019,.015,.52,.35,.37,.11],hl:[.21,.42,.49],hr:[-.28,-.43,.88],k:[-.32,.38]});
    netz.push([27.42,'stemmtNetz',nase,-OST],[52.87,'stemmtNetz',nase,-OST],[53.145,'loest',nase,-OST],
      [53.32,'abstoss',nase,-OST],[53.52,'springt',[.605,.674,-.823],-1.04],[53.72,'rolle',[.071,.91,.233],-.645],
      [54.036,'abrollen',[-1.28,.025,1.51],.11],[54.145,'landet',[-1.28,.025,1.51],.14],
      [54.43,'fangen',[-1.963,.038,1.91],1.61],[54.98,'warten',[-2.65,.018,2],2.42],[55.2,'warten',[-2.66,.018,2],2.42]);
    function gegenZug(p,t){
      if(t<24.42||t>=53.12)return;
      const last=seilzug(t), brust=seilzug(t-.051)*rampe(53.12,53,t);
      const rueck=stoss(27.27,27.62,28.06,t), blick=stoss(27.41,27.89,29.89,t);
      p.s[2]+=.085*last*Math.sin(5.1*t);
      p.k[0]+=.053*last*Math.sin(5.1*t-.46);
      p.h[0]-=.153*last;
      p.h[1]+=.061*last*Math.sin(3.35*t)+.042*rueck;
      p.h[2]-=.228*last+.07*rueck;
      p.h[3]-=.407*brust; p.s[0]+=.16*last;
      p.s[1]+=.145*blick-.071*last*Math.sin(t*5);
      p.k[1]+=.32*blick; p.k[0]+=.127*brust;
      // Der rechte Fuß rutscht unter dem dritten Zug. Er hebt zum Umsetzen ab.
      const korr=rampe(27.31,27.57,t)-rampe(27.77,28.04,t);
      p.fr[0]-=.079*korr;
      p.fr[2]+=.085*stoss(27.75,27.88,28.04,t);
      for(const s of [-1,1]){
        const a=s>0?p.hl:p.hr;
        const wackel=.009*Math.sin(t*31+s)*last;
        a[0]+=.027*brust;
        a[1]+=s*(.074*brust+wackel);
        a[2]+=-.235*last+wackel+s*.082*brust*Math.cos(t*3);
      }
    }
    function salto(v,dt,A){
      if(A.t>=55.2)return retten(v,dt,A);
      mitfahrt(v,A.t,netz,route(A.t).a,0,0,gegenZug);
    }
    // Kobalt federt mit beiden Ellbogen ab, bevor er den Schub erhöht.
    pose('druck','stand',{b:0,h:[0,0,.866,.58,0,0],hl:[.712,.281,1.136],hr:[.712,-.281,1.136],
      fl:[-.67,.18,.47,1.13],fr:[-.51,-.19,.28,.98],s:[.11,0,0],k:[-.635,0]});
    pose('schub','druck',{h:[-.016,0,.864,.97,.036,-.018],s:[.055,-.045,0],k:[-.9,.049],fl:[-.799,.15,.713,1.41],fr:[-.744,-.174,.582,1.21]});
    const druck=[-.733,.067,0];
    const schub=[[20.12,'schub',[-4.5,2.91,.735],OST],[20.69,'schub',[-1.749,.688,.18],OST],
      [20.94,'druck',druck,OST],[21.21,'druck',druck,OST],[21.77,'schub',druck,OST],
      [22.05,'druck',druck,OST],[22.41,'schub',druck,OST],[28,'druck',druck,OST],
      [34,'schub',druck,OST],[44,'druck',druck,OST],[51,'schub',druck,OST],
      [51.47,'druck',druck,OST],[52.45,'schub',druck,OST],[54,'druck',druck,OST]];
    const kobalt=(v,dt,A)=>{
      const t=A.t,r=route(t),f=wagen(r,1);
      const dr=anprall(t), folge=anprall(t-.079);
      mitfahrt(v,t,schub,r.b+.182*dr*Math.cos(f.w-Math.PI),r.z-.182*dr*Math.sin(f.w-Math.PI),f.w-Math.PI,p=>{
        p.h[0]-=.031*dr; p.h[1]-=.078*dr; p.h[2]-=.184*dr;
        p.h[3]-=.182*dr; p.h[4]+=.136*dr; p.h[5]-=.11*folge;
        p.s[0]+=.39*folge;p.s[1]-=.147*dr;
        p.k[0]+=.256*folge;p.k[1]+=.16*dr;
        p.fl[0]+=.304*folge;p.fl[1]+=.122*dr;p.fl[2]-=.326*folge;
        p.fr[0]+=.112*dr;p.fr[1]-=.098*dr;p.fr[2]+=.144*folge;
      });
    };
    pose('laden','speer',{b:0,h:[0,.048,.672,.24,-.26,.104],hr:[.219,-.422,1.03],hl:[.343,.292,.81],k:[-.44,.208]});
    pose('ruft','speer',{b:0,h:[-.06,.05,.856,-.148,-.33,0],hl:[.136,.473,1.283],hr:[.285,-.39,1.721],k:[-.53,.192]});
    pose('entzug','speer',{hl:[.14,.795,1.71],hr:[.13,-.796,1.69],k:[-.274,.02],s:[-.15,0,-.045],h:[0,0,.96,-.14,0,.02],fl:[.12,.22,.05,.79],fr:[-.26,-.21,.19,1.05]});
    pose('erdung','entzug',{hl:[.239,.21,1.054],hr:[.261,-.282,1.17],h:[.065,-.047,.847,.287,-.165,.068],
      fl:[.211,.163,.481,.42],fr:[-.452,-.21,.116,1.3],k:[.148,.13],s:[.28,.02,0]});
    const orkan=rolle([31.51,'kniet',[2.7,.1,2.7],-.67],[32.31,'speer',[2.7,0,2.7],-.62],[32.72,'laden',[2.7,0,2.7],-.78],
      [33.21,'ruft',[2.7,.01,2.7],-.71],[33.65,'hochSpeer',[2.7,.38,2.7],-.621],
      [34.35,'entzug',[2.7,2.84,2.7],-.03],[35.21,'ruft',[2.7,4.145,2.7],.216],
      [35.73,'entzug',[2.7,4.91,2.7],.087],[36.78,'entzug',[2.7,5.25,2.7],.08],
      [37.56,'hochSpeer',[2.7,4.25,2.7],.23],[37.99,'erdung',[2.7,2.319,2.7],-.22],
      [38.32,'speer',[2.7,.01,2.7],-.47],[38.44,'kniet',[2.7,.01,2.7],-.47],[38.95,'laden',[2.7,0,2.7],-.58],[39.43,'speer',[2.7,0,2.7],-.64]);
    pose('anker','bogen',{h:[-.026,-.036,.825,.015,-.539,-.036],k:[-.036,.408],s:[.015,-.119,0]});
    pose('nachschuss','bogen',{h:[-.04,-.05,.828,-.047,-.533,-.01],hr:[-.066,-.318,1.462],hl:[.53,.335,1.43],s:[.005,-.1,.015],k:[.025,.336]});
    const schuss=rolle([39,'kniet',[3,0,3.8],1.84],[39.79,'bogen',[3,0,3.8],1.84],[41.18,'anker',[3,0,3.8],1.86],
      [47.36,'anker',[3,0,3.8],1.86],[47.484,'nachschuss',[3,0,3.8],1.87],[47.83,'bogen',[3,0,3.8],1.89],[48.58,'gerade',[3,0,3.8],1.9],[50,'schau',[3,0,3.8],2.31]);
    const fels=(v,dt,A)=>{
      const t=A.t,r=route(t),f=stemmen(t),s=stemmen(t-.074);
      // Erst geht das Gewicht auf das vorstehende Bein. Beim Abfangen
      // sinkt das Becken ein, der Rücken richtet sich zeitversetzt auf.
      const last=(x)=>rampe(x-.14,x,t)*(1-rampe(x,x+.42,t));
      const einsinken=last(43.86)+.77*last(45.03)+.36*last(46.43);
      const druck=(1-f)*.008*Math.sin(t*23);
      mitfahrt(v,t,[[42.3,'last',[0,0,0],0],[54,'heben',[0,0,0],0]],-5,-7.11,0,p=>{
        p.h=[-.036-.055*(1-f)+einsinken*.028,.051*Math.sin(t*3)*(1-f),.564+.32*f-.073*einsinken,.185-.164*f+.086*einsinken,.064*(1-s),druck-.037*einsinken];
        p.s=[.113-.16*s+.047*last(45.12),.055*(1-f)+.062*einsinken,-.044*(1-f)+.027*einsinken];
        p.k=[-.46+.223*f+druck,-.16*(1-f)];
        p.fl=[.157,.259,.103,0];p.fr=[-.212,-.251,.103,0];
        p.hl=[.047,.323,r.druckHoehe-.064];p.hr=[.048,-.323,r.druckHoehe-.064];
        if(t>52.52){
          // Erst übernimmt der Fels, dann lässt jeder Arm einzeln los. Die Beine
          // federn ein, der Kopf folgt und bleibt beim ersten Atemzug noch unten.
          const links=rampe(52.52,52.89,t),rechts=rampe(52.638,53.01,t);
          const sack=rampe(52.68,53.08,t)-.15*rampe(53.08,53.37,t);
          const kopf=rampe(52.63,53.13,t),ausatmen=stoss(52.81,53.16,53.52,t);
          p.h[0]-=.058*sack;p.h[2]-=.327*sack;p.h[3]+=.358*sack;
          p.s[0]+=.201*sack+.044*ausatmen;p.s[1]+=.236*(links-rechts);
          p.k[0]+=.713*kopf;p.k[1]-=.117*kopf;
          for(const [hand,u,seite] of [[p.hl,links,1],[p.hr,rechts,-1]]){
            hand[0]+=.34*Math.sin(Math.PI*u)+(.209+.051*seite)*u;
            hand[1]+=seite*(.121*Math.sin(Math.PI*u)-.062*u);
            hand[2]-=(r.druckHoehe-.064-(seite>0?.51:.357))*u;
          }
        }
      });
      v.root.position.y+=r.hub-1.738-r.druckHoehe;v.root.updateMatrixWorld(true);
    };
    const reihe = { sehne: [-143.2, -3.0], kobalt: [-142.5, -1.5], salto: [-141.75, 0], orkan: [-142.5, 1.55], basalt: [-143.2, 3.25] }, inReihe = (n, h) => (v, t) => { const q = [reihe[n][0], 54.41, -97 + reihe[n][1]], w = OST - reihe[n][1] * .09; const versatz=.20*Math.abs(reihe[n][1]), start=n==='salto'?'introKauert':n==='basalt'?'warten':n==='orkan'?'speer':'gerade';
      spiele(v,t,[[-.36,start,q,w-.31],[.82+versatz,h,q,w],[3.16,h,q,w],[5,h,q,w+.12]],1,0,(p,t)=>{
        const atem=Math.sin(2.6*t+reihe[n][1]), blick=stoss(.73,1.36,2.72,t-versatz);
        p.k[1]+=.31*blick*(n==='salto'?1:-1);p.s[1]+=.085*blick;
        p.h[1]+=.021*atem;p.hr[2]+=.042*atem;p.hl[0]-=.036*atem;
      }); };
    const fest=(von,bis,auf,aufBis,f=43,g=f,roll=0)=>({art:'fest',von,bis,auf,aufBis,fov:[f,g],roll:[roll,-.4*roll],hand:.13});
    const rad=([x,y,z],[a,b,c])=>[x+a,y+b,z+c];
    const kabine={mira:dreh}, notruf={salto:ansTelefon};
    const licht={az:.25,hoch:.57,kraft:1.35,farbe:0xffd5a5,fuell:.79};
    const set=(stellt,kamera,x={})=>({bahn:true,platz:0,stadt:[0,Y,1.35],stellt,kamera,licht,...x});
    const dach=kamera=>({stadt:ort,platz:0,stellt:notruf,kamera,licht:{...licht,az:1.65,farbe:0xffebdc}});
    const alle={...kabine,salto,kobalt}, ziel=V(12,Y+.74,1.28);
    const bogen=ab=>({bogen:t=>({kampf:true,zielt:t+ab<47.36,frei:t+ab>=47.51,los:t+ab>=47.36&&t+ab<47.51,nachhalten:t+ab>=47.36&&t+ab<47.51,inHand:true,spann:rampe(39.81,41.39,t+ab),ziel,kant:.075+.175*rampe(41.24,39.46,ab+t)+.119*stoss(47.36,47.51,47.72,ab+t),sofort:t+ab<39.96})});
    const szenen=[
      { ab: 0, ...set(kabine,fest([-23,5.6,22],[-13,3.8,14],[1,4,-21],[-2,2,-16],52,46,-.038)) },
      { ab: 1.26, ...set(kabine,fest([10,-.27,1.9],[3.3,.77,.15],[-1,.81,-1.42],[-.28,1.06,-1.42],43,49,-.035),{fahrt:beiA}) },
      { ab: 2.67, ...dach(fest(rad(ort,[1.65,1.54,1.172]),rad(ort,[.893,1.58,1.09]),rad(ort,[.04,1.465,0]),rad(ort,[.079,1.506,0]),31,27)) },
      { ab: 5.1, ...set(kabine,fest([-.15,1.309,-.56],[-.52,1.265,-.79],[-1.366,1.243,-1.49],[-1.414,1.26,-1.486],32,29),{fahrt:beiA}) },
      { ab: 7.52, ...set(kabine,fest([-2.29,1.37,-1.51],[-3.14,1.42,-1.42],[-6.74,1.12,-1.48],[-7.54,1.17,-1.39],62,56,.042),{fahrt:beiA}) },
      { ab: 9.02, ...set(kabine,fest([-1.472,1.37,-.36],[-1.149,1.198,-.477],[-.434,1.118,-.623],[-.433,1.141,-.612],42,34),{fahrt:beiA}) },
      { ab: 10.37, ...set(kabine,fest([-10,.58,.791],[-4.53,.967,-1.023],[1,.81,-1.46],[.38,1.026,-1.38],45,39,-.038),{fahrt:beiB}) },
      { ab: 12.35, ...dach(fest(rad(ort,[1.076,1.64,1.12]),rad(ort,[2.76,1.18,1.17]),rad(ort,[.07,1.52,0]),rad(ort,[.06,1.27,0]),33,42)) },
      { ab: 15.5, spuren: [T1(4.35, 1, { sohle: .9, tempo: [[0, 1], [1.05, .62], [1.4, .8]] })], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'schaut', von: [-139.46, 55.74, -89.27], bis: [-139.27, 55.43, -87.77], breit: .1, auf: [.5, 0, .7], aufBis: [.34, 0, .67], fov: [62, 66], hand: .5 } },
      { ab: 16.57, spuren: [T1(5.41, .92)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [3.57, -2.63, 1.356], abBis: [-1.26, -3.58, .38], auf: [.314, 0, .719], fov: [66, 62], hand: .6, roll: [-.05, .08] } },
      { ab: 18.9, spuren: [T1(8.95, .95)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [5.6, -2.0, -.4], abBis: [3.4, 1.9, .5], auf: [-1.2, 0, 1.0], fov: [56, 50], hand: .5, roll: [.06, -.05] } },
      { ab: 20.48, ...set({...kabine,kobalt},fest([-3.14,1.983,1.741],[-1.479,1.066,.33],[-1.06,1.592,-1.42],[-.508,1.046,-1.42],46,39,.047),{fahrt:beiB}) },
      { ab: 22.44, ...set({...kabine,salto},fest([4.16,3.816,2.84],[2.216,.738,1.419],[.42,4.14,-1.41],[.385,.904,-1.42],57,39,.047),{fahrt:beiA}) },
      { ab: 24.05, ...set(alle,fest([2.875,.86,-.286],[3.561,1.13,-2.636],[.34,1.062,-1.41],[.36,.988,-1.42],42,39),{fahrt:beiA}) },
      { ab: 25.7, ...set(alle,fest([4.391,1.458,-3.887],[2.477,.741,-3.18],[.212,1.082,-1.426],[.355,1.12,-1.41],51,41,.038),{fahrt:beiA}) },
      { ab: 27.64, ...set(alle,fest([1.69,.776,.98],[1.036,1.028,.304],[.34,.94,-1.488],[.413,1.223,-1.469],44,39),{fahrt:beiA}) },
      { ab: 29, ...set(alle,fest([-.26,1.147,-2.558],[-.401,1.426,-2.386],[-1.13,.99,-1.667],[-1.275,1.14,-1.583],37,42),{fahrt:beiA}) },
      { ab: 30.42, ...set(alle,fest([2.81,1.69,-1.43],[4.24,1.53,-1.47],[7,1.21,-1.47],[8,1.16,-1.49],58,54,-.055),{fahrt:beiB}) },
      { ab: 31.97, ...set({...alle,orkan},fest([.17,.791,4.369],[1.357,2.49,5.543],[2.7,.922,2.7],[2.7,2.146,2.7],39,51,.031),{speer:true}) },
      { ab: 34.11, ...set({...alle,orkan},fest([6.22,3.16,8.514],[.171,5.445,7.038],[2.7,3.009,2.691],[2.7,5.781,2.7],57,43,.044),{speer:true}) },
      { ab: 35.77, ...set({...alle,orkan},fest([.85,5.95,5.741],[4.553,6.78,4.974],[2.7,6.347,2.7],[2.71,6.29,2.72],43,46,-.047),{speer:true}) },
      { ab: 37.67, ...set({...alle,orkan},fest([4.887,4.253,6.265],[1.117,.829,5.279],[2.7,3.353,2.7],[2.7,.567,2.7],61,41),{speer:true}) },
      { ab: 39.29, ...set({...alle,sehne:schuss},fest([4.795,.858,5.775],[3.088,1.616,5.454],[3.264,1.066,3.809],[3.372,1.381,3.697],44,40),bogen(39.29)) },
      { ab: 41.55, ...set({...alle,sehne:schuss},fest([13,20,40],[9,17,35],[9,.94,-1.42],[8,.53,-1.42],54,51,-.018),bogen(41.55)) },
      { ab: 42.64, ...set({...alle,sehne:schuss},fest([1.62,2.98,-12],[-.72,1.67,-14.5],[-5,-1.3,-8.34],[-5,-2.61,-8.34],53,46,.063),bogen(42.64)) },
      { ab: 43.34, ...set({...alle,basalt:fels,sehne:schuss},fest([-6.799,-5.057,-4.72],[-4.11,-4.944,-4.56],[-5,-4.742,-7.001],[-5,-3.96,-7.09],52,44,-.035),bogen(43.34)) },
      { ab: 45.59, ...set({...alle,basalt:fels,sehne:schuss},fest([-2.528,-4.806,-4.275],[-3.14,-3.298,-4.261],[-5,-4.281,-7.026],[-5,-2.289,-7.15],43,45,.03),bogen(45.59)) },
      { ab: 47, ...set({...alle,sehne:schuss},fest([2.84,1.554,5.048],[3.55,1.59,5.147],[3.264,1.354,3.783],[3.72,1.379,3.625],46,41,-.058),bogen(47)) },
      { ab: 47.45, ...set({...alle,sehne:schuss},{...fest([-.94,.287,1.24],[-1.06,.371,.48],[.121,0,-.076],[.27,-.036,-.1],36,44,-.066),pfeil:true},bogen(47.45)) },
      { ab: 47.77, ...set(alle,fest([9.549,1.526,2.597],[10.49,.79,2.26],[12,.72,1.29],[12,.58,1.17],39,41)) },
      { ab: 48.57, ...set(alle,fest([8,3.68,6.41],[6,2.13,5.49],[14,.12,-1.65],[8,.43,-2.94],54,48)) },
      { ab: 49.86, ...set({...alle,basalt:fels},fest([4.17,15.92,4.19],[-3.63,11.44,-.08],[2.8,.47,-4.21],[-1.11,.64,-4.57],55,51,.079)) },
      { ab: 51.96, ...set({...alle,basalt:fels,sehne:schuss},fest([-7.81,2.57,-4.93],[-13.55,1.59,-4.825],[-1.7,1.13,-5.17],[-5.47,1.18,-5.6],63,58,.077)) },
      { ab: 52.51, ...set({...alle,basalt:fels},fest([-3.95,-3.23,-4.13],[-4.37,-2.61,-4.82],[-5,-2.396,-7.11],[-5,-2.74,-7.04],45,39,.019)) },
      { ab: 53.43, ...set(alle,fest([4.81,1.22,5.82],[.81,1.49,4.26],[1.36,1.45,-.446],[-.49,1.15,.84],48,43,.03)) },
      { ab: 56.53, ...set({...kabine,salto:retten},fest([-1.85,1.407,2.79],[-1.634,1.477,2.516],[-.515,1.445,1.65],[-.482,1.49,1.65],28,25)) },
      { ab: 59.53, ...set({...kabine,salto:retten},fest([.061,1.546,2.936],[-.175,1.334,3.194],[-.64,1.375,1.625],[-.661,1.344,1.658],36,34)) },
      { ab: 61.91, ...set({...kabine,salto:retten},fest([-.475,1.568,3.687],[-1.459,1.209,5.689],[-.68,1.31,1.66],[-.668,1.146,1.643],39,40)) },
      { ab: 63.6, stadt: [-142, 54.4, -97], platz: 0, spuren: [], speer: true, bogen: () => ({ frei: true, inHand: true }), licht: { az: .7, hoch: .35, kraft: 1.35, farbe: 0xffc39a, fuell: 1.35 }, stellt: { salto: inReihe('salto', 'introLauert'), kobalt: inReihe('kobalt', 'introHuefte'), sehne: inReihe('sehne', 'introLaessig'), orkan: inReihe('orkan', 'introHaelt'), basalt: inReihe('basalt', 'introBreit') }, kamera: { art: 'fest', von: [-139.61, 55.37, -96.13], bis: [-138.26, 55.59, -97.1], auf: [-142.4, 55.35, -96.4], aufBis: [-142.4, 55.85, -96.95], fov: [60, 59], hand: .25 } },
      { ab: 68.6, spuren: [], stadt: [-125, 0, 54], platz: S, stellt: { salto: (v, t) => spiele(v, t, [[0, 'gerade', [-125, 0, 54.2], 0], [9, 'gerade', [-125, 0, 54.2], 0]]) }, kamera: { art: 'fest', von: [-125, 60, -18], bis: [-125, 2.9, 48.6], auf: [-122, 40, 60], aufBis: [-125, 1.5, 54.2], fov: [58, 58], hand: .1 } }];
    // Nur an einer freien Seite um den Blickpunkt fahren. Enge Kabinen
    // bleiben auf geraden Bahnen, damit die Kamera keine Wände streift.
    const boegen={0:[.5,1.42,1.38],20.48:[.21,-.19,.47],24.05:[.44,-.18,.21],
      25.7:[.37,-.16,-.44],34.11:[.15,-.13,.53],35.77:[.16,-.687,.56],
      39.29:[.19,.18,.24],45.59:[.38,.14,-.143],49.86:[-.38,.34,1.08],56.53:[-.16,.052,.09]};
    for(const z of szenen)if(z.bahn){
      if(z.ab===5.1 || z.ab===56.53)z.kamera.fokus='mira';
      if(boegen[z.ab])z.kamera.bogenfahrt=boegen[z.ab];
      if(z.ab===41.55 || z.ab===49.86)z.kamera.breite=2;
      z.kamera.bl=z.ab===41.55||z.ab===0||z.ab===49.86?0:.32;
    }
    // Gegenstrom. Die Figuren und der Ton laufen auf der gemeinsamen Uhr.
    // Ein Schnitt setzt weder die Greifhand noch den Sehnenzug zurück.
    const schnitt=(ab,von,bis,auf,aufBis,f,g,roll=0)=>{
      const z=szenen.find(z=>z.ab===ab);
      Object.assign(z.kamera,fest(von,bis,auf,aufBis,f,g,roll));
    };
    schnitt(0,[-38,13,28],[-15,5,17],[2,2,-19],[-2,1,-11],49,43,-.019);
    schnitt(1.26,[11.8,-.52,2.77],[3.1,.37,-.29],[-1,.89,-1.34],[-.29,.95,-1.47],46,56,-.029);
    schnitt(2.67,rad(ort,[1.42,1.43,.95]),rad(ort,[.58,1.6,1.05]),rad(ort,[.05,1.454,0]),rad(ort,[.04,1.537,0]),32,26);
    schnitt(5.1,[-.39,1.31,-.67],[-.62,1.37,-.899],[-1.42,1.25,-1.44],[-1.45,1.28,-1.45],32,26);
    schnitt(7.52,[-2.63,1.01,-1.65],[-4.7,1.47,-1.32],[-7.88,1.22,-1.52],[-9.2,1.26,-1.59],64,55,.018);
    schnitt(10.37,[-10,-.13,-3.45],[-4.5,.85,-2.14],[.54,1.03,-1.49],[.14,.91,-1.42],45,46,.045);
    schnitt(12.35,rad(ort,[.72,1.57,1.1]),rad(ort,[3.36,.74,1.59]),rad(ort,[.04,1.5,0]),rad(ort,[.13,1.18,0]),28,40);
    // Am Dach bleibt die Bewegung in der Sprungachse.
    Object.assign(szenen.find(z=>z.ab===16.57).kamera,{ab:[2.91,-2.37,1.1],abBis:[-1.6,-2.62,.14],auf:[.15,0,.81],fov:[55,48],roll:[-.038,.02]});
    Object.assign(szenen.find(z=>z.ab===18.9).kamera,{ab:[4.12,-1.95,-.91],abBis:[2.92,1.63,.37],auf:[-.46,0,.97],fov:[51,44]});
    schnitt(20.48,[-3.4,1.4,1.6],[-1.26,.53,.42],[-.9,1.57,-1.38],[-.49,.97,-1.41],44,47,.043);
    schnitt(22.44,[5.8,4.76,3.8],[2.65,.78,1.49],[.42,4.19,-1.41],[.36,.93,-1.46],55,37,-.035);
    schnitt(24.05,[2.96,.28,-.43],[2.65,.86,-2.42],[.4,1,-1.41],[.4,1.12,-1.41],45,37,.015);
    schnitt(25.7,[4.62,2.23,-3.22],[2.28,.64,-2.36],[.28,1.12,-1.49],[.38,1.08,-1.35],46,39,.016);
    schnitt(27.64,[2.04,1.41,.63],[.78,1.07,.11],[.31,1.15,-1.39],[.37,1.25,-1.44],40,34,-.024);
    schnitt(29,[-.38,1.03,-2.55],[-.62,1.38,-2.28],[-1.14,.987,-1.67],[-1.29,1.19,-1.54],36,36);
    schnitt(30.42,[3.4,1.86,-1.91],[5.41,1.46,-1.28],[7.82,1.18,-1.54],[9.1,1.12,-1.4],54,57,-.031);
    schnitt(31.97,[.08,.24,4.14],[1.23,1.68,5.25],[2.69,.87,2.69],[2.67,2.15,2.71],39,49,.028);
    schnitt(34.11,[6.8,2.42,8.52],[-.38,5.84,6.51],[2.68,2.98,2.72],[2.7,5.79,2.71],53,42,.038);
    schnitt(35.77,[1.11,5.61,4.84],[4.32,6.86,5.22],[2.69,6.42,2.74],[2.7,6.21,2.73],44,46,-.028);
    schnitt(37.67,[5.64,4.86,6.29],[1.35,.32,5.44],[2.67,3.47,2.76],[2.7,.74,2.71],57,44,.03);
    schnitt(39.29,[4.49,1.138,5.62],[3.46,1.55,5.21],[3.248,1.172,3.815],[3.315,1.38,3.72],42,37);
    schnitt(41.55,[14,14,39],[8,11,33],[8,.89,-1.38],[7,.59,-1.84],48,45,-.009);
    schnitt(42.64,[1.12,2.8,-12.63],[-1.2,.46,-12.7],[-5,-1.35,-8.34],[-5,-2.7,-8.3],55,45,.038);
    schnitt(43.34,[-6.94,-5.7,-4.93],[-3.59,-5.5,-4.53],[-5,-4.68,-7.12],[-5,-4,-7.09],53,40,-.022);
    schnitt(45.59,[-2.2,-4.05,-4.59],[-3.68,-2.9,-4.85],[-5,-4.22,-7.05],[-5,-2.4,-7.05],45,43,.018);
    schnitt(47,[3.06,1.59,5.13],[3.54,1.47,5.08],[3.26,1.38,3.78],[3.74,1.4,3.62],42,40,-.021);
    schnitt(48.57,[7.85,2.7,5.01],[3.2,1.28,4.23],[14,.1,-1.7],[7,.5,-3.06],52,49,.021);
    schnitt(49.86,[6.51,19.5,4.58],[-4.86,10.48,-.41],[3,.45,-4.17],[-1.4,.51,-4.53],54,53,.037);
    schnitt(51.96,[-7.85,1.9,-4.05],[-13.55,1.4,-4.35],[-1.93,1.18,-5.02],[-5.47,1.12,-5.61],59,54,.034);
    schnitt(52.51,[-3.43,-3.62,-4.47],[-4.49,-2.97,-4.84],[-5,-2.38,-7.08],[-5,-2.72,-7.12],47,39,.019);
    schnitt(53.43,[5.52,1.01,4.31],[.58,1.36,3.84],[1.44,1.14,-.38],[-.5,1.1,.86],48,45,.02);
    schnitt(56.53,[-1.63,1.468,2.67],[-1.18,1.474,2.656],[-.5,1.461,1.65],[-.48,1.479,1.65],29,25);
    schnitt(59.53,[-.09,1.42,2.93],[-.36,1.43,3.06],[-.61,1.39,1.64],[-.64,1.38,1.65],35,33);
    schnitt(61.91,[-.39,1.33,3.4],[-1.89,1.42,6.07],[-.64,1.32,1.64],[-.68,1.14,1.65],39,42);
    schnitt(63.6,[-139.1,55.23,-95.583],[-137.82,54.88,-97.42],[-142.35,55.3,-96.33],[-142.46,55.54,-97.0],54,52);
    // Neue Detailansichten. Die Kamera folgt dem Wagen, die Hand bleibt am gleichen Hebel.
    szenen.push(
      {ab:6.78,...set(kabine,fest([-.48,1.39,-2.39],[-.61,1.29,-2.25],[-1.08,1.02,-1.69],[-1.09,1.019,-1.69],34,32),{fahrt:beiA})},
      {ab:28.55,...set(alle,fest([-.53,1.48,-2.32],[-.69,1.3,-2.24],[-1.15,.975,-1.69],[-1.21,.962,-1.69],34,31),{fahrt:beiA})},
      {ab:40.76,...set({...alle,sehne:schuss},fest([4.18,1.47,4.86],[4.19,1.43,4.62],[3.24,1.36,3.78],[3.29,1.35,3.69],32,34),bogen(40.76))},
      {ab:50.97,...set({...alle,basalt:fels},fest([.09,1.36,2.11],[-1.2,.99,1.72],[.4,1.08,-3.96],[-1.18,1.04,-4.6],61,57,.009))}
    );
    szenen.sort((a,b)=>a.ab-b.ab);
    for(const z of szenen){
      const k=z.kamera;
      k.fahrt190=[2.67,5.1,6.78,9.02,28.55,29,39.29,40.76,56.53,59.53,61.91,63.6].includes(z.ab)?'ruhe':
        [16.57,18.9,22.44,34.11,37.67,47.45,48.57,49.86,50.97,51.96].includes(z.ab)?'zug':'impuls';
      if(k.fahrt190==='ruhe'){k.hand=.028;k.bl=z.bahn?.43:k.bl;}
      if(z.ab===50.97 || z.ab===63.6)k.breite=1.86;
      if(z.ab===50.97 || z.ab===41.55)k.bl=0;
    }
    for(let i=0;i<szenen.length;i++)szenen[i].bis=szenen[i+1]?.ab??DAUER;
    const schall=(a,b,c)=>(I,A,o,X)=>{ X.noise(a,b,c); };
    const stof=(k)=>(I,A,o,X)=>{
      o.wirkung.ruck(.21*k);X.noise(.12,.18*k,1550); X.noise(.27,.29*k,0,{tp:630});
      X.tone(88,.32,'sine',.37*k,.31);
    };
    const faden=(I,A,o,X)=>{if(X.thwip)X.thwip();else X.web?.()};
    // Radsätze, Materialspannung und Relais. Nach dem Ausschalten der
    // Motoren bleibt kurz nur das Laufgeräusch der Wagen.
    const schienenstoss=k=>(I,A,o,X)=>{
      X.noise(.104,.125*k,0,{tp:1400});
      X.tone(116,.134,'sine',.107*k,.35);
      X.noise(.073,.104*k,0,{tp:1780,bei:.106});
    };
    const brueckenlast=k=>(I,A,o,X)=>{
      X.noise(.49,.24*k,0,{tp:288});
      X.noise(.264,.085*k,1993,{bei:.079});
      X.tone(62,.57,'sine',.196*k,.61);
    };

    return {
      dauer:DAUER, szenen, route, abschuss, abzweig, wagen, uhr:.925, hoehe:Y, platz:S, radius:31, logoAb:65.16,
      aufbau:o=>window.CITY_NACHTLINIE(T,o,Y),
      uhrTakt:t=>(.925+.337*weich((t-62.8)/6.43))%1,
      blende:t=>Math.max(1-weich(t/.51),weich((t-63.28)/.32)*(1-weich((t-63.6)/.49))),
      ganoven:{},
      titel:[[.27,2.18,'EAST RIVER','Kraftwerk  /  01:32 Uhr','#ffa94b'],[5.21,2.22,'MIRA','Zugfahrerin der U1 · Saltos Schwester','#ffdb95'],
        [10.45,1.71,'GEGENZUG','U2 · Dasselbe Gleis','#ffae52']],
      text:[
        [2.99,1.788,"SALTO","#77eaff","Hey, Mira. Was ist los?"],
        [5.16,3.41,"MIRA","#ffdc95","Du, die Bremse greift nicht. Ich hab den ganzen Zug voll Leute."],
        [8.95,2.979,"MIRA","#ffdc95","Da kommt uns einer entgegen. Auf meinem Gleis!"],
        [12.27,2.385,"SALTO","#77eaff","Bleib dran, ja? Ich komm zu dir."],
        [16.2,3.927,"SALTO","#77eaff","Kobalt, du nimmst den zweiten Zug. Ich kümmere mich um Mira."],
        [20.5,2.107,"KOBALT","#ffbf63","Ich hab ihn. Der schiebt mich zurück!"],
        [27.83,2.382,"SALTO","#77eaff","Mira, jetzt! Zieh noch mal!"],
        [32.06,2.885,"ORKAN","#c5a6ff","Die Motoren laufen noch. Ich zieh den Strom ab."],
        [37.96,0.693,"ORKAN","#c5a6ff","Jetzt!"],
        [39.51,3.4,"SEHNE","#c1fe63","Die Weiche krieg ich. Aber da fehlt ein Stück Brücke!"],
        [44.24,2.244,"BASALT","#ff925b","Ich halt sie! Schieß schon!"],
        [48.4,1.645,"SEHNE","#c1fe63","Der Weg ist frei!"],
        [52.22,2.02,"KOBALT","#ffbf63","Wir sind durch. Beide Züge."],
        [56.81,2.509,"MIRA","#ffdc95","Hey. Ich bin doch da. Du zitterst ja."],
        [59.56,2.305,"SALTO","#77eaff","Ich dachte schon, ich … ach, komm her."]
      ],
      musik:t=>t<21.8?'film':t<31.75?'kampf':t<48.65?'boss':'film',
      ereignis:[
        [.13,(I,A,o,X)=>{X.noise(4,.07,0,{tp:428}); X.tone(56,2.54,'sine',.048,.82)}],
        ...[1.42,1.63,2.41,2.62].map(t=>[t,(I,A,o,X)=>X.tone(770,.115,'sine',.049,1.08)]),
        [1.32,schienenstoss(1.05)],[1.84,schienenstoss(.88)],[2.37,schienenstoss(.63)],
        [5.92,schienenstoss(.47)],[6.58,schienenstoss(.52)],[7.53,schall(1.45,.132,590)],
        [7.71,schienenstoss(.88)],[8.46,schienenstoss(.71)],
        [9.07,schall(2.42,.09,1400)],[10.43,(I,A,o,X)=>{for(const f of [238,311])X.tone(f,.91,'sawtooth',.021,.94)}],
        [15.85,schall(1.37,.094,620)],[20.59,schall(2.07,.116,990)],[20.97,stof(.89)],
        [22.57,schall(.74,.11,510)],[23.36,stof(1.06)],...abschuss.map(t=>[t,faden]),
        [26.11,schienenstoss(.57)],[26.98,schienenstoss(.52)],
        [27.51,schall(2.57,.097,1802)],[29.24,stof(.52)],[30.43,schall(1.53,.129,540)],
        [33.37,schall(1.29,.116,920)],[34.6,stof(.66)],[35.14,schall(2.88,.173,1960)],[35.86,brueckenlast(.95)],[36.16,schall(.42,.074,3020)],
        [36.93,(I,A,o,X)=>{X.noise(.089,.138,3440);X.tone(149,.55,'triangle',.117,.23)}],
        [37.53,schienenstoss(.61)],[38.31,stof(1.5)],
        [41.68,schall(1.8,.145,270)],[42.69,stof(.93)],[43.42,brueckenlast(.75)],[44.74,stof(.96)],[45.19,brueckenlast(.65)],[45.89,schall(1.03,.158,170)],[46.92,stof(1.07)],
        [47.36,(I,A,o,X)=>{X.noise(.212,.21,1630);X.tone(795,.51,'triangle',.053,.39)}],
        [47.865,(I,A,o,X)=>{X.noise(.156,.18,2244);X.tone(1457,.56,'sine',.054,.94)}],
        [48.35,stof(.52)],[48.58,schienenstoss(.95)],[49.16,schienenstoss(.62)],
        [49.87,schall(2.51,.17,530)],[50.18,schienenstoss(.69)],[50.96,schienenstoss(.86)],
        [51.22,stof(.69)],[51.63,schienenstoss(1.2)],[51.97,schall(1.41,.145,1310)],
        [52.54,brueckenlast(.82)],[53.3,schienenstoss(.4)],
        [54.1,stof(.39)],[54.38,schall(.59,.088,960)],[55.28,stof(.18)],[55.784,stof(.17)],[56.26,stof(.12)],
        [64.45,(I,A,o)=>o.musik('titel')]
      ].sort((a,b)=>a[0]-b[0])
    };
  };
  let HAL = null; window.CITY_INTROBUCH.haltung = () => HAL; window.CITY_INTROBUCH.setzeHaltung = (h) => { HAL = h; };
  /* Hier steht der Spieler danach */
  window.CITY_INTROBUCH.ENDE = { x: -125, y: null, z: 54.2, blick: 0, zeit: .262 };
})();
