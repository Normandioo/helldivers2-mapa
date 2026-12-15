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

// Gravador próprio, na Cloudflare (pasta gravador/): uma amostra da API do jogo a cada 5 minutos, de onde o arquivo da comunidade parou.
const REC = process.env.HD_REC || 'https://hd-gravador.wpggodoi.workers.dev/historico';
const REC_AGE = 30 * 60e3;
const CAMPOS_REC = ['planetStatus', 'campaigns', 'planetEvents', 'planetAttacks', 'planetActiveEffects', 'planetRegions', 'spaceStations'];

// Quanto mais antigo, mais ralo (5 min nos últimos 3 dias, 30 min até 14 dias, 1 h antes disso): o app carrega tudo na memória.
async function getRec(desde) {
  const agora = Math.floor(Date.now() / 1000), out = [];
  for (const [de, ate, passo] of [[0, agora - 14 * 86400, 3600], [agora - 14 * 86400, agora - 3 * 86400, 1800], [agora - 3 * 86400, agora + 60, 300]]) {
    let t = Math.max(de, desde), ultimo = -1;
    for (let n = 0; n < 60 && t < ate; n++) {
      const r = await fetch(`${REC}?desde=${t}&ate=${ate}&passo=${passo}`, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'helldivers-mapa' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const { amostras } = await r.json();
      for (const a of amostras) {
        t = a.t;
        if (Math.floor(a.t / passo) === ultimo) continue; // o pedido seguinte recomeça no meio do mesmo intervalo
        ultimo = Math.floor(a.t / passo);
        try { const j = JSON.parse(zlib.gunzipSync(Buffer.from(a.dados, 'base64'))), d = j.status; out.push({ t: a.t, s: Object.fromEntries(CAMPOS_REC.map((k) => [k, d[k]])), o: j.ordens || [] }); } catch {}
      }
      if (amostras.length < 500) break;
    }
  }
  return out;
}
// junta as amostras à linha do tempo: ts[nC..] são as amostras, rec[i] é a de ts[nC + i]
async function juntaRec(h) {
  const nC = h.nC ?? h.ts.length;
  let rec;
  try { rec = await getRec(h.ts[nC - 1]); } catch { rec = h.rec || []; }
  return { ...h, ts: [...h.ts.slice(0, nC), ...rec.map((r) => r.t)], nC, rec, recBuilt: Date.now() };
}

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
  const h = await getComunidade();
  if (Date.now() - (h.recBuilt || 0) < REC_AGE) return h;
  mem = await juntaRec(h);
  try { fs.mkdirSync(path.dirname(cacheFile()), { recursive: true }); fs.writeFileSync(cacheFile(), JSON.stringify(mem)); } catch {}
  return mem;
}

async function getComunidade() {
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
