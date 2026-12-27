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
    function spiele(v,t,L,atem=1,basis=0){
      const f=spur(L,t), P={geh:0,quer:0,b:f(r=>H[r[1]].b||0)};
      for(const [k,l] of [['h',6],['s',3],['k',2],['hl',3],['hr',3],['fl',4],['fr',4]]){
        P[k]=Array.from({length:l},(_,i)=>f(r=>H[r[1]][k]?.[i]||0));
      }
      const q=atem*Math.sin(t*2.7+v.root.id)*(1-P.b);
      P.h[2]+=.006*q; P.s[0]+=.019*q; P.k[1]+=.024*q;
      P.hl[2]+=.009*q; P.hr[2]+=.009*q; P.kopf=P.k;
      v.marionette(P,V(f(r=>r[2][0]),basis+f(r=>r[2][1]),f(r=>r[2][2])),f(r=>r[3]),1);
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
      return {a,b,z:abzweig(b),hub:-2.36*(1-weich(klemm((t-44.69)/2.28,0,1))),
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
    function mitfahrt(v,t,L,x,z=0,w=0){
      spiele(v,t,L,.67,Y);
      const p=v.root.position,u=p.x,d=p.z;
      p.x=x+u*Math.cos(w)+d*Math.sin(w);p.z=z+d*Math.cos(w)-u*Math.sin(w);
      v.root.rotation.y+=w;v.root.updateMatrixWorld(true);
    }
    pose('fuehrt','notruf',{h:[0,0,.604,.05,0,0],fl:[.43,.18,.135,.02],fr:[.372,-.184,.12,.02],
      hl:[.488,.265,1.015],hr:[.42,-.22,.96],k:[.083,0]});
    pose('meldet','fuehrt',{hr:[.05,-.164,1.18],k:[.087,-.19],s:[.03,-.08,-.06]});
    pose('sieht','meldet',{k:[-.067,.062],s:[.16,.06,-.035]});
    pose('bremst','fuehrt',{h:[.05,0,.656,.24,0,0],s:[.16,0,0],hl:[.27,.262,.97],hr:[.38,.054,1.01],k:[-.24,0]});
    const sitz=[-1.52,0,-1.45];
    function mira(v,dt,A){
      if(A.t>=54.1)return ausstieg(v,dt,A);
      mitfahrt(v,A.t,[[0,'fuehrt',sitz,OST],[1.3,'meldet',sitz,OST],[5.3,'meldet',sitz,OST],
        [6.9,'sieht',sitz,OST],[8,'meldet',sitz,OST],[9.1,'sieht',sitz,OST],[12.35,'sieht',sitz,OST],
        [14,'fuehrt',sitz,OST],[28.1,'fuehrt',sitz,OST],[29.21,'bremst',sitz,OST],[30.4,'fuehrt',sitz,OST],
        [46,'fuehrt',sitz,OST],[50,'bremst',sitz,OST],[52.15,'fuehrt',sitz,OST],[53,'fuehrt',sitz,OST],
        [53.76,'gerade',[-1.43,0,-1.04],.25],[54.1,'gerade',[-1.52,0,-1.03],0]],route(A.t).a);
    }
    const M=[0,0,-1.03], ausstieg=rolle([54.1,'gerade',M,0],[54.8,'gerade',M,0],
      [55.6,'fangen',[0,0,.278],-.27],[56.24,'fangen',[0,0,1.17],-.92],[56.86,'befreit',[-.28,0,1.65],-1.42],
      [59.22,'befreit',[-.32,0,1.65],-1.55],[60,'umarmt',[-.453,0,1.65],-1.57],[65,'umarmt',[-.453,0,1.65],-1.57]);
    const dreh=(v,t,A)=>{
      mira(v,t,A);
      if(A.t>54.8 && A.t<56.86){
        // Schritte von der Schwelle auf den Bahnsteig. Laufen mit Weg statt auf der Stelle.
        const u=(A.t-54.8)/2.06, phase=4*Math.PI*u, a=Math.sin(u*Math.PI);
        for(const [i,s] of [[1,'left'],[-1,'right']]){
          const B=v.knochen, x=Math.sin(phase)*i, y=Math.max(0,i*Math.cos(phase));
          B[s+'upleg'].rotateX(-.48*x*a); B[s+'leg'].rotateX(.66*y*a); B[s+'foot'].rotateX((.32*x-.39*y)*a);
        }
        v.root.position.y+=a*(.02+.025*Math.cos(phase*2));v.root.updateMatrixWorld(true);
      }
    };
    const retten=rolle(
      [55.2,'fangen',[-1.14,0,2],2.42],[56.75,'befreit',[-1.01,0,1.66],1.61],[59.22,'befreit',[-1.01,0,1.66],1.57],
      [60,'umarmt',[-.845,0,1.65],1.57],[65,'umarmt',[-.845,0,1.65],1.57]);
    pose('wirftL','stand',{h:[.034,0,.756,.17,-.18,.08],hl:[.56,.54,1.54],hr:[.06,-.32,1.18],k:[-.2,.45],fl:[.32,.28,.1],fr:[-.22,-.28,.11]});
    pose('wirftR','wirftL',{h:[.064,0,.75,.19,.23,-.074],hl:[.12,.33,1.16],hr:[.56,-.56,1.52],k:[-.18,-.42]});
    pose('ziehtFest','wirftL',{h:[-.086,0,.65,-.28,0,0],hl:[.28,.57,1.11],hr:[.28,-.57,1.09],k:[.15,.03],s:[.03,.11,.08]});
    pose('haeltFest','ziehtFest',{h:[-.113,0,.53,-.42,.09,.04],hl:[.21,.52,.95],hr:[.17,-.54,.99],s:[.27,-.11,-.06]});
    const nase=[.398,.115,-1.42];
    const netz=[[21.86,'springt',[2,5,-1],-OST],[22.75,'rolle',[.84,2.4,-1.37],-OST],
      [23.38,'landet',nase,-OST],[23.81,'duckt',nase,-OST],[24.25,'wirftL',nase,-OST],[24.72,'wirftR',nase,-OST],
      [25.1,'ziehtFest',nase,-OST],[25.55,'wirftL',nase,-OST],[25.98,'wirftR',nase,-OST],
      [26.34,'ziehtFest',nase,-OST],[26.8,'wirftL',nase,-OST],[27.16,'wirftR',nase,-OST],
      [27.59,'ziehtFest',nase,-OST],[28.68,'haeltFest',nase,-OST],[29.92,'ziehtFest',nase,-OST],
      [32,'haeltFest',nase,-OST],[37,'ziehtFest',nase,-OST],[44,'haeltFest',nase,-OST],[51,'ziehtFest',nase,-OST],
      [52.53,'haeltFest',nase,-OST],[53.21,'landet',nase,-OST],[53.69,'springt',[.21,.81,.04],-1.11],[54.1,'landet',[-1.28,0,1.47],.13],
      [54.6,'stand',[-2.34,0,2.08],1.53],[55.2,'fangen',[-2.66,0,2],2.42]];
    const salto=(v,dt,A)=>A.t>=55.2?retten(v,dt,A):mitfahrt(v,A.t,netz,route(A.t).a);
    pose('druck','stand',{h:[.05,0,.85,.39,0,0],hl:[.675,.328,1.25],hr:[.675,-.328,1.25],
      fl:[-.67,.22,.21,.97],fr:[-.45,-.22,.13,.86],s:[.04,.02,0],k:[-.35,0]});
    pose('schub','druck',{h:[.13,0,.86,.75,0,.08],s:[.12,.02,0],k:[-.74,.14],fl:[-.69,.18,.395,1.27],fr:[-.61,-.21,.36,1.18]});
    const druck=[-.733,.067,0];
    const kobalt=(v,dt,A)=>{
      const r=route(A.t), f=wagen(r,1);
      mitfahrt(v,A.t,[[20.12,'schub',[-4.5,2.91,.735],OST],[20.96,'druck',druck,OST],[21.52,'schub',druck,OST],
       [22.7,'druck',druck,OST],[27,'schub',druck,OST],[32,'druck',druck,OST],[38,'schub',druck,OST],
       [46,'druck',druck,OST],[51,'schub',druck,OST],[52.54,'druck',druck,OST],[54,'schub',druck,OST]],r.b,r.z,f.w-Math.PI);
    };
    pose('entzug','speer',{hl:[.14,.795,1.71],hr:[.13,-.796,1.69],k:[-.43,.02],s:[-.15,0,-.045],h:[0,0,.96,-.14,0,.02],fl:[.12,.22,.05,.79],fr:[-.26,-.21,.19,1.05]});
    const orkan=rolle([31.51,'kniet',[2.7,.1,2.7],-.67],[32.5,'speer',[2.7,0,2.7],-.62],[33.65,'hochSpeer',[2.7,.38,2.7],-.87],
      [35.34,'entzug',[2.7,4.24,2.7],-.16],[36.78,'entzug',[2.7,5.25,2.7],.08],[37.56,'hochSpeer',[2.7,4.25,2.7],.23],
      [38.32,'kniet',[2.7,0,2.7],-.47],[39.43,'speer',[2.7,0,2.7],-.64]);
    const schuss=rolle([39,'kniet',[3,0,3.8],1.84],[40.35,'bogen',[3,0,3.8],1.84],[47.68,'bogen',[3,0,3.8],1.84],
       [48.3,'gerade',[3,0,3.8],1.9],[50,'schau',[3,0,3.8],2.31]);
    const fels=(v,dt,A)=>{
      const r=route(A.t);
      mitfahrt(v,A.t,[[42.3,'kniet',[0,0,0],.05],[43.86,'last',[0,0,0],.11],[45.56,'stemmen',[0,0,0],-.16],
        [46.97,'heben',[0,0,0],-.05],[54,'heben',[0,0,0],-.05]],-5,-6.97);
      v.root.position.y+=r.hub-3.13-.49*weich(klemm((A.t-43.86)/3.11,0,1));v.root.updateMatrixWorld(true);
    };
    const reihe = { sehne: [-143.2, -3.0], kobalt: [-142.5, -1.5], salto: [-141.75, 0], orkan: [-142.5, 1.55], basalt: [-143.2, 3.25] }, inReihe = (n, h) => (v, t) => { const q = [reihe[n][0], 54.41, -97 + reihe[n][1]], w = OST - reihe[n][1] * .09; spiele(v, t + reihe[n][1], [[-9, h, q, w], [20, h, q, w]]); };
    const fest=(von,bis,auf,aufBis,f=43,g=f,roll=0)=>({art:'fest',von,bis,auf,aufBis,fov:[f,g],roll:[roll,-.4*roll],hand:.13});
    const rad=([x,y,z],[a,b,c])=>[x+a,y+b,z+c];
    const kabine={mira:dreh}, notruf={salto:ansTelefon};
    const licht={az:.25,hoch:.57,kraft:1.35,farbe:0xffd5a5,fuell:.79};
    const set=(stellt,kamera,x={})=>({bahn:true,platz:0,stadt:[0,Y,1.35],stellt,kamera,licht,...x});
    const dach=kamera=>({stadt:ort,platz:0,stellt:notruf,kamera,licht:{...licht,az:1.65,farbe:0xffebdc}});
    const alle={...kabine,salto,kobalt}, ziel=V(12,Y+.74,1.28);
    const bogen=ab=>({bogen:t=>({kampf:true,zielt:t+ab<47.36,frei:t+ab>=47.36,los:t+ab>=47.36,inHand:true,spann:weich(klemm((t+ab-39.82)/2.21,0,1)),ziel,kant:.065,sofort:t+ab<39.96})});
    const szenen=[
      { ab: 0, ...set(kabine,fest([19,12,39],[-5,7,24],[0,6,-14],[-4,5,-14],52,49,.028)) },
      { ab: 1.26, ...set(kabine,fest([7,.58,4.9],[4.4,1.17,1.3],[-1,1,-1.42],[-.9,.99,-1.44],51,48),{fahrt:beiA}) },
      { ab: 2.67, ...dach(fest(rad(ort,[1.65,1.54,1.172]),rad(ort,[.893,1.58,1.09]),rad(ort,[.04,1.465,0]),rad(ort,[.079,1.506,0]),31,27)) },
      { ab: 5.1, ...set(kabine,fest([.39,1.28,-.38],[-.38,1.39,-.64],[-1.49,1.058,-1.42],[-1.46,1.136,-1.42],43,39),{fahrt:beiA}) },
      { ab: 7.52, ...set(kabine,fest([-2.29,1.37,-1.51],[-3.14,1.42,-1.42],[-6.74,1.12,-1.48],[-7.54,1.17,-1.39],62,56,.042),{fahrt:beiA}) },
      { ab: 9.02, ...set(kabine,fest([-2.07,1.49,-.93],[-1.65,1.37,-.76],[-.46,1.18,-.97],[-.41,1.16,-.727],48,34),{fahrt:beiA}) },
      { ab: 10.37, ...set(kabine,fest([-7.8,1.98,3.32],[-4.15,1.02,1.895],[1,1.11,-1.46],[.38,1.28,-1.38],44,36,-.043),{fahrt:beiB}) },
      { ab: 12.35, ...dach(fest(rad(ort,[1.076,1.64,1.12]),rad(ort,[2.76,1.18,1.17]),rad(ort,[.07,1.52,0]),rad(ort,[.06,1.27,0]),33,42)) },
      { ab: 15.5, spuren: [T1(4.35, 1, { sohle: .9, tempo: [[0, 1], [1.05, .62], [1.4, .8]] })], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'schaut', von: [-139.46, 55.74, -89.27], bis: [-139.27, 55.43, -87.77], breit: .1, auf: [.5, 0, .7], aufBis: [.34, 0, .67], fov: [62, 66], hand: .5 } },
      { ab: 16.57, spuren: [T1(5.41, .92)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [3.57, -2.63, 1.356], abBis: [-1.26, -3.58, .38], auf: [.314, 0, .719], fov: [66, 62], hand: .6, roll: [-.05, .08] } },
      { ab: 18.9, spuren: [T1(8.95, .95)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [5.6, -2.0, -.4], abBis: [3.4, 1.9, .5], auf: [-1.2, 0, 1.0], fov: [56, 50], hand: .5, roll: [.06, -.05] } },
      { ab: 20.48, ...set({...kabine,kobalt},fest([-6,2.4,2.88],[-2.81,.94,.13],[-1.42,1.9,-1.45],[-.44,1.08,-1.41],47,42,.083),{fahrt:beiB}) },
      { ab: 22.44, ...set({...kabine,salto},fest([4.76,3.8,3.64],[1.81,.87,2.47],[.42,3.48,-1.41],[.26,.93,-1.42],58,43,.101),{fahrt:beiA}) },
      { ab: 24.05, ...set(alle,fest([3.34,1.06,-.66],[3.58,1.24,-3.18],[.24,1.12,-1.41],[.19,1.08,-1.52],43,49),{fahrt:beiA}) },
      { ab: 25.7, ...set(alle,fest([9,4.87,7.27],[7.25,4.36,5.73],[-6,1.45,-1.47],[-4.8,1.18,-1.57],61,55,.07),{fahrt:beiA}) },
      { ab: 27.64, ...set(alle,fest([.96,.79,.78],[.95,1.27,.12],[.04,1.16,-1.48],[.09,1.22,-1.49],44,37),{fahrt:beiA}) },
      { ab: 29, ...set(alle,fest([-.27,.93,-2.53],[-.46,1.39,-2.55],[-1.095,.91,-1.59],[-1.26,1.05,-1.52],44,39),{fahrt:beiA}) },
      { ab: 30.42, ...set(alle,fest([2.81,1.69,-1.43],[4.24,1.53,-1.47],[7,1.21,-1.47],[8,1.16,-1.49],58,54,-.055),{fahrt:beiB}) },
      { ab: 31.97, ...set({...alle,orkan},fest([.24,.83,4.24],[3.37,2.31,5.89],[2.7,.98,2.7],[2.7,2.21,2.7],41,50,-.05),{speer:true}) },
      { ab: 34.11, ...set({...alle,orkan},fest([10,8,21],[-4,10,19],[2.7,3,-2],[2.7,4.85,-3],53,50,.046),{speer:true}) },
      { ab: 35.77, ...set({...alle,orkan},fest([17,28,69],[13,26.5,60],[15,2,-2],[14,2,-3],43,42),{speer:true}) },
      { ab: 37.67, ...set({...alle,orkan},fest([4.32,3.54,8.35],[.137,.71,6.74],[2.7,2.32,2.7],[2.7,.39,2.7],62,54),{speer:true}) },
      { ab: 39.29, ...set({...alle,sehne:schuss},fest([4.85,1.16,6.33],[4.61,1.54,6.13],[3.22,1.19,3.86],[3.21,1.37,3.74],42,38),bogen(39.29)) },
      { ab: 41.55, ...set({...alle,sehne:schuss},fest([3,5,-12],[-.72,2.5,-14.5],[-5,-1.3,-8.34],[-5,-2.6,-8.34],54,48,.09),bogen(41.55)) },
      { ab: 43.34, ...set({...alle,basalt:fels,sehne:schuss},fest([-7.75,-4.76,-4.34],[-4.13,-4.77,-4.575],[-5,-4.21,-6.96],[-5,-3.72,-6.96],49,44,-.068),bogen(43.34)) },
      { ab: 45.59, ...set({...alle,basalt:fels,sehne:schuss},fest([-.93,-4.46,-3.69],[-2.3,-1.27,-3.89],[-5,-3.28,-7.21],[-5,-1.57,-7.46],52,47,.067),bogen(45.59)) },
      { ab: 47, ...set({...alle,sehne:schuss},fest([1.557,1.67,4.56],[3.25,1.68,4.52],[5.83,1.183,3.14],[11.74,.787,1.363],39,28,-.058),bogen(47)) },
      { ab: 47.77, ...set(alle,fest([10.24,1.18,2.41],[10.49,.79,2.26],[12,.72,1.29],[12,.58,1.17],39,41)) },
      { ab: 48.57, ...set(alle,fest([8,3.68,6.41],[6,2.13,5.49],[14,.12,-1.65],[8,.43,-2.94],54,48)) },
      { ab: 49.86, ...set({...alle,basalt:fels},fest([1.58,20.44,.78],[-.8,15.95,-.43],[2,0,-4.47],[-.4,0,-4.69],51,48,.053)) },
      { ab: 51.96, ...set({...alle,basalt:fels,sehne:schuss},fest([-7.81,2.57,-4.93],[-13.55,1.59,-4.825],[-1.7,1.13,-5.17],[-5.47,1.18,-5.6],63,58,.077)) },
      { ab: 53.43, ...set(alle,fest([4.81,1.22,5.82],[.81,1.49,4.26],[1.36,1.45,-.446],[-.49,1.15,.84],48,43,.03)) },
      { ab: 56.53, ...set({...kabine,salto:retten},fest([-1.535,1.497,2.615],[-1.334,1.552,2.646],[-.433,1.452,1.639],[-.443,1.485,1.647],34,31)) },
      { ab: 59.53, ...set({...kabine,salto:retten},fest([.369,1.596,2.716],[.016,1.365,3.192],[-.734,1.464,1.625],[-.673,1.418,1.641],32,34)) },
      { ab: 61.91, ...set({...kabine,salto:retten},fest([-.475,1.568,3.687],[-1.459,1.209,5.689],[-.68,1.31,1.66],[-.668,1.146,1.643],39,40)) },
      { ab: 63.6, stadt: [-142, 54.4, -97], platz: 0, spuren: [], speer: true, bogen: () => ({ frei: true, inHand: true }), licht: { az: .7, hoch: .35, kraft: 1.35, farbe: 0xffc39a, fuell: 1.35 }, stellt: { salto: inReihe('salto', 'introLauert'), kobalt: inReihe('kobalt', 'introHuefte'), sehne: inReihe('sehne', 'introLaessig'), orkan: inReihe('orkan', 'introHaelt'), basalt: inReihe('basalt', 'introBreit') }, kamera: { art: 'fest', von: [-139.61, 55.37, -96.13], bis: [-138.26, 55.59, -97.1], auf: [-142.4, 55.35, -96.4], aufBis: [-142.4, 55.85, -96.95], fov: [60, 59], hand: .25 } },
      { ab: 68.6, spuren: [], stadt: [-125, 0, 54], platz: S, stellt: { salto: (v, t) => spiele(v, t, [[0, 'gerade', [-125, 0, 54.2], 0], [9, 'gerade', [-125, 0, 54.2], 0]]) }, kamera: { art: 'fest', von: [-125, 60, -18], bis: [-125, 2.9, 48.6], auf: [-122, 40, 60], aufBis: [-125, 1.5, 54.2], fov: [58, 58], hand: .1 } }];
    for(let i=0;i<szenen.length;i++)szenen[i].bis=szenen[i+1]?.ab??DAUER;
    const schall=(a,b,c)=>(I,A,o,X)=>{ X.noise(a,b,c); };
    const stof=(k)=>(I,A,o,X)=>{
      o.wirkung.ruck(.21*k);X.noise(.12,.18*k,1550); X.noise(.27,.29*k,0,{tp:630});
      X.tone(88,.32,'sine',.37*k,.31);
    };
    const faden=(I,A,o,X)=>{if(X.thwip)X.thwip();else X.web?.()};
    return {
      dauer:DAUER, szenen, route, abzweig, wagen, uhr:.925, hoehe:Y, platz:S, radius:31, logoAb:65.16,
      aufbau:o=>window.CITY_NACHTLINIE(T,o,Y),
      uhrTakt:t=>(.925+.337*weich((t-62.8)/6.43))%1,
      blende:t=>Math.max(1-weich(t/.51),weich((t-63.28)/.32)*(1-weich((t-63.6)/.49))),
      ganoven:{},
      titel:[[.27,2.18,'EAST RIVER','Kraftwerk  /  01:32 Uhr','#ffa94b'],[5.21,2.22,'MIRA','Zugfahrerin der U1 · Saltos Schwester','#ffdb95'],
        [10.45,1.71,'GEGENZUG','U2 · Dasselbe Gleis','#ffae52'],[16.12,1.81,'SALTO','Netz und Tempo','#77eaff'],
        [20.63,1.69,'KOBALT','Flug und Technik','#ffbf63'],[32.13,1.87,'ORKAN','Blitz und Donner','#c5a6ff'],
        [39.5,1.86,'SEHNE','Pfeil und Bogen','#c1fe63'],[43.69,1.89,'BASALT','Stein und Glut','#ff925b']],
      text:[
        [2.99,2.009,"SALTO","#77eaff","Hey, ich bin's. Ist alles okay?"],
        [5.16,3.648,"MIRA","#ffdc95","Die Bremse greift nicht. Ich hab den ganzen Zug voll Leute."],
        [8.95,2.949,"MIRA","#ffdc95","Da kommt uns einer entgegen! Direkt vorm Kraftwerk."],
        [12.27,2.164,"SALTO","#77eaff","Ja, bleib dran, ich bin gleich bei dir."],
        [16.2,3.712,"SALTO","#77eaff","Kobalt, nimm den Gegenzug. Ich brems Miras Bahn."],
        [20.5,2.215,"KOBALT","#ffbf63","Bin schon dran. Der schiebt mich weg!"],
        [27.83,2.28,"SALTO","#77eaff","Mira, zieh die Bremse noch mal!"],
        [32.06,2.77,"ORKAN","#c5a6ff","Die Motoren ziehen noch Strom. Ich nehm ihn raus."],
        [37.96,0.715,"ORKAN","#c5a6ff","Jetzt!"],
        [39.51,3.225,"SEHNE","#c1fe63","Ich krieg die Weiche rum. Aber die Brücke da hinten …"],
        [44.24,2.029,"BASALT","#ff925b","Ich heb sie an. Stell die Weiche!"],
        [48.4,1.475,"SEHNE","#c1fe63","Die Weiche ist um!"],
        [52.22,1.8,"KOBALT","#ffbf63","Wir kommen durch!"],
        [56.94,2.33,"MIRA","#ffdc95","Hey, ich bin doch da. Du zitterst ja."],
        [59.56,2.624,"SALTO","#77eaff","Ja, ich hab mir echt Sorgen gemacht."]
      ],
      musik:t=>t<21.8?'film':t<31.75?'kampf':t<48.65?'boss':'film',
      ereignis:[
        [.13,(I,A,o,X)=>{X.noise(4,.07,0,{tp:428}); X.tone(56,2.54,'sine',.048,.82)}],
        ...[1.42,1.63,2.41,2.62].map(t=>[t,(I,A,o,X)=>X.tone(770,.115,'sine',.049,1.08)]),
        [9.07,schall(2.42,.09,1400)],[10.43,(I,A,o,X)=>{for(const f of [238,311])X.tone(f,.91,'sawtooth',.021,.94)}],
        [15.85,schall(1.37,.094,620)],[20.59,schall(2.07,.116,990)],[20.97,stof(.89)],
        [22.57,schall(.74,.11,510)],[23.36,stof(1.06)],...[24.2,24.65,25.51,25.94,26.75,27.12].map(t=>[t,faden]),
        [27.51,schall(2.57,.097,1802)],[29.24,stof(.52)],[30.43,schall(1.53,.129,540)],
        [33.37,schall(1.29,.116,920)],[34.6,stof(.66)],[35.14,schall(2.88,.173,1960)],[38.31,stof(1.5)],
        [41.68,schall(1.8,.145,270)],[42.69,stof(.93)],[44.74,stof(.96)],[45.89,schall(1.03,.158,170)],[46.92,stof(1.07)],
        [47.36,(I,A,o,X)=>{X.noise(.212,.21,1630);X.tone(795,.51,'triangle',.053,.39)}],
        [47.865,(I,A,o,X)=>{X.noise(.156,.18,2244);X.tone(1457,.56,'sine',.054,.94)}],
        [48.35,stof(.52)],[49.87,schall(2.51,.17,530)],[51.22,stof(.69)],[51.97,schall(1.41,.145,1310)],
        [54.1,stof(.39)],[54.38,schall(.59,.088,960)],[55.28,stof(.18)],[55.784,stof(.17)],[56.26,stof(.12)],
        [64.45,(I,A,o)=>o.musik('titel')]
      ]
    };
  };
  let HAL = null; window.CITY_INTROBUCH.haltung = () => HAL; window.CITY_INTROBUCH.setzeHaltung = (h) => { HAL = h; };
  /* Hier steht der Spieler danach */
  window.CITY_INTROBUCH.ENDE = { x: -125, y: null, z: 54.2, blick: 0, zeit: .262 };
})();
