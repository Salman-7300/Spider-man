'use strict';
// Welche Heldendatei ist wirklich im Spiel? (glbModels.hero.__datei, Gelenke, Netze, Masse)
module.exports = async function (api) {
  await api.goto('index.html', 'window.__WEBHERO_TEST__ = true; window.__WEBHERO_SEED = 4711;',
    '!!(window.__dbg && window.__dbg.actorsReady && window.__dbg.glbModels.hero)', 180000);
  api.log(await api.ev(`(() => { const g = window.__dbg.glbModels; const h = g.hero; let bones = 0, meshes = [], tris = 0;
    h.scene.traverse((o) => { if (o.isBone) bones++; if (o.isMesh) { meshes.push(o.name + ':' + (o.material && o.material.name));
      tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    const hv = window.__dbg.heroVisual; let hvMeshes = 0; if (hv && hv.root) hv.root.traverse((o) => { if (o.isMesh && o.visible) hvMeshes++; });
    return { datei: h.__datei, ersatz: h.__ersatz, quelle: h.__quelle, scale: +h.scale.toFixed(4), bones, tris: Math.round(tris), meshes,
             clips: h.clips.length, heroVisualMeshes: hvMeshes, enforcer: g.enforcer ? g.enforcer.__datei : null }; })()`));
};
