/* City Swing – Skyline, Strassenschilder und Flussverkehr.
   Alle Abmessungen in Metern. Die Dekoration bekommt einen eigenen,
   koordinatenbasierten Zufall, damit sich die Welt eines Spielstands nicht ändert. */
(function () {
'use strict';

function viertel(x, z, ufer, ost) {
  if (x >= ost) return 'East Bank';
  if (x >= ufer) return Math.abs(z + 25) < 11 ? 'East Bridge' : 'East River';
  if (x >= ufer - 54) return 'Riverside';
  if (z < -125) return x < -75 ? 'Upper West Side' : 'Upper East Side';
  if (z > 125) return x < -125 ? 'The Village' : 'Downtown';
  if (x < -175) return 'West Side';
  return z > 75 ? 'SoHo' : 'Midtown';
}

function bauen(T, o) {
  const { group, scene, merge, west, north, south, shore, bank, water, pitch, hash } = o;
  const u = {
    light: {value:1}, dusk: {value:0}, time: {value:0}, rain: {value:0},
    horizon: {value:new T.Color(0xc8dcec)}, sunDir: {value:new T.Vector3(.5,.8,.2)},
    range: {value:650}
  };
  const shared = `
    uniform float light, dusk, time, rain, range;
    uniform vec3 horizon, sunDir;
    float hash21(vec2 a) {
      vec3 p = fract(a.xyx * vec3(.1031,.103,.0973));
      p += dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
  `;
  // Wasser im selben Tageslicht wie die entfernten Hochhäuser. Die
  // Spiegelung ist angenähert, sie braucht keinen zweiten Kamera-Durchgang.
  if(o.river) {
    const original=o.river.material;
    o.river.material=new T.ShaderMaterial({
      uniforms:u,
      vertexShader:`
        varying vec3 ort;
        void main(){
          ort = (modelMatrix * vec4(position,1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(ort,1.);
        }`,
      fragmentShader:shared+`
        varying vec3 ort;
        void main(){
          vec3 blick = normalize(cameraPosition-ort);
          float dist = length(cameraPosition-ort);
          vec2 p = ort.xz;
          float t = time*.81;
          float w = sin(p.x*.62 + p.y*.31+t) + .42*cos(p.y*1.6+p.x*.72-t*1.4);
          float fein = sin(p.y*5.2+p.x*.9+w*3.+t*2.)*cos(p.x*3.1+w+t);
          fein *= 1.-smoothstep(70.,215.,dist);
          vec3 n = normalize(vec3(.045*w+.077*fein,1.,.026*w-.12*fein));
          vec3 r = reflect(-blick,n);
          float fresnel=pow(1.-clamp(dot(blick,n),0.,1.),3.);
          float ufer = smoothstep(0.,1.,abs(p.x-261.)/69.);
          float haus = floor((p.y + r.z*(73.-ufer*63.))*.067);
          float glas = hash21(vec2(haus,7.));
          float spiegel = smoothstep(.15,.55,ufer + .38*glas - r.y);
          vec3 fluss = mix(vec3(.012,.049,.091),vec3(.058,.258,.31),light);
          fluss += vec3(.022,.035,.042)*(w*.38+fein);
          vec3 himmel = mix(horizon,vec3(.11,.29,.45)*(.23+.77*light),.49);
          vec3 farbe = mix(fluss,himmel,.17+.62*fresnel);
          farbe *= 1.-(.22+.16*glas)*spiegel;
          float glanz = pow(max(dot(r,normalize(sunDir)),0.),130.);
          farbe += vec3(1.,.87,.62) * (glanz * light + dusk*.12*max(0.,fein));
          farbe += vec3(.83,.57,.31)*smoothstep(.85,1.,glas)*spiegel*max(0.,fein)*(1.-light)*.6;
          gl_FragColor=vec4(mix(farbe,horizon,smoothstep(.22*range,.89*range,dist)),1.);
        }`
    });
    original.dispose();
  }
  // Der Himmel hat keine Parallaxe. Als letztes opakes Objekt gezeichnet
  // belegt er nur Pixel, die Stadt und Kulisse übriglassen.
  const sky = new T.Mesh(new T.SphereGeometry(1,32,18), new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:u,
    vertexShader:`
      varying vec3 vDir;
      void main() {
        vDir=position;
        vec4 proj=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=proj.xyww;
      }`,
    fragmentShader:shared+`
      varying vec3 vDir;
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
                   mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x), f.y);
      }
      void main(){
        vec3 d=normalize(vDir);
        float y=max(0.,d.y);
        vec3 zenith=mix(vec3(.015,.031,.095),vec3(.11,.38,.72),light);
        zenith=mix(zenith,vec3(.25,.18,.43),dusk*.82);
        vec3 color=mix(horizon,zenith,smoothstep(-.05,.82,y));
        vec2 p=d.xz/max(y+.085,.08)*vec2(.98,2.4)+vec2(time*.013,0.);
        float f=noise(p)*.54+noise(p*2.7)*.30+noise(p*5.2)*.16;
        float cloud=smoothstep(.53,.73,f)*smoothstep(.02,.18,y);
        vec3 pearl=mix(vec3(.14,.17,.31),vec3(1.,.992,.98),light);
        pearl=mix(pearl,vec3(1.,.55,.38),dusk);
        color=mix(color,pearl,cloud*.65);
        float halo=max(0.,dot(d,sunDir));
        color+=vec3(1.,.68,.36)*pow(halo,35.)*(.45+dusk*.3)*smoothstep(.03,.46,light);
        color=mix(color,vec3(1.,.96,.79),smoothstep(.99954,.99966,halo)*smoothstep(.13,.41,light));
        float star=hash21(floor(d.xz/(y+.32)*430.));
        color+=smoothstep(.9986,1.,star)*smoothstep(.1,.45,y)*(1.-light)*.53;
        gl_FragColor=vec4(mix(color,horizon*(1.-y*.33),rain*.87),1.);
      }`
  }));
  sky.frustumCulled=false; sky.renderOrder=500;
  group.add(sky);

  // Die ferne Stadt ist nicht begehbar. Die vier Seiten teilen sich ein
  // Material mit beleuchteten Fensterbändern statt einzelner Fensterobjekte.
  const skylineMaterial = new T.ShaderMaterial({
    vertexColors:true, uniforms:u,
    vertexShader:`
      varying vec3 p,n,base;
      void main(){
        p=position; n=normal; base=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:shared+`
      varying vec3 p,n,base;
      void main(){
        float dist=length(p-cameraPosition);
        vec2 win=vec2(dot(p.xz,abs(n.zx))/2.44,p.y/3.5);
        vec2 f=abs(fract(win)-.5);
        float tint=hash21(floor(win)+floor(p.zx*n.zx));
        float panes=(1.-smoothstep(.28,.4,f.x))*(1.-smoothstep(.23,.36,f.y))*(1.-abs(n.y));
        float lit=smoothstep(.66,.73,tint);
        vec3 glow=mix(vec3(.99,.62,.27),vec3(1.,.92,.74),tint);
        vec3 wall=base*(.24+.85*light)*(.72+.38*dot(n,sunDir));
        vec3 glass=mix(vec3(.05,.12,.19)+.24*light*base,glow,lit*(1.-light*.85));
        vec3 col=mix(wall,glass,panes*.88);
        if(base.r>.89) col=base*(.89+.11*light);
        float fog=smoothstep(55.,range,dist);
        gl_FragColor=vec4(mix(col,horizon,.08+.92*fog),1.);
      }`
  });
  const towers=[];
  const palette=[0x476881,0x645d68,0x895f51,0x626678,0x365568,0x8e8573,0x4c5363];
  function silhouette(axis, first, sign, start, end, side) {
    const boxes=[];
    for (let row=0; row<5; row++) {
      for (let j=start;j<=end;j++) {
        const sample=k=>hash(j+101*row+side*773,k);
        const t=first+sign*(row*54+sample(1)*14);
        const q=j*44+sample(2)*9;
        const x=axis==='x'?t:q, z=axis==='z'?t:q;
        const w=17+sample(3)*17,d=17+sample(4)*17;
        const focus=Math.exp(-Math.pow((q-15)/171,2));
        const icon=row===1 && (j===side-3 || j===7-side);
        const h=icon ? 100+focus*46+sample(12)*32 : 25+Math.pow(sample(5),1.6)*(77+focus*41)+row*8;
        const stone=palette[Math.floor(sample(6)*palette.length)];
        const part=(ww,hh,dd,base,color)=>boxes.push({x,y:base+hh*.5,z,w:ww,h:hh,d:dd,farbe:color});
        part(w,h,d,0,stone);
        if (icon || sample(7)>.45) {
          let y=h;
          const levels=icon?(j<2?4:3):1+Math.floor(sample(8)*2);
          for(let k=0;k<levels;k++){
            const size=.79-k*.155, rise=icon ? 9-k : 6;
            part(w*size,rise,d*size,y,stone);
            if(icon) part(w*size+.25,1.35,d*size+.25,y+rise-1.35,0xffc777);
            y+=rise;
          }
          if (icon || sample(9)>.75) {
            part(2.4,icon?17:8,2.4,y,icon?0xffdda1:0x52515b);
            if(icon) { part(.7,15,.7,y+17,0x514056); part(1.3,1.4,1.3,y+32,0xff4734); }
          }
        }
      }
    }
    const mesh=new T.Mesh(merge(boxes),skylineMaterial);
    mesh.matrixAutoUpdate=false;
    mesh.name='Skyline '+side;
    group.add(mesh); towers.push(mesh);
  }
  silhouette('z',north-66,-1,-9,9,1);
  silhouette('z',south+66,1,-9,9,2);
  silhouette('x',west-75,-1,-7,7,3);
  silhouette('x',bank+72,1,-7,7,4);

  // Ein Atlas für alle Strassennamen, Ladenzeilen und zwei Stockwerke
  // Feuerleiter. Die Leiter liegt als Relief an der Haushaut, damit beim
  // Wandlauf keine unpassierbaren Podeste im Weg stehen.
  const sheet=document.createElement('canvas');
  sheet.width=2048; sheet.height=1024;
  const g=sheet.getContext('2d');
  const shops=[
    ['CORNER  DELI','#146451','#fff6da'], ['P I Z Z A','#b83129','#ffe492'],
    ['M E T R O  •  J A Z Z','#322855','#ffbf62'], ['FRESH  MARKET','#176150','#eaffdf'],
    ['COFFEE   /   24H','#873420','#ffdbb6'], ['CITY  DINER','#127088','#fff8dc'],
    ['RECORDS','#2e2347','#ffab36'], ['BOOKS','#992d38','#faf1cb']
  ];
  const atlas=[];
  // Feste Bereiche: bis zu 54 Etiketten in den oberen 396 Pixeln.
  // Darunter beginnen die Leuchtplakate und die Feuerleitern.
  function label(key,txt,bg,fg,shop) {
    const n=atlas.length, x=(n%6)*170, y=Math.floor(n/6)*44;
    g.save(); g.translate(x,y); g.scale(168/256,42/64);
    g.fillStyle=bg; g.fillRect(0,0,256,64);
    g.strokeStyle=fg; g.lineWidth=2; g.strokeRect(4,4,248,56);
    g.font=shop?'bold 30px Arial':'bold 43px Arial';
    g.textBaseline='middle'; g.textAlign='center'; g.fillStyle=fg;
    g.fillText(txt,128,34,227); g.restore();
    atlas.push(key);
    return [x+1,y+1,166,40];
  }
  const streets=new Map();
  function street(s){
    if (!streets.has(s)) streets.set(s,label(s,s,'#006043','#f7fff1',false));
    return streets.get(s);
  }
  const shopUv=shops.map(([s,b,f])=>label(s,s,b,f,true));
  // In der zweiten Atlashälfte liegen acht verschiedene Schaufenster.
  // Tönung, Regale, Pendelleuchten und die Markise teilen sich eine Fläche.
  const fronts=shops.map(([name,bg,fg],i)=>{
    const x=1024+(i%2)*512, y=Math.floor(i/2)*256;
    g.save(); g.translate(x,y);
    const rect=(c,a,b,w,h)=>{g.fillStyle=c; g.fillRect(a,b,w,h);};
    const round=(c,a,b,r)=>{g.fillStyle=c;g.beginPath();g.arc(a,b,r,0,Math.PI*2);g.fill();};
    rect('#191f24',0,0,512,256);
    const glass=g.createLinearGradient(0,66,0,238);
    glass.addColorStop(0,'#1d252e');glass.addColorStop(.62,i%3===0?'#97623b':'#614739');
    glass.addColorStop(1,'#243139');
    rect(glass,10,57,492,180);
    for(let k=0;k<6;k++){
      const a=49+82*k, b=85+9*((i+k)%3);
      rect('#1f1b1b',a-1,59,2,b-59);
      const glow=g.createRadialGradient(a,b,1,a,b,53);
      glow.addColorStop(0,'rgba(255,224,153,.82)'); glow.addColorStop(1,'rgba(255,193,96,0)');
      rect(glow,a-53,b-53,106,106);
      round('#fff5cc',a,b,5); rect('#45301f',a-9,b-6,18,4);
    }
    for (const a of [14,307]){
      for (let k=0;k<3;k++){
        const b=150+k*27;
        rect('#332a26',a,b,192,6);
        for(let l=0;l<17;l++){
          const f=hash(k*17+l,i+381), c=['#e8c19c','#cf633a','#977336','#75957e','#9e4832'][Math.floor(f*5)];
          const h=7+13*f;
          if(i===6)round(c,a+l*11+6,b-8,5);
          else rect(c,a+l*11+1,b-h,8,h);
        }
      }
      rect('#382824',a,210,191,30);
      rect('#bc8755',a,210,191,3);
      rect('#17242b',a+92,62,7,179);
    }
    rect('#13252f',206,60,101,186);
    rect('#36444a',216,68,81,161);
    rect('#20323c',220,73,73,151);
    rect('#dfc7a6',280,151,4,36);
    rect('#1c171d',224,101,65,30);
    g.font='bold 17px sans-serif'; g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#ff9979';g.fillText('OPEN',256,117);
    g.save();g.transform(1,0,-.48,1,86,0);
    for(const a of [56,129,347,435]) rect('rgba(166,210,232,.15)',a,65,24,164);
    g.restore();
    rect(bg,0,0,512,52); rect(fg,0,46,512,2);
    g.fillStyle=fg;g.font=i%2?'bold 36px Georgia':'bold 32px sans-serif';g.fillText(name,256,26,470);
    for(let k=0;k<32;k++)rect(k%2===0?bg:fg,k*16,51,16,12);
    rect('rgba(0,0,0,.33)',0,63,512,7);rect('#0f1418',0,243,512,13);
    g.restore();
    return [x+2,y+2,508,252];
  });
  const rails=[2,642,380,380];
  g.save(); g.translate(2,642);
  function stroke(x1,y1,x2,y2,w){
    g.beginPath(); g.strokeStyle='#141820'; g.lineWidth=w;
    g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
    g.beginPath();g.strokeStyle='#626169';g.lineWidth=w*.22;
    g.moveTo(x1,y1-w*.35);g.lineTo(x2,y2-w*.35);g.stroke();
  }
  for(const yy of [8,190,372]){
    if(yy>8){
      const x=yy===190?75:305, dir=yy===190?1:-1;
      for(let i=0;i<14;i++){
        const sx=x+dir*14*i, sy=yy-i*13;
        stroke(sx,sy,sx+dir*41,sy,5); stroke(sx,sy,sx,sy-41,3);
      }
      stroke(x,yy,x+196*dir,yy-182,9);
      stroke(x,yy-43,x+161*dir,yy-192,5);
    }
    for(let i=17;i<370;i+=11) stroke(i,yy-46,i,yy,2.4);
    stroke(14,yy-46,366,yy-46,5);stroke(10,yy,370,yy,13);
    for(const x of [30,346]) stroke(x,yy-48,x,yy,6);
  }
  g.restore();

  // Mittlere Avenue: sechs unterschiedliche, in die Fassaden eingelassene
  // Leuchtplakate. Sie teilen sich Textur und Zeichenaufruf mit den Schildern.
  const art=[];
  const shows=[
    ['JAZZ','WEST  42','#c63444','#ffd075'],['NITE','RADIO  88.4','#2438a2','#f877cf'],
    ['CITY','MARATHON','#df5931','#ffe682'],['ART','GALLERY','#113448','#48decd'],
    ['SOUL','IN CONCERT','#5b2774','#ff8966'],['LIVE','RIVER STAGE','#144274','#f2ca46']
  ];
  for (let k=0;k<shows.length;k++) {
    const [name,event,bg,ink]=shows[k], x=394+(k%3)*210, y=400+Math.floor(k/3)*310;
    g.save(); g.translate(x,y);
    g.fillStyle='#101728'; g.fillRect(0,0,208,308);
    g.beginPath(); g.rect(5,5,198,298); g.clip();
    g.fillStyle=bg; g.fillRect(0,0,208,308);
    g.fillStyle=ink;
    if (k%3===0) {
      g.beginPath(); g.arc(134,94,83,0,Math.PI*2); g.fill();
      g.fillStyle='#10182d';
      for(let j=0;j<13;j++){
        const h=12+hash(j,k)*64;
        g.fillRect(j*17,174-h,15,h);
        if(j===8) g.fillRect(j*17+6,150-h,3,32);
      }
    } else if (k%3===1) {
      for(let j=0;j<10;j++){
        g.beginPath();g.arc(104,100,94-j*8.6,0,Math.PI*2);
        g.fillStyle=j%2 ? '#121933' : ink;
        g.fill();
      }
      g.fillStyle='#fff3c8';g.beginPath();g.arc(104,100,19,0,Math.PI*2);g.fill();
    } else {
      g.save(); g.translate(105,100); g.rotate(-.8);
      for(let j=-4;j<5;j++) g.fillRect(j*27,-90,18,150+(j%3)*11);
      g.restore();
    }
    g.fillStyle='#10182d';g.fillRect(0,172,209,91);
    g.textBaseline='middle';g.textAlign='center';
    g.font='900 77px Arial';g.fillStyle='#fff6df';g.fillText(name,104,224,182);
    g.font='bold 20px Arial';g.fillText(event,104,284,182);
    g.restore();
    art.push([x+1,y+1,206,306]);
  }
  const pos=[],uv=[],ix=[];
  function face(x,y,z,nx,nz,width,height,r){
    const j=pos.length/3, a=width*.5, b=height*.5;
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x+s*nz*a,y+t*b,z-s*nx*a);
      uv.push((r[0]+(1+s)*r[2]*.5)/sheet.width,1-(r[1]+(1-t)*r[3]*.5)/1024);
    }
    ix.push(j,j+1,j+2,j,j+2,j+3);
  }
  for(const [x,z] of o.poles){
    const sx=Math.sign(x-(25+pitch*Math.round((x-25)/pitch)));
    const av=Math.round((175-x)/pitch)+1;
    const st=42-Math.round((z-25)/pitch);
    for(const dir of [-1,1]){
      face(x+.03*dir,3.29,z+sx*1.12,dir,0,2.27,.52,street(av+' AV'));
      face(x+sx*1.12,2.83,z+.03*dir,0,dir,2.27,.49,street((av>5?'W ':'E ')+st+' ST'));
    }
  }
  const deco=[];
  const sides={N:[0,1],S:[0,-1],O:[1,0],W:[-1,0]};
  for(let i=0;i<o.houses.length;i++){
    const house=o.houses[i],{x,z,h,w,d}=house;
    // Freistehende Häuser an derselben Avenue mit der Schauseite zur Straße.
    const avenue = 25+pitch*Math.round((x-25)/pitch);
    const nahe = Math.abs(x-avenue)-w*.5;
    const dir=house.zeile ? sides[house.zeile.split('|')[2]]
      : nahe>6 && nahe<12.5 ? [Math.sign(avenue-x),0] : null;
    if (dir) {
      const [nx,nz]=dir, width=nx?d:w, thick=(nx?w:d)*.5;
      const front=(y,ww,hh,r)=>face(x+nx*(thick+.08),y+o.slab,z+nz*(thick+.08),nx,nz,ww,hh,r);
      if(house.visual==='merged' && h>10 && hash(i,301)>.35){
        const eg=house.hf?house.hf.eg:4;
        const fh=(h-1.75-eg)/Math.max(1,Math.round((h-1.75-eg)/3.1));
        for(let base=eg+.55;base+fh*2<h-.78;base+=fh*2)
          front(base+fh,Math.min(width*.78,5.25),fh*2,rails);
      }
      // Getrennte Sortimente auf den beiden Straßenseiten verhindern
      // identische Schaufenster direkt gegenüber.
      const shop=2*Math.floor(hash(i,302)*(shops.length/2))+(nx+nz>0 ? 1 : 0);
      const zentral=house.art==='GESCHAEFT' || house.art==='ZENTRUM' || Math.abs(avenue-25)<1;
      const chance=hash(i,306);
      // Freie Türen und begehbare Innenräume bleiben nutzbar. Neue Schaufenster
      // nur an geschlossenen Häusern, flach genug für dieselbe Kletterebene.
      if(width>6 && h>7 && (house.visual==='merged' || nx!==0) &&
          chance<(zentral ? .82 : house.art==='WOHN' ? .10 : .37)){
        const ww=Math.min(width*.9,8.35), hh=Math.min(3.64,ww*.54);
        front(.07+hh*.5,ww,hh,fronts[shop]);
        deco.push({w:nx ? .145 : ww+.12, d:nx ? ww+.12 : .145,h:.1,
          x:x+nx*(thick+.041),z:z+nz*(thick+.041),y:o.slab+hh+.1,farbe:0x372f29});
      } else if(width>5 && h>7 && chance<(zentral ? .93 : .53)){
        front(3.21,Math.min(width*.81,6.6),.89,shopUv[shop]);
      }
    }
    // Kräftige, schlanke Pfeiler betonen die Höhe. Die begehbare Oberkante
    // und die Kollisionsform jedes Turms bleiben identisch.
    if(h<42)continue;
    const gold=hash(i,311)<.44, trim=gold?0xc39560:0x62798b;
    function bar(w,h,d,x,y,z,farbe){deco.push({x,y:y+o.slab,z,w,h,d,farbe});}
    for(const sx of [-1,1])for(const sz of [-1,1]){
      bar(.38,h-4,.38,x+sx*(w/2-.155),h/2+2,z+sz*(d/2-.155),trim);
    }
    for(const drop of [.48,1.05,2.6])bar(w+.09,.21,d+.09,x,h-drop,z,trim);
    if(gold)for(const dir of [-1,1]){
      for(let k=-2;k<=2;k++){
        const hh=4.8-Math.abs(k)*1.1;
        bar(.23,hh,.075,x+k*.54,h-.55-hh*.5,z+dir*(d/2+.03),0xf3bd6f);
        bar(.075,hh,.23,x+dir*(w/2+.03),h-.55-hh*.5,z+k*.54,0xf3bd6f);
      }
    }
  }
  // Pro Abschnitt die höchste passende Front wählen. So bleiben die Motive
  // auch bei einem anderen Stadtplan an begehbaren Straßen sichtbar.
  for (let side=0;side<2;side++) for(let segment=0;segment<3;segment++){
    const nx=side? -1:1, z0=segment*50-75;
    let best=null, rank=-Infinity;
    for(const h of o.houses) {
      if(h.z<z0 || h.z>=z0+50 || h.d<6.8 || h.h<19)continue;
      const distance=(25-h.x)*nx-h.w*.5;
      if(distance<6 || distance>15.5)continue;
      const score=h.d-distance*.4-Math.abs(h.z-z0-22)*.16;
      if(score>rank) {rank=score;best=h;}
    }
    if(!best)continue;
    const w=Math.min(best.d*.8,8.75,(best.h-6)/1.52);
    face(best.x+nx*(best.w/2+.088),4.8+w*.75,best.z,nx,0,w,w*1.50,art[segment+3*side]);
  }
  const signs=new T.BufferGeometry();
  signs.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  signs.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); signs.setIndex(ix);
  const texture=new T.CanvasTexture(sheet);texture.anisotropy=4;
  const signMaterial=new T.MeshBasicMaterial({map:texture,alphaTest:.42});
  const streetsMesh=new T.Mesh(signs,signMaterial); streetsMesh.name='Avenues';group.add(streetsMesh);
  if(deco.length)group.add(new T.Mesh(merge(deco),new T.MeshLambertMaterial({vertexColors:true})));

  // Zwei flache Wassertaxis zwischen den Brückenpfeilern. Die Oberkante
  // bleibt auch im Wellengang unter den Querträgern (y = -0.75 m).
  const boats=[];
  for(const dir of [1,-1]){
    const boxes=[];
    function part(w,h,d,x,y,z,farbe,ry=0){boxes.push({w,h,d,x,y,z,farbe,ry});}
    const coat=dir===1?0xffb620:0xe65738;
    part(2.4,.51,6.8,0,.05,0,0x163146);
    part(2.38,.29,6.65,0,.4,0,coat);
    part(2.45,.12,6.78,0,.6,0,0xf3f3df);
    part(1.95,.72,3.95,0,.94,-.35,0x204566);
    part(2.1,.19,4.27,0,1.36,-.35,coat);
    for(const s of [-1,1]){
      for(let j=0;j<4;j++)part(.09,.74,.1,s*.99,.94,-2.25+1.27*j,0xfff6dd);
      part(.26,.06,8,s*2.18,.075,-6.5,0xaed8df,-s*.275);
      part(.16,.06,6,s*1.72,.071,-6,0x83aebc,-s*.22);
    }
    const boat=new T.Mesh(merge(boxes),new T.MeshLambertMaterial({vertexColors:true}));
    boat.name='Water Taxi'; boat.rotation.y=dir<0?Math.PI:0;
    group.add(boat); boats.push({boat,dir});
  }
  return {
    towers,
    update(dt,light,dusk,rain,dir,far){
      u.time.value+=dt; u.light.value=light; u.dusk.value=dusk;
      u.horizon.value.copy(scene.fog.color); u.sunDir.value.copy(dir);
      u.range.value=(far>=500?790:far>=365?725:495)*(1-rain*.22);
      u.rain.value=rain; signMaterial.color.setScalar(.60+.4*light);
      for(const b of boats){
        const t=u.time.value, distance=south-north, v=b.dir>0?5.8:7.2;
        const along=((t*v+distance*(b.dir>0 ? .31 : .57))%distance);
        const scale=Math.min(1,along/20,(distance-along)/20);
        b.boat.position.set(shore+69+11*b.dir,water+.1+.033*Math.sin(t*2.9+b.dir)-1.9*(1-scale),b.dir>0?north+along:south-along);
        b.boat.rotation.z=.022*Math.sin(t*1.78+b.dir);
      }
    }
  };
}
if (typeof module!=='undefined') module.exports={viertel,bauen};
else window.CITY_MANHATTAN={viertel,bauen};
})();
