// City Swing 2.0 – Testseite auf Netlify (eigene Seite, NICHT das echte Spiel auf GitHub Pages).
// Aufruf: node cs-test-deploy.cjs   (legt die Seite beim ersten Mal an, danach Update)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const c = require(process.env.APPDATA + '/netlify/Config/config.json');
const TOK = Object.values(c.users)[0].auth.token;
const B = 'https://api.netlify.com/api/v1', ROOT = 'C:/Users/Salma/Projects/City-Swing-Integration';
const MERK = __dirname + '/cs-test-site.json';   // Kennung der Testseite (keine Geheimnisse)
const api = async (p, o = {}) => { const r = await fetch(B + p, { ...o, headers: { Authorization: 'Bearer ' + TOK, ...(o.headers || { 'content-type': 'application/json' }) } });
  const t = await r.text(); if (!r.ok) throw Error(r.status + ' ' + t.slice(0, 300)); try { return JSON.parse(t); } catch { return t; } };
const NUR = ['index.html', 'game.js', 'menu.js', 'city-visuals.js', 'mission-interiors.js', 'lib', 'assets'];
function walk(d, out = []) { for (const n of fs.readdirSync(d)) { const f = path.join(d, n); fs.statSync(f).isDirectory() ? walk(f, out) : out.push(f); } return out; }
(async () => {
  let site = fs.existsSync(MERK) ? JSON.parse(fs.readFileSync(MERK, 'utf8')) : null;
  if (!site) {
    const name = 'city-swing-test-' + crypto.randomBytes(3).toString('hex');
    const s = await api('/sites', { method: 'POST', body: JSON.stringify({ name }) });
    site = { id: s.id, url: s.ssl_url || s.url, name };
    fs.writeFileSync(MERK, JSON.stringify(site));
    console.log('Neue Testseite angelegt:', site.name);
  }
  const files = {}, bySha = {};
  for (const top of NUR) {
    const p = path.join(ROOT, top);
    const liste = fs.statSync(p).isDirectory() ? walk(p) : [p];
    for (const f of liste) {
      const rel = '/' + path.relative(ROOT, f).split(path.sep).join('/');
      const sha = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
      files[rel] = sha; bySha[sha] = f;
    }
  }
  // Testseite nicht in Suchmaschinen
  const headers = '/*\n  X-Robots-Tag: noindex, nofollow\n';
  const hs = crypto.createHash('sha1').update(headers).digest('hex'); files['/_headers'] = hs; bySha[hs] = { inhalt: headers };
  console.log('Dateien:', Object.keys(files).length);
  const d = await api(`/sites/${site.id}/deploys`, { method: 'POST', body: JSON.stringify({ files, title: 'City Swing 2.0 Test' }) });
  console.log('hochzuladen:', d.required.length);
  for (const sha of d.required) {
    const rel = Object.keys(files).find((k) => files[k] === sha); const q = bySha[sha];
    const body = q.inhalt !== undefined ? Buffer.from(q.inhalt) : fs.readFileSync(q);
    await api(`/deploys/${d.id}/files${encodeURI(rel)}`, { method: 'PUT', body, headers: { 'content-type': 'application/octet-stream' } });
  }
  for (let i = 0; i < 90; i++) { const s = await api(`/deploys/${d.id}`); if (s.state === 'ready') { console.log('FERTIG', site.url); return; }
    if (s.state === 'error') throw Error(s.error_message); await new Promise((r) => setTimeout(r, 2000)); }
  console.log('Zeitueberschreitung');
})().catch((e) => { console.error('FEHLER', e.message); process.exit(1); });
