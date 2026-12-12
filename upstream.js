// Busca os dados da guerra: primeiro na API oficial do jogo, depois na API comunitária.
const OFFICIAL = 'https://api.live.prod.thehelldiversgame.com/api/';
const COMMUNITY = 'https://api.helldivers2.dev/raw/api/';

// Só estes caminhos podem ser pedidos pela interface.
const ALLOWED = [
  /^WarSeason\/current\/WarID$/,
  /^WarSeason\/\d+\/(Status|WarInfo)$/,
  /^v2\/Assignment\/War\/\d+$/,
  /^NewsFeed\/\d+$/,
  /^Stats\/war\/\d+\/summary$/,
];

async function tryFetch(url, headers, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers, signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

// Contorno dos setores do mapa (licença GPL, autor TauCetiV, via helldivers.wiki.gg).
// É baixado na hora em vez de vir embutido no app.
const SECTORS_URL = 'https://raw.githubusercontent.com/helldivers-2/companion/main/src/_data/sectors.json';

// Ícones das subfacções (traçados por fãs, repositório parion/griffdive). Também baixados na hora.
const SUBICON_URL = 'https://raw.githubusercontent.com/parion/griffdive/main/public/images/strains/';
const SUBICONS = ['Appropriators', 'Cyborgs', 'Incineration_Corps', 'Jet_Brigade', 'Mindless_Masses', 'Predator_Strain', 'Rupture_Strain', 'Spore_Burst_Strain', 'Vote_Snatchers'];
async function getSubIcons() {
  const out = {};
  await Promise.all(SUBICONS.map(async (n) => {
    try {
      let txt;
      if (process.env.HD_SUBICON_DIR) txt = require('fs').readFileSync(require('path').join(process.env.HD_SUBICON_DIR, n + '_Icon.svg'), 'utf8');
      else {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
        try { const r = await fetch(SUBICON_URL + n + '_Icon.svg', { signal: ctl.signal, headers: { 'User-Agent': 'helldivers-mapa' } }); if (!r.ok) return; txt = await r.text(); } finally { clearTimeout(t); }
      }
      txt = txt.replace(/^\s*<\?xml[^>]*\?>/, '').replace(/^\s*<!DOCTYPE[^>]*>/i, '').replace(/<!--[\s\S]*?-->/g, '');
      if (txt.length < 20000 && /^\s*<svg[\s>]/.test(txt) && !/<script|\son[a-z]+\s*=|href\s*=/i.test(txt)) out[n] = txt;
    } catch {}
  }));
  return out;
}

async function getWar(path, lang = 'pt-BR') {
  if (path === 'hist/all') return { source: 'comunidade', data: await require('./history').getHistory() };
  if (path === 'geo/subicons') return { source: 'comunidade', data: await getSubIcons() };
  if (path === 'geo/sectors') return { source: 'comunidade', data: await tryFetch(SECTORS_URL, { 'User-Agent': 'helldivers-mapa' }, 20000) };
  if (!ALLOWED.some((re) => re.test(path))) throw new Error('Caminho não permitido: ' + path);
  const base = process.env.HD_UPSTREAM;
  const headers = { 'Accept-Language': lang, 'User-Agent': 'helldivers-mapa/0.1' };
  if (base) return { source: 'teste', data: await tryFetch(base + path, headers, 15000) };
  try {
    return { source: 'oficial', data: await tryFetch(OFFICIAL + path, headers, 15000) };
  } catch (e1) {
    try {
      const data = await tryFetch(COMMUNITY + path, { ...headers, 'X-Super-Client': 'helldivers-mapa' }, 15000);
      return { source: 'comunitária', data };
    } catch (e2) {
      throw new Error(`Oficial: ${e1.message} · Comunitária: ${e2.message}`);
    }
  }
}

module.exports = { getWar };
