'use strict';
// Landing v2 auf dem v2-Helden: v1-Prototyp, v2 und der Spiel-Clip "land" bei gleichen Zeitanteilen und gleicher Kamera.
const path = require('node:path'), fs = require('node:fs');
module.exports = async function (api) {
  const out = path.join(api.root, 'art/blender-nextgen/renders/threejs/landing-v2'); fs.mkdirSync(out, { recursive: true });
  await api.open('?capture=1');
  const rep = {};
  for (const clip of ['proto:landing_pose', 'proto:landing_v2', 'land']) {
    rep[clip] = [];
    for (const frac of [0, 0.12, 0.25, 0.45, 0.7, 1.0]) {
      await api.ev(`T.setup(${JSON.stringify({ asset: 'hero2', which: 'new', mode: 'gameDay', env: 'neutral', clip })})`);
      await api.ev(`T.clip(${JSON.stringify(clip)})`);
      const st = await api.ev('T.stats()'); const dur = st.per[st.per.length - 1].clipDuration || 1;
      await api.ev(`T.view(${JSON.stringify({ yaw: 35, pitch: 6, dist: 48, target: null })})`);
      await api.ev(`T.renderAt(${Math.min(dur * frac, dur - 1e-3)})`);
      await api.shot(path.join(out, `${clip.replace('proto:', '')}_${String(Math.round(frac * 100)).padStart(3, '0')}.jpg`));
      rep[clip].push({ frac, dur, dims: await api.ev('T.dims ? T.dims() : null'), bones: await api.ev('T.boneCheck()') });
    }
  }
  fs.writeFileSync(path.join(api.root, 'art/blender-nextgen/reports/landing-v2-threejs.json'), JSON.stringify(rep, null, 1));
  api.log(JSON.stringify(Object.fromEntries(Object.entries(rep).map(([k, v]) => [k, v.map((x) => x.dims)]))));
};
