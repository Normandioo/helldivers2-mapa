// Histórico da guerra desde fev/2024, do projeto comunitário crosswaveomega/helldiversplanettable
// (registra a API do jogo a cada poucas horas). É baixado ao abrir, enxugado e guardado em cache no disco.
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

const BASE = 'https://raw.githubusercontent.com/crosswaveomega/helldiversplanettable/master/src/data/';
const MAX_AGE = 6 * 3600e3;
const KEEP_TYPES = new Set([
  'planet won', 'defense won', 'defense lost', 'invasion won', 'invasion lost', 'planet flip',
  'campaign_start', 'defense start', 'invasion start', 'Major Order Start', 'Major Order Won', 'Major Order Lost',
  'dss_move', 'full_occ', 'Biome Change', 'planet move', 'void_added', 'void_removed', 'light_gloom', 'medium_gloom', 'heavy_gloom', 'gloom_border', 'no_gloom',
]);

let mem = null;
const cacheFile = () => path.join(process.env.HD_CACHE_DIR || os.tmpdir(), 'hd-historico-v2.json');

async function fetchBuf(name) {
  if (process.env.HD_HIST_DIR) return fs.readFileSync(path.join(process.env.HD_HIST_DIR, name));
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 120000);
  try {
    const r = await fetch(BASE + name, { signal: ctl.signal, headers: { 'User-Agent': 'helldivers-mapa' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return Buffer.from(await r.arrayBuffer());
  } finally {
    clearTimeout(t);
  }
}

// Mantém só o que o mapa usa, em listas curtas: [eind, campo, valor, campo, valor, ...]
const FIELDS = { t: 't', hp: 'h', pl: 'p', link2: 'l', dss: 'd', show: 's', hidden: 'x', gls: 'g', exo: 'o' };
function compact(hist, gst) {
  const planets = {};
  for (const [idx, list] of Object.entries(gst.gstate)) {
    planets[idx] = list.map((e) => {
      const o = { e: e.eind };
      for (const [k, s] of Object.entries(FIELDS)) if (k in e) o[s] = k === 'pl' && typeof e.pl === 'string' ? 5 : e[k];
      if (e.position) { o.X = e.position.x; o.Y = e.position.y; }
      if (e.desc) o.u = e.desc.map((d) => d.name).filter(Boolean);
      return o;
    }).filter((o) => Object.keys(o).length > 1);
  }
  const events = [];
  let lastMo = null;
  for (const ev of hist.events) {
    const log = ev.log.filter((l) => KEEP_TYPES.has(l.type)).map((l) => [l.type, l.faction, l.planet.map((p) => p[1]), l.text]);
    const mo = ev.mo && ev.mo !== lastMo ? ev.mo : null;
    if (ev.mo) lastMo = ev.mo;
    if (log.length || mo) events.push([ev.eind, ev.timestamp, mo, log]);
  }
  return { ts: hist.timestamps, planets, links: gst.links, events, built: Date.now() };
}

async function getHistory() {
  if (mem && Date.now() - mem.built < MAX_AGE) return mem;
  let cached = null;
  try { cached = JSON.parse(fs.readFileSync(cacheFile(), 'utf8')); } catch {}
  if (cached && Date.now() - cached.built < MAX_AGE) return (mem = cached);
  try {
    const [h, g] = await Promise.all([fetchBuf('historydata.json'), fetchBuf('gstates.json')]);
    const hist = JSON.parse(h.toString('utf8'));
    const gst = JSON.parse(zlib.inflateSync(g).toString('utf8'));
    mem = compact(hist, gst);
    try { fs.mkdirSync(path.dirname(cacheFile()), { recursive: true }); fs.writeFileSync(cacheFile(), JSON.stringify(mem)); } catch {}
    return mem;
  } catch (e) {
    if (cached) return (mem = cached);
    throw e;
  }
}

module.exports = { getHistory };
