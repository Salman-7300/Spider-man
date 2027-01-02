/* Vom einzelnen Treffer bis zur nächsten Kreuzung. Das Spiel entscheidet über
   Treffer und Schaden. Diese Schicht beobachtet ausschließlich bestätigte Ereignisse. */
(function (api) {
  'use strict';
  function lesen(e,a,zeit) {
    if(e.boss || e.training || e.miniBoss || a.finisher) return 0;
    const art = a.hebt ? 'hoch' : a.feger ? 'tief' :
      a.art?.startsWith('g_tritt') || a.type==='kick' || a.art==='spin_l' ? 'bein' :
      a.art?.startsWith('hook') ? 'haken' : 'faust';
    const alt=e.muster190;
    const kennt=alt && zeit>=alt.t && zeit-alt.t<2.6;
    const n=kennt && alt.art===art ? Math.min(4,alt.n+1) : 1;
    e.muster190={art,n,t:zeit};
    // Wer zwei Mal dieselbe Linie abdeckt, öffnet die andere.
    return n>=3 ? n===3 ? 1 : 1.4 : kennt && alt.n>=2 && art!==alt.art ? -.75 : 0;
  }
  function viertel(){
    const liste=[];
    const statistik={alarm:0,bremsen:0,flucht:0,treffer:0};
    function melde(art,pos,t,r,sek) {
      // Lokales Ereignis statt pro Minute hunderter gleichartiger Meldungen.
      let a=liste.find(a=>a.art===art && Math.abs(a.pos.y-pos.y)<2 && (a.pos.x-pos.x)**2+(a.pos.z-pos.z)**2<5);
      if(!a){
        if(liste.length>=12)liste.shift();
        liste.push(a={art,pos:{},seit:t});statistik.alarm++;
      }
      a.pos.x=pos.x;a.pos.y=pos.y;a.pos.z=pos.z;
      a.r=r;a.bis=t+sek;
    }
    function takt(t) {
      for(let i=liste.length-1;i>=0;i--)if(liste[i].bis<t||liste[i].seit>t)liste.splice(i,1);
    }
    function alarm(p,maxDist) {
      if(!liste.length)return null;
      let b=null,dist=maxDist*maxDist;
      for(const a of liste){
        if(Math.abs(p.y-a.pos.y)>3.2)continue;
        const d=(p.x-a.pos.x)**2+(p.z-a.pos.z)**2;
        if(d<dist && d<a.r*a.r){b=a;dist=d;}
      }
      return b;
    }
    function tempo(c,v,t) {
      if(!liste.length || c.notfall || c.flucht || c.held || c.wrack || c.abbiegen || v<=0)return v;
      const p=c.mesh.position, x=c.axis==='x';
      let ziel=v;
      for(const a of liste){
        if(Math.abs(p.y-a.pos.y)>2.8)continue;
        const dx=a.pos.x-p.x,dz=a.pos.z-p.z, vor=(x?dx:dz)*c.dir, quer=Math.abs(x?dz:dx);
        if(vor<=0||vor>26||quer>5.6)continue;
        const brand=a.art==='brand', innen=quer<(brand?2.45:1.75);
        // Unterhalb des Anhaltewegs bremsen. Bei Fußgängern auf dem
        // Bürgersteig nur langsamer werden. Nachbarn blockieren keine Spur.
        const stopp=innen && (brand||a.art==='crash'||t-a.seit<.95);
        const ab=vor-(brand?6:4.3);
        ziel=Math.min(ziel,Math.sqrt(Math.max(0,ab)*11+(stopp?0:innen?6.25:36)));
      }
      if(ziel<v-.1){
        if(!(c.vorsichtBis>t))statistik.bremsen++;
        c.vorsichtBis=t+.35;
      }
      return ziel;
    }
    return {liste,melde,takt,alarm,tempo,statistik};
  }
  api.CITY_LESE190=lesen;
  api.CITY_VIERTEL190=viertel;
})(typeof window==='undefined'?module.exports:window);
