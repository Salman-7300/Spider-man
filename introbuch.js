/* Die letzte Bahn. Regie, Bewegung und Dialoge auf einer Zeitachse.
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
    pose('zugriff','stand',{h:[.03,0,.79,.32,.1,0],hl:[.64,.2,1.26],hr:[.62,.02,1.17],k:[.1,0]});
    pose('schnitt','zugriff',{h:[-.05,0,.828,.115,.06,0],hl:[.441,.143,1.26],hr:[.28,-.091,1.04],s:[.03,.12,.02],k:[.28,-.14]});
    pose('stoss','schnitt',{h:[-.01,0,.732,.16,-.065,.01],s:[.089,.01,-.04],k:[.23,.14]});
    pose('schau','gerade',{s:[-.06,.24,.05],k:[-.26,.38],hl:[.24,.35,.98],hr:[.11,-.33,1.2]});
    pose('stemmen','stand',{hl:[.16,.31,1.86],hr:[.14,-.33,1.85],k:[-.29,.02],h:[-.05,0,.8,-.13,0,0]});
    pose('last','stemmen',{h:[0,0,.595,.04,0,0],hl:[.22,.31,1.55],hr:[.21,-.31,1.55],k:[-.44,0],s:[.07,0,0]});
    pose('heben','stemmen',{h:[0,0,.966,-.04,0,0],hl:[.09,.29,2.035],hr:[.13,-.30,2.03],k:[-.39,.02]});
    pose('flanke','stand',{h:[-.03,0,.81,.05,-.56,.04],hl:[.39,.31,1.38],hr:[-.24,-.56,1.34],s:[.1,-.38,.05],k:[.05,.48]});
    pose('geradeRechts','stand',{h:[.074,0,.876,.175,.42,0],hl:[.18,.27,1.27],hr:[.833,-.02,1.395],s:[.04,.47,.03],k:[-.11,-.67]});
    pose('hinten','stand',{h:[.04,0,.84,-.35,.23,.09],hl:[.13,.37,1.55],hr:[.19,-.31,1.14],s:[-.27,.2,.17],k:[-.3,.35]});
    pose('seite','stand',{h:[-.1,0,.94,-.44,-.1,.38],fl:[-.02,.13,.115,.2],fr:[.772,-.075,1.24,.31],hl:[-.15,.445,1.14],hr:[.19,-.41,1.41],s:[.12,.08,-.2],k:[.26,.08]});
    pose('rolle','springt',{h:[0,0,.9,.42,0,0],fl:[.39,.13,.57,.53],fr:[.37,-.14,.55,.44],hl:[.39,.32,.91],hr:[.43,-.31,.87],k:[.38,0],s:[.32,.08,0]});
    pose('kopftief','rolle',{h:[0,0,.91,2.96,0,0]});
    pose('durch','rolle',{h:[0,0,.89,5.75,0,0]});
    pose('abrollen','landet',{h:H.landet.h.map((x,i)=>i===3?x+Math.PI*2:x)});
    pose('fangen','gerade',{h:[0,0,.84,.04,0,0],hl:[.31,.275,1.37],hr:[.35,-.3,1.25],s:[.12,0,0],k:[-.09,.06]});
    pose('umarmt','gerade',{hl:[.406,.113,1.358],hr:[.39,-.093,1.104],s:[.055,.035,-.08],k:[.08,.41],h:[0,0,.927,0,0,-.116]});
    pose('befreit','gerade',{s:[.05,0,.025],k:[.027,-.17],hr:[.37,-.24,1.36],hl:[.375,.195,1.085]});
    const ort=[-140.95,54.41,-88], ansTelefon=(v,t,A)=>spiele(v,A.t,[
      [0,'lesen',ort,1.17],[2.5,'lesen',ort,1.16],[3.1,'notruf',ort,1.2],[4.4,'horchen',ort,1.33],
      [11.95,'notruf',ort,1.11],[13.2,'horchen',ort,1.32],[14.78,'notruf',ort,1.39],[15.4,'lesen',ort,1.55]]);
    const rolle=(...L)=>(v,t,A)=>spiele(v,A.t,L,1,Y);
    const M=[0,0,-1.03], mira=rolle(
      [0,'lesen',M,.37],[1.14,'notruf',M,.25],[4.53,'notruf',M,.125],[6.62,'horchen',M,.3],[7.31,'notruf',M,.46],
      [8.6,'horchen',M,.7],[12,'notruf',M,.55],[14,'lesen',M,.21],[18,'zugriff',[0,0,-.747],0],
      [25,'gerade',M,.37],[31,'schau',M,.62],[38,'schau',M,.24],[41.85,'schau',M,.1],
      [42.73,'schuetzt',[0,0,-1.34],.05],[50,'kniet',[0,0,-1.36],.05],[51.8,'gerade',M,0],
      [53.5,'schuetzt',[0,0,-1.34],-.16],[54.8,'gerade',M,0],[55.2,'fangen',[0,0,-.46],-.19],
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
    const boese=rolle([0,'schnitt',[2.993,0,.87],-1.64],[10.9,'schnitt',[3.012,0,.87],-1.68],[11.74,'stoss',[2.98,0,.87],-1.44],
      [20,'schnitt',[2.993,0,.87],-1.66],[21.5,'stoss',[2.97,0,.87],-1.69],[22.3,'schau',[2.84,0,1.2],-1.1],
      [22.94,'stand',[2.42,0,1.85],-1.36],[23.58,'stand',[2.31,0,2.1],-1.56],[23.91,'flanke',[2.28,0,2.1],-1.58],
      [24.28,'geradeRechts',[2.165,0,2.10],-1.56],[24.57,'stand',[2.138,0,2.10],-1.57],[24.85,'hinten',[2.19,0,2.11],-1.50],
      [25.32,'stand',[2.35,0,2.13],-1.75],[25.92,'duckt',[2.37,0,2.13],-1.56],[26.24,'stand',[2.4,0,2.1],-1.57],
      [26.43,'hinten',[2.55,.09,2.14],-1.45],[26.9,'fliegt',[3.97,.45,2.26],-1.9],
      [27.47,'liegt',[4.77,0,2.61],-1.65],[27.73,'liegt',[4.96,.053,2.62],-1.74],[28.01,'liegt',[5.03,0,2.63],-1.83]);
    const wache=rolle([0,'stand',[4.38,0,1.75],-.88],[10.4,'introLaessig',[4.18,0,1.73],.52],[11.54,'schau',[4.18,0,1.73],-.59],[20.76,'bossSteht',[4.18,0,1.73],-.92],[21.98,'schau',[4.2,0,1.72],-1.42],[24.15,'schau',[4.15,0,1.71],-.82],
      [26.28,'stand',[4.31,0,1.31],-1.2],[27.82,'duckt',[3.62,0,1.43],-1.22],[28.53,'stand',[3.18,0,1.58],-1.5],
      [29.21,'ausholt',[2.91,0,1.58],-1.44],[29.56,'geradeRechts',[2.7,0,1.58],-1.56],
      [29.82,'gestoppt',[2.76,0,1.55],-1.56],[30.13,'hinten',[2.83,0,1.58],-1.64],
      [30.44,'fliegt',[3.63,.37,1.71],-1.64],[31.22,'liegt',[5.26,0,1.51],-1.1],[31.6,'liegt',[5.64,0,1.55],-1.22]);
    const kampf=rolle([22,'springt',[-2,2.67,2.07],1.57],[22.5,'rolle',[-1.03,1.6,2.07],1.57],[22.82,'kopftief',[-.29,1.15,2.07],1.57],
      [23.07,'durch',[.31,.62,2.07],1.57],[23.39,'abrollen',[.75,0,2.07],1.57]);
    const schlag=rolle([23.39,'landet',[.75,0,2.07],1.57],[23.79,'stand',[1.14,0,2.1],1.57],[24.18,'duckt',[1.19,0,2.11],1.53],
      [24.37,'flanke',[1.22,0,2.12],1.51],[24.67,'geradeRechts',[1.288,0,2.09],1.57],[24.78,'geradeRechts',[1.29,0,2.1],1.57],
      [25.29,'stand',[1.26,0,2.1],1.73],[25.68,'laedt',[1.27,.23,2.1],3.54],[26.02,'rolle',[1.341,.46,2.12],6.78],
      [26.29,'seite',[1.614,.29,2.1],7.85],[26.42,'seite',[1.678,.28,2.1],7.84],[26.85,'springt',[1.702,.21,2.14],8.25],
      [27.21,'landet',[1.63,0,2.16],8.07],[27.81,'schau',[1.61,0,2.28],6.68],[28.6,'ruft',[1.49,0,2.36],7.35],
      [29.05,'greift',[1.39,0,2.38],8.31],[29.67,'zieht',[1.24,0,2.49],8.21],[31.57,'stand',[1.22,0,2.34],8.24]);
    const ko=rolle([26.9,'springt',[.14,3.54,1.54],-.56],[27.5,'introHaelt',[.49,1.52,1.54],-.38],
      [28.14,'landet',[1.45,0,1.54],-.28],[28.59,'gerade',[1.71,0,1.53],-.13],[29.17,'stand',[1.72,0,1.54],1.45],
      [29.55,'schild',[1.85,0,1.55],1.53],[29.78,'flanke',[1.86,0,1.55],1.57],[30.06,'geradeRechts',[2.048,0,1.56],1.57],
      [30.39,'haken',[2.09,.037,1.58],1.47],[30.77,'stand',[2.06,0,1.5],1.57],[31.77,'schau',[1.84,0,1.4],-2.25],
      [32.57,'duckt',[1.47,0,1],-2.57],[33.05,'stemmen',[1.32,0,.835],-3.142],[33.66,'last',[1.32,0,.85],-3.14],
      [34.18,'stemmen',[1.32,0,.85],-3.14],[38,'last',[1.32,0,.85],-3.14],[45.76,'last',[1.32,0,.85],-3.14],
      [47.34,'heben',[1.32,0,.85],-3.14],[48.17,'schau',[1.51,0,1.11],-2.83],[49.1,'gerade',[1.68,0,1.28],-2.55]);
    const fels=rolle([44.49,'landet',[-.7,1.62,1.067],-3.14],[45.21,'landet',[-.7,0,.988],-3.14],[45.85,'last',[-.7,0,.826],-3.14],
      [46.51,'stemmen',[-.7,0,.83],-3.14],[47.57,'heben',[-.7,0,.83],-3.14],[49.41,'stemmen',[-1.09,0,1.02],-3.74],[51,'stand',[-1.59,0,1.08],-4.1]);
    const retten=rolle([31.62,'stand',[-.44,0,2.65],3.11],[34.29,'greift',[-.31,0,1.91],3.07],
      [35.34,'duckt',[-.42,0,2.05],3.49],[38.66,'stand',[-.63,0,2.61],3.04],[48.89,'schau',[.41,0,2.57],3.13],
      [50.31,'stand',[.34,0,2.43],3.13],[51.16,'beideHaende',[.32,0,2.31],3.11],[52.4,'zieht',[.09,0,2.63],3.32],
      [53.04,'greift',[-.17,0,2.47],3.37],[53.72,'zieht',[-.86,0,2.49],3.59],[54.25,'stand',[-1.26,0,2.49],3.28],
      [55.2,'fangen',[-1.14,0,2],2.42],[56.75,'befreit',[-1.01,0,1.66],1.61],[59.22,'befreit',[-1.01,0,1.66],1.57],
      [60,'umarmt',[-.845,0,1.65],1.57],[65,'umarmt',[-.845,0,1.65],1.57]);
    const orkan=rolle([34.63,'speer',[-3.21,.69,2.32],2.2],[35.46,'kniet',[-3.21,0,2.32],2.22],[36.32,'speer',[-3.21,0,2.32],2.24],
      [37.49,'hochSpeer',[-3.21,0,2.32],2.24],[38.28,'speer',[-3.21,0,2.32],2.24],[38.62,'kniet',[-3.21,0,2.32],2.24],[39.88,'speer',[-3.21,0,2.32],2.24]);
    const schuss=rolle([39.35,'kniet',[-3.4,0,4],2.414],[40.35,'bogen',[-3.4,0,4],2.41],[43.21,'bogen',[-3.4,0,4],2.41],[44,'gerade',[-3.4,0,4],2.4]);
    const reihe = { sehne: [-143.2, -3.0], kobalt: [-142.5, -1.5], salto: [-141.75, 0], orkan: [-142.5, 1.55], basalt: [-143.2, 3.25] }, inReihe = (n, h) => (v, t) => { const q = [reihe[n][0], 54.41, -97 + reihe[n][1]], w = OST - reihe[n][1] * .09; spiele(v, t + reihe[n][1], [[-9, h, q, w], [20, h, q, w]]); };
    const fest=(von,bis,auf,aufBis,f=43,g=f,roll=0)=>({art:'fest',von,bis,auf,aufBis,fov:[f,g],roll:[roll,-.4*roll],hand:.13});
    const rad=([x,y,z],[a,b,c])=>[x+a,y+b,z+c];
    const kabine={mira:dreh}, notruf={salto:ansTelefon};
    const licht={az:.25,hoch:.57,kraft:1.35,farbe:0xffd5a5,fuell:.79};
    const set=(stellt,kamera,x={})=>({bahn:true,platz:0,stadt:[0,Y,1.35],stellt,kamera,licht,...x});
    const dach=kamera=>({stadt:ort,platz:0,stellt:notruf,kamera,licht:{...licht,az:1.65,farbe:0xffebdc}});
    const beide={...kabine,a1:boese,a2:wache};
    const kampfBild={...beide,salto:(v,t,A)=>(A.t<23.39?kampf:schlag)(v,t,A),kobalt:ko};
    const feuer=(ab)=>({brennt:t=>.77*weich((28.24-t-ab)/.58)});
    const last={...kabine,salto:retten,kobalt:ko}, hebel={...last,basalt:fels};
    const ziel=V(.427,Y+1.105,.121);
    const bogen=ab=>({bogen:t=>({kampf:true,zielt:t+ab<42.86,frei:t+ab>=42.86,los:t+ab>=42.86,inHand:true,spann:weich((t+ab-40.22)/1.77),ziel,kant:.065,sofort:t+ab<39.96})});
    const szenen=[
      { ab: 0, ...set(beide,fest([7.73,1.65,4.35],[4.59,1.6,2.54],[.46,1.3,-1.31],[.05,1.44,-1],46,39)) },
      { ab: 1.68, ...set(kabine,fest([.76,1.49,-.41],[.57,1.55,-.263],[0,1.44,-1.04],[0,1.49,-.99],43,38)) },
      { ab: 2.67, ...dach(fest(rad(ort,[1.65,1.54,1.172]),rad(ort,[.893,1.58,1.09]),rad(ort,[.04,1.465,0]),rad(ort,[.079,1.506,0]),31,27)) },
      { ab: 5.1, ...set(kabine,fest([.98,1.46,-.475],[.56,1.57,-.167],[0,1.445,-.97],[.023,1.51,-.98],39,35)) },
      { ab: 8.86, ...set(beide,fest([-.76,1.64,-1.53],[-.34,1.58,-1.52],[.092,1.46,-1.0],[.45,1.22,-.1],49,52)) },
      { ab: 10.02, ...set(beide,fest([.78,.53,2.245],[1.14,1.11,2.57],[2.46,1.03,.86],[2.74,1.1,.91],46,42,.057)) },
      { ab: 12.35, ...dach(fest(rad(ort,[1.076,1.64,1.12]),rad(ort,[2.76,1.18,1.17]),rad(ort,[.07,1.52,0]),rad(ort,[.06,1.27,0]),33,42)) },
      { ab: 15.5, spuren: [T1(4.35, 1, { sohle: .9, tempo: [[0, 1], [1.05, .62], [1.4, .8]] })], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'schaut', von: [-139.46, 55.74, -89.27], bis: [-139.27, 55.43, -87.77], breit: .1, auf: [.5, 0, .7], aufBis: [.34, 0, .67], fov: [62, 66], hand: .5 } },
      { ab: 16.57, spuren: [T1(5.41, .92)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [3.57, -2.63, 1.356], abBis: [-1.26, -3.58, .38], auf: [.314, 0, .719], fov: [66, 62], hand: .6, roll: [-.05, .08] } },
      { ab: 18.9, spuren: [T1(8.95, .95)], platz: 0, licht: { az: 1.1, hoch: .5, kraft: 1.15, farbe: 0xc4d6ff, fuell: 1.55 }, kamera: { art: 'folgt', ab: [5.6, -2.0, -.4], abBis: [3.4, 1.9, .5], auf: [-1.2, 0, 1.0], fov: [56, 50], hand: .5, roll: [.06, -.05] } },
      { ab: 20.48, ...set(beide,fest([6.48,2.93,6.1],[4.22,2.52,5.64],[1.36,1.02,.16],[1.84,1.28,.97],50,45)) },
      { ab: 22.14, ...set({...beide,salto:kampfBild.salto},fest([-1.72,.59,5.61],[.06,.81,4.91],[.03,1.97,2.08],[1.45,.91,2.1],57,47,-.15)) },
      { ab: 23.68, ...set({...beide,salto:schlag},fest([.473,1.47,3.98],[2.047,1.332,4],[1.58,1.188,2.1],[1.76,1.28,2.08],46,39,.047)) },
      { ab: 25.07, ...set({...beide,salto:schlag},fest([2.84,.87,4.89],[.28,1.37,5.11],[1.75,1.184,2.13],[2.04,1.28,2.11],45,42,-.103)) },
      { ab: 26.38, ...set(kampfBild,fest([-.5,.39,3.91],[.39,.94,5.54],[2.33,1.33,2.15],[2.2,1.088,1.89],51,48,.092),feuer(26.38)) },
      { ab: 27.39, ...set(kampfBild,fest([3.56,1.32,4.98],[3.22,.71,4.29],[1.574,1.72,1.67],[1.688,1.11,1.92],49,44,.048),feuer(27.39)) },
      { ab: 29.06, ...set(kampfBild,fest([3.64,1.64,3.21],[1.64,1.19,3.84],[2.16,1.144,1.585],[2.18,1.316,1.72],46,39,-.07)) },
      { ab: 30.19, ...set(kampfBild,fest([.13,.53,4.59],[1.04,1.6,5.1],[2.4,1.16,1.46],[3.144,1.14,1.58],49,51,.091)) },
      { ab: 31.65, ...set(last,fest([2.36,1.69,4.82],[2.43,.88,3.64],[1.24,2.049,.77],[1.08,1.534,.78],52,51,.057)) },
      { ab: 33.78, ...set(last,fest([-.26,.81,1.43],[.37,1.21,1.56],[1.22,1.352,.825],[1.26,1.28,.92],48,53)) },
      { ab: 34.98, ...set({...last,orkan},fest([-1.67,1.47,5.22],[-1.93,.74,4.64],[-2.92,1.15,2.3],[-3.14,1.45,2.31],48,49,-.084),{speer:true}) },
      { ab: 37.41, ...set({...last,orkan},fest([-5.34,.71,5.1],[-3.89,1.09,6],[-1.97,1.62,1.34],[-1.79,1.08,1.41],53,48,.13),{speer:true}) },
      { ab: 39.75, ...set({...last,sehne:schuss},fest([-1.583,1.433,4.64],[-1.84,1.523,3.92],[-3.18,1.09,3.93],[-3.24,1.481,3.858],44,36),bogen(39.75)) },
      { ab: 42.31, ...set({...last,sehne:schuss},fest([-3.95,1.672,4.961],[-3.35,1.586,4.473],[.317,1.05,0],[.395,1.09,.04],36,27,-.054),bogen(42.31)) },
      { ab: 43.26, ...set(last,fest([-.62,1.326,1.55],[-.28,1.118,1.33],[.388,1.168,.021],[.277,.987,.015],37,41)) },
      { ab: 44.69, ...set(hebel,fest([-2.81,.517,3.51],[-2.062,.744,3.23],[-.318,1.21,.928],[-.24,1.11,.894],47,44,-.086)) },
      { ab: 46.57, ...set(hebel,fest([1.778,.69,4.269],[.358,1.007,4.855],[.21,1.236,.835],[-.21,1.421,.814],49,44,.087)) },
      { ab: 48.97, ...set(hebel,fest([-.391,1.51,.415],[-.879,1.375,.983],[.389,1.392,2.618],[.309,1.329,2.384],40,39)) },
      { ab: 50.91, ...set(hebel,fest([1.214,1.636,3.487],[1.057,1.422,3.14],[.24,1.24,.15],[.182,1.306,.11],39,42)) },
      { ab: 52.32, ...set(hebel,fest([3.3,1.196,4.195],[2.433,.818,4.329],[.01,1.13,1.084],[-.426,1.1,.885],45,47,.067)) },
      { ab: 54.41, ...set(hebel,fest([.88,1.248,4.725],[.168,1.383,4.54],[-.214,1.064,.075],[-.531,1.185,1.557],42,37)) },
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
      dauer:DAUER, szenen, uhr:.925, hoehe:Y, platz:S, radius:31, logoAb:65.16,
      aufbau:o=>window.CITY_NACHTLINIE(T,o,Y),
      uhrTakt:t=>(.925+.337*weich((t-62.8)/6.43))%1,
      blende:t=>Math.max(1-weich(t/.51),weich((t-63.28)/.32)*(1-weich((t-63.6)/.49))),
      ganoven:{a1:'schlaeger',a2:'waechter'},
      titel:[[.25,2.1,'EAST END','U1   /   01:32 Uhr','#ffa94b'],[5.4,2.89,'MIRA','Zugführerin · Saltos Schwester','#ffdb95'],
        [16.12,1.81,'SALTO','Netz und Tempo','#77eaff'],[27.78,1.79,'KOBALT','Flug und Technik','#ffbf63'],
        [35.34,1.95,'ORKAN','Blitz und Donner','#c5a6ff'],[40.11,1.94,'SEHNE','Pfeil und Bogen','#c1fe63'],
        [45.44,1.93,'BASALT','Stein und Glut','#ff925b']],
      text:[
        [3,1.98,"SALTO","#77eaff","Mira? Was ist denn los?"],
        [5.16,3.83,"MIRA","#ffdc95","Die Fahrgäste sind raus. Aber ... ich krieg die Tür nicht auf."],
        [9.12,3.43,"MIRA","#ffdc95","Oh Gott. Die sägen da unten am Träger."],
        [12.69,2.73,"SALTO","#77eaff","Okay. Bleib dran. Ich komm zu dir."],
        [16.19,4.03,"SALTO","#77eaff","Kobalt, hörst du mich? Meine Schwester steckt im Zug fest."],
        [20.41,2.69,"KOBALT","#ffbf63","Ich seh den Zug. Zwei Mann am Gleis."],
        [27.83,1.54,"SALTO","#77eaff","Hinter dir!"],
        [31.78,2.28,"KOBALT","#ffbf63","Der Träger rutscht! Ich halt ihn!"],
        [35.06,2.89,"ORKAN","#c5a6ff","Halt! Da ist noch Strom drauf!"],
        [38.71,1.2,"ORKAN","#c5a6ff","Jetzt!"],
        [39.96,2.96,"SEHNE","#c1fe63","Ich schieß das Schloss ab. Kopf runter!"],
        [45.53,3.6,"BASALT","#ff925b","Lass los, ich hab ihn. Zieh die Tür auf!"],
        [49.14,1.98,"SALTO","#77eaff","Mira, geh zurück."],
        [56.63,3.18,"MIRA","#ffdc95","Hey, kleiner Bruder. Du zitterst ja."],
        [59.84,2.75,"SALTO","#77eaff","Ja. Du hast mir echt Angst gemacht."]
      ],
      musik:t=>t<21.8?'film':t<31.75?'kampf':t<48.65?'boss':'film',
      ereignis:[
        [.13,(I,A,o,X)=>{X.noise(4,.07,0,{tp:428}); X.tone(56,2.54,'sine',.048,.82)}],
        ...[1.42,1.63,2.41,2.62].map(t=>[t,(I,A,o,X)=>X.tone(770,.115,'sine',.049,1.08)]),
        [9.97,schall(2.18,.117,1800)],[15.85,schall(1.37,.094,620)],[20.59,schall(1.44,.104,1900)],
        [22.31,schall(.81,.125,510)],[23.36,stof(.76)],[24.11,schall(.19,.132,1100)],[24.67,stof(.89)],
        [25.68,schall(.49,.117,820)],[26.31,stof(1.39)],[27.18,stof(.59)],
        [27.39,schall(.71,.2,650)],[28.13,stof(.9)],[29.02,faden],[29.57,stof(.7)],[30.08,stof(1.26)],
        [31.68,(I,A,o,X)=>{ X.noise(1.52,.146,880);X.tone(141,1.53,'sawtooth',.045,.56)}],
        [33.37,stof(1.24)],[35.37,stof(.73)],[37.16,schall(1.37,.149,1960)],[38.55,stof(1.45)],
        [42.85,(I,A,o,X)=>{X.noise(.212,.21,1630);X.tone(795,.51,'triangle',.053,.39)}],
        [43.45,(I,A,o,X)=>{X.noise(.156,.18,2244);X.tone(1457,.56,'sine',.054,.94)}],
        [45.22,stof(1.44)],[47.13,schall(1.41,.2,170)],[51.12,faden],[52.92,schall(1.41,.15,486)],
        [54.21,stof(.78)],[55.28,stof(.18)],[55.784,stof(.17)],[56.26,stof(.12)],
        [64.45,(I,A,o)=>o.musik('titel')]
      ]
    };
  };
  let HAL = null; window.CITY_INTROBUCH.haltung = () => HAL; window.CITY_INTROBUCH.setzeHaltung = (h) => { HAL = h; };
  /* Hier steht der Spieler danach */
  window.CITY_INTROBUCH.ENDE = { x: -125, y: null, z: 54.2, blick: 0, zeit: .262 };
})();
