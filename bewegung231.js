/* Positionskanäle im Beckenraum. Keine BVH-Weltbewegung auf Spielkollisionen übertragen. */
globalThis.CITY_MOCAP = {
  sample(name, u, out) {
    const a=globalThis.CITY_TAKES231?.[name];
    if(!a || !Number.isFinite(u)) return null;
    const n=a.length-1, loop=name==='run'||name==='walk';
    const f=n*(loop?u-Math.floor(u):Math.min(1,Math.max(0,u)));
    const i=Math.min(n-1,Math.floor(f)), t=f-i;
    const p=a[i-1]||a[loop?n-1:0], q=a[i], r=a[i+1], s=a[i+2]||a[loop?1:n];
    for(let k=0;k<22;k++){
      const d=r[k]-q[k], m=(r[k]-p[k])*.5, l=(s[k]-q[k])*.5;
      out[k]=q[k]+t*(m+t*(3*d-2*m-l+t*(m+l-2*d)));
    }
    return out;
  },
  attack(a,treff,out){
    const u=a.t<treff?.5*a.t/treff:.5+.5*(a.t-treff)/(1-treff);
    const j=a.ausKonter?2:a.finisher?1:Math.abs(a.stufe||0)%3;
    return this.sample(a.type==='kick'?'kick':'jab'+j,u,out);
  }
};
