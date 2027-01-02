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

// Aus der Entfernung braucht ein Auto keine einzelnen Felgen, Scheiben
// und Sitze. Physik, Insassen, Ampelzustand und Bremsen am Original lassen.
function fernverkehr(T,gruppe,merge){
  const karossen=new Map(), ersatz=new WeakMap(), farbe=new T.Color();
  function baue(art){
    const boxes=[];
    const b=(w,h,d,x,y,z,c)=>boxes.push({w,h,d,x,y,z,farbe:c});
    const weiss=0xffffff,schwarz=0x171c23;
    b(1.94,.76,4.52,0,.68,0,weiss);
    b(1.78,.74,2.77,0,1.31,-.27,0x334457);
    b(1.73,.14,2.6,0,1.706,-.27,weiss);
    for(const a of [-1,1]){
      b(.073,.72,.125,a*.888,1.35,-.3,weiss);
      for(const z of [-1.36,1.36])b(.24,.595,.69,a*.921,.337,z,schwarz);
      b(.48,.16,.08,a*.58,.786,2.255,0xfffcde);
      b(.44,.16,.08,a*.58,.854,-2.262,0xff3624);
    }
    if(art==='taxi')b(.86,.23,.34,0,1.896,-.18,0xffe6a1);
    const m=new T.InstancedMesh(merge(boxes),new T.MeshLambertMaterial({vertexColors:true}),256);
    // Three r128 reserviert den Farb-Puffer beim ersten Aufruf mit m.count Einträgen.
    m.setColorAt(0,farbe.setHex(weiss));
    m.count=0;m.name='Fernverkehr '+art;m.frustumCulled=false;gruppe.add(m);karossen.set(art,m);
    return m;
  }
  baue('pkw');baue('taxi');
  return (autos,stand,nahfilm=false)=>{
    for(const m of karossen.values())m.count=0;
    for(const auto of autos){
      const o=auto.mesh,m=auto.typ&&karossen.get(auto.typ.art);
      if(!o)continue;
      const prev=ersatz.get(o);
      const fern=m && !auto.held && !auto.dellen && !auto.kaputt && !nahfilm && !auto.aus && !auto.notfall && !auto.flucht && o.visible && m.count<m.instanceMatrix.count &&
        o.userData.visualKind==='modern-car' && o.position.distanceToSquared(stand)>(prev?108*108:127*127);
      if(!fern){
        if(prev){for(const [teil,maske] of prev)teil.layers.mask=maske;ersatz.delete(o);}
        continue;
      }
      if(!prev){
        const alt=[];
        // Nur den Zeichenkanal ändern. Die Verkehrslogik prüft weiterhin
        // die Sichtbarkeit des vollständigen Fahrzeugs.
        o.traverse(k=>{if(k.isMesh){alt.push([k,k.layers.mask]);k.layers.disable(0);}});
        ersatz.set(o,alt);
      }
      o.updateMatrix();
      m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count,farbe.setHex(o.userData.lack));m.count++;
    }
    for(const m of karossen.values()){
      m.visible=!!m.count;
      if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
    }
  };
}

