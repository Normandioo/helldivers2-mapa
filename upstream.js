// Busca os dados da guerra: primeiro na API oficial do jogo, depois na API comunitária.
const OFFICIAL = 'https://api.live.prod.thehelldiversgame.com/api/';
const COMMUNITY = 'https://api.helldivers2.dev/raw/api/';

// Só estes caminhos podem ser pedidos pela interface.
const ALLOWED = [
  /^WarSeason\/current\/WarID$/,
  /^WarSeason\/\d+\/(Status|WarInfo)$/,
  /^v2\/Assignment\/War\/\d+$/,
  /^NewsFeed\/\d+(\?fromTimestamp=\d+)?$/,
  /^Stats\/war\/\d+\/summary$/,
  /^SpaceStation\/\d+\/\d+$/,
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

// Ícones das subfacções, baixados na hora: os traçados por fãs do repositório parion/griffdive e, para as
// subfacções que faltam lá, os da helldivers.wiki.gg (autores no README).
const SUBICON_URL = 'https://raw.githubusercontent.com/parion/griffdive/main/public/images/strains/';
const WIKI_URL = 'https://helldivers.wiki.gg/images/';
const SUBICONS = Object.fromEntries(['Appropriators', 'Cyborgs', 'Incineration_Corps', 'Jet_Brigade', 'Mindless_Masses', 'Predator_Strain', 'Rupture_Strain', 'Spore_Burst_Strain', 'Vote_Snatchers']
  .map((n) => [n, SUBICON_URL + n + '_Icon.svg']));
Object.assign(SUBICONS, {
  Botnet: WIKI_URL + 'Botnet_Squadron_Automaton_Faction_Icon.png',
  Caustic_Strain: WIKI_URL + 'Caustic_Strain_Icon.svg',
  Noxious_Strain: WIKI_URL + 'Noxious_Strain_Icon.svg',
  Dragonroaches: WIKI_URL + 'Dragonroach_Icon.svg',
  Hive_Lords: WIKI_URL + 'Hive_Lord_Icon.svg',
  Invasion_Fleet: WIKI_URL + 'Invasion_Fleet_Enemy_Icon.svg',
  Helldiver: WIKI_URL + 'Helldiver_Icon.svg', // caveira do selo dos saltos em massa
  DSS: WIKI_URL + 'DSS_Icon.svg',
  DSS_Eagle: WIKI_URL + 'DSS_Eagle_Icon.svg',
  DSS_Blockade: WIKI_URL + 'DSS_Orbital_Blockade_Icon.svg',
  DSS_Ordnance: WIKI_URL + 'DSS_Heavy_Ordnance_Distribution_Icon.svg',
  SEAF: WIKI_URL + 'Heavy_SEAF_Presence_Icon.svg',
});

// Ícones do próprio jogo para cidades, fábricas, campanhas e condições do planeta (helldivers.wiki.gg).
Object.assign(SUBICONS, {
  City: WIKI_URL + 'Megacity_Icon.svg',
  Factory: WIKI_URL + 'Automaton_Megafactory_Icon.svg',
  Lib: WIKI_URL + 'Liberation_Campaign_Icon.svg',
  Def: WIKI_URL + 'Defense_Campaign_Icon.svg',
  ...Object.fromEntries(Object.entries({ acid_storms: 'Acid_Storms', blizzards: 'Blizzards', extreme_cold: 'Extreme_Cold', intense_heat: 'Intense_Heat', ion_storms: 'Ion_Storms',
    meteor_storm: 'Meteor_Storms', meteor_storms: 'Meteor_Storms', rainstorms: 'Rainstorms', sandstorms: 'Sandstorms', thick_fog: 'Thick_Fog', tremors: 'Tremors', volcanic_activity: 'Volcanic_Activity' })
    .map(([k, n]) => ['env_' + k, WIKI_URL + n + '_Environmental_Condition_Icon.svg'])),
});

// Baixa uma imagem e devolve como endereço data:, pronto para a interface.
async function getImage(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'helldivers-mapa' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  if (url.endsWith('.png')) {
    if (buf.length > 100000 || buf.toString('latin1', 1, 4) !== 'PNG') throw new Error('PNG inválido');
    return 'data:image/png;base64,' + buf.toString('base64');
  }
  let txt = buf.toString('utf8').replace(/^\s*<\?xml[^>]*\?>/, '').replace(/^\s*<!DOCTYPE[^>]*>/i, '').replace(/<!--[\s\S]*?-->/g, '');
  // os ícones das ações da DSS vêm com moldura e logo coloridos; só a parte branca é o símbolo da ação
  if (/\/DSS_\w+_Icon/.test(url)) txt = txt.replace(/<path[^>]*style="fill:#(?!fff)[0-9a-f]+[^>]*\/>/gi, '');
  if (txt.length > 20000 || !/^\s*<svg[\s>]/.test(txt) || /<script|\son[a-z]+\s*=|href\s*=/i.test(txt)) throw new Error('SVG inválido');
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt);
}
async function getSubIcons() {
  const out = {};
  await Promise.all(Object.entries(SUBICONS).map(async ([n, url]) => { try { out[n] = await getImage(url); } catch {} }));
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