function bauen(T, o) {
  const { group, scene, merge, west, north, south, shore, bank, water, pitch, hash } = o;
  const u = {
    light: {value:1}, dusk: {value:0}, time: {value:0}, rain: {value:0},
    horizon: {value:new T.Color(0xc8dcec)}, haze:{value:new T.Color(0x82a1bd)},
    blue:{value:0}, litRooms:{value:0}, sunDir: {value:new T.Vector3(.5,.8,.2)},
    range: {value:650}
  };
  const shared = `
    uniform float light, dusk, time, rain, range;
    uniform vec3 horizon, haze, sunDir;
    uniform float blue, litRooms;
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
          /* Verzogen, sonst liegen die Wellen von oben wie ein Raster da */
          p += vec2(sin(p.y*.071+p.x*.023),cos(p.x*.083-p.y*.037))*2.8+vec2(sin(p.y*.23-p.x*.11),cos(p.x*.19+p.y*.13))*.9;
          float w = sin(p.x*.62 + p.y*.31+t) + .42*cos(p.y*1.6+p.x*.72-t*1.4);
          w *= 1.-.6*smoothstep(90.,330.,dist);
          float fein = sin(p.y*5.2+p.x*.9+w*3.+t*2.)*cos(p.x*3.1+w+t);
          fein *= 1.-smoothstep(70.,215.,dist);
          vec3 n = normalize(vec3(.045*w+.077*fein,1.,.026*w-.12*fein));
          vec3 r = reflect(-blick,n);
          float fresnel=pow(1.-clamp(dot(blick,n),0.,1.),3.);
          float ufer = smoothstep(0.,1.,abs(p.x-261.)/69.);
          float haus = floor((p.y + r.z*(73.-ufer*63.))*.067);
          float glas = hash21(vec2(haus,7.));
          float spiegel = smoothstep(.15,.55,ufer + .38*glas - r.y);
          vec3 fluss=mix(vec3(.027,.071,.149),vec3(.054,.254,.344),light);
        float bruch=.5+.5*sin(p.y*3.88+p.x*1.6+t+.62*sin(p.x*5.-t)+1.4*w);
        fluss+=vec3(.019,.032,.05)*(w*.38+fein);
        vec3 meerHimmel=mix(mix(haze,horizon,.39),vec3(.11,.29,.45)*(.23+.77*light),.43);
        vec3 farbe=mix(fluss,meerHimmel,.14+.48*fresnel);
        farbe*=1.-(.19+.13*glas)*spiegel;
        // Gebrochene Lichtbahn unter der tiefen Sonne. Der Winkel folgt
        // dem Betrachter auch beim Schwingen entlang des Ufers.
        float flucht=max(0.,dot(normalize(-blick.xz+vec2(.0001)),normalize(sunDir.xz+vec2(.0001))));
        float bahn=pow(flucht,39.+bruch*91.)*dusk*(1.-rain*.89);
        float schaum=smoothstep(.04,.89,.45*fein+.37*bruch+.25*w+.2);
        farbe+=vec3(1.,.352,.135)*bahn*(.38+.96*schaum);
        farbe+=vec3(1.,.71,.32)*bahn*pow(schaum,3.);
        // Die schmalen Reflexe brechen mit der vorhandenen Wellennormale.
        float funke=smoothstep(.71,.95,schaum)*pow(flucht,12.);
        farbe+=mix(vec3(.18,.34,.54),vec3(.98,.64,.27),dusk)*funke*(.13+.37*dusk)*(1.-rain);
        farbe+=vec3(.95,.86,.61)*pow(max(dot(r,normalize(sunDir)),0.),114.)*light;
        /* Die Lichter vom Ufer ziehen sich auf den Betrachter zu, nicht
           quer ueber den Fluss: von welcher Stelle am Ufer kommt der Strahl? */
        float zum=blick.x<0.?330.:192.;
        float weit=clamp((zum-ort.x)/(blick.x<0.?max(-blick.x,.001):-max(blick.x,.001)),0.,420.);
        float spur=(ort.z-blick.z*weit)*.31+.34*w+.45*fein, nr=floor(spur);
        float streifen=pow(hash21(vec2(nr,5.)),4.)*smoothstep(.5,.10,abs(fract(spur)-.5))*exp(-weit*.012)*smoothstep(.04,.22,abs(blick.x));
        farbe+=mix(vec3(1.,.64,.30),vec3(.72,.84,1.),step(.74,hash21(vec2(nr,9.))))*streifen*(.10+.95*schaum)*(.35+.65*fresnel)*1.25*litRooms;
        float unterBruecke=exp(-abs(p.y+25.)*.063);
        farbe+=vec3(1.,.58,.22)*unterBruecke*litRooms*(.057+.48*schaum*bruch);
        float kai=1.-smoothstep(.0,3.8,abs(abs(p.x-261.)-69.));
        farbe=mix(farbe,farbe*.55+vec3(.04,.068,.084),kai*(.58+.18*w));
        gl_FragColor=vec4(mix(farbe,haze,smoothstep(.325*range,.93*range,dist)),1.);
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
        float halo=clamp(dot(d,sunDir),0.,1.);
        float west=pow(max(0.,dot(normalize(d.xz+vec2(.001)),normalize(sunDir.xz+vec2(.001)))),1.5);
        vec3 zenith=mix(vec3(.023,.042,.125),vec3(.082,.295,.602),light);
        zenith=mix(zenith,vec3(.125,.158,.395),blue*.78);
        zenith=mix(zenith,vec3(.115,.155,.365),dusk*.95);
        vec3 gate=mix(haze,horizon,.32+.68*west);
        vec3 color=mix(gate,zenith,smoothstep(-.055,.79,y));
        vec3 rim=mix(vec3(.74,.42,.43),vec3(1.,.50,.24),west);
        vec3 sunset=mix(mix(vec3(.96,.60,.42),vec3(1.,.80,.42),west),rim,smoothstep(-.023,.197,y));
        sunset=mix(sunset,zenith,smoothstep(.12,.665,y));
        color=mix(color,sunset,dusk*(.46+.54*west));
        color=mix(haze,color,smoothstep(-.015,.042,d.y));
        // Zwei Wolkenbänder mit unterschiedlich schnell ziehenden Kanten.
        vec2 p=d.xz/(y*.76+.19)*vec2(1.55,3.8)+vec2(time*.0044,0.);
        float f=noise(p)*.49+noise(p*2.15+1.6)*.266+noise(p*4.53+2.7)*.154+
                noise(p*9.41+4.)*.064+noise(p*18.7+time*.008)*.026;
        float hoch=smoothstep(.01,.12,y);
        float wolke=smoothstep(.478,.68,f)*hoch;
        float rand=smoothstep(.45,.505,f)*(1.-smoothstep(.505,.596,f))*hoch;
        vec3 pearl=mix(vec3(.088,.125,.246),vec3(.95,.975,1.),light);
        vec3 abendWolke=mix(vec3(.25,.23,.38),vec3(1.,.50,.33),.34*west+.49*(1.-y));
        pearl=mix(pearl,abendWolke,dusk);
        float saumlicht=(1.-smoothstep(.0,.11,abs(f-.536)))*hoch*wolke*(1.-rain);
        float gegenlicht=pow(halo,4.);
        pearl+=saumlicht*gegenlicht*mix(vec3(.21,.17,.13),vec3(.86,.29,.097),dusk)*(.3+.7*light);
        pearl*=1.-.24*smoothstep(.63,.80,f)*hoch;
        // Backlit cloud rims and atmospheric scattering share the cloud field.
        float silver230=rand*gegenlicht*(1.-rain);
        pearl+=silver230*mix(vec3(.37,.32,.24),vec3(.95,.45,.15),dusk);
        color=mix(color,pearl,wolke*.91);
        float arc230=smoothstep(.012,.13,y)*(1.-smoothstep(.15,.54,y));
        color+=arc230*dusk*(1.-rain)*(1.-.84*wolke)*vec3(.14,.041,.013);
        color=mix(color,vec3(.07,.105,.215),blue*.22*smoothstep(.09,.68,y));
        color+=vec3(.10,.055,.028)*dusk*(1.-rain)*(1.-wolke)*smoothstep(.015,.15,y)*(1.-smoothstep(.16,.39,y));
        color+=vec3(1.,.433,.118)*rand*(.12+.54*west)*dusk;
        float off=smoothstep(-.10,.028,sunDir.y)*(1.-rain*.88);
        float radius=mix(.018,.058,dusk);
        float disk=1.-smoothstep(radius-.003,radius+.003,length(d-sunDir));
        color+=mix(vec3(1.,.8,.46),vec3(1.,.39,.085),dusk)*
            (pow(halo,21.)*.33+pow(halo,118.)*.39)*off*(1.-.63*wolke);
        color=mix(color,mix(vec3(1.,.99,.89),vec3(1.,.915,.427),dusk),disk*(1.-.21*wolke)*(1.-rain*.85));
        vec2 gitter=d.xz/(y+.32)*69.;
        float star=hash21(floor(gitter));
        float pixel=max(.023,clamp(fwidth(gitter.y),.02,.36));
        float stern=1.-smoothstep(.021,.055+pixel,length(fract(gitter)-.5));
        color+=smoothstep(.96,1.,star)*stern*smoothstep(.065,.43,y)*(1.-light)*(1.-dusk)*(1.-wolke)*min(1.,.17/pixel);
        color+=vec3(.099,.163,.27)*pow(max(0.,dot(d,-sunDir)),33.)*(1.-light)*(1.-wolke);
        // Dunstband und warmes Gegenlicht nur zur Sonne hin.
        float saume=pow(halo,7.)*(1.-smoothstep(.0,.48,y));
        color+=vec3(.29,.103,.035)*saume*(.23*light+dusk)*off;
        color+=vec3(.017,.062,.122)*pow(1.-y,4.)*blue*(1.-west);
        // Tiefblau über dem Stadtdunst, ein heller Schleier in Mondnähe.
        color=mix(color,vec3(.031,.077,.21),.55*(1.-light)*(1.-dusk)*smoothstep(.0,.4,y)*(1.-wolke));
        float mond=1.-smoothstep(.019,.021,length(d+sunDir));
        color+=vec3(.6,.68,.8)*mond*(1.-wolke)*(1.-light);
        gl_FragColor=vec4(mix(color,haze*(1.-y*.44)+vec3(.025,.037,.065)+pearl*(.09*wolke),rain*.71),1.);
      }`
  }));
  sky.frustumCulled=false; sky.renderOrder=500; sky.name='Himmel';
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
        float panes=smoothstep(.55,1.9,p.y)*(1.-smoothstep(.28,.4,f.x))*(1.-smoothstep(.23,.36,f.y))*(1.-abs(n.y));
        float office=hash21(floor(p.xz*n.xz)+vec2(floor(win.y/3.),1.));
        float fill=smoothstep(.2+office*.47,.52+office*.45,litRooms);
        float lit=smoothstep(.54,.65,tint)*fill;
        vec3 glow=mix(vec3(1.,.56,.225),vec3(1.,.922,.685),tint);
        vec3 wall=base*(.32+.726*light)*(.79+.31*dot(n,sunDir));
        wall+=vec3(.26,.097,.03)*dusk*max(dot(n,sunDir),0.);
        vec3 glass=mix(vec3(.05,.101,.181)+.45*light*base,glow,lit*.82);
        // Die Fenster spiegeln den Horizont im Blickwinkel der Kamera.
        vec3 refl=reflect(normalize(p-cameraPosition),n);
        float glanz=pow(max(0.,dot(refl,sunDir)),22.);
        float randlicht=pow(1.-abs(clamp(dot(n,refl),-1.,1.)),3.);
        glass+=vec3(.15,.26,.41)*randlicht*(.16+.63*light);
        glass+=vec3(1.,.51,.18)*glanz*(.11+.41*dusk)*(.62+tint*.38)*(1.-rain);
        // In der Ferne verschwinden die Fensterkreuze vor der Lichtfläche.
        float raster=1.-smoothstep(.52,1.67,max(fwidth(win.x),fwidth(win.y)));
        float bogen=1.-smoothstep(.024,.23,abs(refl.y-.083));
        glass+=vec3(.93,.284,.074)*bogen*dusk*(.12+.39*glanz)*(1.-rain);
        glass+=vec3(.08,.127,.21)*light*smoothstep(-.04,.23,refl.y);
        float edge230=smoothstep(.21,.36,max(f.x,f.y)) * raster;
        glass*=1.-.22*edge230;
        glass+=horizon*(.08+.22*dusk)*bogen*(1.-.65*lit)*(1.-rain*.5);
        wall*=.87+.13*smoothstep(.0,28.,p.y);
        vec3 col=mix(wall,glass,mix(.32*(1.-abs(n.y)),panes*.88,raster));
        bool spire=base.r>.89;
        if(spire) col=base*vec3(1.,.927,.78)*(1.23-.34*light);
        float fog=smoothstep(121.,range*1.17,dist);
        // Unten verschwindet das Gebäude im selben Dunst wie der Kai.
        float sockel=(1.-smoothstep(0.,34.,p.y))*smoothstep(115.,398.,dist);
        col=mix(col,haze,sockel*.75);
        vec3 tiefe=mix(haze,horizon,.285*fog);
        float oben=smoothstep(12.,112.,p.y);
        tiefe=mix(tiefe,vec3(.25,.224,.437),.38*dusk*oben);
        tiefe=mix(tiefe,vec3(.045,.073,.164),.29*(1.-light)*(1.-dusk)*oben);
        col+=glow*lit*panes*.29*oben*(1.-rain);
        gl_FragColor=vec4(mix(col,tiefe,.055+(spire?.46:.77-.14*oben*dusk)*fog),1.);
      }`
  });
  const towers=[];
  const opposite=o.opposite ?? shore+138;
  const palette=[0x56697a,0x6d6765,0x7d6257,0x676c74,0x4c5f6c,0x837c6d,0x565b64];
  function silhouette(axis, first, sign, start, end, side) {
    const boxes=[];
    for (let row=0; row<5; row++) {
      for (let j=start;j<=end;j++) {
        const sample=k=>hash(j+101*row+side*773,k);
        const t=first+sign*(row*54+sample(1)*14);
        const q=j*44+sample(2)*9;
        const x=axis==='x'?t:q, z=axis==='z'?t:q;
        const w=17+sample(3)*17,d=17+sample(4)*17;
        // Auch die fernen Türme stehen auf Land. Die Blickachse
        // zwischen den beiden Kaimauern bleibt auf Wasserhöhe offen.
        if (axis==='z' && x+w/2>shore-2 && x-w/2<opposite+2) continue;
        if (axis==='z' && o.westfluss && x-w/2-2<o.westfluss[1]+2 && x+w/2+2>o.westfluss[0]-2) continue;
        const focus=Math.exp(-Math.pow((q-15)/151,2));
        const icon=(row===1 && (j===side-3 || j===7-side)) || (side===3 && row===0 && j===-3);
        const h=icon ? (side===3 && j===-3 ? 194 : 119+focus*47+sample(12)*32) : 22+Math.pow(sample(5),1.85)*(76+focus*45)+row*8;
        const stone=palette[Math.floor(sample(6)*palette.length)];
        const part=(ww,hh,dd,base,color)=>boxes.push({x,y:base+hh*.5,z,w:ww,h:hh,d:dd,farbe:color});
        part(w,h+.08,d,-.08,stone);
        if (!row) {
          // Niedrige Backsteinsockel und zurückgesetzte Dachgeschosse
          // verzahnen die Nahkulisse mit den hohen Reihen hinter ihr.
          const sockel=5+sample(15)*10;
          part(w+4,sockel,d+3,-.13,palette[(j+70+side)%palette.length]);
          part(w+4.4,.51,d+3.4,sockel-.14,0x56545a);
        }
        if (icon || sample(7)>.45) {
          let y=h;
          const levels=icon?(j<2?4:3):1+Math.floor(sample(8)*2);
          for(let k=0;k<levels;k++){
            const size=.79-k*.155, rise=icon ? 9-k : 6;
            part(w*size,rise,d*size,y,stone);
            if(icon) {
              part(w*size+.25,1.35,d*size+.25,y+rise-1.35,0xffc777);
              for(const s of [-1,1]) for(const q of [-1,1])
                boxes.push({x:x+w*size*.48*s,y:y+rise*.5,z:z+d*size*.48*q,w:.74,h:rise,d:.74,farbe:0xffbc53});
            }
            y+=rise;
          }
          if (icon || sample(9)>.75) {
            part(2.4,icon?17:8,2.4,y,icon?0xffdda1:0x52515b);
            if(icon) { part(.7,15,.7,y+17,0x514056); part(1.3,1.4,1.3,y+32,0xff4734); }
          }
        }
      }
    }
    if (axis==='z') {
      // Hafenlager und Anleger direkt hinter beiden Stadtgrenzen.
      const rand = sign<0 ? north : south;
      for(const s of [-1,1]) for(let i=0;i<11;i++) {
        const x=s<0 ? shore : opposite, z=rand+sign*(19+i*38);
        const h=5+hash(i+side*42,s+8)*10;
        boxes.push({x:x+15*s,y:h*.5-.06,z,w:19,h,d:26,farbe:i%2?0x774e47:0x685e5a},
          {x:x+15*s,y:h,z,w:20,h:.57,d:27,farbe:0x4c535f});
        if(i%3===0) {
          boxes.push({x:x-9*s,y:water+.51,z,w:21,d:6.4,h:.71,farbe:0x756052});
          for(const j of [-1,1]) boxes.push({x:x-18*s,y:water+.54,z:z+2.85*j,w:.48,h:2.6,d:.48,farbe:0x423e42});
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
  silhouette('x',o.westfluss?o.westfluss[0]-26:west-75,-1,-7,7,3);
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
  const LADEN=window.CITY_LADEN312&&o.look?window.CITY_LADEN312(T,{look:o.look}):null, sorten=LADEN?12:shops.length;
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
    g.shadowColor=i%2?'#ff3e42':'#ef9b41';g.shadowBlur=9;
    g.fillStyle='#ffcb9c';g.fillText(i===4?'24 H':'OPEN',256,117);g.shadowBlur=0;
    // Imbisskarte, Preistafel und Schaufensteraufkleber auf dem Atlas.
    if(i===2 || i===5 || i===4) {
      rect('#845e46',26,106,65,87);rect('#22322f',29,109,59,81);
      g.font='bold 11px Georgia';g.fillStyle='#ffedcd';g.fillText(i===2?'LIVE':'MENU',58,120);
      for(let j=0;j<6;j++){
        rect('#d6d4bf',35,131+j*9,19+hash(j,i)*14,2);
        rect('#eab985',74,131+j*9,8,2);
      }
    }
    for(let k=0;k<3;k++)rect(['#ead491','#689abc','#e57a54'][k],226,190+k*9,14,6);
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
  // Freie Ecke im Atlas. Treppe, schmiedeeiserne Geländer und Oberlicht
  // liegen im Eingang zurück, die Gehwege bleiben frei.
  const stoops=[];
  for(let j=0;j<2;j++){
    const ox=2+j*191;
    g.save();g.translate(ox,404);
    const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    fill('#312524',28,8,134,173);
    fill(j?'#925b44':'#805449',35,13,120,158);
    for(let i=0;i<8;i++){
      fill('#583933',35,17+i*17,120,2);
      fill('#b48062',35,19+i*17,120,1);
    }
    fill('#4b322b',48,21,94,135);fill('#c69973',52,24,86,127);
    fill('#171b20',57,27,76,126);fill('#ffce80',62,33,66,14);
    for(const a of [82,106])fill('#5b372b',a,32,3,17);
    for(const a of [62,96]){
      fill(j?'#2a423e':'#542720',a,50,32,102);fill('#2d1f1b',a+4,55,24,56);
      fill(j?'#deb06f':'#475459',a+6,57,20,52);fill('#231c19',a+3,119,26,26);
      fill('#ffc970',a+3,112,4,4);
    }
    for(let i=0;i<7;i++){
      const hw=42+i*6;
      fill(i%2?'#805647':'#805041',95-hw,152+i*11,2*hw,11);
      fill('#c9997b',95-hw,152+i*11,2*hw,3);
      fill('#3d2c24',95-hw,161+i*11,2*hw,2);
    }
    for(const a of [-1,1]){
      g.strokeStyle='#181516';g.lineWidth=5;g.beginPath();g.moveTo(95+a*46,113);g.lineTo(95+a*81,186);g.stroke();
      for(let i=0;i<6;i++)fill('#19191b',94+a*(46+i*7),113+i*14,3,43);
      fill('#e5b266',91+a*81,180,9,7);
    }
    fill('#cca37e',19,6,152,8);fill('#432b27',23,15,144,4);
    g.restore();stoops.push([ox+1,405,187,230]);
  }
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
  const pos=[],uv=[],ix=[],innen=[],lichtFelder=[];
  function face(x,y,z,nx,nz,width,height,r){
    const j=pos.length/3, a=width*.5, b=height*.5;
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x+s*nz*a,y+t*b,z-s*nx*a);
      // Nur die Ladenfronten im Atlas erhalten bewegte Kunden.
      innen.push((1+s)*.5,(1+t)*.5,r[0]>=1024 ? .5+hash(Math.floor(x),Math.floor(z))*31 : -1);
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
  // Kabel, Pylone, Kais und Dachkanten teilen sich eine Lichtgeometrie.
  const lamps=[],colour=[],strength=[],night={value:0},streetLight={value:0};
  const dot=(x,y,z,power=1,red=false)=>{
    lamps.push(x,y,z);colour.push(1,red?.12:.74,red?.034:.396);strength.push(power);
  };
  const lampStart=strength.length;
  // Eine gemeinsame Lichtfläche für die warmen Kegel auf dem Asphalt.
  // Nur vor der Kamera und erst in der Dämmerung sichtbar.
  const pools=new T.InstancedMesh(new T.PlaneGeometry(12.4,12.4),new T.ShaderMaterial({
    uniforms:{streetLight},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 p;
      varying float nearLamp;
      void main(){
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;p=2.*(uv-.5);
        nearLamp=1.-smoothstep(68.,193.,-mv.z);
      }`,
    fragmentShader:`
      uniform float streetLight;
      varying float nearLamp;
      varying vec2 p;
      void main(){
        float pool=1.-smoothstep(.0,1.,dot(p,p));
        gl_FragColor=vec4(1.,.70,.40,${o.lichtkarte?'.10':'.40'}*pool*pool*streetLight*nearLamp);
      }`
  }),(o.laternen||[]).length);
  pools.frustumCulled=false;
  for(const [i,[x,z,a,fuss]] of (o.laternen||[]).entries()){
    const px=x+Math.cos(a)*o.arm,pz=z-Math.sin(a)*o.arm;
    dot(px,fuss+o.birne-.072,pz,1.42);
    const y=o.bruecke&&px>o.bruecke.x0&&px<o.bruecke.x1&&Math.abs(pz-o.bruecke.z)<10?.322:fuss>(o.slab||.25)+.04?fuss+.14:.04;
    pools.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(px,y,pz));
  }
  // Die Strassenleuchten auf den Ampelmasten, siehe licht.js.
  const mastStart=strength.length;
  if(o.lichtkarte)for(const m of o.mastlampen||[])dot(m[0],m[1],m[2],1.5);
  const lampEnd=strength.length;
  pools.name='Laternenlicht';group.add(pools);
  if(o.bruecke){
    const br=o.bruecke;
    for(const s of [-1,1]){
      const z=br.z+s*br.breite;
      for(let x=br.x0;x<=br.x1;x+=2.5) {
        dot(x,br.seilY(x)+.18,z,1.14);
        if((x-br.x0)%5===0)dot(x,1.12,z-s*.42,.83);
      }
      for(const x of br.pfeiler){
        dot(x,44.22,z,1.9,true);
        for(const y of [12,25,38.39,43.72]){
          deco.push({w:3.13,h:.32,d:3.13,x,y,z,farbe:0x9a8161});
          for(const j of [-1,1]) dot(x+j*1.6,y,z+1.53*s,1.58);
        }
        for(const y of [19.5,32.5]){
          for(const a of [-1,1])
            deco.push({w:.48,h:.44,d:Math.hypot(9,10.7),x,y,z:br.z+s*4.5,rx:a*.872,farbe:0x3e4b54});
        }
      }
    }
    for(const s of [-1,1])for(const offset of [-116,-56,46,124]){
      // Schwimmstege liegen außerhalb der Fahrspuren der Wassertaxis.
      const kante=s>0?shore:br.x1-4,z=offset+(s>0?0:15);
      const x=kante+7*s;
      deco.push({x,y:water+.18,z,w:14,h:.41,d:4.7,farbe:0x786052});
      for(const j of [-1,1])for(let i=0;i<5;i++){
        const px=kante+s*(1+i*3.1),pz=z+j*2.15;
        deco.push({x:px,y:water+.21,z:pz,w:.33,h:1.75,d:.33,farbe:0x473b32});
        if(i%2===0)dot(px,water+1.14,pz,1.21);
      }
    }
  }
  const sides={N:[0,1],S:[0,-1],O:[1,0],W:[-1,0]};
  const filialen=Array.from({length:sorten},()=>[]);
  for(let i=0;i<o.houses.length;i++){
    const house=o.houses[i],{x,z,h,w,d}=house;
    // Freistehende Häuser an derselben Avenue mit der Schauseite zur Straße.
    const avenue = 25+pitch*Math.round((x-25)/pitch);
    const nahe = Math.abs(x-avenue)-w*.5;
    const dir=x>=330 ? [-1,0] : house.zeile ? sides[house.zeile.split('|')[2]]
      : nahe>6 && nahe<12.5 ? [Math.sign(avenue-x),0] : null;
    if (dir) {
      const [nx,nz]=dir, width=nx?d:w, thick=(nx?w:d)*.5;
      const front=(y,ww,hh,r)=>face(x+nx*(thick+.08),y+o.slab,z+nz*(thick+.08),nx,nz,ww,hh,r);
      const row=house.visual==='merged' && h<32 && (house.art==='WOHN' || x>=330 || z>75);
      if(house.visual==='merged' && h>10 && hash(i,301)>(row?.16:.35)){
        const eg=house.hf?house.hf.eg:4;
        const fh=(h-1.75-eg)/Math.max(1,Math.round((h-1.75-eg)/3.1));
        for(let base=eg+.55;base+fh*2<h-.78;base+=fh*2)
          front(base+fh,Math.min(width*.78,5.25),fh*2,rails);
      }
      // Getrennte Sortimente auf den beiden Straßenseiten verhindern
      // identische Schaufenster direkt gegenüber.
      // Jede Nachbarschaft hat ihren eigenen Mix. Pro Straßenseite
      // vier Varianten, mit denselben Koordinaten immer reproduzierbar.
      const ort=viertel(x,z,shore,o.opposite);
      const mix=LADEN?(ort==='SoHo'||ort==='The Village' ? [6,7,10,1,4,8,9,2] :
        ort==='Midtown'||ort==='Downtown' ? [4,5,10,1,11,2,0,3,6,9,7,8] :
        ort==='Riverside'||ort==='East Bank' ? [0,8,4,3,11,1,9,7] : [0,7,4,3,2,1,9,8]):ort==='SoHo'||ort==='The Village' ? [6,7,2,1,4,7,6,3] :
        ort==='Midtown'||ort==='Downtown' ? [4,5,0,1,2,5,6,3] :
        ort==='Riverside'||ort==='East Bank' ? [0,5,4,3,6,1,0,7] : [0,7,4,3,2,1,0,3];
      function ladenWahl(seit=0){
        const px=x+nx*thick+nz*seit,pz=z+nz*thick-nx*seit;
        const start=2*Math.floor(hash(i,302+Math.round(seit))*mix.length*.5)+(nx+nz>0?1:0);
        // Abstand zur nächsten Filiale in Weltkoordinaten, damit auch
        // die zwei Seiten einer Kreuzung verschiedene Schilder bekommen.
        let shop=mix[start], beste=-1;
        for(let l=0;l<mix.length;l+=2){
          const id=mix[(start+l)%mix.length];
          let ab=42*42;
          for(const j of filialen[id])ab=Math.min(ab,(j.px-px)**2+(j.pz-pz)**2);
          if(ab>beste){beste=ab;shop=id;}
          if(ab>=42*42)break;
        }
        filialen[shop].push({px,pz});
        return shop;
      }
      /* Gebaute Fronten (laden312.js), an breiten Haeusern mehrere Laeden nebeneinander */
      function ladenzeile(hoechst){
        const platz=width-.5, n=Math.max(1,Math.min(hoechst,Math.floor(platz/6.2))), ww=Math.min(8.35,platz/n-.12), hh=Math.min(3.56,ww*.6);
        for(let j=0;j<n;j++){
          const l=(j-(n-1)/2)*(ww+.12), shop=ladenWahl(l), px=x+nx*(thick+.03)+nz*l, pz=z+nz*(thick+.03)-nx*l;
          LADEN.setze({x:px,y:o.slab,z:pz,nx,nz,ww,hh,laden:shop});
          lichtFelder.push({x:px+nx*.1,z:pz+nz*.1,nx,nz,ww,ton:LADEN.ART[shop].ton});
        }
      }
      const zentral=house.art==='GESCHAEFT' || house.art==='ZENTRUM' || Math.abs(avenue-25)<1;
      const chance=hash(i,306);
      // Freie Türen und begehbare Innenräume bleiben nutzbar. Neue Schaufenster
      // nur an geschlossenen Häusern, flach genug für dieselbe Kletterebene.
      if(row && width>5 && chance<.69) {
        front(2.04,3.39,4.03,stoops[i%2]);
        if(LADEN)window.CITY_LADEN312.treppen.push({x:x+nx*thick,z:z+nz*thick,nx,nz,ww:3.39});
      } else if(width>6 && h>7 && (house.visual==='merged' || nx!==0) &&
          chance<(zentral ? .82 : house.art==='WOHN' ? .10 : .37)){
        if(LADEN){ladenzeile(zentral?3:1);continue;}
        const shop=ladenWahl(), ww=Math.min(width*.9,8.35), hh=Math.min(3.64,ww*.54);
        front(.07+hh*.5,ww,hh,fronts[shop]);
        const ton=[0xffbd73,0xff8844,0xf088b7,0xa7efe2,0xffac55,0x68dffc,0xa887ff,0xffcf85][shop];
        lichtFelder.push({x:x+nx*(thick+.12),z:z+nz*(thick+.12),nx,nz,ww,ton});
        // Schmale auskragende Markisen mit farbigem Saum. Die begehbare
        // Ebene und die Türen bleiben frei.
        const tiefe=ort==='SoHo'||ort==='The Village'?.53:.34;
        for(let sp=0;sp<9;sp++){
          const u=(sp-4)*ww/9;
          deco.push({w:nx?tiefe:ww/9,d:nx?ww/9:tiefe,h:.105,
            x:x+nx*(thick+.085+tiefe*.5)+nz*u,
            z:z+nz*(thick+.085+tiefe*.5)-nx*u,y:o.slab+.78*hh,
            farbe:sp%2?0xeedbb3:parseInt(shops[shop][1].slice(1),16)});
        }
        deco.push({w:nx ? .145 : ww+.12, d:nx ? ww+.12 : .145,h:.1,
          x:x+nx*(thick+.041),z:z+nz*(thick+.041),y:o.slab+hh+.1,farbe:0x372f29});
        for(const s of [-1,1])dot(x+nx*(thick+.14)+s*nz*ww*.425,hh+.01,z+nz*(thick+.14)-s*nx*ww*.425,.58);
      } else if(width>5 && h>7 && chance<(zentral ? .93 : .53)){
        if(LADEN)ladenzeile(zentral?2:1);
        else front(3.21,Math.min(width*.81,6.6),.89,shopUv[ladenWahl()]);
      }
    }
    // Kräftige, schlanke Pfeiler betonen die Höhe. Die begehbare Oberkante
    // und die Kollisionsform jedes Turms bleiben identisch.
    if(h<42){
      if(h>9 && house.visual==='merged'){
        const start257=deco.length;
        const stone = x>=330 ? 0x7d5140 : z>75 ? 0x9f7158 : 0x827a71;
        for(const [dy,col] of [[.33,stone],[.56,0x44332f],[1.21,stone]])
          deco.push({w:w+.13,h:.16,d:d+.13,x,y:h+o.slab-dy,z,farbe:col});
        if(h<27 && w>7 && d>7 && hash(i,606)<.26){
          // Leichte Wäscheleine quer am hinteren Dachrand.
          for(const a of [-1,1])deco.push({x:x+a*2.17,y:h+o.slab+1.04,z:z-d*.5+1,w:.065,h:2.08,d:.065,farbe:0x564f42});
          deco.push({x,y:h+o.slab+1.91,z:z-d*.5+1,w:4.39,h:.027,d:.027,farbe:0x302a31});
          for(let j=0;j<4;j++){
            const l=.47+.61*hash(i,j+700);
            deco.push({x:x-1.6+j*.99,y:h+o.slab+1.91-l*.5,z:z-d*.5+1,w:.69,h:l,d:.025,farbe:[0xeee3cb,0x4b657e,0xb0473c,0xccae87][j],rx:-.12});
          }
        }
        house.dach257?.push(...deco.slice(start257));
      }
      continue;
    }
    const start268=deco.length;
    if(h>60){const idx=strength.length;dot(x,h+o.slab+.28,z,1.33,true);
      house.licht268=()=>{glow.attributes.power.setX(idx,0);glow.attributes.power.needsUpdate=true};
      house.lichtAn313=()=>{glow.attributes.power.setX(idx,strength[idx]);glow.attributes.power.needsUpdate=true}}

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
    house.dach257?.push(...deco.slice(start268));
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
  const laden312=LADEN?LADEN.baue(group):null; if(LADEN&&typeof window!=="undefined")window.CITY_LADEN312.liste=LADEN.liste;
  const signs=new T.BufferGeometry();
  signs.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  signs.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); signs.setIndex(ix);
  signs.setAttribute('laden',new T.Float32BufferAttribute(innen,3));
  const texture=new T.CanvasTexture(sheet);texture.anisotropy=4;
  const signMaterial=new T.MeshBasicMaterial({map:texture,alphaTest:.42});
  // Bewegung hinter den Scheiben. Kopf und Schultern ziehen an
  // Türrahmen und Regalen vorbei. Keine zusätzlichen Figuren oder Mixer.
  signMaterial.onBeforeCompile=sh=>{
    sh.uniforms.ladenZeit=u.time;sh.uniforms.ladenLicht=night;
    sh.vertexShader='attribute vec3 laden; varying vec3 vLaden;\n'+
      sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLaden=laden;');
    sh.fragmentShader='uniform float ladenZeit,ladenLicht; varying vec3 vLaden;\n'+
      sh.fragmentShader.replace('#include <tonemapping_fragment>',`
        if(vLaden.z>0.){
          float x=vLaden.x,y=vLaden.y,seed=vLaden.z;
          float neu=.5+.5*sin(ladenZeit*(.46+.085*fract(seed))+seed*4.);
          float dx=x-(-.28+1.56*neu),dy=y-.465-.009*sin(ladenZeit*8.+seed);
          float person=1.-smoothstep(.85,1.1,length(vec2(dx*38.,dy*16.)));
          person=max(person,(1.-smoothstep(.82,1.,length(vec2(dx*17.,(dy+.21)*6.))))*
            smoothstep(.10,.18,y));
          float scheibe=smoothstep(.103,.118,abs(x-.5))*(1.-smoothstep(.455,.49,abs(x-.5)));
          gl_FragColor.rgb*=1.-.72*person*scheibe;
          gl_FragColor.rgb+=vec3(.11,.061,.019)*smoothstep(.36,.79,y)*ladenLicht;
        }
        #include <tonemapping_fragment>`);
  };
  signMaterial.customProgramCacheKey=()=>'cs-laeden-110';
  // Farbiges Streulicht unter den Schaufenstern. Die Streifen teilen
  // sich eine Geometrie, auch wenn mehrere Läden im Bild sind.
  const lp=[],lf=[],lu=[],li=[];
  for(const {x,z,nx,nz,ww,ton} of lichtFelder){
    const c=new T.Color(ton), k=lp.length/3;
    for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]]){
      const offset=a*(ww*.58+b*.87);
      lp.push(x+nz*offset+nx*b*3.25,o.slab+.028,z-nx*offset+nz*b*3.25);
      lu.push(a,b);lf.push(c.r,c.g,c.b);
    }
    li.push(k,k+1,k+2,k,k+2,k+3);
  }
  const bodenLicht=new T.BufferGeometry();
  bodenLicht.setAttribute('position',new T.Float32BufferAttribute(lp,3));
  bodenLicht.setAttribute('tint',new T.Float32BufferAttribute(lf,3));
  bodenLicht.setAttribute('uv',new T.Float32BufferAttribute(lu,2));bodenLicht.setIndex(li);
  const schein=new T.Mesh(bodenLicht,new T.ShaderMaterial({
    uniforms:{night,rain:u.rain},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 tint; varying vec3 farbe;varying vec2 p;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        farbe=tint*(1.-smoothstep(42.,105.,-mv.z));p=uv;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 farbe;varying vec2 p;uniform float night,rain;
      void main(){
        float pool=(1.-smoothstep(.47,1.,abs(p.x)))*(1.-p.y)*(1.-p.y);
        float glas=.77+.23*cos(17.*p.x);
        gl_FragColor=vec4(farbe,night*pool*glas*(.42+.21*rain));
      }`
  }));
  schein.name='Ladenlicht';group.add(schein);
  const streetsMesh=new T.Mesh(signs,signMaterial); streetsMesh.name='Avenues';group.add(streetsMesh);
  if(deco.length)group.add(new T.Mesh(merge(deco),new T.MeshLambertMaterial({vertexColors:true})));

  const glow=new T.BufferGeometry();
  glow.setAttribute('position',new T.Float32BufferAttribute(lamps,3));
  glow.setAttribute('col',new T.Float32BufferAttribute(colour,3));
  glow.setAttribute('power',new T.Float32BufferAttribute(strength,1));
  glow.setAttribute('bulb',new T.Float32BufferAttribute(strength.map((_,i)=>i>=lampStart&&i<lampEnd?1:0),1));
  const points=new T.Points(glow,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{night,streetLight},
    vertexShader:`
      attribute vec3 col;
      attribute float power, bulb;
      uniform float night,streetLight;
      varying vec3 tint;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        float z=max(1.,-mv.z);
        tint=col*mix(night,streetLight,bulb)*(1.-smoothstep(230.,530.,z))*smoothstep(1.,5.,z);
        gl_PointSize=clamp(power*(2.5+392./z),2.6,25.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float halo=pow(max(0.,1.-r),2.);
        gl_FragColor=vec4(tint,(.78*halo+.93*(1.-smoothstep(.07,.38,r))));
      }`
  }));
  points.name='East River • Lichter';group.add(points);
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
    /* Umgefahrener Mast: seine Strassenschilder und sein Lichtpunkt gehen
       mit. Je Ampelmast vier Flaechen zu vier Ecken, die ersten im Netz. */
    schild(i,an){
      const p=signs.attributes.position;
      for(let k=i*16;k<i*16+16;k++){const weg=p.getY(k)<-50;if(an===weg)p.setY(k,p.getY(k)+(an?200:-200));}
      p.needsUpdate=true;
      if(o.lichtkarte&&o.mastlampen){const q=glow.attributes.power;q.setX(mastStart+i,an?1.5:0);q.needsUpdate=true;}
    },
    laeden:lichtFelder, laden312,
    leuchte(i,an){const p=glow.attributes.power;p.setX(lampStart+i,an?1.42:0);p.needsUpdate=true;},
    verkehr:fernverkehr(T,group,merge),
    update(dt,light,dusk,rain,dir,far,blue=0,rooms=1-light,lamp=1-light){
      night.value=Math.min(1,Math.max(0,rooms*1.44+lamp*.24-.057));
      streetLight.value=lamp;
      schein.visible=night.value>.003;
      pools.visible=lamp>.001;points.visible=night.value>.001||pools.visible;
      u.time.value+=dt; u.light.value=light; u.dusk.value=dusk;
      u.horizon.value.copy(scene.background || scene.fog.color); u.sunDir.value.copy(dir);
      u.haze.value.copy(scene.fog.color); u.blue.value=blue; u.litRooms.value=rooms;
      u.range.value=(far>=500?790:far>=365?725:495)*(1-rain*.22);
      u.rain.value=rain; signMaterial.color.setRGB(.86+.14*light,.73+.27*light,.61+.39*light);
      for(const b of boats){
        const t=u.time.value, distance=south-north, v=b.dir>0?5.8:7.2;
        const along=((t*v+distance*(b.dir>0 ? .31 : .57))%distance);
        const scale=Math.min(1,along/20,(distance-along)/20);
        b.boat.position.set(shore+69+11*b.dir,water+.1+.033*Math.sin(t*2.9+b.dir)-1.9*(1-scale),b.dir>0?north+along:south-along);
        b.boat.rotation.z=.022*Math.sin(t*1.78+b.dir);
        b.boat.material.emissive.setRGB(.12*night.value,.077*night.value,.031*night.value);
      }
    }
  };
}
if (typeof module!=='undefined') module.exports={viertel,bauen};
else window.CITY_MANHATTAN={viertel,bauen};
})();
