{
'use strict';

/* ================= Configuração ================= */
const FACTIONS = {
  1: { name: 'Superterra', short: 'Superterra', color: '#4fb3ff' },
  2: { name: 'Terminídeos', short: 'Terminídeos', color: '#ffb020' },
  3: { name: 'Autômatos', short: 'Autômatos', color: '#ff4a3d' },
  4: { name: 'Iluminados', short: 'Iluminados', color: '#b06bff' },
};
const POLL = { status: 20e3, assign: 60e3, news: 60e3, summary: 120e3, info: 600e3 };
const HIST_KEY = 'hd-hist-v1';
const SNAP_KEY = 'hd-snap-v1';
const $ = (id) => document.getElementById(id);
const P = window.HD_PLANETS || {};
const fmt = new Intl.NumberFormat('pt-BR');
const fmtC = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const pct = (v, d = 1) => (v * 100).toFixed(d).replace('.', ',') + '%';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// O jogo marca destaques como <i=1>texto</i>: escapamos tudo e só então trocamos por negrito.
const richText = (s) => esc(s).replace(/&lt;i=\d+&gt;(.*?)&lt;\/i&gt;/g, '<b>$1</b>');
const faction = (id) => FACTIONS[id] || { name: 'Desconhecido', short: '?', color: '#8592a6' };
const ENV_PT = { acid_storms: 'Tempestades ácidas', blizzards: 'Nevascas', extreme_cold: 'Frio extremo', fire_tornadoes: 'Tornados de fogo', intense_heat: 'Calor intenso', ion_storms: 'Tempestades iônicas', meteor_storms: 'Chuva de meteoros', rainstorms: 'Tempestades', sandstorms: 'Tempestades de areia', thick_fog: 'Neblina densa', tremors: 'Tremores', volcanic_activity: 'Atividade vulcânica', normal_temp: 'Temperatura normal' };
// A API do jogo só dá os biomas em inglês; tradução do app. Nomes de cidades são nomes próprios e ficam como estão.
const BIOMA_PT = { arctic_glacier_base: 'Geleiras', arctic_glacier_coldrocky: 'Ossário gelado', arctic_glacier_tien_kwan: 'Tien Kwan', blackhole: 'Buraco negro', bug_hiveworld: 'Mundo-colmeia', cyberstan: 'Megafábrica de Cyberstan', deciduous_autumn: 'Floresta outonal', deciduous_fall: 'Floresta outonal', deciduous_base: 'Floresta decídua', deciduous_crimson: 'Floresta carmesim', magma_base: 'Magma', moor_arid: 'Charneca calcinada', moor_baseplanet: 'Planícies', moor_red: 'Carmesim iônico', moor_tundra: 'Tundra', oasis_base: 'Oásis no deserto', oasis_bleak: 'Oásis desolado', primordial_base: 'Selva vulcânica', primordial_blue: 'Selva iônica', primordial_bug: 'Supercolônia', primordial_dead: 'Terras mortas', primordial_purple: 'Selva etérea', rift_active: 'Floresta do Vazio', sandy_acid: 'Ermos ácidos', sandy_base: 'Dunas', sandy_mineral: 'Cânions rochosos', sandy_moon: 'Lua', sandy_spiky: 'Penhascos do deserto', super_earth: 'Superterra', swamp_base: 'Pântano', swamp_haunted: 'Pântano assombrado', unknown: 'Desconhecido' };
const bioma = (k) => BIOMA_PT[k] || window.HD_BIOMES?.[k] || k;
// Subfacções: o jogo marca cada planeta com um efeito ativo (galacticEffectId).
const SUBF = {};
for (const [ids, f, name, desc, key] of [
  [[1202, 1203], 3, 'Brigada a Jato', 'Robôs com mochilas de salto que caem sobre os Helldivers.', 'Jet_Brigade'],
  [[1248, 1249], 3, 'Corpo de Incineração', 'Robôs com lança-chamas e munição incendiária.', 'Incineration_Corps'],
  [[1360, 1361], 3, 'Ciborgues', 'Ciborgues lideram os exércitos autômatos neste planeta.', 'Cyborgs'],
  [[1435, 1436], 3, 'Esquadrão Botnet', 'Caças autônomos e cruzadores de cerco bombardeiam do céu.', 'Botnet'],
  [[1243, 1245], 2, 'Cepa Predadora', 'Terminídeos rápidos que armam emboscadas.', 'Predator_Strain'],
  [[1244, 1386], 2, 'Cepa de Esporos', 'Terminídeos que explodem em nuvens de esporos.', 'Spore_Burst_Strain'],
  [[1303, 1310], 2, 'Cepa Ruptura', 'Terminídeos que atacam por baixo da terra.', 'Rupture_Strain'],
  [[1430, 1431], 2, 'Cepa Cáustica', 'Terminídeos que expelem fluido corrosivo.', 'Caustic_Strain'],
  [[1433, 1434], 2, 'Cepa Nociva', 'Terminídeos com toxinas que incapacitam.', 'Noxious_Strain'],
  [[1306, 1309], 2, 'Dracobaratas', 'Terminídeos voadores que cospem bile do céu.', 'Dragonroaches'],
  [[1307, 1308], 2, 'Senhores da Colmeia', 'Senhores da Colmeia foram detectados aqui.', 'Hive_Lords'],
  [[1377, 1378], 4, 'Massas Irracionais', 'Multidões de civis convertidos em Sem-Voto.', 'Mindless_Masses'],
  [[1402, 1403], 4, 'Ladrões de Voto', 'Nova leva de servos sem voto, com táticas violentas.', 'Vote_Snatchers'],
  [[1379, 1380], 4, 'Apropriadores', 'Só tropas dos próprios Iluminados: soldados, drones e máquinas pilotadas.', 'Appropriators'],
  [[1413, 1414], 4, 'Frota de Invasão', 'A frota principal dos Iluminados, de Supervisores a civis controlados.', 'Invasion_Fleet'],
]) { const sf = { f, name, desc, key }; for (const id of ids) SUBF[id] = sf; } // mesmo objeto nos dois efeitos, para não repetir na lista
// Ícones das subfacções: imagens brancas, pintadas com a cor da facção via máscara CSS (HTML) ou canvas (mapa).
const SUBICON_KEY = 'hd-subicons-v2';
const SUBICON = {};
const SUBTINT = new Map();
function setSubIcons(map) {
  let css = '';
  for (const [k, url] of Object.entries(map || {})) {
    const im = new Image(); im.onload = () => { SUBICON[k] = im; SUBTINT.clear(); }; im.src = url;
    css += `.sic-${k}{-webkit-mask-image:url("${url}");mask-image:url("${url}")}`;
  }
  let st = document.getElementById('subiconCSS');
  if (!st) { st = document.createElement('style'); st.id = 'subiconCSS'; document.head.append(st); }
  st.textContent = css;
}
function subTinted(k, color, src) {
  const id = k + color; let c = SUBTINT.get(id);
  const im = src || SUBICON[k];
  if (!c && im && im.complete && im.naturalWidth) {
    // corta as margens vazias, que deixavam alguns ícones minúsculos dentro do selo
    const N = 256, b = document.createElement('canvas'); b.width = b.height = N;
    const y = b.getContext('2d'), k0 = N / Math.max(im.naturalWidth, im.naturalHeight);
    y.drawImage(im, 0, 0, im.naturalWidth * k0, im.naturalHeight * k0);
    const a = y.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = 0, y1 = 0;
    for (let i = 0; i < N * N; i++) if (a[i * 4 + 3] > 20) { const u = i % N, v = (i / N) | 0; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
    const sw = x1 - x0 + 1, sh = y1 - y0 + 1; if (sw < 1 || sh < 1) return null;
    c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d'), q = 96 / Math.max(sw, sh), w = sw * q, h = sh * q;
    x.imageSmoothingQuality = 'high'; x.drawImage(b, x0, y0, sw, sh, (96 - w) / 2, (96 - h) / 2, w, h);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, 96, 96);
    SUBTINT.set(id, c);
  }
  return c || null;
}
// Ícone da subfacção; sem ícone próprio, usa o símbolo da facção.
const sic = (sf, cls = '') => sf.key ? `<i class="sic sic-${sf.key} ${cls}" style="background:${sf.color || FACTIONS[sf.f].color}" title="${esc(sf.name)}"></i>` : fic(sf.f, cls);
// Apoio da Superterra no planeta: estação espacial (DSS) e tropas da SEAF (efeitos 1400 e 1401)
const DSS = { key: 'DSS', color: '#35e0ff', name: 'Estação Espacial da Democracia', desc: 'A DSS está em órbita deste planeta.' };
const SEAF = { key: 'SEAF', color: '#4fb3ff', name: 'Presença da SEAF', desc: 'Tropas da SEAF em peso no planeta, que podem apoiar as missões dos Helldivers.' };
const alliesOf = (p) => [...(((HIST.on && HIST.status) || S.status)?.spaceStations || []).some((s) => s.planetIndex === p.i) ? [DSS] : [], ...p.seaf ? [SEAF] : []];
// Ações da DSS (status na API: 1 em preparação, 2 ativa, 3 em recarga). O arquivo histórico não guarda isso, então só ao vivo.
const DSS_ACT = { 4091660627: 'DSS_Eagle', 3248573007: 'DSS_Blockade', 3578080409: 'DSS_Ordnance' };
function dssActions() {
  if (HIST.on) return [];
  return (S.station?.tacticalActions || []).map((a) => {
    const left = a.statusExpireAtWarTimeSeconds - warNow(), on = a.status === 2 && left > 0, c = a.cost?.[0];
    const text = on ? 'Ativa · faltam ' + dur(left) : a.status === 1 ? 'Em preparação' + (c?.targetValue ? ' · ' + pct(Math.min(1, c.currentValue / c.targetValue), 0) : '') : a.status === 3 && left > 0 ? 'Em recarga · pronta em ' + dur(left) : 'Inativa';
    const est = on ? 'ativa' : a.status === 1 ? 'prep' : a.status === 3 && left > 0 ? 'recarga' : 'fora';
    const frac = est === 'prep' && c?.targetValue ? Math.min(1, c.currentValue / c.targetValue) : null;
    const valor = on || est === 'recarga' ? dur(left) : frac != null ? pct(frac, 0) : '';
    return { key: DSS_ACT[a.id32] || 'DSS', color: DSS.color, name: a.name, desc: a.strategicDescription, on, text, est, frac, valor };
  }).sort((a, b) => b.on - a.on);
}
const dssPanel = () => dssActions().map((a) => `<div class="act${a.on ? ' on' : ''}">${sic(a)}<div><b>${esc(a.name)}</b><em>${esc(a.text)}</em>${a.on ? `<p>${richText(a.desc)}</p>` : ''}</div></div>`).join('');
// Gloom (nuvem de esporos dos Terminídeos) e Void: efeitos ativos no planeta. Nível do Gloom: 1 borda, 2 leve, 3 médio, 4 denso.
const GLOOM_FX = { 1193: 1, 1186: 2, 1187: 3, 1188: 4 };
const GLOOM_NAME = ['', 'Borda do Gloom', 'Gloom leve', 'Gloom', 'Gloom denso'];
const pname = (i) => (P[i] ? P[i][0] : 'Planeta ' + i);

/* ================= Estado ================= */
const HIST = { on: false, data: null, t: 0, idx: -1, playing: false, speed: 86400, status: null };
const S = {
  warId: null, info: null, status: null, assign: [], news: [], summary: null,
  fetchedAt: 0, source: '', planets: new Map(), fronts: [], moPlanets: new Set(),
  hist: loadJSON(HIST_KEY, {}), selected: null, hover: null, filter: 0, lastOk: 0, firstLoad: true,
};
function loadJSON(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }
function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

/* Tempo: o jogo conta segundos desde o início da guerra. */
const warNow = () => (S.status ? S.status.time + (Date.now() - S.fetchedAt) / 1000 : 0);
const realFromWar = (wt) => Date.now() + (wt - warNow()) * 1000;
function dur(sec) {
  if (!isFinite(sec)) return '—';
  sec = Math.max(0, Math.round(sec));
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(sec % 60).padStart(2, '0')}s`;
}
const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

/* ================= Rede ================= */
async function get(path) {
  const r = window.hd ? await window.hd.get(path) : await fetch('/api/' + path).then((x) => x.json());
  if (!r.ok) throw new Error(r.error || 'falha');
  if (!/^(geo|hist)\//.test(path)) S.source = r.source;
  return r.data;
}

async function loadInfo() {
  const id = await get('WarSeason/current/WarID');
  S.warId = id.id;
  S.info = await get(`WarSeason/${S.warId}/WarInfo`);
}
async function loadStatus() {
  const st = await get(`WarSeason/${S.warId}/Status`);
  const prev = S.status;
  S.status = st;
  S.fetchedAt = Date.now();
  S.lastOk = Date.now();
  build(prev);
  saveJSON(SNAP_KEY, { warId: S.warId, info: S.info, status: S.status, assign: S.assign, news: S.news, summary: S.summary, at: S.fetchedAt, assignAt: S.assignAt });
}
async function loadAssign() {
  const a = await get(`v2/Assignment/War/${S.warId}`);
  const before = new Set(S.assign.map((x) => x.id32));
  S.assign = a || [];
  S.assignAt = Date.now(); // só quando a busca deu certo
  if (!S.firstLoad && !HIST.on) for (const x of S.assign) if (!before.has(x.id32)) toast('Nova Ordem Principal', x.setting?.overrideTitle || '', null, '#ffe200');
  computeMO();
  renderMO();
}
// A API manda só 10 despachos por pedido, do mais antigo para o mais novo: pede a partir do último que já temos.
async function loadNews(avisar = true) {
  const corte = Math.floor(warNow()) - 10 * 86400;
  const news = new Map(S.news.filter((x) => x.published > corte).map((x) => [x.id, x])), known = new Set(news.keys());
  let de = Math.max(corte, ...[...news.values()].map((x) => x.published));
  for (let n = 0; n < 5; n++) {
    const pagina = (await get(`NewsFeed/${S.warId}?fromTimestamp=${de - 1}`)) || []; // -1: dois podem sair no mesmo segundo
    for (const x of pagina) { news.set(x.id, x); de = Math.max(de, x.published); }
    if (pagina.length < 10) break;
  }
  S.news = [...news.values()].sort((a, b) => b.published - a.published);
  if (avisar && known.size && !HIST.on) for (const x of S.news) if (!known.has(x.id)) toast('Novo despacho', (x.message || '').replace(/<[^>]+>/g, '').split('\n')[0].slice(0, 120), null, '#ffe200');
  renderNews();
}
async function loadStation() {
  const st = S.status?.spaceStations?.[0]; if (!st) { S.station = null; return; }
  S.station = await get(`SpaceStation/${S.warId}/${st.id32}`);
  if (!HIST.on && S.selected === st.planetIndex) renderDetail();
}
async function loadSummary() { S.summary = await get(`Stats/war/${S.warId}/summary`); renderStats(); }

function every(fn, ms) {
  const run = async () => {
    try { await fn(); setLive(true); } catch (e) { setLive(false, e.message); }
    setTimeout(run, ms);
  };
  setTimeout(run, ms);
}

function setLive(ok, msg) {
  if (HIST.on) { $('banner').hidden = true; return; } // as buscas ao vivo continuam, mas a tela é a do histórico
  const el = $('live');
  if (ok) {
    el.className = 'live'; $('liveText').textContent = 'Ao vivo'; $('banner').hidden = true;
  } else {
    el.className = 'live err'; $('liveText').textContent = 'Sem sinal';
    const when = S.lastOk ? ` Mostrando dados de ${new Date(S.lastOk).toLocaleTimeString('pt-BR')}.` : '';
    $('banner').textContent = `Não foi possível atualizar (${msg}).${when} Tentando de novo…`;
    $('banner').hidden = false;
  }
}

/* ================= Cidades, assentamentos e megafábricas ================= */
const TAMANHOS = ['Assentamento', 'Vila', 'Cidade', 'Megacidade'];
function cidades(p) {
  return (S.info?.planetRegions || []).filter((r) => r.planetIndex === p.i).sort((a, b) => b.regionSize - a.regionSize).map((r) => {
    const v = window.HD_REGIONS?.[r.settingsHash], fabrica = Array.isArray(v);
    return { nome: (fabrica ? v[0] : v) || 'Região ' + (r.regionIndex + 1), tipo: fabrica ? 'Megafábrica' : TAMANHOS[r.regionSize] || 'Região',
      icone: fabrica ? 'factory' : 'city', agora: p.regions.find((x) => x.regionIndex === r.regionIndex) };
  });
}

/* Barra como a do jogo: progresso em azul, tempo gasto da defesa em listras e as cidades no ponto em que abrem.
   A posição de cada cidade é 1 - availabilityFactor, a mesma do mapa de guerra. */
// Quanto falta, só ao vivo: estimativa linear pelo ritmo dos últimos ~30 min.
function falta(p) {
  if (HIST.on || !p.campaign || p.rate == null || !p.players) return {};
  const total = totalHelldivers(), lib = libDe(p);
  const parte = (preciso, porJogador) => (porJogador > 0 && total ? preciso / porJogador / total : null);
  if (p.kind === 'defesa') {
    const resta = (p.event?.expireTime - warNow()) / 3600;
    return resta > 0 ? { parte: parte((1 - lib) / resta, p.rate / p.players) } : {};
  }
  if (p.rate > 0) return { horas: (1 - lib) / p.rate };
  const regen = (p.regen * 3600) / p.maxHealth;
  return { parte: parte(regen, (p.rate + regen) / p.players) };
}
function barraJogo(p) {
  const def = p.kind === 'defesa', cor = faction(p.enemy).color, lib = libDe(p), ev = p.event;
  let nosso = null, deles = null, tempo = null, ganha = null;
  if (!HIST.on && def && ev?.startTime) {
    const total = ev.expireTime - ev.startTime, resta = ev.expireTime - warNow();
    tempo = Math.max(0, Math.min(1, 1 - resta / total)); deles = 3600 / total; nosso = p.rate;
    if (nosso != null) ganha = nosso > 0 && ((1 - lib) / nosso) * 3600 < resta;
  } else if (!HIST.on && !def) {
    deles = (p.regen * 3600) / p.maxHealth;
    if (p.rate != null) { nosso = p.rate + deles; ganha = p.rate > 0; }
  }
  const marcas = cidades(p).filter((c) => c.agora).map((c) => {
    const r = c.agora, x = Math.max(0, Math.min(1, 1 - r.availabilityFactor));
    return `<b class="${r.isAvailable ? '' : 'fechada'}" style="left:${x * 100}%;color:${faction(r.owner).color}" title="${esc(c.nome)}">${gi(c.icone === 'factory' ? 'Factory' : 'City', faction(r.owner).color, c.icone)}</b>`;
  }).join('');
  const linha = (quem, v) => (v == null ? '' : `<span style="color:${FACTIONS[quem].color}">${fic(quem)}${pct(v, 3)}/h</span>`);
  const ritmos = linha(1, nosso) + linha(p.enemy, deles);
  const f = falta(p).parte;
  const precisa = f == null ? null : f > 1 ? 'IMPOSSÍVEL' : 'PRECISA ~' + Math.max(1, Math.ceil(f * 100)) + '%';
  return `<div class="jogo" style="--cor:${cor}">
    <div class="jtopo"><div class="jbar"><i class="trilho${marcas ? '' : ' sem'}"><i class="ini" style="width:${(tempo ?? 1) * 100}%"></i>${lib > 0 ? `<i class="nos" style="width:${lib * 100}%"></i>` : ''}${tempo == null ? '' : `<em style="left:${Math.max(tempo, lib) * 100}%">&#8250;&#8250;&#8250;</em>`}${marcas}</i></div>
      ${ritmos ? `<div class="jritmo">${ritmos}</div>` : ''}</div>
    <div class="jsit"><span>${gi(def ? 'Def' : 'Lib', def ? cor : 'var(--se)', def ? 'shield' : 'flag')}${p.lib == null && def ? 'SOB ATAQUE' : pct(lib, 4) + (def ? ' DEFENDIDO' : ' LIBERTADO')}</span>${ganha == null ? '' : `<span class="${ganha ? 'up' : 'down'}">${ic(ganha ? 'check' : 'warn')}${ganha ? 'VENCENDO' : precisa || 'PERDENDO'}</span>`}</div></div>`;
}

/* ================= Modelo ================= */
// hist: monta o mapa de uma amostra do gravador, sem avisos nem registro de velocidade, e devolve os planetas
function build(prev, st = S.status, info = S.info, hist = false) {
  const prevOwner = new Map((prev?.planetStatus || []).map((p) => [p.index, p.owner]));
  const prevCamp = new Set((prev?.campaigns || []).map((c) => c.planetIndex));
  const prevEvt = new Set((prev?.planetEvents || []).map((e) => e.id));
  const prevDef = new Map((prev?.planetEvents || []).map((e) => [e.planetIndex, e.race]));
  const camps = new Map(st.campaigns.map((c) => [c.planetIndex, c]));
  const events = new Map(st.planetEvents.map((e) => [e.planetIndex, e]));
  const regions = new Map();
  for (const r of st.planetRegions || []) { if (!regions.has(r.planetIndex)) regions.set(r.planetIndex, []); regions.get(r.planetIndex).push(r); }
  const regionInfo = new Map((info.planetRegions || []).map((r) => [r.planetIndex + ':' + r.regionIndex, r]));
  const effects = new Map(), subs = new Map(), gloomOf = new Map(), voidOf = new Set(), gateOf = new Set(), exoOf = new Map(), seafOf = new Set(), fraturaOf = new Set();
  for (const e of st.planetActiveEffects || []) {
    effects.set(e.index, (effects.get(e.index) || 0) + 1);
    const gl = GLOOM_FX[e.galacticEffectId];
    if (gl) gloomOf.set(e.index, Math.max(gloomOf.get(e.index) || 0, gl));
    if (e.galacticEffectId === 1376 || e.galacticEffectId === 1406) voidOf.add(e.index);
    if (e.galacticEffectId === 1407) gateOf.add(e.index);
    if (e.galacticEffectId === 1400 || e.galacticEffectId === 1401) seafOf.add(e.index);
    if (e.galacticEffectId === 1252 || e.galacticEffectId === 1241) fraturaOf.add(e.index); // só Ívis, Moradesh e Ventura Angélica têm
    if (e.galacticEffectId >= 1373 && e.galacticEffectId <= 1375) exoOf.set(e.index, e.galacticEffectId - 1372);
    const sf = SUBF[e.galacticEffectId];
    if (sf) { const l = subs.get(e.index) || []; if (!l.includes(sf)) l.push(sf); subs.set(e.index, l); }
  }
  const statusBy = new Map(st.planetStatus.map((p) => [p.index, p]));
  const now = warNow();
  const planets = new Map();

  for (const pi of info.planetInfos) {
    const ps = statusBy.get(pi.index);
    if (!ps || pi.disabled) continue;
    const c = camps.get(pi.index), ev = events.get(pi.index);
    let lib = null, kind = null, enemy = ps.owner;
    if (ev) { kind = 'defesa'; enemy = ev.race; lib = 1 - ev.health / ev.maxHealth; }
    else if (c) { kind = ps.owner === 1 ? 'defesa' : 'libertação'; enemy = ps.owner === 1 ? c.race : ps.owner; lib = 1 - ps.health / pi.maxHealth; }
    const p = {
      i: pi.index, sector: pi.sector, x: pi.position.x, y: pi.position.y, name: pname(pi.index), meta: P[pi.index] || null,
      owner: ps.owner, health: ps.health, maxHealth: pi.maxHealth, players: ps.players, regen: ps.regenPerSecond,
      waypoints: pi.waypoints, campaign: c || null, event: ev || null, kind, enemy, lib,
      regions: (regions.get(pi.index) || []).map((r) => ({ ...r, max: regionInfo.get(pi.index + ':' + r.regionIndex)?.maxHealth || 0 })),
      effects: effects.get(pi.index) || 0, subs: presentes(subs.get(pi.index) || [], ps.owner, enemy), gloom: gloomOf.get(pi.index) || 0, void: voidOf.has(pi.index), gate: gateOf.has(pi.index), exo: exoOf.get(pi.index) || 0, seaf: seafOf.has(pi.index), fratura: fraturaOf.has(pi.index), buraco: pi.index === 64, flash: 0,
    };
    if (lib != null && !hist) recordHist(p, now);
    planets.set(pi.index, p);

    // Notificações de mudanças
    if (prev && !HIST.on) {
      const was = prevOwner.get(pi.index);
      if (was != null && was !== ps.owner) {
        if (!HIST.on) planetFx(pi.index, ps.owner === 1 ? 'won' : 'lost', ps.owner === 1 ? was : ps.owner);
        if (ps.owner === 1) toast('Planeta libertado!', `${p.name} voltou para a Superterra.`, pi.index, FACTIONS[1].color, 1);
        else toast('Planeta perdido', `${p.name} caiu para os ${faction(ps.owner).name}.`, pi.index, faction(ps.owner).color, ps.owner);
      }
      if (!ev && prevDef.has(pi.index) && was === 1 && ps.owner === 1) {
        if (!HIST.on) planetFx(pi.index, 'held', prevDef.get(pi.index));
        toast('Planeta defendido!', `${p.name} resistiu ao ataque dos ${faction(prevDef.get(pi.index)).name}.`, pi.index, FACTIONS[1].color, 1);
      }
      if (c && !prevCamp.has(pi.index) && was === ps.owner) toast('Nova frente aberta', `${p.name} · ${faction(enemy).name}`, pi.index, faction(enemy).color, enemy);
      if (ev && !prevEvt.has(ev.id)) { p.flash = performance.now(); toast('Defesa urgente', `${faction(ev.race).name} atacam ${p.name}.`, pi.index, faction(ev.race).color, ev.race); }
    }
  }
  // Mantém o brilho de mudança em andamento
  for (const [i, p] of planets) { const old = S.planets.get(i); if (old && old.flash && !p.flash) p.flash = old.flash; }
  if (hist) return planets;
  S.live = planets; // o histórico usa este mapa para a data de hoje
  if (HIST.on) return;
  S.planets = planets;
  liveJumps(planets);
  S.fronts = [...planets.values()].filter((p) => p.campaign);
  buildSectors(); sectorStates();
  for (const p of S.fronts) p.rate = rateOf(p.i);
  pruneHist(now);
  computeMO();
  renderHeader();
  renderFronts();
  renderMO();
  renderEvents();
  if (S.selected != null) renderDetail();
  $('source').textContent = 'Fonte: API ' + (S.source || '—');
  $('updated').textContent = 'Atualizado ' + new Date().toLocaleTimeString('pt-BR');
  fillSearch();
  S.firstLoad = false;
}

/* Histórico de progresso para calcular velocidade (%/h) e previsão */
function recordHist(p, now) {
  const key = (p.event ? 'e' + p.event.id : 'c' + p.campaign?.id) || 'p' + p.i;
  const h = (S.hist[p.i] ||= { key, s: [] });
  if (h.key !== key) { h.key = key; h.s = []; }
  const last = h.s[h.s.length - 1];
  if (!last || now - last[0] >= 15) h.s.push([Math.round(now), +p.lib.toFixed(6)]);
}
function pruneHist(now) {
  for (const k of Object.keys(S.hist)) {
    S.hist[k].s = S.hist[k].s.filter((x) => now - x[0] < 7200);
    if (!S.hist[k].s.length || !S.planets.get(+k)?.campaign) delete S.hist[k];
  }
  saveJSON(HIST_KEY, S.hist);
}
function rateOf(i) {
  // Velocidade em fração por hora, usando os últimos ~30 min.
  const s = S.hist[i]?.s; if (!s || s.length < 2) return null;
  const end = s[s.length - 1];
  let start = s[0];
  for (const x of s) if (end[0] - x[0] <= 1800) { start = x; break; }
  const dt = end[0] - start[0];
  if (dt < 90) return null;
  return ((end[1] - start[1]) / dt) * 3600;
}

/* ================= Ordem Principal ================= */
function decodeTask(t, prog) {
  const v = {};
  t.valueTypes.forEach((vt, k) => { if (!(vt in v)) v[vt] = t.values[k]; });
  const planet = v[12] != null && v[12] !== 0 ? v[12] : (t.type === 11 || t.type === 13 ? t.values[2] : null);
  const goal = v[3] || 0;
  const race = v[1];
  const enemy = race && FACTIONS[race] ? FACTIONS[race].name : 'inimigos';
  switch (t.type) {
    case 11: return { icon: 'attack', text: `Libertar ${pname(planet)}`, planet, done: prog >= 1, frac: null };
    case 13: return { icon: 'planet', text: `Manter ${pname(planet)} sob controle`, planet, done: prog >= 1, frac: null };
    case 12: return { fac: race, icon: 'shield', text: `Defender ${goal} planeta(s) contra ${enemy}`, done: prog >= goal, frac: goal ? prog / goal : null, prog, goal };
    case 3: return { fac: race, icon: 'crosshair', text: `Eliminar ${fmt.format(goal)} ${enemy}`, done: prog >= goal, frac: goal ? prog / goal : null, prog, goal };
    case 2: return { icon: 'rocket', text: `Coletar ${fmt.format(goal)} itens`, done: prog >= goal, frac: goal ? prog / goal : null, prog, goal };
    default:
      return { text: planet ? `Objetivo em ${pname(planet)}` : `Objetivo (tipo ${t.type})`, planet, done: goal ? prog >= goal : prog >= 1, frac: goal ? prog / goal : null, prog, goal };
  }
}
function computeMO() {
  if (HIST.on) return; // o mapa antigo não leva os alvos de hoje
  S.moPlanets = new Set();
  for (const a of S.assign) for (const t of a.setting?.tasks || []) {
    const d = decodeTask(t, 0);
    if (d.planet != null) S.moPlanets.add(d.planet);
  }
}
function renderMO() {
  const a = S.assign[0];
  $('moCard').hidden = !a || !$('detail').hidden;
  if (!a) return;
  const s = a.setting || {};
  $('moTitle').textContent = s.overrideTitle || 'Ordem Principal';
  $('moBrief').innerHTML = richText(s.overrideBrief || s.taskDescription || '');
  const left = (a.expiresIn || 0) - (Date.now() - (S.assignAt || Date.now())) / 1000;
  // Quando todas as tarefas são de planetas, o jogo as apresenta como opções.
  const optLabel = (s.tasks || []).length > 1 && (s.tasks || []).every((t) => t.type === 11 || t.type === 13) ? 'Opção' : 'Objetivo';
  $('moTasks').innerHTML = (s.tasks || []).map((t, k) => {
    const d = decodeTask(t, a.progress?.[k] ?? 0);
    const p = d.planet != null ? S.planets.get(d.planet) : null;
    let sub = '';
    if (d.frac != null) sub = `<div class="bar big"><div style="width:${Math.min(100, d.frac * 100)}%;background:var(--acc)"></div><span>${pct(Math.min(1, d.frac))}</span></div><div class="proj"><span>${fmt.format(d.prog)} / ${fmt.format(d.goal)}</span></div>`;
    else if (p && p.lib != null) {
      const col = p.kind === 'defesa' ? FACTIONS[1].color : faction(p.enemy).color;
      let proj = '';
      if (p.rate != null) {
        const end = Math.max(0, Math.min(1, p.lib + p.rate * left / 3600));
        const eta = p.rate > 0 ? ((1 - p.lib) / p.rate) * 3600 : Infinity;
        proj = `<div class="proj"><span>Resultado previsto: <b class="${end >= 1 ? 'up' : 'down'}">${pct(end)}</b></span><span>${isFinite(eta) ? 'Conclui em ' + dur(eta) : 'Sem avanço'}</span></div>`;
      } else proj = `<div class="proj"><span>Calculando ritmo…</span><span>${fmt.format(p.players)} Helldivers</span></div>`;
      sub = `<div class="bar big"><div style="width:${p.lib * 100}%;background:${col}"></div><span>${pct(p.lib)} ${p.kind === 'defesa' ? 'defendido' : 'libertado'}</span></div>${proj}`;
    } else if (p) sub = `<div class="proj"><span>Controle: <b style="color:${faction(p.owner).color}">${esc(faction(p.owner).name)}</b></span><span>${fmt.format(p.players)} Helldivers</span></div>`;
    return `<li class="${d.done ? 'done' : ''}" ${d.planet != null ? `data-planet="${d.planet}"` : ''}><span class="opt">${optLabel} ${k + 1}</span><div class="t"><span class="ck">${d.done ? ic('check') : ''}</span><span>${d.fac && FACTIONS[d.fac] ? fic(d.fac, 'tt') : ic(d.icon || 'target', 'tt')}${d.planet != null ? esc(d.text).replace(esc(pname(d.planet)), `<b>${esc(pname(d.planet))}</b>`) : esc(d.text)}</span></div>${sub}</li>`;
  }).join('');
  const rw = s.rewards?.length ? s.rewards : s.reward ? [s.reward] : [];
  $('moReward').innerHTML = rw.length ? `${ic('medal', 'big')}<span>Recompensa<br>${rw.some((r) => r.type === 1) ? 'Medalhas' : 'Itens'}</span><b>${rw.map((r) => fmt.format(r.amount)).join(' + ')}</b>` : '';
  $('moReward').hidden = !rw.length;
}
$('moTasks').addEventListener('click', (e) => { const li = e.target.closest('li[data-planet]'); if (li) focusPlanet(+li.dataset.planet); });

/* ================= Painéis ================= */
const ICONS = {
  1: '<path fill-rule="evenodd" fill="currentColor" d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z M12 6.5l1.6 3.4 3.7.4-2.8 2.5.8 3.6L12 14.6l-3.3 1.8.8-3.6-2.8-2.5 3.7-.4z"/>',
  2: '<path fill-rule="evenodd" fill="currentColor" d="M12 4c3.3 0 6 2.7 6 6.5 0 3.5-2.5 6.5-6 9.5-3.5-3-6-6-6-9.5C6 6.7 8.7 4 12 4z M9.5 8.7a1.4 1.4 0 100 2.8 1.4 1.4 0 000-2.8z M14.5 8.7a1.4 1.4 0 100 2.8 1.4 1.4 0 000-2.8z M7.2 4.6L4 1.6 2.9 2.9l3.3 3z M16.8 4.6L20 1.6l1.1 1.3-3.3 3z M5.8 11H1.5v1.6h4.5z M18.2 11h4.3v1.6H18z M6.6 15.2l-3.4 2.2.9 1.3 3.4-2.2z M17.4 15.2l3.4 2.2-.9 1.3-3.4-2.2z"/>',
  3: '<path fill-rule="evenodd" fill="currentColor" d="M11 1h2v2.5h-2z M5 4h14v10l-2 2v5H7v-5l-2-2z M7.5 7.5h3.6v3H7.5z M12.9 7.5h3.6v3h-3.6z M8.8 16.5h1.6v3H8.8z M11.2 16.5h1.6v3h-1.6z M13.6 16.5h1.6v3h-1.6z"/>',
  4: '<path fill-rule="evenodd" fill="currentColor" d="M2 9.5C5 5 9 3 12 3s7 2 10 6.5C19 14 15 16 12 16s-7-2-10-6.5z M12 6.3a3.2 3.2 0 100 6.4 3.2 3.2 0 000-6.4z M6.6 16.6L4.5 22h1.7l2.2-4.7z M11.2 17.4h1.6V22h-1.6z M17.4 16.6l2.1 5.4h-1.7l-2.2-4.7z"/>',
};
// Símbolos oficiais das facções: baixados ao abrir (não vêm dentro do app), do repositório helldivers-2/companion.
// Se não carregarem, ficam os desenhos próprios acima.
const FAC_URL = 'https://raw.githubusercontent.com/helldivers-2/companion/main/src/img/factions/';
const FAC_IMG = {};
for (const [f, n] of [[1, 'humans'], [2, 'terminids'], [3, 'automaton'], [4, 'illuminate']]) {
  const im = new Image(); im.crossOrigin = 'anonymous'; // sem isso o canvas não deixa pintar o símbolo de outra cor
  im.onload = () => { FAC_IMG[f] = im; if (FAC_IMG[1] && FAC_IMG[2] && FAC_IMG[3] && FAC_IMG[4]) rerenderIcons(); };
  im.src = FAC_URL + n + '.webp';
}
function rerenderIcons() {
  vLegenda();
  $('frontFilter').querySelectorAll('button').forEach((b) => { const f = +b.dataset.f; if (f) b.innerHTML = fic(f) + FILTERS.find((x) => x[0] === f)[1]; });
  if (!S.planets.size) return;
  renderHeader(); renderFronts(); renderMO(); renderStats();
  if (S.selected != null) renderDetail();
}
const fic = (f, cls = '') => FAC_IMG[f] ? `<img class="ic f img ${cls}" src="${FAC_IMG[f].src}" alt="${FACTIONS[f].name}">` : FACTIONS[f] ? `<svg class="ic f ${cls}" viewBox="0 0 24 24" style="color:${FACTIONS[f].color}" aria-label="${FACTIONS[f].name}">${ICONS[f]}</svg>` : '';
function renderHeader() {
  const all = [...S.planets.values()];
  const total = all.reduce((a, p) => a + p.players, 0);
  animateNumber($('totalPlayers'), total);
  const byF = { 1: 0, 2: 0, 3: 0, 4: 0 }, plF = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const p of all) { byF[p.owner] = (byF[p.owner] || 0) + 1; const f = p.campaign ? p.enemy : 1; plF[f] = (plF[f] || 0) + p.players; }
  const fb = $('factionBar');
  if (fb.children.length !== 4) fb.innerHTML = '<div></div><div></div><div></div><div></div>';
  [1, 2, 3, 4].forEach((f) => { const d = fb.children[f - 1]; d.title = `${FACTIONS[f].name}: ${byF[f]} planetas`; d.style.background = FACTIONS[f].color; d.style.width = (byF[f] / all.length) * 100 + '%'; });
  $('factionLegend').innerHTML = [1, 2, 3, 4].map((f) => `<span>${fic(f)}${FACTIONS[f].name}<b>${byF[f]} planetas</b></span>`).join('');
  const label = { 2: 'Contra Terminídeos', 3: 'Contra Autômatos', 4: 'Contra Iluminados' };
  $('factionRows').innerHTML = [2, 3, 4].map((f) => {
    const cnt = new Map();
    for (const p of all) for (const sf of p.subs) if (sf.f === f) cnt.set(sf.name, (cnt.get(sf.name) || 0) + 1);
    const subl = [...cnt].map(([n, c]) => `<span>${sic(Object.values(SUBF).find((x) => x.name === n))}${esc(n)}${c > 1 ? ` ×${c}` : ''}</span>`).join('');
    return `<div class="frow" style="color:${FACTIONS[f].color}">${fic(f)}<span>${label[f]}</span><b>${fmt.format(plF[f])}</b>${subl ? `<div class="subl">${subl}</div>` : ''}</div>`;
  }).join('');
  renderDonut(all, total);
  if (S.status) $('impact').textContent = 'x ' + (S.status.impactMultiplier || 0).toFixed(6).replace('.', ',');
  recordChart(plF);
}
function renderDonut(all, total) {
  const top = all.filter((p) => p.players > 0).sort((a, b) => b.players - a.players);
  const items = top.slice(0, 6).map((p) => ({ i: p.i, name: p.name, v: p.players, col: faction(p.campaign ? p.enemy : 1).color }));
  const rest = total - items.reduce((a, x) => a + x.v, 0);
  if (rest > 0) items.push({ name: 'Outros', v: rest, col: '#3a4558' });
  let a0 = -Math.PI / 2;
  const arc = (a, r) => [100 + Math.cos(a) * r, 100 + Math.sin(a) * r];
  $('donut').innerHTML = items.map((it, k) => {
    const a1 = a0 + (it.v / (total || 1)) * Math.PI * 2 - 1e-4;
    const [x0, y0] = arc(a0, 96), [x1, y1] = arc(a1, 96), [x2, y2] = arc(a1, 58), [x3, y3] = arc(a0, 58);
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const shade = k < 6 ? 1 - k * 0.1 : 1;
    const d = `M${x0},${y0}A96,96 0 ${big} 1 ${x1},${y1}L${x2},${y2}A58,58 0 ${big} 0 ${x3},${y3}Z`;
    a0 = a1 + 1e-4;
    return `<path d="${d}" fill="${it.col}" fill-opacity="${shade}" ${it.i != null ? `data-i="${it.i}"` : ''}><title>${esc(it.name)}: ${fmt.format(it.v)}</title></path>`;
  }).join('');
  $('donutLegend').innerHTML = items.map((it) => `<li ${it.i != null ? `data-i="${it.i}"` : ''}><i class="dot" style="background:${it.col}"></i><span>${esc(it.name)}</span><b title="${Math.round((it.v / (total || 1)) * 100)}%">${fmtC.format(it.v)}</b></li>`).join('');
}
for (const id of ['donut', 'donutLegend']) $(id).addEventListener('click', (e) => { const el = e.target.closest('[data-i]'); if (el) focusPlanet(+el.dataset.i); });

/* Gráfico: Helldivers por inimigo ao longo das últimas horas (medido pelo app) */
const CHART_KEY = 'hd-chart-v1';
S.chart = loadJSON(CHART_KEY, []);
function recordChart(plF) {
  if (HIST.on) return;
  const now = Date.now(), last = S.chart[S.chart.length - 1];
  if (last && now - last[0] < 60e3) return;
  S.chart.push([now, plF[2], plF[3], plF[4], +(S.status?.impactMultiplier || 0)]);
  S.chart = S.chart.filter((x) => now - x[0] < 24 * 3600e3);
  saveJSON(CHART_KEY, S.chart);
  drawChart();
}
function drawChart() {
  const svg = $('chart'), W2 = svg.clientWidth, H2 = svg.clientHeight;
  if (!W2 || !H2) return;
  const d = S.chart;
  if (d.length < 2) { svg.innerHTML = `<text x="${W2 / 2}" y="${H2 / 2}" text-anchor="middle">O gráfico se forma enquanto o app fica aberto</text>`; return; }
  const L = 44, R = 10, T = 10, B = 22;
  const t0 = d[0][0], t1 = d[d.length - 1][0];
  const max = Math.max(1, ...d.flatMap((x) => [x[1], x[2], x[3]])) * 1.1;
  const X = (t) => L + ((t - t0) / Math.max(1, t1 - t0)) * (W2 - L - R), Y = (v) => T + (1 - v / max) * (H2 - T - B);
  let out = '';
  for (let k = 0; k <= 4; k++) { const v = (max / 4) * k, y = Y(v); out += `<line x1="${L}" x2="${W2 - R}" y1="${y}" y2="${y}" stroke="#1c2433"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${fmtC.format(v)}</text>`; }
  const hrs = (t1 - t0) / 3600e3;
  for (let k = 0; k <= 4; k++) { const t = t0 + ((t1 - t0) * k) / 4; out += `<text x="${X(t)}" y="${H2 - 6}" text-anchor="${k === 0 ? 'start' : k === 4 ? 'end' : 'middle'}">${new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</text>`; }
  for (const [col, f] of [[1, 2], [2, 3], [3, 4]]) {
    const c = FACTIONS[f].color;
    const pts = d.map((x) => `${X(x[0]).toFixed(1)},${Y(x[col]).toFixed(1)}`).join(' ');
    out += `<polygon points="${L},${Y(0)} ${pts} ${X(t1)},${Y(0)}" fill="${hexA(c, 0.08)}"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2"/>`;
  }
  svg.innerHTML = out;
  $('chartRange').textContent = hrs >= 1 ? `· últimas ${Math.round(hrs)} h` : `· últimos ${Math.max(1, Math.round(hrs * 60))} min`;
}
const chartResize = new ResizeObserver(drawChart);
chartResize.observe($('chart'));

/* Relógio */
setInterval(() => {
  const now = new Date();
  $('warClock').innerHTML = `<b>${now.toLocaleTimeString('pt-BR')}</b> · ${now.toLocaleDateString('pt-BR')}`;
}, 1000);

function animateNumber(el, to) {
  const from = +el.dataset.v || 0; el.dataset.v = to;
  const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / 900); el.textContent = fmt.format(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

const FILTERS = [[0, 'Todas'], [2, 'Terminídeos'], [3, 'Autômatos'], [4, 'Iluminados']];
$('frontFilter').innerHTML = FILTERS.map(([f, n]) => `<button role="tab" data-f="${f}" aria-selected="${f === 0}">${fic(f)}${n}</button>`).join('');
$('frontFilter').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  S.filter = +b.dataset.f;
  for (const x of $('frontFilter').children) x.setAttribute('aria-selected', x === b);
  renderFronts();
});
function etaText(p) {
  if (HIST.on) return p.kind === 'defesa' ? 'em defesa' : '';
  if (p.rate == null) return '<span class="muted">calculando ritmo…</span>';
  const r = p.rate;
  const rs = `<span class="${r >= 0 ? 'up' : 'down'}">${r >= 0 ? '▲' : '▼'} ${pct(Math.abs(r), 2)}/h</span>`;
  if (r <= 0) return rs + (p.kind === 'defesa' ? ' · perdendo' : ' · estagnado');
  const eta = ((1 - p.lib) / r) * 3600;
  if (p.event) {
    const left = p.event.expireTime - warNow();
    return rs + (eta < left ? ` · vitória em ${dur(eta)}` : ` · falta ritmo (${dur(left)} restantes)`);
  }
  return rs + ` · ${dur(eta)}`;
}
// As listas são refeitas por inteiro a cada atualização e a barra nova nasceria já na largura final (saltava): ela parte da anterior.
const larguras = (raiz) => [...raiz.querySelectorAll('[style]')].filter((b) => b.style.width);
function suaviza(raiz, antes) {
  larguras(raiz).forEach((b, k) => { const fim = b.style.width; if (antes?.[k] && antes[k] !== fim) { b.style.width = antes[k]; void b.offsetWidth; b.style.width = fim; } });
}
function renderFronts() {
  const list = S.fronts.filter((p) => !S.filter || p.enemy === S.filter).sort((a, b) => (S.moPlanets.has(b.i) - S.moPlanets.has(a.i)) || b.players - a.players);
  $('frontCount').textContent = `(${S.fronts.length})`;
  const antes = new Map([...$('fronts').children].map((li) => [li.dataset.i, larguras(li).map((b) => b.style.width)]));
  $('fronts').innerHTML = list.map((p) => {
    const col = faction(p.enemy).color;
    const tags = (S.moPlanets.has(p.i) ? `<em class="mo">${ic('target')}ORDEM</em>` : '') + (p.event ? `<em>${ic('shield')}DEFESA</em>` : '');
    return `<li data-i="${p.i}" class="${S.selected === p.i ? 'sel' : ''}">
      <span class="stripe" style="background:${col}"></span>
      <span class="nm">${fic(p.enemy)}${esc(p.name)} ${tags}</span>
      <span class="pl">${ic('helmet')}${fmt.format(p.players)}</span>${p.subs.length ? `<span class="subs">${p.subs.map((sf) => `<span style="color:${FACTIONS[sf.f].color}">${sic(sf)}${esc(sf.name)}</span>`).join('')}</span>` : ''}
      <span class="meta"><span class="bar"><div style="width:${(p.lib || 0) * 100}%;background:${col}"></div></span><span>${pct(p.lib || 0)}</span><span style="grid-column:1/3">${etaText(p)}</span></span>
    </li>`;
  }).join('') || '<li class="muted" style="display:block">Nenhuma frente para este filtro.</li>';
  for (const li of $('fronts').children) suaviza(li, antes.get(li.dataset.i));
}
$('fronts').addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) focusPlanet(+li.dataset.i); });

function renderEvents() {
  const ev = (S.status?.globalEvents || []).filter((g) => g.title || g.message);
  $('gEvents').innerHTML = ev.map((g, k) => `<div class="gev" data-k="${k}"><small>${ic('warn')}Campanha ativa</small><h3>${esc(g.title || 'Comunicado do Alto Comando')}</h3><p>${richText(g.message)}</p>${(g.message || '').length > 280 ? '<button>Ler tudo</button>' : ''}</div>`).join('');
}
$('gEvents').addEventListener('click', (e) => { if (e.target.tagName === 'BUTTON') { const g = e.target.closest('.gev'); g.classList.toggle('open'); e.target.textContent = g.classList.contains('open') ? 'Mostrar menos' : 'Ler tudo'; } });

function renderNews() {
  $('news').innerHTML = S.news.slice(0, 8).map((n) => `<li><time>${ic('news')}${dateFmt.format(realFromWar(n.published))}</time>${richText(n.message)}</li>`).join('') || '<li class="muted">Sem despachos recentes.</li>';
}
function renderStats() {
  const g = S.summary?.galaxy_stats; if (!g) return;
  const played = g.missionsWon + g.missionsLost;
  const rows = [
    ['Missões vencidas', `${fmt.format(g.missionsWon)} (${pct(played ? g.missionsWon / played : 0)})`, ic('flag')],
    ['Missões perdidas', `${fmt.format(g.missionsLost)} (${pct(played ? g.missionsLost / played : 0)})`, ic('warn')],
    ['Tempo em missão', `${fmt.format(Math.round(g.missionTime / 3600 / 24 / 365))} anos`, ic('clock')],
    ['Disparos', fmt.format(g.bulletsFired), ic('bullet')],
    ['Terminídeos eliminados', fmt.format(g.bugKills), fic(2)],
    ['Autômatos eliminados', fmt.format(g.automatonKills), fic(3)],
    ['Iluminados eliminados', fmt.format(g.illuminateKills), fic(4)],
    ['Helldivers mortos', fmt.format(g.deaths), ic('skull')],
    ['Inimigos por morte', ((g.bugKills + g.automatonKills + g.illuminateKills) / Math.max(1, g.deaths)).toFixed(1).replace('.', ','), ic('ratio')],
    ['Fogo amigo', fmt.format(g.friendlies), ic('friendly')],
  ];
  $('kills').textContent = fmt.format(g.bugKills + g.automatonKills + g.illuminateKills);
  $('deaths').textContent = fmt.format(g.deaths);
  $('stats').innerHTML = rows.filter(([, v]) => !/NaN/.test(v)).map(([k, v, i]) => `<div><dt>${i || ''}${k}</dt><dd>${esc(v)}</dd></div>`).join('');
}

let detalheDe = null; // planeta do último detalhe desenhado: a barra só anima dentro do mesmo planeta
function renderDetail() {
  const p = S.planets.get(S.selected);
  if (!p) { $('detail').hidden = true; return; }
  $('detail').hidden = false;
  const m = p.meta || [];
  const own = faction(p.owner), en = faction(p.enemy);
  const biome = m[2] ? bioma(m[2]) : '—';
  const env = (m[3] || []).map((e) => `<span class="tag">${ic(ENV_ICON[e] || 'warn')}${esc(ENV_PT[e] || window.HD_ENV?.[e] || e)}</span>`).join('');
  let main = '';
  if (p.lib != null) {
    main = p.campaign ? barraJogo(p) : `<div class="dbig"><b style="color:${en.color}">${pct(p.lib, 3)}</b><span class="muted">${p.kind === 'defesa' ? 'de defesa' : 'libertado'}</span></div>
      <div class="bar"><div style="width:${p.lib * 100}%;background:${en.color}"></div></div>
      <div style="margin-top:6px;font-size:13px">${etaText(p)}</div>`;
  } else {
    main = `<div class="dbig"><b style="color:${own.color}">${pct(p.health / p.maxHealth, 1)}</b><span class="muted">integridade</span></div>`;
  }
  // em batalha as cidades já estão na barra; fora dela, a lista com os nomes
  const regs = !p.campaign && cidades(p).length ? `<div class="dsec">${ic('city')}Cidades e instalações</div><div class="regions">${cidades(p).map((c) => `<div>${gi(c.icone === 'factory' ? 'Factory' : 'City', '#f1f3f5', c.icone)}${esc(c.nome)} <span class="muted">${c.tipo}</span></div>`).join('')}</div>` : '';
  const stats = (S.summary?.planets_stats || []).find((x) => x.planetIndex === p.i);
  const pst = stats ? `<div class="dsec">${ic('chart')}Estatísticas do planeta</div><dl class="dgrid">
      <div><dt>${ic('flag')}Missões vencidas</dt><dd>${fmtC.format(stats.missionsWon)}</dd></div>
      <div><dt>${ic('percent')}Taxa de sucesso</dt><dd>${stats.missionSuccessRate}%</dd></div>
      <div><dt>${ic('skull')}Mortes de Helldivers</dt><dd>${fmtC.format(stats.deaths)}</dd></div>
      <div><dt>${ic('crosshair')}Inimigos eliminados</dt><dd>${fmtC.format(stats.bugKills + stats.automatonKills + stats.illuminateKills)}</dd></div></dl>` : '';
  const evt = p.event ? `<div><dt>${ic('hourglass')}Tempo da defesa</dt><dd>${dur(p.event.expireTime - warNow())}</dd></div>` : '';
  const antes = detalheDe === p.i ? larguras($('detailBody')).map((b) => b.style.width) : null; detalheDe = p.i;
  $('detailBody').innerHTML = `
    <div class="dhead">${window.HD_PIMG?.[p.i] && !p.fratura && !p.buraco ? `<img class="dtex" src="${PTEX_URL + window.HD_PIMG[p.i]}" alt="" style="border-color:${own.color}">` : ''}<h3 class="dname">${esc(p.name)}</h3></div>
    <div class="dsub"><span>${ic('sector')}Setor ${esc(m[1] || '—')}</span><span>${ic('leaf')}${esc(biome)}</span>${S.moPlanets.has(p.i) ? `<b style="color:var(--acc)">${ic('target')}Alvo da Ordem Principal</b>` : ''}</div>
    ${main}
    <dl class="dgrid">
      <div><dt>${ic('flag')}Controle</dt><dd style="color:${own.color}">${fic(p.owner)}${esc(own.name)}</dd></div>
      <div><dt>${ic('helmet')}Helldivers aqui</dt><dd>${fmt.format(p.players)}</dd></div>
      ${p.campaign ? `<div><dt>${ic('attack')}Inimigo</dt><dd style="color:${en.color}">${fic(p.enemy)}${esc(en.name)}</dd></div>` : ''}
      <div><dt>${ic('regen')}Regeneração</dt><dd>${pct((p.regen * 3600) / p.maxHealth, 2)}/h</dd></div>
      ${evt}
      <div><dt>${ic('spark')}Efeitos ativos</dt><dd>${p.effects}</dd></div>
    </dl>
    ${p.subs.length ? `<div class="dsec">${fic(p.subs[0].f)}Subfacção</div>${p.subs.map((sf) => `<div class="subd" style="color:${FACTIONS[sf.f].color}"><div class="seal"><canvas width="96" height="96" data-anim="${sf.key}"></canvas>${sic(sf, 'big')}</div><div><b>${esc(sf.name)}</b><span>${esc(sf.desc)}</span></div></div>`).join('')}` : ''}
    ${alliesOf(p).length ? `<div class="dsec">${fic(1)}Apoio da Superterra</div>${alliesOf(p).map((a) => `<div class="subd" style="color:${a.color}"><div class="seal">${sic(a, 'big')}</div><div><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></div></div>${a === DSS ? dssPanel() : ''}`).join('')}` : ''}
    ${p.gloom || p.void || p.gate || p.exo ? `<div class="dsec">${ic('warn')}Anomalias</div>${p.gloom ? `<span class="tag gloom">${ic('fog')}${GLOOM_NAME[p.gloom]}</span>` : ''}${p.void ? `<span class="tag void">${ic('planet')}Envolvido pelo Void</span>` : ''}${p.gate ? `<span class="tag void">${ic('center')}Portal para o Void</span>` : ''}${p.exo ? `<span class="tag exo">${ic('ion')}Exotempestade classe ${p.exo}</span>` : ''}` : ''}
    ${env ? `<div class="dsec">${ic('rain')}Clima</div>${env}` : ''}
    ${regs}${pst}
    ${fichaHtml(p.i)}`;
  suaviza($('detailBody'), antes);
}
$('closeDetail').addEventListener('click', () => { S.selected = null; $('detail').hidden = true; renderFronts(); });

const TOAST_IC = { 'Nova Ordem Principal': 'target', 'Novo despacho': 'radio', 'Planeta libertado!': 'flag', 'Planeta perdido': 'warn', 'Planeta defendido!': 'shield', 'Nova frente aberta': 'attack', 'Defesa urgente': 'shield', 'Atualização pronta': 'refresh', 'Salto em massa': 'rocket' };
function toast(title, body, planet, color, fac) {
  if (title !== 'Atualização pronta') vCap(title, body, color);
  const el = document.createElement('div');
  el.className = 'toast';
  el.style.borderLeftColor = color || 'var(--acc)';
  el.innerHTML = `${fac && FACTIONS[fac] ? fic(fac, 'tbig') : ''}<div><b>${ic(TOAST_IC[title] || 'warn')}${esc(title)}</b>${esc(body)}</div>`;
  if (fac) el.classList.add('wf');
  if (planet != null) el.addEventListener('click', () => focusPlanet(planet));
  $('toasts').prepend(el);
  while ($('toasts').children.length > 4) $('toasts').lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 9000);
}

function fillSearch() {
  if ($('planetList').childElementCount) return;
  $('planetList').innerHTML = [...S.planets.values()].map((p) => `<option value="${esc(p.name)}">`).join('');
}
$('search').addEventListener('change', () => {
  const q = $('search').value.trim().toUpperCase();
  const p = [...S.planets.values()].find((x) => x.name.toUpperCase() === q) || [...S.planets.values()].find((x) => x.name.toUpperCase().includes(q));
  if (p) focusPlanet(p.i);
});

/* ================= Mapa (canvas) ================= */
const cv = $('map'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const view = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 }; // atual e alvo (para animar)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stars = Array.from({ length: 420 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, r: Math.random() * 1.2 + 0.2, p: Math.random() * 6.28, d: Math.random() * 0.6 + 0.2 }));

function resize() {
  const r = cv.getBoundingClientRect();
  DPR = window.devicePixelRatio || 1; W = r.width; H = r.height;
  cv.width = W * DPR; cv.height = H * DPR;
}
const mapResize = new ResizeObserver(resize); mapResize.observe(cv);
// Com a tela larga, o mapa fica entre o HUD da esquerda e a Ordem Principal à direita.
const wide = () => W > 1100 && !document.body.classList.contains("video");
const CXf = () => (wide() ? (360 + W - 420) / 2 : W / 2);
// No vídeo em pé o mapa sobe um pouco: a legenda ocupa a parte de baixo.
const vert = () => document.body.classList.contains('vert');
const CY = () => H * 0.5;
const baseScale = () => (vert() ? W * 0.43 : Math.max(160, wide() ? Math.min(H * 0.42, (W - 780) / 2) : Math.min(W, H) * 0.46));
const toScreen = (x, y) => [CXf() + (x - view.x) * baseScale() * view.z, CY() - (y - view.y) * baseScale() * view.z];
const toWorld = (sx, sy) => [(sx - CXf()) / (baseScale() * view.z) + view.x, -(sy - CY()) / (baseScale() * view.z) + view.y];

function focusPlanet(i) {
  const p = S.planets.get(i); if (!p) return;
  somZoom(view.tz, Math.max(view.tz, vert() ? 5 : 2.6));
  S.selected = i; view.tx = p.x; view.ty = p.y; view.tz = Math.max(view.tz, vert() ? 5 : 2.6); // no vídeo o planeta precisa aparecer grande
  renderDetail(); renderFronts();
}

function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

/* ---------- Setores: tiras em anel, como no mapa de guerra do jogo ---------- */
// Cada célula de uma grade polar recebe o setor do planeta mais próximo.
// As bordas entre células viram arcos e linhas radiais.
const NR = 15, NT = 100, R0 = 0.13, R1 = 1.0;
const SEC = { geo: loadJSON('hd-sectors-v1', null), key: null, info: null, paths: new Map(), border: null, state: new Map() };
const GEO_KEY = 'hd-sectors-v1';
// Converte o SVG dos setores (centro 499,1; raio ~455) para as coordenadas dos planetas.
function geoPaths(geo) {
  const C = 499.1, K = 455;
  const out = new Map();
  for (const [name, d] of Object.entries(geo.paths || {})) {
    const path = new Path2D();
    for (const m of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
      if (m[1] === 'Z') { path.closePath(); continue; }
      const n = m[2].trim().split(/[\s,]+/).map(Number);
      for (let i = 0; i + 1 < n.length; i += 2) {
        const x = (n[i] - C) / K, y = (C - n[i + 1]) / K;
        if (m[1] === 'M' && i === 0) path.moveTo(x, y); else path.lineTo(x, y);
      }
    }
    out.set(name, path);
  }
  return out;
}
function buildSectors() {
  if (!S.planets.size) return;
  const key = S.info && SEC.geo ? 'geo' : S.info;
  if (SEC.info === S.info && SEC.key === key) return;
  SEC.info = S.info; SEC.key = key;
  const ps = [...S.planets.values()];
  if (SEC.geo) {
    // arquivo de terceiros: se vier estranho, esquece a cópia salva e calcula os setores pelos planetas
    try { SEC.paths = geoPaths(SEC.geo); }
    catch (e) { console.error('setores', e); SEC.geo = null; SEC.key = S.info; localStorage.removeItem(GEO_KEY); }
  }
  if (SEC.geo) {
    // Setores reais do mapa: cada planeta pertence ao setor pelo nome.
    const sectorOf = new Map();
    for (const p of ps) {
      let s = p.meta?.[1];
      if (!SEC.paths.has(s)) {
        let bd = 9;
        for (const q of ps) { const qs = q.meta?.[1]; if (q !== p && SEC.paths.has(qs)) { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; s = qs; } } }
      }
      sectorOf.set(p.i, s);
    }
    SEC.sectorOf = sectorOf;
    const b = new Path2D();
    for (const path of SEC.paths.values()) b.addPath(path);
    SEC.border = b;
    sectorStates();
    return;
  }
  buildGridSectors(ps);
  sectorStates();
}
function buildGridSectors(ps) {
  // planetas novos vêm com setor 0: herdam o setor do vizinho mais próximo
  const sectorOf = new Map();
  for (const p of ps) {
    let s = p.sector;
    if (!s && p.i !== 0) {
      let bd = 9;
      for (const q of ps) if (q.sector && q !== p) { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; s = q.sector; } }
    }
    sectorOf.set(p.i, s);
  }
  SEC.sectorOf = sectorOf;
  const cells = new Int16Array(NR * NT).fill(-1);
  for (let i = 0; i < NR; i++) {
    const r = R0 + (i + 0.5) * (R1 - R0) / NR;
    for (let j = 0; j < NT; j++) {
      const a = (j + 0.5) / NT * Math.PI * 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      let best = -1, bd = 0.3 ** 2;
      for (const p of ps) {
        if (!p.x && !p.y) continue;
        // pesa mais a distância radial para formar faixas em arco
        const pr = Math.hypot(p.x, p.y), pa = Math.atan2(p.y, p.x);
        let da = Math.abs(pa - a); if (da > Math.PI) da = 2 * Math.PI - da;
        const d = (1.8 * (pr - r)) ** 2 + (Math.min(pr, r) * da) ** 2;
        if (d < bd) { bd = d; best = sectorOf.get(p.i); }
      }
      cells[i * NT + j] = best;
    }
  }
  const rr = (i) => R0 + i * (R1 - R0) / NR, aa = (j) => j / NT * Math.PI * 2;
  SEC.paths = new Map();
  for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) {
    const s = cells[i * NT + j]; if (s < 0) continue;
    if (!SEC.paths.has(s)) SEC.paths.set(s, new Path2D());
    const path = SEC.paths.get(s);
    path.moveTo(Math.cos(aa(j)) * rr(i), Math.sin(aa(j)) * rr(i));
    path.arc(0, 0, rr(i + 1), aa(j), aa(j + 1));
    path.arc(0, 0, rr(i), aa(j + 1), aa(j), true);
    path.closePath();
  }
  const b = new Path2D();
  for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) {
    const s = cells[i * NT + j];
    const up = i + 1 < NR ? cells[(i + 1) * NT + j] : -1;
    const right = cells[i * NT + (j + 1) % NT];
    if (s !== up && (s >= 0 || up >= 0)) { b.moveTo(Math.cos(aa(j)) * rr(i + 1), Math.sin(aa(j)) * rr(i + 1)); b.arc(0, 0, rr(i + 1), aa(j), aa(j + 1)); }
    if (s !== right && (s >= 0 || right >= 0)) { b.moveTo(Math.cos(aa(j + 1)) * rr(i), Math.sin(aa(j + 1)) * rr(i)); b.lineTo(Math.cos(aa(j + 1)) * rr(i + 1), Math.sin(aa(j + 1)) * rr(i + 1)); }
    if (i === 0 && s >= 0) { b.moveTo(Math.cos(aa(j)) * rr(0), Math.sin(aa(j)) * rr(0)); b.arc(0, 0, rr(0), aa(j), aa(j + 1)); }
  }
  SEC.border = b;
}
function sectorStates() {
  // Dono de cada setor: inteiro (preenchido) ou em disputa (hachurado).
  SEC.state = new Map();
  const tally = new Map();
  for (const p of S.planets.values()) {
    const s = SEC.sectorOf?.get(p.i); if (s == null) continue;
    const t = tally.get(s) || { n: 0, f: {} };
    t.n++; if (p.owner !== 1) t.f[p.owner] = (t.f[p.owner] || 0) + 1;
    tally.set(s, t);
  }
  for (const [s, t] of tally) {
    const top = Object.entries(t.f).sort((a, b) => b[1] - a[1])[0];
    if (!top) continue;
    SEC.state.set(s, { f: +top[0], full: top[1] === t.n });
  }
}
const hatch = {};
function hatchFor(f) {
  if (hatch[f]) return hatch[f];
  const c = document.createElement('canvas'); c.width = c.height = 10;
  const g = c.getContext('2d');
  g.strokeStyle = hexA(faction(f).color, 0.55); g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(-2, 12); g.lineTo(12, -2); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(8, 12); g.lineTo(12, 8); g.stroke();
  return (hatch[f] = ctx.createPattern(c, 'repeat'));
}
const DARK = { 2: '#5c4b00', 3: '#5a0000', 4: '#3b0758' };

// Cor da superfície pelo bioma (aproximação)
function biomeColor(b = '') {
  const m = [['arctic', '#cfe6f2'], ['ice', '#cfe6f2'], ['winter', '#d6e4ee'], ['sandy', '#d7b98a'], ['desert', '#d9a86a'], ['dunes', '#d9a86a'], ['moor', '#9fb779'], ['jungle', '#7db26a'], ['rainforest', '#6aa66a'], ['swamp', '#8a9a5b'], ['toxic', '#b9d26a'], ['volcan', '#e07a3a'], ['magma', '#e07a3a'], ['crimson', '#c9556b'], ['canyon', '#c58a5f'], ['mesa', '#c58a5f'], ['ethereal', '#b89be6'], ['crystal', '#9fb6f0'], ['highland', '#a7b0b8'], ['tundra', '#bcc8cc'], ['super_earth', '#5aa2e0']];
  for (const [k, c] of m) if (b.includes(k)) return c;
  return '#b9c2cc';
}

// Texturas dos planetas: baixadas sob demanda do repositório helldivers-2/companion (não vêm no instalador)
const PTEX_URL = 'https://raw.githubusercontent.com/helldivers-2/companion/main/src/img/planets/';
const PTEX = new Map();
function planetTex(i) {
  let e = PTEX.get(i);
  if (!e) {
    const f = window.HD_PIMG?.[i]; e = { ok: false };
    if (f) { const im = new Image(); im.onload = () => { e.ok = true; }; im.src = PTEX_URL + f; e.im = im; }
    PTEX.set(i, e);
  }
  return e.ok ? e.im : null;
}
// Anel de libertação: o valor mostrado corre até o real em vez de pular quando o histórico muda de data
const LIBV = new Map();
function libVista(p) {
  const a = LIBV.get(p.i);
  const v = a == null || reduce || Math.abs(p.lib - a) < 0.0005 ? p.lib : a + (p.lib - a) * 0.12;
  LIBV.set(p.i, v); return v;
}
// Planeta fraturado, como no mapa do jogo: um aglomerado de pedras cinza e poeira no lugar da esfera
function drawFraturado(x, y, r, i) {
  for (let k = 0; k < 6; k++) {
    const a = rnd(i * 9 + k) * 6.283, d = r * (0.05 + rnd(i * 9 + k + 30) * 0.7), s = r * (0.2 + rnd(i * 9 + k + 60) * 0.24);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8, g = ctx.createRadialGradient(px - s * 0.3, py - s * 0.3, s * 0.1, px, py, s);
    g.addColorStop(0, '#e6e9ee'); g.addColorStop(0.6, '#9aa2ad'); g.addColorStop(1, '#474e58');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, s, s * 0.72, rnd(i * 9 + k + 90) * 3.14, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(205,210,220,.8)'; // poeira
  for (let k = 0; k < 16; k++) { const a = rnd(i * 5 + k + 120) * 6.283, d = r * (0.5 + rnd(i * 5 + k + 150) * 1.3); ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.2, 1.2); }
}
// Buraco negro da Merídia: disco preto, aro lilás e brilho em volta
function drawBuraco(x, y, r) {
  const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.8);
  g.addColorStop(0, 'rgba(150,60,255,.85)'); g.addColorStop(0.45, 'rgba(90,30,200,.35)'); g.addColorStop(1, 'rgba(40,0,120,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, 7); ctx.fill();
  ctx.fillStyle = '#02000a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9a6ff'; ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
}
// Ícones de traço (icons.js) como imagem para o canvas
const ICIMG = new Map();
function icImg(name, color) {
  const id = name + color; let e = ICIMG.get(id);
  if (!e) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="square">${(window.IC[name] || '').replace(/currentColor/g, color)}</svg>`;
    e = new Image(); e.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); ICIMG.set(id, e);
  }
  return e.complete && e.naturalWidth ? e : null;
}
function hexPath(cx, cy, R) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); }
  ctx.closePath();
}
// Animação de cada subfacção, atrás do símbolo dela. Desenhada num círculo de raio 1 (y para baixo); s em segundos.
const rnd = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
const frac = (v) => v - Math.floor(v);
// n partículas em ciclo: fn(i, k) com k de 0 (nasce) a 1 (some)
const swarm = (n, s, vel, fn) => { for (let i = 0; i < n; i++) fn(i, frac(s * vel * (0.75 + rnd(i + 50) * 0.5) + rnd(i))); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const line = (g, x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const SUBANIM = {
  Jet_Brigade(g, s) { // rastro dos jatos, na diagonal do símbolo
    g.rotate(Math.PI / 4);
    swarm(9, s, 1.3, (i, k) => { g.globalAlpha = 0.85 * (1 - k); g.strokeStyle = i % 3 ? '#ff5a1f' : '#ffc14d'; g.lineWidth = 0.13; const x = rnd(i + 9) * 1.7 - 0.85; line(g, x, k * 2.2 - 1.2, x, k * 2.2 - 0.7); });
  },
  Incineration_Corps(g, s) { // chamas
    swarm(20, s, 0.8, (i, k) => { g.globalAlpha = 0.75 * (1 - k); g.fillStyle = k < 0.25 ? '#ffc23d' : k < 0.55 ? '#ff7a1a' : '#d92a12'; dot(g, (rnd(i + 9) * 1.8 - 0.9) * (1 - k * 0.4) + Math.sin(s * 5 + i) * 0.07, 1 - k * 1.7, 0.34 * (1 - k * 0.75)); });
  },
  Cyborgs(g, s) { // varredura do olho vermelho
    const y = Math.sin(s * 2) * 0.8, d = Math.cos(s * 2) > 0 ? -1 : 1;
    for (let i = 5; i >= 0; i--) { g.globalAlpha = i ? 0.42 - i * 0.065 : 1; g.fillStyle = i ? '#ff2a1c' : '#ff6a55'; g.fillRect(-1, y + d * i * 0.13 - 0.06, 2, 0.13); }
  },
  Botnet(g, s) { // radar com alvos
    g.fillStyle = '#ff3a2a'; const a = s * 2.4;
    for (let i = 0; i < 8; i++) { g.globalAlpha = 0.6 * (1 - i / 8); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1, a - (i + 1) * 0.17, a - i * 0.17); g.fill(); }
    g.strokeStyle = '#ff3a2a'; g.globalAlpha = 0.35; g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0, 0.55, 0, 7); g.stroke();
    for (const b of [0.5, 2.7, 4.6]) { g.globalAlpha = 1 - frac((a - b) / 6.283); g.fillStyle = '#ffb3a8'; dot(g, Math.cos(b) * 0.8, Math.sin(b) * 0.8, 0.1); }
  },
  Predator_Strain(g, s) { // três garras rasgam o selo
    const k = frac(s / 1.7), n = Math.floor(s / 1.7) % 2 ? -1 : 1, e = Math.min(1, k / 0.14);
    g.strokeStyle = '#ffae1f'; g.lineCap = 'round'; g.globalAlpha = Math.max(0, Math.min(1, (0.75 - k) / 0.5)) * 0.95;
    for (let i = -1; i <= 1; i++) { g.lineWidth = 0.17 * (1 - k * 0.6); const x = i * 0.5; line(g, n * (x + 0.45), -0.95, n * (x + 0.45 - 0.9 * e), -0.95 + 1.9 * e); }
  },
  Spore_Burst_Strain(g, s) { // esporos que estouram do centro
    swarm(16, s, 0.38, (i, k) => { const a = rnd(i + 9) * 6.283 + k, d = 0.15 + k * 0.95; g.globalAlpha = 0.9 * Math.sin(k * Math.PI); g.fillStyle = i % 3 ? '#e8a21c' : '#ffe08a'; dot(g, Math.cos(a) * d, Math.sin(a) * d, 0.07 + rnd(i + 30) * 0.08); });
  },
  Rupture_Strain(g, s) { // o chão treme e solta terra
    g.lineWidth = 0.1;
    for (let i = 0; i < 3; i++) { const k = frac(s * 0.65 + i / 3); g.globalAlpha = 0.8 * (1 - k); g.strokeStyle = '#ff9a1f'; g.beginPath(); g.ellipse(0, 0.72, 0.15 + k * 1.1, 0.06 + k * 0.4, 0, 0, 7); g.stroke(); }
    swarm(9, s, 0.95, (i, k) => { g.globalAlpha = 1 - k; g.fillStyle = '#d98a2b'; dot(g, (rnd(i + 9) - 0.5) * 2.4 * k, 0.72 - Math.sin(k * Math.PI) * (0.7 + rnd(i + 20) * 0.7), 0.09); });
  },
  Caustic_Strain(g, s) { // ácido pingando numa poça
    g.fillStyle = '#a8d51b'; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(-1, 1);
    for (let x = -1; x <= 1.01; x += 0.2) g.lineTo(x, 0.5 + Math.sin(x * 5 + s * 3) * 0.08);
    g.lineTo(1, 1); g.fill();
    swarm(5, s, 0.75, (i, k) => { const x = -0.8 + i * 0.4, y = -1 + k * k * 1.55; g.globalAlpha = 0.95; g.lineWidth = 0.12; g.lineCap = 'round'; g.strokeStyle = '#c6f02e'; line(g, x, y - 0.18 * k, x, y); });
  },
  Noxious_Strain(g, s) { // nuvem de gás que gira
    for (let i = 0; i < 7; i++) { const a = s * (i % 2 ? 0.7 : -0.5) + i * 0.9, d = 0.4 + rnd(i) * 0.35; g.globalAlpha = 0.24 + 0.12 * Math.sin(s * 1.6 + i * 2); g.fillStyle = i % 2 ? '#7fd14a' : '#c9b52a'; dot(g, Math.cos(a) * d, Math.sin(a) * d, 0.42); }
  },
  Hive_Lords(g, s) { // verme gigante mergulhando em arco
    for (let i = 13; i >= 0; i--) { const a = Math.PI * (1.05 - frac(s * 0.3) * 1.8) + i * 0.17, y = 0.75 - Math.sin(a) * 1.25; if (Math.sin(a) < 0) continue; g.globalAlpha = 0.9; g.fillStyle = i % 2 ? '#a86a10' : '#f0a020'; dot(g, Math.cos(a) * 0.78, y, i ? 0.21 - i * 0.008 : 0.26); }
    g.globalAlpha = 0.8; g.fillStyle = '#6b430c'; g.fillRect(-1, 0.72, 2, 0.4);
  },
  Mindless_Masses(g, s) { // multidão marchando
    for (let r = 0; r < 3; r++) for (let i = -1; i < 6; i++) {
      const x = -1 + (i + frac(s * 0.5 + r * 0.37)) * 0.42, y = -0.3 + r * 0.5 + Math.abs(Math.sin(s * 5 + i * 1.7 + r)) * -0.1;
      g.globalAlpha = 0.45 + r * 0.22; g.fillStyle = r === 1 ? '#7a3fd0' : '#9b5cf0'; dot(g, x, y, 0.12); g.beginPath(); g.arc(x, y + 0.34, 0.18, Math.PI, 0); g.fill();
    }
  },
  Vote_Snatchers(g, s) { // cédulas sugadas para cima
    swarm(8, s, 0.6, (i, k) => { const x = (rnd(i + 9) * 1.9 - 0.95) * (1 - k * k); g.save(); g.translate(x, 1.15 - k * 2.1); g.rotate(Math.sin(s * 3 + i) * 0.7); g.globalAlpha = 0.9 * (1 - k * 0.7); const q = 1 - k * 0.5; g.fillStyle = '#c79bff'; g.fillRect(-0.16 * q, -0.11 * q, 0.32 * q, 0.22 * q); g.fillStyle = '#4b1d8f'; g.fillRect(-0.09 * q, -0.03 * q, 0.18 * q, 0.06 * q); g.restore(); });
  },
  Appropriators(g, s) { // feixe de abdução
    g.globalAlpha = 0.4; g.fillStyle = '#8f4dff'; g.beginPath(); g.moveTo(-0.25, -1); g.lineTo(0.25, -1); g.lineTo(0.95, 1); g.lineTo(-0.95, 1); g.fill();
    g.strokeStyle = '#d3b0ff'; g.lineWidth = 0.1;
    for (let i = 0; i < 4; i++) { const k = 1 - frac(s * 0.55 + i / 4), w = 0.25 + k * 0.7; g.globalAlpha = 0.75 * Math.sin(k * Math.PI); g.beginPath(); g.ellipse(0, -1 + k * 2, w, w * 0.22, 0, 0, Math.PI); g.stroke(); }
  },
  Invasion_Fleet(g, s) { // frota saindo da dobra
    swarm(14, s, 0.7, (i, k) => { const a = rnd(i + 9) * 6.283, d = 0.12 + k * k * 1.05, x = Math.cos(a), y = Math.sin(a); g.globalAlpha = Math.min(1, k * 1.8); g.strokeStyle = i % 3 ? '#a366ff' : '#e6d4ff'; g.lineWidth = 0.05 + k * 0.07; line(g, x * d, y * d, x * (d + 0.08 + k * 0.4), y * (d + 0.08 + k * 0.4)); });
  },
};
// Cada tema é desenhado uma vez só, 30 vezes por segundo, e reaproveitado em todos os selos iguais.
const ANIMCV = {};
function sealAnim(g, key, x, y, R, t) {
  if (reduce || !SUBANIM[key]) return;
  const a = ANIMCV[key] || (ANIMCV[key] = { cv: Object.assign(document.createElement('canvas'), { width: 96, height: 96 }), t: -1e9 });
  if (t - a.t >= 33) {
    const c = a.cv.getContext('2d'); a.t = t;
    c.clearRect(0, 0, 96, 96); c.save(); c.beginPath(); c.arc(48, 48, 48, 0, 7); c.clip(); c.translate(48, 48); c.scale(48, 48);
    SUBANIM[key](c, t / 1000); c.restore();
  }
  g.drawImage(a.cv, x - R, y - R, R * 2, R * 2);
}
// Selo redondo: fundo escuro, borda fina e símbolo na cor dada
function drawSeal(x, y, R, color, img, bg = '#14161a', anim = null, t = 0) {
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
  ctx.save(); ctx.shadowBlur = 0; ctx.imageSmoothingQuality = 'high';
  if (anim) fx('selos', () => sealAnim(ctx, anim, x, y, R - 1.5, t));
  ctx.lineWidth = 1.8; ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(x, y, R - 1.5, 0, 7); ctx.stroke();
  if (img) ctx.drawImage(img, x - R * 0.7, y - R * 0.7, R * 1.4, R * 1.4);
  ctx.restore();
}
// Planetas que contam a história agora: alvo da Ordem Principal, defesa, escolhido ou com 1% dos Helldivers.
// Os outros ficam limpos para o mapa não poluir, e mostram tudo com o mouse em cima ou com bastante zoom.
function keyPlanets(ps) {
  const min = Math.max(1, ps.reduce((a, p) => a + p.players, 0) * 0.01);
  return (p) => view.z > 4.5 || S.moPlanets.has(p.i) || !!p.event || S.selected === p.i || S.hover === p.i || p.players >= min;
}
// Marcadores no estilo do mapa do jogo: hexágono da missão em cima, inimigos à direita e aliados à esquerda
const BADGES = []; // selos arrastáveis desenhados neste quadro
// Com o mapa afastado, selos, nomes e destróieres encolhem junto; do zoom 1,5 para cima ficam no tamanho cheio.
const encolhe = () => Math.max(0.65, Math.min(1, view.z / 1.5));
// No vídeo e no histórico, subfacção, DSS e SEAF andam até o planeta novo quando o mapa muda de data, em vez de pular.
const VOOS = [], VISTOS = new Map(); let presenca = null; // VISTOS: lugar (ângulo) de cada selo em volta do planeta no quadro anterior
const VOO = { espera: 900, leva: 1800, longe: 0.25 }; // espera a câmera chegar; mais longe que isso só aparece
const rumo = (v, t) => { const k = Math.max(0, Math.min(1, (t - v.t0) / VOO.leva)); return k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; };
function voosDosSelos(t) {
  if (!HIST.on && (!vert() || relogio == null)) { presenca = null; VOOS.length = 0; return; }
  for (let n = VOOS.length - 1; n >= 0; n--) if (t > VOOS[n].t0 + VOO.leva) VOOS.splice(n, 1);
  const agora = new Map();
  for (const p of S.planets.values()) for (const v of [...p.subs, ...alliesOf(p)]) (agora.get(v.key) || agora.set(v.key, new Set()).get(v.key)).add(p.i);
  if (presenca) for (const [k, onde] of agora) {
    const antes = presenca.get(k) || new Set(), saidos = [...antes].filter((i) => !onde.has(i));
    for (const i of onde) {
      if (antes.has(i) || !antes.size) continue; // sem registro anterior não há de onde vir (há datas sem efeitos)
      const q = S.planets.get(i), d = (j) => { const o = S.planets.get(j); return o ? Math.hypot(o.x - q.x, o.y - q.y) : Infinity; };
      // só anda o selo que saiu de um planeta: copiar de quem continua com ele criava um fantasma
      const de = saidos.sort((a, b) => d(a) - d(b)).shift();
      // a DSS é uma só: se ainda está a caminho, muda de rumo de onde está em vez de ganhar uma cópia
      const n = VOOS.findIndex((v) => v.k === k && (k === 'DSS' || v.para === i)), velho = VOOS.splice(n < 0 ? VOOS.length : n, 1)[0];
      let o = de !== undefined && (k === 'DSS' || (d(de) <= VOO.longe && VISTOS.has(de + k))) ? S.planets.get(de) : null, t0 = t + (relogio == null ? 0 : VOO.espera), ini = VISTOS.get(de + k); // sem cena em andamento a câmera não se move: parte já
      if (velho && k === 'DSS') {
        const a = velho.de || S.planets.get(velho.para), b = S.planets.get(velho.para), m = rumo(velho, t);
        o = { x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m }; t0 = Math.max(t, velho.t0); ini = m < 0.5 ? velho.ini : velho.fim;
      }
      VOOS.push({ k, de: o && { x: o.x, y: o.y }, ini, para: i, t0 });
    }
  }
  for (let n = VOOS.length - 1; n >= 0; n--) if (!agora.get(VOOS[n].k)?.has(VOOS[n].para)) VOOS.splice(n, 1); // o destino já perdeu o selo
  presenca = agora;
}
function drawVoos(pr, t) {
  const e = encolhe(), Rs = Math.max(10, Math.min(21, pr * 1.2)) * e, dist = pr * 1.2 + Rs + 5 * e;
  for (const v of VOOS) {
    const p = S.planets.get(v.para); if (!p || !v.ve) continue; // o destino não mostra esse selo: nada voa até lá
    const o = v.de || p, m = rumo(v, t);
    // sai do lugar onde estava e vai para o lugar que vai ocupar: cada selo tem a própria rota, sem empilhar
    const poe = (q, a) => { const [x, y] = toScreen(q.x, q.y); return [x + Math.cos(a) * dist, y + Math.sin(a) * dist]; };
    const [x1, y1] = poe(o, v.de ? v.ini ?? v.fim : v.fim), [x2, y2] = poe(p, v.fim);
    const R = v.de ? Rs : Rs * m; // sem origem por perto, cresce no lugar
    if (R < 4) continue; // selo minúsculo daria raio negativo no anel
    const [cor, img, anim] = selo(v.k);
    drawSeal(x1 + (x2 - x1) * m, y1 + (y2 - y1) * m, R, cor, img, undefined, anim || null, t);
  }
}
function drawBadges(ps, pr, key, t) {
  const e = encolhe(), R = Math.max(11, Math.min(22, pr * 1.25)) * e, near = view.z > 1.4, Rs = Math.max(10, Math.min(21, pr * 1.2)) * e;
  const acts = dssActions().filter((a) => a.on);
  const dss = []; // área do selo da DSS, para nenhum nome passar por cima
  BADGES.length = 0;
  VISTOS.clear();
  for (const v of VOOS) v.ve = false; // só desenha o voo cujo destino tem lugar para o selo
  for (const p of ps) {
    const jump = JUMP.list.find((g) => g.to === p.i) || JUMP.fixos.find((g) => g.to === p.i), seen = key(p) || near;
    const tag = PFX.some((e) => e.i === p.i); // a plaquinha ocupa o lugar do hexágono e dos selos do inimigo
    const saiu = (k) => vert() && ROT.movs.some((m) => m.origem === p.i && m.k === k);
    const left = alliesOf(p).filter((a) => (a === DSS || (seen && !p.void)) && !saiu(a.key)).map((a) => [a.color, subTinted(a.key, '#ffffff'), 1, a.key]);
    if (jump && !saiu('Helldiver')) left.push(['#ffe800', subTinted('Helldiver', '#ffe800'), jumpShow(jump, t), 'Helldiver']);
    const subs = p.subs.filter((sf) => !saiu(sf.key));
    const nb = !p.void && !tag && (key(p) || (near && p.campaign)) ? Math.min(3, subs.length) : 0;
    const r = pr * 1.2, dist = r + Rs + 5 * e, step = 2 * Math.asin(Math.min(1, Rs * 1.06 / dist)); // lado a lado em volta do planeta, sem cobrir o arco de libertação
    const lugarE = (k) => (k - (nb - 1) / 2) * step, lugarA = (k) => Math.PI - (k - (left.length - 1) / 2) * step;
    const voando = new Set();
    const guarda = (k, a) => { VISTOS.set(p.i + k, a); for (const v of VOOS) if (v.para === p.i && v.k === k) { v.ve = true; v.fim = a; voando.add(k); } };
    subs.slice(0, nb).forEach((sf, k) => guarda(sf.key, lugarE(k)));
    left.forEach((l, k) => guarda(l[3], lugarA(k)));
    if (!left.length && ((!p.campaign && !p.subs.length) || p.void)) continue;
    const [x, y] = toScreen(p.x, p.y);
    if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 6;
    if (p.campaign && !p.void && !tag && key(p) && (near || S.moPlanets.has(p.i) || p.event)) {
      const mo = S.moPlanets.has(p.i);
      const hx = x, hy = y - r - R - 7 * e;
      hexPath(hx, hy, R); ctx.fillStyle = mo ? '#ff9a1f' : '#ffffff'; ctx.fill();
      ctx.shadowBlur = 0;
      hexPath(hx, hy, R - 2.2); ctx.lineWidth = 1.2; ctx.strokeStyle = mo ? 'rgba(90,40,0,.6)' : 'rgba(0,0,0,.35)'; ctx.stroke();
      const im = icImg(p.event || p.kind === 'defesa' ? 'shield' : 'target', '#14161a');
      if (im) ctx.drawImage(im, hx - R * 0.7, hy - R * 0.7, R * 1.4, R * 1.4);
    }
    for (let k = 0; k < nb; k++) {
      const sf = subs[k], a = lugarE(k);
      if (voando.has(sf.key)) continue;
      BADGES.push({ x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist, r: Rs, i: p.i, k: sf.key });
      ctx.shadowBlur = 5;
      drawSeal(x + Math.cos(a) * dist, y + Math.sin(a) * dist, Rs, FACTIONS[sf.f].color, subTinted(sf.key, '#ffffff') || subTinted('fac' + sf.f, '#ffffff', FAC_IMG[sf.f]), undefined, sf.key, t);
    }
    left.forEach(([color, img, alpha, chave], k) => {
      if (voando.has(chave)) return;
      const a = lugarA(k), sx = x + Math.cos(a) * dist, sy = y + Math.sin(a) * dist;
      if (chave) BADGES.push({ x: sx, y: sy, r: Rs, i: p.i, k: chave });
      if (color === DSS.color) dss.push([sx - Rs, sy - Rs, sx + Rs, sy + Rs]);
      ctx.globalAlpha = alpha; ctx.shadowBlur = 5; drawSeal(sx, sy, Rs, color, img);
      // ações ativas da DSS: mini-selos preenchidos, grudados por fora do selo dela
      if (color === DSS.color && near) acts.forEach((v, n) => {
        const b = a + (n - (acts.length - 1) / 2) * 1.15, m = Math.max(9, Rs * 0.68), d = Rs + m * 0.55;
        drawSeal(sx + Math.cos(b) * d, sy + Math.sin(b) * d, m, '#14161a', subTinted(v.key, '#0b1a20'), DSS.color);
      });
    });
    ctx.restore();
  }
  return dss;
}
// Região do Void como no jogo: a área dos planetas engolidos (célula de cada planeta, como num diagrama de Voronoi),
// preenchida de escuro estrelado e contornada em neon violeta. Calculada numa grade e convertida em contorno.
const VOIDR = { key: null, path: null, stars: [] };
function voidRegion(ps) { return regionOf(ps, VOIDR, (p) => p.void, 0.14); }
function regionOf(ps, VOIDR, pred, md) {
  const vp = ps.filter((p) => pred(p) && (p.x || p.y));
  const key = vp.map((p) => p.i + ':' + p.x.toFixed(3) + ',' + p.y.toFixed(3)).join('|') + '#' + ps.length;
  if (key === VOIDR.key) return VOIDR;
  VOIDR.key = key; VOIDR.path = null;
  if (!vp.length) return VOIDR;
  const pts = ps.filter((p) => p.i !== 0 && (p.x || p.y));
  const N = 280, x0 = -1.02, h = 2.04 / (N - 1), MAXD = md * md;
  const v = new Uint8Array((N + 2) * (N + 2));
  const at = (i, j) => v[(j + 1) * (N + 2) + (i + 1)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + i * h, y = x0 + j * h; if (x * x + y * y > 1) continue;
    let best = Infinity, bp = null;
    for (const p of pts) { const dx = p.x - x, dy = p.y - y, d = dx * dx + dy * dy; if (d < best) { best = d; bp = p; } }
    if (bp && pred(bp) && best < MAXD) v[(j + 1) * (N + 2) + (i + 1)] = 1;
  }
  // marching squares: liga os pontos médios das arestas onde o valor muda
  const adj = new Map(), pos = new Map();
  const H_ = (i, j) => 'h' + i + ',' + j, V_ = (i, j) => 'v' + i + ',' + j;
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let j = -1; j < N; j++) for (let i = -1; i < N; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    const k = a | (b << 1) | (c << 2) | (d << 3); if (k === 0 || k === 15) continue;
    const e = [H_(i, j), V_(i + 1, j), H_(i, j + 1), V_(i, j)];
    pos.set(e[0], [x0 + (i + 0.5) * h, x0 + j * h]); pos.set(e[1], [x0 + (i + 1) * h, x0 + (j + 0.5) * h]);
    pos.set(e[2], [x0 + (i + 0.5) * h, x0 + (j + 1) * h]); pos.set(e[3], [x0 + i * h, x0 + (j + 0.5) * h]);
    const T = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 2], [0, 1]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[0, 2]], 10: [[0, 3], [1, 2]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[0, 3]] }[k];
    for (const [m, n] of T) link(e[m], e[n]);
  }
  const seen = new Set(), loops = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let cur = start, prev = null;
    while (cur && !seen.has(cur)) { seen.add(cur); loop.push(pos.get(cur)); const nb = adj.get(cur); const nx = nb.find((q) => q !== prev && !seen.has(q)); prev = cur; cur = nx; }
    if (loop.length > 3) loops.push(simplify(loop, h * 0.9));
  }
  const path = new Path2D();
  for (const l of loops) { path.moveTo(l[0][0], l[0][1]); for (const q of l.slice(1)) path.lineTo(q[0], q[1]); path.closePath(); }
  VOIDR.path = path;
  VOIDR.stars = Array.from({ length: 140 * vp.length }, () => { const p = vp[Math.floor(Math.random() * vp.length)], a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 0.14; return [p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, Math.random()]; });
  return VOIDR;
}
function simplify(pts, eps) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay) || 1e-9;
    for (let k = a + 1; k < b; k++) { const d = Math.abs((bx - ax) * (ay - pts[k][1]) - (ax - pts[k][0]) * (by - ay)) / L; if (d > md) { md = d; mi = k; } }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, k) => keep[k]);
}
function drawVoid(ps, sc, t) {
  const R = voidRegion(ps); if (!R.path) return;
  ctx.save();
  ctx.fillStyle = 'rgba(5,1,12,.95)'; ctx.fill(R.path, 'evenodd');
  ctx.clip(R.path, 'evenodd');
  for (const [x, y, k] of R.stars) { ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t / 1300 + k * 20)); ctx.fillStyle = k > 0.8 ? '#c79bff' : '#8a7fa8'; const s2 = (k > 0.9 ? 2.2 : 1.3) / sc; ctx.fillRect(x, y, s2, s2); }
  ctx.restore();
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#a43dff'; ctx.shadowBlur = 16;
  ctx.strokeStyle = 'rgba(170,70,255,.9)'; ctx.lineWidth = 4 / sc; ctx.stroke(R.path);
  ctx.shadowBlur = 0; ctx.strokeStyle = '#e2b8ff'; ctx.lineWidth = 1.4 / sc; ctx.stroke(R.path);
  ctx.restore();
}
// Nuvem do Gloom (ocre) e névoa do Void (violeta escuro). Desenhadas numa camada à parte,
// em meia resolução, com desfoque e textura de ruído para parecer fumaça.
const FOG = { cv: document.createElement('canvas'), noise: null };
function fogNoise() {
  if (FOG.noise) return FOG.noise;
  const n = document.createElement('canvas'); n.width = n.height = 128;
  const x = n.getContext('2d'), im = x.createImageData(128, 128);
  // ruído suave: soma de senos com fase aleatória
  const ph = Array.from({ length: 6 }, () => [Math.random() * 6.28, 1 + Math.floor(Math.random() * 4), 1 + Math.floor(Math.random() * 4)]);
  for (let yy = 0; yy < 128; yy++) for (let xx = 0; xx < 128; xx++) {
    let v = 0; for (const [p0, fx, fy] of ph) v += Math.sin((xx * fx + yy * fy) / 128 * 6.283 + p0);
    const k = (yy * 128 + xx) * 4; im.data[k + 3] = Math.max(0, Math.min(255, 128 + v * 30));
  }
  x.putImageData(im, 0, 0); FOG.noise = n; return n;
}
const GLOOMF = { key: null, cv: document.createElement('canvas'), x0: -1.04, size: 2.08 };
function gloomField(ps) {
  const gp = ps.filter((p) => p.gloom && (p.x || p.y));
  const key = gp.map((p) => p.i + ':' + p.gloom + ':' + p.x.toFixed(3)).join('|') + '#' + ps.length + 'v5';
  if (key === GLOOMF.key) return GLOOMF;
  GLOOMF.key = key;
  const N = 200, h = GLOOMF.size / N, x0 = GLOOMF.x0, MAXD = 0.2 * 0.2;
  const cv = GLOOMF.cv; cv.width = cv.height = N;
  const c = cv.getContext('2d'), im = c.createImageData(N, N);
  const pts = ps.filter((p) => p.i !== 0 && (p.x || p.y));
  const A = [0, 200, 220, 238, 250];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i + 0.5) * h, y = x0 + (j + 0.5) * h; if (x * x + y * y > 1.1) continue;
    let best = Infinity, bp = null;
    for (const p of pts) { const dx = p.x - x, dy = p.y - y, d = dx * dx + dy * dy; if (d < best) { best = d; bp = p; } }
    if (!bp || !bp.gloom || best > MAXD) continue;
    const k = (j * N + i) * 4;
    im.data[k] = 214; im.data[k + 1] = 158; im.data[k + 2] = 28; im.data[k + 3] = A[bp.gloom];
  }
  c.putImageData(im, 0, 0);
  // versão borrada, feita uma vez só (filtro por quadro pesa na GPU)
  const bl = GLOOMF.bl || (GLOOMF.bl = document.createElement('canvas')); bl.width = bl.height = N;
  const bx = bl.getContext('2d'); bx.clearRect(0, 0, N, N); bx.filter = 'blur(3px)'; bx.drawImage(cv, 0, 0); bx.filter = 'none';
  return GLOOMF;
}
// Ruído fractal que repete nas bordas, para a fumaça do Gloom
function smokeNoise(hard, rgb) {
  const key = (hard ? 'smokeH' : 'smoke') + (rgb || '');
  if (FOG[key]) return FOG[key];
  const N = 256, n = document.createElement('canvas'); n.width = n.height = N;
  const x = n.getContext('2d'), im = x.createImageData(N, N), acc = new Float32Array(N * N);
  let tot = 0;
  for (const [per, amp] of [[4, 1], [8, 0.55], [16, 0.3], [32, 0.16], [64, 0.08]]) {
    tot += amp;
    const g = Array.from({ length: per * per }, () => Math.random());
    const cell = N / per, sm = (u) => u * u * (3 - 2 * u);
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      const gx = xx / cell, gy = yy / cell, i0 = Math.floor(gx), j0 = Math.floor(gy);
      const fx = sm(gx - i0), fy = sm(gy - j0), i1 = (i0 + 1) % per, j1 = (j0 + 1) % per;
      const v = (g[j0 * per + i0] * (1 - fx) + g[j0 * per + i1] * fx) * (1 - fy) + (g[j1 * per + i0] * (1 - fx) + g[j1 * per + i1] * fx) * fy;
      acc[yy * N + xx] += v * amp;
    }
  }
  for (let k = 0; k < N * N; k++) {
    const v = acc[k] / tot; // 0..1, concentrado perto de 0.5
    if (rgb) { im.data[k * 4] = rgb[0]; im.data[k * 4 + 1] = rgb[1]; im.data[k * 4 + 2] = rgb[2]; }
    im.data[k * 4 + 3] = Math.max(0, Math.min(255, hard ? (v - 0.47) * 7 * 255 : (v - 0.26) * 2.8 * 255));
  }
  x.putImageData(im, 0, 0); FOG[key] = n; return n;
}
// Reduz uma camada para 1/k do tamanho: ao ampliar de volta fica desfocada, sem filtro de blur
const TINY = {};
function tiny(src, k) {
  const c = TINY[k] || (TINY[k] = document.createElement('canvas'));
  const w = Math.max(1, Math.ceil(src.width / k)), h = Math.max(1, Math.ceil(src.height / k));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.drawImage(src, 0, 0, w, h);
  return c;
}
// Gloom: névoa dourada contínua cobrindo toda a região afetada, com borda esfumaçada
const GFOG = { cv: document.createElement('canvas') };
function drawGloom(ps, sc, t) {
  const gl = ps.filter((p) => p.gloom && (p.x || p.y));
  if (!gl.length) return;
  const q = 0.5, fw = Math.ceil(W * q), fh = Math.ceil(H * q);
  const cv = GFOG.cv; if (cv.width !== fw || cv.height !== fh) { cv.width = fw; cv.height = fh; }
  const f = cv.getContext('2d');
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, fw, fh);
  const G = gloomField(ps), s_ = sc * q, unit = sc * 0.05 * q;
  f.setTransform(s_, 0, 0, -s_, q * (CXf() - view.x * sc), q * (CY() + view.y * sc));
  f.imageSmoothingEnabled = true;
  f.drawImage(G.bl, G.x0, G.x0, G.size, G.size);
  f.setTransform(1, 0, 0, 1, 0, 0);
  const zs = Math.max(0.6, Math.min(3, unit / 18));
  const pat = (dx, dy, k, rot = 0, rgb) => {
    const p = f.createPattern(smokeNoise(true, rgb), 'repeat');
    p.setTransform(new DOMMatrix().translate((t / dx) % 4096, (t / dy) % 4096).scale(k * zs).rotate(rot)); return p;
  };
  // borda e interior em "couve-flor": nuvem recortada por ruído em duas escalas
  f.globalCompositeOperation = 'destination-out';
  f.globalAlpha = 0.35; f.fillStyle = pat(160, -220, 1.1); f.fillRect(0, 0, fw, fh);
  f.globalAlpha = 0.3; f.fillStyle = pat(-110, 260, 0.45, 25); f.fillRect(0, 0, fw, fh);
  // volume: sombras marrons e topos claros dos rolos de esporos
  f.globalCompositeOperation = 'source-atop';
  f.globalAlpha = 0.5; f.fillStyle = pat(-130, 190, 0.8, 40, [92, 58, 14]); f.fillRect(0, 0, fw, fh);
  f.globalAlpha = 0.45; f.fillStyle = pat(150, 120, 0.55, 75, [255, 222, 120]); f.fillRect(0, 0, fw, fh);
  // esporos: pontinhos claros subindo devagar, só dentro da nuvem
  if (!GFOG.sp) GFOG.sp = Array.from({ length: 900 }, () => [Math.random(), Math.random(), Math.random()]);
  for (const [u, v, k] of GFOG.sp) {
    const x = ((u * fw * 1.3 + t / (40 + k * 60) + Math.sin(t / 2500 + k * 50) * 6) % (fw * 1.3)) - fw * 0.15;
    const y = ((v * fh + fh - (t / (70 + k * 80)) % fh) % fh);
    f.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t / 700 + k * 90));
    f.fillStyle = k > 0.8 ? '#fff1b8' : '#e7b24a';
    const r = (k > 0.9 ? 1.6 : 1) * Math.max(0.6, Math.min(1.8, unit / 30));
    f.fillRect(x, y, r, r);
  }
  f.globalAlpha = 1; f.globalCompositeOperation = 'source-over';
  ctx.save();
  // brilho que vaza para fora da borda
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 0.45; ctx.drawImage(tiny(cv, 8), 0, 0, W, H);
  ctx.globalAlpha = 0.95; ctx.drawImage(cv, 0, 0, W, H);
  ctx.restore();
}
function drawFog(ps, sc, t) {
  const vo = ps.filter((p) => p.gate), ex = ps.filter((p) => p.exo && !p.void);
  if (!vo.length && !ex.length) return;
  const q = 0.5, fw = Math.ceil(W * q), fh = Math.ceil(H * q);
  const cv = FOG.cv; if (cv.width !== fw || cv.height !== fh) { cv.width = fw; cv.height = fh; }
  const f = cv.getContext('2d');
  const unit = sc * 0.05 * q;
  const layer = (list, paint, grain = 0.55) => {
    f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, fw, fh);
    for (const p of list) { const [x, y] = toScreen(p.x, p.y); paint(x * q, y * q, p); }
    // textura de fumaça que se move devagar
    f.globalCompositeOperation = 'destination-out';
    const pat = f.createPattern(fogNoise(), 'repeat');
    pat.setTransform(new DOMMatrix().translate((t / 90) % 512, (t / 140) % 512).scale(3.2));
    f.globalAlpha = grain; f.fillStyle = pat; f.fillRect(0, 0, fw, fh); f.globalAlpha = 1;
    f.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(tiny(cv, 3), 0, 0, W, H); ctx.restore();
  };
  if (ex.length) layer(ex, (x, y, p) => {
    const R = unit * (1.2 + 0.35 * p.exo) * (1 + 0.08 * Math.sin(t / 700 + p.i));
    const a = [0, 0.3, 0.42, 0.55][p.exo];
    const g = f.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(90,200,255,${a})`); g.addColorStop(0.5, `rgba(110,80,255,${a * 0.7})`); g.addColorStop(1, 'rgba(110,80,255,0)');
    f.fillStyle = g; f.beginPath(); f.arc(x, y, R, 0, 7); f.fill();
  }, 0.7);
  if (vo.length) layer(vo, (x, y, p) => {
    const R = unit * (p.void ? 2.6 : 1.4);
    const g = f.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, 'rgba(0,0,0,.97)'); g.addColorStop(0.45, 'rgba(30,5,70,.92)'); g.addColorStop(0.75, 'rgba(130,60,255,.6)'); g.addColorStop(1, 'rgba(130,60,255,0)');
    f.fillStyle = g; f.beginPath(); f.arc(x, y, R, 0, 7); f.fill();
  }, 0.25);
  // anéis do Void e do portal, nítidos por cima
  ctx.save();
  for (const p of vo) {
    const [x, y] = toScreen(p.x, p.y); const rr = sc * 0.05 * (p.gate ? 0.8 : 1.1);
    ctx.lineWidth = p.gate ? 2.4 : 1.4; ctx.strokeStyle = p.gate ? 'rgba(210,150,255,.95)' : 'rgba(180,120,255,.6)';
    ctx.setLineDash(p.gate ? [6, 5] : [3, 7]); ctx.lineDashOffset = reduce ? 0 : (t / (p.gate ? 60 : 120)) % 100;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.stroke();
    if (p.gate) { ctx.lineDashOffset = -ctx.lineDashOffset; ctx.beginPath(); ctx.arc(x, y, rr * 1.35, 0, 7); ctx.stroke(); }
  }
  ctx.setLineDash([]); ctx.restore();
}
// Se a GPU perder o canvas, refaz as texturas guardadas quando ele voltar
cv.addEventListener('contextrestored', () => { GLOOMF.key = null; for (const k of Object.keys(FOG)) if (k.startsWith('smoke') || k === 'noise') FOG[k] = null; SEC.key = null; for (const L of Object.values(LAY)) L.key = null; });
// Efeitos visuais nunca podem derrubar o mapa: se um deles der erro, ele é desligado
const FXOFF = {};
function fx(name, fn) {
  if (FXOFF[name] > 2) return;
  ctx.save();
  try { fn(); } catch (e) { FXOFF[name] = (FXOFF[name] || 0) + 1; console.error('efeito ' + name, e); }
  ctx.restore();
}
const TERRA = new Image();
TERRA.crossOrigin = 'anonymous';
TERRA.src = 'https://helldivers.wiki.gg/images/Super_Earth_Planet_Icon.png';
function draw(t) {
  requestAnimationFrame(draw);
  if (pausado) return; // gravando: a janela escondida precisa da máquina só para ela
  try { drawFrame(t); } catch (e) { console.error('mapa', e); if (!draw.warned) { draw.warned = 1; try { toast('Erro ao desenhar o mapa', String(e && e.message || e).slice(0, 160), null, '#ff5c5c'); } catch {} } ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
}
// Setores e rotas só mudam com a visão ou com os dados: parados, vêm prontos de um canvas guardado em vez de
// serem redesenhados a cada quadro. Com o mapa em movimento são desenhados direto, porque guardar não compensa.
const LAY = {};
function layer(name, key, data, fn) {
  const L = LAY[name] || (LAY[name] = { cv: document.createElement('canvas') });
  if (L.key !== key) { L.key = key; L.data = null; fn(ctx); return; }
  if (L.data !== data) {
    if (L.cv.width !== cv.width || L.cv.height !== cv.height) { L.cv.width = cv.width; L.cv.height = cv.height; }
    const g = L.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(ctx.getTransform()); fn(g); L.data = data;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(L.cv, 0, 0); ctx.restore();
}
function drawFrame(t) {
  const k = reduce ? 1 : 0.15;
  view.x += (view.tx - view.x) * k; view.y += (view.ty - view.y) * k; view.z += (view.tz - view.z) * k;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const sc = baseScale() * view.z;

  for (const s of stars) {
    const sx = W / 2 + (s.x * 1.4 - view.x * s.d * 0.3) * Math.max(W, H) * 0.5, sy = H / 2 + (s.y * 1.4 + view.y * s.d * 0.3) * Math.max(W, H) * 0.5;
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t / 900 + s.p);
    ctx.fillStyle = '#cfd8ff'; ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  if (!S.planets.size) return;
  buildSectors();
  const ps = [...S.planets.values()];

  // Mundo -> tela (y para cima)
  const wm = [DPR * sc, 0, 0, -DPR * sc, DPR * (CXf() - view.x * sc), DPR * (CY() + view.y * sc)];
  ctx.setTransform(...wm);
  const still = [...wm.map((v) => v.toFixed(2)), cv.width, cv.height].join();
  layer('setores', still, SEC.state, (ctx) => {
    // fundo do disco
    ctx.fillStyle = '#030406'; ctx.beginPath(); ctx.arc(0, 0, SEC.geo ? 1.004 : R1, 0, 7); ctx.fill();
    for (const [s, path] of SEC.paths) {
      const st = SEC.state.get(s); if (!st) continue;
      if (st.full) { ctx.fillStyle = ctx.strokeStyle = DARK[st.f] || hexA(faction(st.f).color, 0.3); ctx.lineWidth = 0.8 / sc; ctx.fill(path); ctx.stroke(path); }
      else {
        ctx.fillStyle = ctx.strokeStyle = hexA(faction(st.f).color, 0.1); ctx.lineWidth = 0.8 / sc; ctx.fill(path);
        const pat = hatchFor(st.f); pat.setTransform(new DOMMatrix([1 / (DPR * sc), 0, 0, -1 / (DPR * sc), 0, 0]));
        ctx.fillStyle = pat; ctx.fill(path);
      }
    }
    ctx.lineWidth = 1.1 / sc; ctx.strokeStyle = 'rgba(70,170,215,.6)';
    if (SEC.border) ctx.stroke(SEC.border);
    // divisões dos setores inimigos em destaque, como no mapa do jogo
    ctx.lineWidth = 1.6 / sc;
    for (const [s, path] of SEC.paths) {
      const st = SEC.state.get(s); if (!st || st.f === 1) continue;
      ctx.strokeStyle = hexA(faction(st.f).color, st.full ? 0.75 : 0.5); ctx.stroke(path);
    }
    ctx.lineWidth = 1.2 / sc; ctx.strokeStyle = 'rgba(80,185,230,.65)';
    ctx.beginPath(); ctx.arc(0, 0, SEC.geo ? 1.004 : R1, 0, 7); ctx.stroke();
  });
  fx('void', () => drawVoid(ps, sc, t));
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  fx('fog', () => drawFog(ps, sc, t));

  ctx.lineCap = 'round';
  if ($('optLines').checked) layer('rotas', still, S.planets, (ctx) => {
    // Rotas de suprimento: brilho na cor do dono quando os dois lados são da mesma facção
    ctx.lineCap = 'round';
    for (const pass of [0, 1]) for (const p of ps) {
      const [x1, y1] = toScreen(p.x, p.y);
      for (const w of p.waypoints) {
        const q = S.planets.get(w); if (!q) continue;
        const [x2, y2] = toScreen(q.x, q.y);
        const same = p.owner === q.owner && p.owner !== 1;
        const col = same ? faction(p.owner).color : '#dfe5ee';
        ctx.strokeStyle = pass ? (same ? hexA(col, 0.9) : 'rgba(225,230,238,.75)') : hexA(col, 0.18);
        ctx.lineWidth = pass ? Math.max(1.2, Math.min(2.5, 1.3 * Math.sqrt(view.z))) : 6;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    }
  });

  // Ataques
  ctx.lineWidth = Math.max(1.8, Math.min(3, view.z));
  for (const a of (HIST.on && HIST.status ? HIST.status : S.status).planetAttacks || []) {
    const s = S.planets.get(a.source), d = S.planets.get(a.target); if (!s || !d) continue;
    const [x1, y1] = toScreen(s.x, s.y), [x2, y2] = toScreen(d.x, d.y);
    ctx.strokeStyle = hexA(faction(s.owner).color, 0.95);
    ctx.setLineDash([7, 7]); ctx.lineDashOffset = reduce ? 0 : -(t / 40) % 14;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1), m = 0.6;
    const ax = x1 + (x2 - x1) * m, ay = y1 + (y2 - y1) * m;
    ctx.setLineDash([]); ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath(); ctx.moveTo(ax + Math.cos(ang) * 8, ay + Math.sin(ang) * 8);
    ctx.lineTo(ax + Math.cos(ang + 2.5) * 7, ay + Math.sin(ang + 2.5) * 7);
    ctx.lineTo(ax + Math.cos(ang - 2.5) * 7, ay + Math.sin(ang - 2.5) * 7); ctx.fill();
  }
  ctx.setLineDash([]);

  // Superterra no centro
  {
    const [x, y] = toScreen(0, 0), r = Math.max(14, sc * 0.05);
    const arte = TERRA.complete && TERRA.naturalWidth;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#d9f1ff'); g.addColorStop(0.35, '#3d8fd0'); g.addColorStop(0.75, '#1f5f99'); g.addColorStop(1, '#0b2440');
    ctx.fillStyle = 'rgba(79,179,255,.15)'; ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, 7); ctx.fill();
    if (arte) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(TERRA, x - r, y - r, r * 2, r * 2); }
    else { ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); } // até a arte chegar, ou sem internet
  }

  // Planetas
  const showAll = $('optNames').checked || view.z > 1.3;
  const pr = Math.max(3.5, Math.min(28, baseScale() * 0.016 * Math.pow(view.z, 0.7)));
  const labels = [];
  for (const p of ps) {
    if (p.i === 0 || (!p.x && !p.y)) continue;
    const [x, y] = toScreen(p.x, p.y);
    if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
    const col = faction(p.owner).color;
    if (p.void) {
      // dentro do Void o planeta some: só um ponto apagado e o nome em rosa
      const rv = Math.max(2.5, pr * 0.4);
      ctx.fillStyle = '#1c0f2c'; ctx.strokeStyle = 'rgba(190,120,255,.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, rv, 0, 7); ctx.fill(); ctx.stroke();
      labels.push([p, x, y, rv]);
      continue;
    }
    const active = !!p.campaign;
    const r = active ? pr * 1.2 : pr;
    if (p.fratura) { // sem esfera, sem contorno da facção
      drawFraturado(x, y, r * 1.1, p.i);
      if (S.selected === p.i || S.hover === p.i) { ctx.strokeStyle = S.selected === p.i ? '#ffe200' : '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r + 20, 0, 7); ctx.stroke(); }
      labels.push([p, x, y, r]);
      continue;
    }
    if (active && !reduce) {
      const ph = ((t / 1600) + p.i * 0.137) % 1;
      ctx.strokeStyle = hexA(faction(p.enemy).color, (1 - ph) * (p.event ? 0.9 : 0.55));
      ctx.lineWidth = p.event ? 2.2 : 1.4;
      ctx.beginPath(); ctx.arc(x, y, r + 5 + ph * (p.event ? 24 : 16), 0, 7); ctx.stroke();
    }
    // esfera: textura do planeta quando já carregou; senão, cor do bioma
    const tex = p.buraco ? null : planetTex(p.i);
    if (p.buraco) drawBuraco(x, y, r);
    else if (tex) {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
      ctx.fillStyle = '#000'; ctx.fill();
      ctx.drawImage(tex, x - r * 1.04, y - r * 1.04, r * 2.08, r * 2.08);
      const sh = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.2, x, y, r * 1.05);
      sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)');
      ctx.fillStyle = sh; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
      ctx.restore();
    } else {
      const bc = biomeColor(p.meta?.[2]);
      const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, bc); g.addColorStop(1, hexA('#000000', 0.85));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // contorno da facção com brilho
    ctx.lineWidth = Math.max(1.5, r * 0.2);
    ctx.strokeStyle = hexA(col, 0.35); ctx.beginPath(); ctx.arc(x, y, r + ctx.lineWidth, 0, 7); ctx.stroke();
    ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, r + ctx.lineWidth * 0.4, 0, 7); ctx.stroke();
    // anel de progresso
    if (active && p.lib != null) {
      const rr = r + Math.max(1.5, r * 0.2) + 4;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.15)';
      ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.stroke();
      ctx.strokeStyle = p.kind === 'defesa' ? FACTIONS[1].color : '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * libVista(p)); ctx.stroke();
    }
    if (S.moPlanets.has(p.i)) {
      const rr = r + 14 * encolhe(), rot = reduce ? 0 : t / 1400;
      ctx.strokeStyle = '#ffe200'; ctx.lineWidth = 2;
      for (let q = 0; q < 4; q++) { const a0 = rot + q * Math.PI / 2; ctx.beginPath(); ctx.arc(x, y, rr, a0, a0 + 0.9); ctx.stroke(); }
    }
    if (p.flash) {
      const e = (performance.now() - p.flash) / 2500;
      if (e < 1) { ctx.strokeStyle = `rgba(255,255,255,${1 - e})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + e * 60, 0, 7); ctx.stroke(); }
      else p.flash = 0;
    }
    if (S.selected === p.i || S.hover === p.i) {
      ctx.strokeStyle = S.selected === p.i ? '#ffe200' : '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, r + 20, 0, 7); ctx.stroke();
    }
    if ((active && (!HIST.on || p.players >= 300 || (p.lib || 0) > 0.01 || p.event)) || showAll || S.selected === p.i || MARKS.has(p.i) || PFX.some((e) => e.i === p.i)) labels.push([p, x, y, r]);
  }

  fx('gloom', () => drawGloom(ps, sc, t));
  const key = keyPlanets(ps);
  fx('alvos', () => drawMarks(t, pr));
  fx('voos', () => voosDosSelos(t));
  const boxes = drawBadges(ps, pr, key, t);
  fx('planetas', () => drawPlanetFx(t, pr, boxes));

  // Nomes em caixa alta sob o planeta, sem sobreposição
  const prio = (p) => (p.void ? 5e8 : 0) + (S.selected === p.i ? 1e9 : 0) + (MARKS.has(p.i) ? 3e8 : 0) + (PFX.some((e) => e.i === p.i) ? 2e8 : 0) + (S.moPlanets.has(p.i) ? 1e8 : 0) + (p.campaign ? 1e7 : 0) + p.players;
  labels.sort((a, b) => prio(b[0]) - prio(a[0]));
  ctx.textAlign = 'center';
  const cheio = Math.round(Math.max(10, Math.min(14, 9 + view.z))), fs = Math.max(8, Math.round(cheio * encolhe())), baixo = fs + 2; // baixo: linha da porcentagem
  for (const [p, x, y, r] of labels) {
    const active = !!p.campaign;
    const sub = active && !p.void && p.lib >= 0.001 ? pct(p.lib) : '';
    ctx.font = `600 ${fs}px 'Chakra Petch', sans-serif`;
    const name = p.name.toUpperCase();
    const w = Math.max(ctx.measureText(name).width, sub ? sub.length * fs * 0.6 : 0) + 4;
    const ly = y + r + 8 * encolhe() + fs;
    const k = cheio / fs, box = [x - w / 2 * k, ly - cheio, x + w / 2 * k, ly + (sub ? baixo + 1 : 3) * k]; // reserva o espaço do tamanho cheio: encolher não traz mais nomes
    if (S.selected !== p.i && boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
    boxes.push(box);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.strokeText(name, x, ly);
    ctx.fillStyle = p.void ? '#e48ad6' : '#f2f4f7'; ctx.fillText(name, x, ly);
    if (sub) {
      ctx.font = `600 ${fs - 1}px sans-serif`;
      ctx.strokeText(sub, x, ly + baixo); ctx.fillStyle = faction(p.enemy).color; ctx.fillText(sub, x, ly + baixo);
    }
  }
  fx('voos', () => drawVoos(pr, t));
  fx('setas', () => drawSetas(t));
  fx('movimentos', () => { frotasDosMovs(t); drawMovs(t); });
  fx('saltos', () => drawJumps(t, pr));
  fx('drama', () => drawDrama(t));
  fx('selos', () => { for (const c of document.querySelectorAll('.seal canvas')) { const g = c.getContext('2d'); g.clearRect(0, 0, 96, 96); sealAnim(g, c.dataset.anim, 48, 48, 48, t); } });
}

/* ================= Planeta libertado, perdido ou defendido ================= */
// Uma plaquinha em cima do planeta diz o que acabou de acontecer com ele.
const PFX = [];
const PFX_TXT = { won: 'LIBERTADO', lost: 'PERDIDO', held: 'DEFENDIDO' };
const PFX_OF = { 'planet won': 'won', 'defense won': 'held', 'invasion won': 'held', 'defense lost': 'lost', 'invasion lost': 'lost', 'planet flip': 'lost' };
function planetFx(i, kind, f) {
  const n = PFX.findIndex((e) => e.i === i); if (n >= 0) PFX.splice(n, 1);
  if (f === 1 && kind === 'lost') kind = 'won';
  PFX.push({ i, txt: PFX_TXT[kind], col: faction(kind === 'lost' ? f : 1).color, t0: performance.now(), d: HIST.on && HIST.speed > 86400 ? 1800 : 4000 });
  if (PFX.length > 8) PFX.shift();
  toca('conquista');
}
// boxes: áreas ocupadas, para os nomes dos planetas desviarem da plaquinha
function drawPlanetFx(t, pr, boxes) {
  for (let n = PFX.length; n--;) if (t - PFX[n].t0 > PFX[n].d) PFX.splice(n, 1);
  const fs = Math.max(9, Math.round(Math.max(11, Math.min(15, 10 + view.z)) * encolhe())), used = [];
  ctx.font = `600 ${fs}px 'Chakra Petch', sans-serif`; ctx.textAlign = 'center';
  for (const e of PFX) {
    const p = S.planets.get(e.i); if (!p) continue;
    const [x, y] = toScreen(p.x, p.y); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
    const k = Math.max(0, (t - e.t0) / e.d), w = ctx.measureText(e.txt).width / 2 + 6, h = fs + 6, tip = y - pr * 1.4 - 3;
    let b = tip - 5; // base da plaquinha; sobe se já houver outra no lugar
    for (const u of used) if (x - w < u[2] && x + w > u[0] && b - h < u[3] && b > u[1]) b = u[1] - 3;
    const box = [x - w, b - h, x + w, b]; used.push(box); boxes.push(box);
    ctx.globalAlpha = Math.max(0, Math.min(1, k / 0.06, (1 - k) / 0.15));
    ctx.beginPath(); ctx.rect(x - w, b - h, w * 2, h); ctx.moveTo(x - 5, b); ctx.lineTo(x + 5, b); ctx.lineTo(x, tip); ctx.closePath();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.stroke(); ctx.fillStyle = e.col; ctx.fill();
    ctx.fillStyle = '#0b0c0f'; ctx.fillText(e.txt, x, b - h / 2 + fs * 0.36);
  }
}
/* ================= Som do salto ================= */
// O estrondo é feito só de ruído (nada de tom eletrônico): sucção, estalo, trovão grave e eco.
function jumpKit(ac) {
  const R = ac.sampleRate, buf = (sec, ch = 1) => ac.createBuffer(ch, Math.round(R * sec), R);
  const white = buf(4), brown = buf(4);
  const w = white.getChannelData(0), b = brown.getChannelData(0);
  for (let i = 0, v = 0; i < w.length; i++) { w[i] = Math.random() * 2 - 1; v = (v + 0.02 * w[i]) / 1.02; b[i] = v * 3.5; }
  const ir = buf(1.4, 2); // eco grande, que vai ficando abafado
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0, v = 0; i < d.length; i++) { const t = i / R, k = Math.max(0.02, 0.12 * Math.exp(-t * 3)); v += k * (Math.random() * 2 - 1 - v); d[i] = v * Math.exp(-t * 4.5) * Math.min(1, t / 0.012); } }
  const out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 4; out.release.value = 0.4;
  const verb = ac.createConvolver(); verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.6; verb.connect(wet).connect(out);
  return { white, brown, out, verb };
}
function jumpBoom(ac, kit, at, far, leave) {
  const bus = ac.createGain(), air = ac.createBiquadFilter(), pan = ac.createStereoPanner(), send = ac.createGain();
  bus.gain.value = 1 - 0.75 * far; air.type = 'lowpass'; air.frequency.value = 4000 * (1 - far) ** 2 + 600; air.Q.value = 0.3;
  pan.pan.value = (Math.random() * 2 - 1) * (0.2 + far * 0.7); send.gain.value = 0.15 + far * 0.45;
  bus.connect(air).connect(pan).connect(kit.out); air.connect(send).connect(kit.verb);
  const k = 0.8 + Math.random() * 0.4;
  // ruído filtrado com envelope: pontos [segundos, volume] e [segundos, corte em Hz]
  const layer = (src, type, vol, cut) => {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = src; s.playbackRate.value = k; f.type = type; f.Q.value = 0.5;
    const env = (p, list) => { p.setValueAtTime(list[0][1], at + list[0][0]); for (const [t, v] of list.slice(1)) p.exponentialRampToValueAtTime(v, at + t); };
    env(g.gain, vol); env(f.frequency, cut); s.connect(f).connect(g).connect(bus);
    s.start(at + vol[0][0], Math.random() * 2); s.stop(at + vol.at(-1)[0] + 0.05);
  };
  const hit = leave ? 0.12 : 0.45; // momento do estalo
  // tudo em ruído grave: agudo e banda estreita é que soam metálicos
  if (!leave) layer(kit.brown, 'lowpass', [[0, 0.001], [hit - 0.02, 0.5], [hit, 0.001]], [[0, 150], [hit, 1600]]); // sucção
  else layer(kit.brown, 'lowpass', [[0, 0.001], [hit, 0.4], [0.9, 0.001]], [[0, 400], [hit, 1500], [0.9, 130]]); // ar se afastando
  layer(kit.white, 'lowpass', [[hit, 0.001], [hit + 0.012, leave ? 0.2 : 0.45], [hit + 0.3, 0.001]], [[hit, 2600], [hit + 0.3, 180]]); // pancada
  layer(kit.brown, 'lowpass', [[hit, 0.01], [hit + 0.03, leave ? 0.7 : 1.6], [hit + 0.4, 0.5], [hit + (leave ? 1 : 1.9), 0.001]], [[hit, 700], [hit + 1.6, 70]]); // trovão
  const o = ac.createOscillator(), g = ac.createGain(); // só o peso, abaixo do ruído
  o.frequency.setValueAtTime(62 * k, at + hit); o.frequency.exponentialRampToValueAtTime(28, at + hit + 0.5);
  g.gain.setValueAtTime(0.001, at + hit); g.gain.exponentialRampToValueAtTime(leave ? 0.2 : 0.55, at + hit + 0.02); g.gain.exponentialRampToValueAtTime(0.001, at + hit + 0.7);
  o.connect(g).connect(bus); o.start(at + hit); o.stop(at + hit + 0.75);
}
// Liga e desliga; o contexto de áudio só nasce no primeiro salto com som.
const SOM = { on: loadJSON('som', true), ac: null, kit: null };
// lista de [segundos a partir de agora, distância 0..1]
const GRAV = { sons: null, t0: 0 }; // exportação quadro a quadro: os sons são anotados e mixados no fim
const anotar = (som) => GRAV.sons.push({ t: (performance.now() - GRAV.t0) / 1000, ...som });
function jumpSound(list, leave) {
  if (!SOM.on) return;
  if (GRAV.sons) return anotar({ salto: list, leave });
  if (document.hidden && !NAR.dest) return;
  fx('som', () => {
    somPronto().resume(); // no navegador o áudio só sai depois de um clique ou tecla
    for (const [at, far] of list) jumpBoom(SOM.ac, SOM.kit, SOM.ac.currentTime + at, far, leave);
  });
}
const jumpFar = (k) => (k ? 0.4 + Math.random() * 0.5 : 0); // um navio soa perto, os outros longe
// o estalo cai 0,45 s depois do início do som; o navio para JT.warp depois de aparecer
const somChegada = (ships, spread) => jumpSound(ships.map((v, k) => [Math.max(0, (v.t * spread + JT.warp) / 1000 - 0.45), jumpFar(k)]), false);
function somPronto() {
  if (!SOM.ac) {
    SOM.ac = new AudioContext(); SOM.kit = jumpKit(SOM.ac);
    SOM.vol = SOM.ac.createGain(); SOM.vol.gain.value = 0.8; SOM.kit.out.connect(SOM.vol).connect(SOM.ac.destination);
  }
  return SOM.ac;
}
let pausado = false;
const NAR = { buf: null, nome: '', no: null, dest: null }; // narração; dest só existe durante a gravação
const SONS = {}; // nome do momento -> som escolhido pelo usuário
let sonsFalha = '';
function toca(nome) {
  const s = SONS[nome]; if (!s || !SOM.on || (document.hidden && !NAR.dest && !GRAV.sons)) return;
  const agora = performance.now(); if (agora - s.t < 250) return; s.t = agora;
  if (GRAV.sons) return anotar({ nome });
  const ac = somPronto(); ac.resume();
  try { s.no?.stop(); } catch {}
  s.no = ac.createBufferSource(); s.no.buffer = s.buf; s.no.connect(SOM.vol); s.no.start();
}
const somZoom = (de, para) => { if (para > de * 1.2) toca('zoom-in'); else if (para < de / 1.2) toca('zoom-out'); };
async function sonsCarrega(r) {
  if (!r) return;
  for (const k of Object.keys(SONS)) delete SONS[k];
  const ruins = [];
  for (const [nome, dados] of Object.entries(r.sons)) {
    try { SONS[nome] = { buf: await somPronto().decodeAudioData(new Uint8Array(dados).buffer), t: 0 }; }
    catch { ruins.push(nome); }
  }
  sonsFalha = ruins.join(', ');
  const txt = $('rSons'); if (!txt) return;
  const tem = Object.keys(SONS);
  txt.textContent = (tem.length ? `Tocando: ${tem.join(', ')}` : 'Nenhum som encontrado nessa pasta') + (sonsFalha ? ` · não abriu: ${sonsFalha}` : '') + ` · ${r.pasta}`;
}
document.addEventListener('click', (e) => { if (e.target.closest('button, li[data-i], li[data-planet], #donut [data-i]') && !e.target.closest('#zoomIn, #zoomOut, #zoomReset')) toca('clique'); }, true);
function paintSom() { $('som').setAttribute('aria-pressed', SOM.on); $('som').innerHTML = `${ic(SOM.on ? 'sound' : 'mute')}Som`; }
$('som').addEventListener('click', () => {
  SOM.on = !SOM.on; saveJSON('som', SOM.on); paintSom();
  if (!SOM.on) SOM.ac?.suspend(); else SOM.ac?.resume();
});
paintSom();

/* ================= Saltos em massa dos Super Destroyers ================= */
// Cada grupo: sete navios chegam em warp em volta do planeta, em pontos e momentos sorteados, e saem do mesmo jeito.
// Os tempos são de relógio, não da reprodução, para o salto ficar legível em qualquer velocidade.
const JUMP = { list: [], fixos: [], movs: [], last: -1e9, ship: null, snap: [] };
const JT = { n: 7, spread: 1500, warp: 260, leave: 700, max: 2, every: 2500 };
// Super Destroyer visto de cima, com as proporções do modelo do jogo (919 x 360, proa para a direita)
function jumpShips() {
  if (JUMP.ship) return JUMP.ship;
  const part = (x, col, pts) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], k) => (k ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const box = (x, col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  // em três larguras, porque reduzir demais na hora serrilha
  return (JUMP.ship = [256, 128, 64].map((w) => {
    const q = w / 919, m = Math.ceil(w * 0.05), a = document.createElement('canvas'); a.width = w; a.height = Math.ceil(360 * q);
    const x = a.getContext('2d'); x.scale(q, q); x.translate(0, 180);
    for (const v of [-1, 1]) { // asas com os motores laterais, presas por suportes
      box(x, '#b98f62', 73, v < 0 ? -125 : 75, 150, 50);
      box(x, '#a67c55', 19, v < 0 ? -168 : 138, 40, 30);
      part(x, v < 0 ? '#f3dfab' : '#c99a6e', [[33, 180 * v], [236, 178 * v], [258, 122 * v], [60, 122 * v]]);
    }
    part(x, '#a67c55', [[474, -60], [870, -60], [870, 60], [474, 60]]); // vão entre os trilhos da proa
    box(x, '#f3dfab', 474, -80, 445, 32); box(x, '#cda677', 474, 50, 445, 30); box(x, '#e4ca94', 474, -33, 380, 66); box(x, '#c99a6e', 854, -12, 34, 24);
    part(x, '#e4ca94', [[246, -112], [458, -112], [474, -80], [474, 80], [458, 112], [246, 112]]);
    box(x, '#f8e8ba', 246, -112, 212, 34); box(x, '#cda677', 246, 66, 212, 46); box(x, '#f8e8ba', 330, -14, 130, 26);
    box(x, '#dcc08a', 0, -78, 240, 156); box(x, '#f3dfab', 0, -78, 240, 30); box(x, '#c99a6e', 0, 48, 240, 30); box(x, '#eed7a0', 60, -22, 180, 44);
    const c = document.createElement('canvas'); c.width = w + m * 2; c.height = a.height + m * 2;
    const y = c.getContext('2d'); y.shadowColor = '#000'; y.shadowBlur = m; y.drawImage(a, m, m); y.drawImage(a, m, m); // contorno escuro para destacar do mapa
    return { cv: c, px: w, w: c.width / w, h: c.height / w };
  }));
}
// Sorteia lugares (em comprimentos de navio) sem cobrir o planeta, os selos, o nome nem outro navio.
function jumpSpots(n) {
  const out = [];
  for (let tries = 0; out.length < n && tries < 3000; tries++) {
    const x = Math.random() * 5 - 2.5, y = Math.random() * 2.9 - 2.1;
    if ((Math.abs(x) < 0.95 && y > -1) || (Math.abs(x) < 1.75 && y > -0.6)) continue;
    if (out.some((o) => Math.abs(o.x - x) < 1.02 && Math.abs(o.y - y) < 0.42)) continue;
    out.push({ x, y, s: 0.85 + Math.random() * 0.3, a: -0.23 + (Math.random() - 0.5) * 0.24, t: out.length ? Math.random() : 0, q: Math.random() });
  }
  return out;
}
// Compara dois momentos e inicia o salto dos planetas que receberam uma fatia grande dos Helldivers.
function detectJumps(before, after) {
  const now = performance.now();
  const total = (m) => { let s = 0; for (const p of m.values()) s += p.players; return s || 1; };
  const A = total(before), B = total(after), was = (i) => before.get(i)?.players || 0;
  // Reprodução rápida passa por vários saltos por segundo: só os maiores aparecem
  const share = HIST.on && HIST.speed >= 86400 ? 0.2 : 0.05;
  const up = [...after.values()].map((p) => ({ p, gain: p.players - was(p.i) }))
    .filter(({ p, gain }) => p.i !== 0 && gain >= 2500 && gain >= was(p.i) * 0.5 && p.players / B - was(p.i) / A >= share).sort((a, b) => b.gain - a.gain);
  if (!up.length) return false;
  const free = now - JUMP.last >= JT.every;
  let started = false;
  for (const { p, gain } of up) {
    const same = JUMP.list.find((g) => g.to === p.i && now < g.end);
    if (same) { same.end = Math.max(same.end, Math.min(now + same.hold, same.t0 + 9000)); started = true; continue; }
    if (!free || JUMP.list.filter((g) => !g.fica).length >= JT.max) continue;
    const hold = !HIST.on || HIST.speed < 86400 ? 4000 : HIST.speed === 86400 ? 2500 : 1500;
    const ships = jumpSpots(vert() ? 4 : JT.n);
    JUMP.list.push({ to: p.i, ships, t0: now, hold, end: now + JT.spread + hold, fica: vert(), dono: p.owner, escala: vert() ? 0.65 : 1 });
    somChegada(ships, JT.spread);
    JUMP.last = now; started = true;
    const txt = `+${fmt.format(gain)} Helldivers para ${p.name.toUpperCase()}`;
    if (HIST.on) histFeed([{ icon: 'rocket', f: 1, text: 'Salto em massa: ' + txt }]);
    else toast('Salto em massa', txt, p.i, FACTIONS[1].color, 1);
  }
  return started;
}
// Ao vivo os jogadores chegam aos poucos: compara com a situação de até 10 minutos atrás.
function liveJumps(planets) {
  JUMP.snap = JUMP.snap.filter((s) => S.fetchedAt - s.at < 600e3);
  if (JUMP.snap.length && detectJumps(JUMP.snap[0].planets, planets)) JUMP.snap = [];
  JUMP.snap.push({ at: S.fetchedAt, planets });
}
// Ao vivo, os três planetas com mais Helldivers ficam com Super Destroyers em cima. Sem som, para não estourar ao abrir.
function frotasFixas() {
  if (HIST.on) { JUMP.fixos = []; return; }
  const t = performance.now(), top = [...S.planets.values()].filter((p) => p.i !== 0 && p.players > 0).sort((a, b) => b.players - a.players).slice(0, 3).map((p) => p.i);
  for (const g of JUMP.fixos) if (!top.includes(g.to)) g.end = Math.min(g.end, t);
  for (const i of top) if (!JUMP.fixos.some((g) => g.to === i && g.end === Infinity)) JUMP.fixos.push({ to: i, ships: jumpSpots(4), t0: t, spread: 800, end: Infinity, left: true, escala: 0.65 });
}
setInterval(frotasFixas, 1000);
const jumpShow = (g, t) => Math.max(0, Math.min(1, (t - g.t0) / 300, (g.end + JT.leave + JT.warp - t) / 300));
function drawJumps(t, pr) {
  // no vídeo a frota chega uma vez e só vai embora quando o planeta é libertado ou cai
  for (const g of JUMP.list) if (g.fica) {
    const p = S.planets.get(g.to);
    if (vert() && p?.campaign && p.owner === g.dono) g.end = Infinity;
    else { g.fica = false; g.end = Math.min(g.end, t); }
  }
  const vivo = (g) => t < g.end + JT.leave + JT.warp;
  JUMP.list = JUMP.list.filter(vivo); JUMP.fixos = JUMP.fixos.filter(vivo); JUMP.movs = JUMP.movs.filter(vivo);
  // um salto de verdade no planeta toma o lugar da frota fixa, e Helldivers arrastados dali levam a frota junto
  const fixos = JUMP.fixos.filter((g) => !JUMP.list.some((v) => v.to === g.to) && !(vert() && ROT.movs.some((m) => m.origem === g.to && m.k === 'Helldiver')));
  if (!JUMP.list.length && !fixos.length && !JUMP.movs.length) return;
  const L = Math.max(30, Math.min(64, pr * 3.2)) * encolhe(), ships = jumpShips();
  const im = ships.findLast((v) => v.px >= L * 1.15 * DPR) || ships[0];
  for (const g of [...fixos, ...JUMP.list, ...JUMP.movs]) {
    const p = g.at ? { x: g.at[0], y: g.at[1] } : S.planets.get(g.to); if (!p) continue;
    if (t >= g.end && !g.left) { g.left = true; jumpSound(g.ships.map((v, k) => [v.q * JT.leave / 1000, jumpFar(k)]), true); }
    const [px, py] = toScreen(p.x, p.y);
    ctx.imageSmoothingQuality = 'high';
    for (const v of g.ships) {
      // w vai de 1 (em warp) a 0 (parado); chega por trás e sai para a frente
      const i = (t - g.t0 - v.t * (g.spread ?? JT.spread)) / JT.warp, o = (t - g.end - v.q * JT.leave) / JT.warp;
      if (i <= 0 || o >= 1) continue;
      const w = i < 1 ? (1 - i) ** 3 : o > 0 ? o ** 3 : 0, way = i < 1 ? -1 : 1, size = L * v.s * (g.escala ?? 1);
      ctx.save(); ctx.translate(px + v.x * L, py + v.y * L + (reduce ? 0 : Math.sin(t / 900 + v.q * 6) * 0.8)); ctx.rotate(v.a);
      ctx.globalAlpha = 1 - w;
      const ww = size * im.w * (reduce ? 1 : 1 + w * 4), hh = size * im.h * (reduce ? 1 : 1 - w * 0.6);
      ctx.drawImage(im.cv, (reduce ? 0 : way * w * size * 3.5) - ww / 2, -hh / 2, ww, hh);
      ctx.restore();
    }
  }
}

requestAnimationFrame(draw);

/* Interação: arrastar, zoom, hover, clique */
let drag = null;
function planetaEm(sx, sy, raio = 18) {
  let melhor = null, menor = raio;
  for (const p of S.planets.values()) { const [x, y] = toScreen(p.x, p.y), d = Math.hypot(sx - x, sy - y); if (d < menor) { menor = d; melhor = p; } }
  return melhor;
}
cv.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, vx: view.tx, vy: view.ty, moved: false }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => {
  const r = cv.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top;
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) { drag.moved = true; cv.classList.add('drag'); }
    const s = baseScale() * view.z;
    view.tx = view.x = drag.vx - dx / s; view.ty = view.y = drag.vy + dy / s;
    $('tip').hidden = true; return;
  }
  const p = planetaEm(sx, sy); S.hover = p ? p.i : null;
  const tip = $('tip');
  if (!p) { tip.hidden = true; return; }
  const ctl = faction(p.owner);
  tip.innerHTML = `<b>${esc(p.name)}</b><span>${esc(p.meta?.[1] ? 'Setor ' + p.meta[1] : '')}</span><br>
    ${ic('flag')}
    Controle: <span style="color:${ctl.color}">${fic(p.owner)}${esc(ctl.name)}</span><br>
    ${p.lib != null ? `${p.kind === 'defesa' ? 'Defesa' : 'Libertação'}: <b style="display:inline;color:${faction(p.enemy).color}">${pct(p.lib)}</b><br>` : ''}
    ${ic('helmet')}Helldivers: ${fmt.format(p.players)}${alliesOf(p).map((a) => `<br><span style="color:${a.color}">${esc(a.name)}</span>${a === DSS ? dssActions().filter((v) => v.on).map((v) => `<br><span style="color:${v.color}">${esc(v.name)}: ${esc(v.text.toLowerCase())}</span>`).join('') : ''}`).join('')}${p.gloom ? `<br><span style="color:#d6a531">${GLOOM_NAME[p.gloom]}</span>` : ''}${p.void ? '<br><span style="color:#b07dff">Envolvido pelo Void</span>' : ''}${p.gate ? '<br><span style="color:#b07dff">Portal para o Void</span>' : ''}${p.exo ? `<br><span style="color:#7cc8ff">Exotempestade classe ${p.exo}</span>` : ''}${p.subs.length ? `<br>${sic(p.subs[0])}<span style="color:${FACTIONS[p.subs[0].f].color}">${p.subs.map((sf) => esc(sf.name)).join(', ')}</span>` : ''}`;
  tip.hidden = false;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  tip.style.left = Math.min(sx + 16, W - tw - 8) + 'px'; tip.style.top = Math.min(sy + 16, H - th - 8) + 'px';
});
cv.addEventListener('pointerup', (e) => {
  cv.classList.remove('drag');
  if (drag && !drag.moved) {
    const r = cv.getBoundingClientRect(); const p = planetaEm(e.clientX - r.left, e.clientY - r.top);
    if (p) { toca('clique'); focusPlanet(p.i); } else { S.selected = null; $('detail').hidden = true; renderFronts(); }
  }
  drag = null;
});
// Alvos: botão direito marca ou desmarca um planeta com o círculo amarelo; X apaga todos.
const MARKS = new Map(); // planeta -> quando foi marcado
cv.addEventListener('contextmenu', (e) => {
  e.preventDefault(); drag = null;
  const r = cv.getBoundingClientRect(); const p = planetaEm(e.clientX - r.left, e.clientY - r.top);
  if (p && !MARKS.delete(p.i)) MARKS.set(p.i, performance.now());
});
function drawMarks(t, pr) {
  for (const [i, t0] of MARKS) {
    const p = S.planets.get(i); if (!p) continue;
    const [x, y] = toScreen(p.x, p.y);
    const k = reduce ? 1 : Math.min(1, Math.max(0, (t - t0) / 350));
    const r = Math.max(14 * encolhe(), pr * 2.1) * (1 + (1 - k) ** 2 * 1.6) * (reduce ? 1 : 1 + Math.sin(t / 260) * 0.04); // entra fechando
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.stroke();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffe900'; ctx.stroke();
  }
}
cv.addEventListener('pointerleave', () => { S.hover = null; $('tip').hidden = true; });
let ultimaRoda = 0;
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  const r = cv.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top;
  const [wx, wy] = toWorld(sx, sy);
  const nz = Math.min(14, Math.max(0.7, view.tz * Math.exp(-e.deltaY * 0.0015)));
  // mantém o ponto sob o cursor parado
  const s = baseScale() * nz;
  if (performance.now() - ultimaRoda > 400) toca(e.deltaY < 0 ? 'zoom-in' : 'zoom-out'); // um som por giro, não por clique da roda
  ultimaRoda = performance.now();
  view.tz = view.z = nz; view.tx = view.x = wx - (sx - CXf()) / s; view.ty = view.y = wy + (sy - CY()) / s;
}, { passive: false });
cv.addEventListener('dblclick', () => { somZoom(view.tz, 1); view.tx = 0; view.ty = 0; view.tz = 1; });
$('zoomIn').onclick = () => { toca('zoom-in'); view.tz = Math.min(14, view.tz * 1.5); };
$('zoomOut').onclick = () => { toca('zoom-out'); view.tz = Math.max(0.7, view.tz / 1.5); };
$('zoomReset').onclick = () => { somZoom(view.tz, 1); view.tx = 0; view.ty = 0; view.tz = 1; };
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape') { S.selected = null; $('detail').hidden = true; renderFronts(); }
  if (e.key === '+' || e.key === '=') $('zoomIn').click();
  if (e.key === '-') $('zoomOut').click();
});

/* Relógios (contagens regressivas) a cada segundo */
setInterval(() => {
  if (S.assign[0]) {
    const left = (S.assign[0].expiresIn || 0) - (Date.now() - S.assignAt) / 1000;
    $('moTimer').textContent = left > 0 ? dur(left).toUpperCase() : 'ENCERRADA';
  }
}, 1000);

/* O painel do planeta ocupa o lugar da Ordem Principal enquanto estiver aberto. */
const detailWatch = new MutationObserver(() => { $('moCard').hidden = !$('detail').hidden || !S.assign[0]; });
detailWatch.observe($('detail'), { attributes: true, attributeFilter: ['hidden'] });

/* ================= Gavetas ================= */
function openDrawer(tab) {
  const d = $('drawer');
  const same = !d.hidden && d.dataset.tab === tab;
  d.hidden = same; d.dataset.tab = tab;
  for (const sec of d.querySelectorAll('section')) sec.hidden = sec.dataset.tab !== tab;
  for (const b of document.querySelectorAll('[data-open]')) b.setAttribute('aria-pressed', !same && b.dataset.open === tab);
  if (!same && tab === 'estatisticas') requestAnimationFrame(drawChart);
}
for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => openDrawer(b.dataset.open));
$('closeDrawer').addEventListener('click', () => { $('drawer').hidden = true; for (const b of document.querySelectorAll('[data-open]')) b.setAttribute('aria-pressed', false); });
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = { f: 'frentes', d: 'despachos', e: 'estatisticas' }[e.key.toLowerCase()];
  if (k) openDrawer(k);
  if (e.key === 'Escape') $('closeDrawer').click();
});

/* ================= Memória da guerra: resumo da ausência, ficha do planeta e Ordens Principais ================= */
let histPedido = null, histFalha = 0;
function carregaHist() {
  if (HIST.data) return Promise.resolve(HIST.data);
  return histPedido ||= get('hist/all').then((d) => (HIST.data = d)).finally(() => { histPedido = null; });
}
const BATALHA = { 'planet won': 'Libertado', 'defense won': 'Defendido', 'invasion won': 'Defendido', 'defense lost': 'Perdido', 'invasion lost': 'Perdido', 'planet flip': 'Perdido' };
const donoDe = (t) => (t >> 4) & 7;
// Batalhas encerradas, da mais antiga para a mais nova: [{ i, t, r, f }], f é o inimigo. O arquivo da comunidade atrasa
// até um dia; daí em diante vale o que mudou entre as amostras do gravador, terminando na situação ao vivo.
function batalhas(D) {
  if (D.batalhas) return D.batalhas;
  const out = [], inimigo = {}, vistas = new Set();
  const poe = (i, t, r, f) => { const k = `${i}|${t}|${r}`; if (!vistas.has(k)) { vistas.add(k); out.push({ i, t, r, f }); } };
  for (const [, t, , log] of D.events) for (const [tipo, f, pl] of log) for (const i of pl) {
    if (f > 1) inimigo[i] = f;
    if (BATALHA[tipo]) poe(i, t, tipo === 'planet flip' && f === 1 ? 'Libertado' : BATALHA[tipo], inimigo[i] || 0); // a vitória vem sem facção: vale a última que atacou ou dominava
  }
  const dono = new Map(); let defesas = new Map();
  // só compara leitura com leitura: o arquivo da comunidade erra o dono de alguns planetas e a emenda viraria batalha falsa
  const amostras = (D.rec || []).map((r) => ({ t: r.t, s: amostraStatus(r.s) }));
  if (S.status && !S.firstLoad) amostras.push({ t: Math.floor(S.fetchedAt / 1000), s: S.status });
  D.trocas = [];
  for (const { t, s } of amostras) {
    const agora = new Map((s.planetEvents || []).map((e) => [e.planetIndex, e.race]));
    for (const { index: i, owner } of s.planetStatus) {
      const antes = dono.get(i);
      if (antes && antes !== owner) { D.trocas.push([i, t, owner]); poe(i, t, owner === 1 ? 'Libertado' : 'Perdido', owner === 1 ? antes : owner); }
      else if (owner === 1 && defesas.has(i) && !agora.has(i)) poe(i, t, 'Defendido', defesas.get(i));
      dono.set(i, owner);
    }
    defesas = agora;
  }
  return (D.batalhas = out);
}
// Ordens encerradas, da mais nova para a mais antiga. As que o arquivo nunca encerrou ficam de fora.
function ordensFim(D) {
  if (D.ordensFim) return D.ordensFim;
  const m = new Map();
  for (const [, t, , log] of D.events) for (const [tipo, , , txt] of log) {
    const v = /^Major Order (Start|Won|Lost)$/.test(tipo) && txt.match(/([A-Z]\d+-\d+-\d+)\s+(.*?)\s*is (?:issued|won|failed)[\s|]*(?:Objective:)?\s*(.*)$/);
    if (!v) continue;
    const o = m.get(v[1]) || { ini: t }; m.set(v[1], o);
    o.nome = v[2]; o.obj = v[3] === 'None' ? '' : v[3];
    if (tipo !== 'Major Order Start') { o.fim = t; o.ok = tipo === 'Major Order Won'; }
  }
  return (D.ordensFim = [...m.values()].filter((o) => o.fim).sort((a, b) => b.fim - a.fim));
}
const diaFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
const dia = (t) => diaFmt.format(new Date(t * 1000));
const resultado = (txt, bom) => `<span class="res ${bom ? 'up' : 'down'}">${txt}</span>`;
const iconeDe = (f) => (f > 1 ? fic(f) : ic('planet'));

/* Ficha no fim do painel do planeta */
function fichaHtml(i) {
  const titulo = `<div class="dsec">${ic('history')}Histórico do planeta</div>`, D = HIST.data;
  if (!D) {
    if (!histPedido && Date.now() - histFalha > 60e3) carregaHist().then(renderDetail, () => { histFalha = Date.now(); renderDetail(); });
    return `${titulo}<p class="muted">${histPedido ? 'Carregando…' : 'Histórico indisponível agora.'}</p>`;
  }
  const fichas = (D.fichas ||= new Map());
  if (fichas.has(i)) return fichas.get(i);
  const minhas = batalhas(D).filter((b) => b.i === i), donos = [], agora = Date.now() / 1000;
  let pico = 0, quando = 0;
  const passa = (t, dono) => { if (donos[donos.length - 1]?.[1] !== dono) donos.push([t, dono]); };
  for (const e of D.planets[i] || []) {
    if (e.t) passa(D.ts[e.e], donoDe(e.t));
    if (e.p > pico) { pico = e.p; quando = D.ts[e.e]; }
  }
  const lido = D.rec?.[0]?.s.planetStatus.find((p) => p[0] === i); if (lido) passa(D.rec[0].t, lido[1]);
  for (const [k, t, dono] of D.trocas) if (k === i) passa(t, dono);
  for (const r of D.rec || []) for (const p of r.s.planetStatus) if (p[0] === i && p[3] > pico) { pico = p[3]; quando = r.t; }
  let html = `${titulo}<p class="muted">Sem registros deste planeta.</p>`;
  if (donos.length) {
    const ini = donos[0][0], partes = donos.map(([t, dono], k) => [((donos[k + 1]?.[0] ?? agora) - t) / (agora - ini), dono]);
    const nosso = partes.reduce((a, [v, dono]) => a + (dono === 1 ? v : 0), 0), quantas = (r) => minhas.filter((b) => b.r === r).length;
    html = `${titulo}
      <div class="placar"><div><b>${quantas('Libertado')}</b>vezes libertado</div><div><b>${quantas('Defendido')}</b>vezes defendido</div><div><b>${quantas('Perdido')}</b>vezes perdido</div></div>
      <div class="muted">Quem controlou o planeta desde ${dia(ini)}</div>
      <div class="donos" role="img" aria-label="${pct(nosso, 0)} do tempo com a Superterra">${partes.map(([v, dono]) => `<i style="width:${v * 100}%;background:${faction(dono).color}"></i>`).join('')}</div>
      <div class="muted">${pct(nosso, 0)} do tempo com a Superterra</div>
      ${pico ? `<dl class="dgrid"><div><dt>${ic('helmet')}Maior presença registrada</dt><dd>${fmt.format(pico)} Helldivers</dd></div><div><dt>${ic('clock')}Quando</dt><dd>${dia(quando)}</dd></div></dl>` : ''}
      ${minhas.length ? `<div class="dsec">${ic('attack')}Últimas batalhas</div><ul class="linhas">${minhas.slice(-5).reverse().map((b) => `<li>${iconeDe(b.f)}<b>${b.f > 1 ? faction(b.f).name : 'Batalha'}</b>${resultado(b.r, b.r !== 'Perdido')}<small>${dia(b.t)}</small></li>`).join('')}</ul>` : ''}`;
  }
  fichas.set(i, html);
  return html;
}

/* Arquivo de Ordens Principais */
let ordemFiltro = 'todas';
async function abreOrdens() {
  openDrawer('ordens');
  if (!HIST.data) $('ordens').innerHTML = '<li class="muted">Carregando…</li>';
  try { await carregaHist(); } catch { $('ordens').innerHTML = '<li class="muted">Histórico indisponível agora.</li>'; return; }
  renderOrdens();
}
function renderOrdens() {
  const todas = ordensFim(HIST.data), ok = todas.filter((o) => o.ok).length;
  $('ordensTotal').textContent = `(${todas.length})`;
  $('ordensPlacar').innerHTML = todas.length ? `<div><b class="up">${ok}</b>cumpridas</div><div><b class="down">${todas.length - ok}</b>fracassadas</div><div><b>${pct(ok / todas.length, 0)}</b>de sucesso</div>` : '';
  for (const b of $('ordensFiltro').children) b.setAttribute('aria-selected', b.dataset.v === ordemFiltro);
  $('ordens').innerHTML = todas.filter((o) => ordemFiltro === 'todas' || o.ok === (ordemFiltro === 'ok')).map((o) => `<li data-t="${o.ini}" tabindex="0" title="Ver o mapa desta data">${ic(o.ok ? 'medal' : 'warn')}<b>${esc(o.nome)}</b>${resultado(o.ok ? 'Cumprida' : 'Fracassou', o.ok)}<small>${dia(o.ini)} a ${dia(o.fim)}${o.obj ? ' · ' + esc(o.obj) : ''}</small></li>`).join('') || '<li class="muted">Nenhuma ordem.</li>';
}
$('verOrdens').addEventListener('click', abreOrdens);
$('ordensFiltro').addEventListener('click', (e) => { if (e.target.dataset.v && HIST.data) { ordemFiltro = e.target.dataset.v; renderOrdens(); } });
function linhaClicada(e) {
  const li = e.target.closest('.linhas li'); if (!li) return;
  if (li.dataset.i) focusPlanet(+li.dataset.i);
  if (li.dataset.t) { HIST.t = +li.dataset.t; if (HIST.on) { setPlay(false); histSeek(HIST.t, true); } else histOpen(); }
}
$('drawer').addEventListener('click', linhaClicada);
$('drawer').addEventListener('keydown', (e) => { if (e.key === 'Enter') linhaClicada(e); });

/* Enquanto esteve fora: abre sozinho depois de 6 horas ou mais sem ver o mapa, só se houver novidade */
const VISTO_KEY = 'hd-visto-v1', VISTO = loadJSON(VISTO_KEY, 0);
const marcaVisto = () => { if (!document.hidden) saveJSON(VISTO_KEY, Math.floor(Date.now() / 1000)); };
async function resumoDaAusencia() {
  const fora = Date.now() / 1000 - VISTO;
  if (VISTO && fora >= 6 * 3600) {
    try { resumo(await carregaHist(), fora); } catch (e) { console.error('resumo', e); return; } // sem marcar: tenta de novo na próxima abertura
  }
  marcaVisto(); setInterval(marcaVisto, 60e3);
}
function resumo(D, fora) {
  const mudou = new Map(); for (const b of batalhas(D)) if (b.t > VISTO) { mudou.delete(b.i); mudou.set(b.i, b); } // só o último resultado de cada planeta
  const ordens = ordensFim(D).filter((o) => o.fim > VISTO), novos = S.news.filter((n) => realFromWar(n.published) / 1000 > VISTO).length;
  if (!mudou.size && !ordens.length && !novos) return;
  if (HIST.on || !$('drawer').hidden || document.body.classList.contains('video')) return; // já está fazendo outra coisa
  const defesas = [...S.planets.values()].filter((p) => p.kind === 'defesa' && p.event).sort((a, b) => a.event.expireTime - b.event.expireTime).slice(0, 5);
  const dss = S.planets.get(S.status?.spaceStations?.[0]?.planetIndex), dias = Math.floor(fora / 86400), horas = Math.floor(fora / 3600);
  const parte = (icone, titulo, linhas) => (linhas.length ? `<h3 class="sh">${ic(icone)}${titulo}</h3><ul class="linhas">${linhas.join('')}</ul>` : '');
  const lista = [...mudou.values()].reverse();
  $('resumo').innerHTML = `<p>${dias ? `${dias} dia${dias > 1 ? 's' : ''}` : `${horas} horas`}, desde ${dateFmt.format(VISTO * 1000)}</p>
    ${parte('target', 'Ordem Principal', ordens.slice(0, 5).map((o) => `<li>${ic(o.ok ? 'medal' : 'warn')}<b>${esc(o.nome)}</b>${resultado(o.ok ? 'Cumprida' : 'Fracassou', o.ok)}</li>`))}
    ${parte('flag', 'O que mudou', [...lista.slice(0, 15).map((b) => `<li data-i="${b.i}" tabindex="0">${iconeDe(b.f)}<b>${esc(pname(b.i))}</b>${resultado(b.r, b.r !== 'Perdido')}<small>${b.f > 1 ? `contra ${faction(b.f).name} · ` : ''}${dateFmt.format(b.t * 1000)}</small></li>`), ...(lista.length > 15 ? [`<li class="muted">e mais ${lista.length - 15} planetas</li>`] : [])])}
    ${parte('shield', 'Precisam de defesa agora', defesas.map((p) => `<li data-i="${p.i}" tabindex="0">${fic(p.enemy)}<b>${esc(p.name)}</b><em>faltam ${dur(p.event.expireTime - warNow())}</em></li>`))}
    ${parte('radio', 'Também', [...(dss ? [`<li data-i="${dss.i}" tabindex="0">${ic('rocket')}<b>DSS em ${esc(dss.name)}</b></li>`] : []), ...(novos ? [`<li>${ic('news')}<b>${novos} ${novos > 1 ? 'despachos novos' : 'despacho novo'}</b></li>`] : [])])}`;
  openDrawer('resumo');
}

/* ================= Atualização do app ================= */
if (window.hd?.version) window.hd.version().then((v) => { $('ver').textContent = 'Versão ' + v; });
if (window.hd?.onUpdate) window.hd.onUpdate((u) => {
  const b = $('upd');
  if (u.state === 'baixando') { b.hidden = false; b.disabled = true; b.textContent = 'Baixando nova versão' + (u.percent != null ? ` (${u.percent}%)` : u.version ? ' ' + u.version : '') + '…'; }
  const k = $('chk');
  if (u.state === 'verificando') k.textContent = 'Verificando…';
  if (u.state === 'baixando') k.textContent = 'Baixando atualização' + (u.percent != null ? ` (${u.percent}%)` : '') + '…';
  if (u.state === 'pronta') k.textContent = 'Atualização pronta: clique no botão amarelo no topo';
  if (u.state === 'atual') k.textContent = 'Você está na versão mais nova';
  if (u.state === 'erro') { k.textContent = 'Não deu para verificar agora'; k.title = u.message || ''; $('ver').textContent = ($('ver').textContent.split(' · ')[0]) + (u.message ? ' · ' + u.message : ''); }
  if (u.state === 'atual' || u.state === 'erro') setTimeout(() => { k.textContent = 'Verificar atualizações'; }, 6000);
  if (u.state === 'pronta') { b.hidden = false; b.disabled = false; b.textContent = `Versão ${u.version} pronta · Reiniciar e atualizar`; toast('Atualização pronta', `A versão ${u.version} será instalada ao reiniciar.`, null, '#ffe200'); }
});
$('upd').addEventListener('click', () => window.hd?.installUpdate?.());
if (window.hd?.checkUpdate) { $('chk').hidden = false; $('chk').addEventListener('click', () => window.hd.checkUpdate()); }

/* ================= Início ================= */
async function start() {
  if (!window.hd && location.protocol === 'file:') {
    $('banner').innerHTML = 'Este arquivo não busca dados sozinho. Feche esta aba e dê dois cliques em <b>Abrir mapa.bat</b> na pasta do app (precisa do Node.js instalado).';
    $('banner').hidden = false; $('live').className = 'live err'; $('liveText').textContent = 'Sem sinal';
    return;
  }
  // Mostra o último retrato salvo enquanto busca dados novos.
  const snap = loadJSON(SNAP_KEY, null);
  if (snap?.status && snap?.info) {
    Object.assign(S, { warId: snap.warId, info: snap.info, status: snap.status, assign: snap.assign || [], news: snap.news || [], summary: snap.summary, fetchedAt: snap.at, lastOk: snap.at });
    S.assignAt = snap.assignAt || snap.at;
    build(null); renderNews(); renderStats();
    S.firstLoad = true;
  }
  setSubIcons(loadJSON(SUBICON_KEY, null));
  get('geo/subicons').then((m) => { if (m && Object.keys(m).length) { setSubIcons(m); saveJSON(SUBICON_KEY, m); rerenderIcons(); } }).catch(() => {});
  get('geo/sectors').then((g) => { if (g?.paths) { SEC.geo = g; SEC.key = null; saveJSON(GEO_KEY, g); } }).catch(() => {});
  try {
    await loadInfo();
    await loadAssign().catch(() => {});
    await loadStatus();
    await loadNews(false).catch(() => {}); // precisa do relógio da guerra, que vem na situação
    loadSummary().catch(() => {});
    loadStation().catch(() => {});
    resumoDaAusencia();
    setLive(true);
  } catch (e) {
    setLive(false, e.message);
    setTimeout(start, 15000);
    return;
  }
  every(loadStatus, POLL.status);
  every(loadAssign, POLL.assign);
  every(() => loadNews(), POLL.news);
  every(() => loadStation().catch(() => {}), POLL.assign); // sem as ações da DSS o mapa continua valendo
  every(loadSummary, POLL.summary);
  every(async () => { await loadInfo(); }, POLL.info);
}

/* ================= Histórico da guerra ================= */
const DAY1 = 1707382800; // 08/02/2024 09:00 (UTC), dia 1 da guerra
const SUB_EN = { 'THE JET BRIGADE': 1203, 'JET BRIGADE': 1203, 'THE INCINERATION CORPS': 1249, 'CYBORGS': 1361, 'BOTNET SQUADRON': 1436,
  'PREDATOR STRAIN': 1245, 'SPORE BURST STRAIN': 1386, 'RUPTURE STRAIN': 1310, 'CAUSTIC STRAIN': 1431, 'NOXIOUS STRAIN': 1433, 'HIVE LORDS': 1308, 'DRAGONROACHES': 1309,
  'MINDLESS MASSES': 1378, 'VOTE SNATCHERS': 1403, 'APPROPRIATORS': 1379, 'INVASION FLEET': 1414 };
// O jogo deixa o efeito no planeta depois que ele é libertado: a subfacção só vale se a facção dela está lá (dona ou atacando).
const presentes = (lista, dono, inimigo) => lista.filter((sf) => sf.f === dono || sf.f === inimigo);
const subFromName = (n) => SUBF[SUB_EN[String(n).toUpperCase().replace(/\s*\(ENEMIES\)\s*$/, '')]];
const histFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const histTime = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

function lowerIdx(arr, t) { let lo = 0, hi = arr.length - 1, ans = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] <= t) { ans = m; lo = m + 1; } else hi = m - 1; } return ans; }

// Estado de cada planeta é reconstruído aplicando as mudanças registradas até o evento "idx".
function histReset() {
  HIST.st = new Map(); HIST.ptr = new Map(); HIST.applied = -1;
  for (const i of Object.keys(HIST.data.planets)) { HIST.st.set(+i, { maxh: 0 }); HIST.ptr.set(+i, 0); }
}
function histApply(idx) {
  if (idx < HIST.applied) histReset();
  for (const [i, list] of Object.entries(HIST.data.planets)) {
    const st = HIST.st.get(+i); let k = HIST.ptr.get(+i);
    while (k < list.length && list[k].e <= idx) {
      const e = list[k++];
      for (const f in e) if (f !== 'e') st[f] = e[f];
      if (e.h != null && e.h > st.maxh) st.maxh = e.h;
    }
    HIST.ptr.set(+i, k);
  }
  HIST.applied = idx;
}
function histPlanets() {
  const maxOf = new Map((S.info?.planetInfos || []).map((p) => [p.index, p.maxHealth]));
  const sectorOf = new Map((S.info?.planetInfos || []).map((p) => [p.index, p.sector]));
  const planets = new Map(), adj = new Map(), attacks = [], dss = [];
  for (const [i, st] of HIST.st) {
    if (st.x === true || st.s === false || st.X == null || Math.hypot(st.X, st.Y) > 1.05) continue;
    const t = st.t || 16, owner = (t >> 4) & 7, att = (t >> 1) & 7, act = t & 1;
    const maxh = maxOf.get(i) || Math.max(1e6, st.maxh || 0);
    let kind = null, enemy = owner, lib = null, event = null, campaign = null;
    if (att) { kind = 'defesa'; enemy = att; event = { id: 'h' + i, race: att, expireTime: Infinity }; campaign = { id: 'h' + i }; }
    else if (act && owner !== 1) { kind = 'libertação'; campaign = { id: 'h' + i }; lib = st.h != null ? Math.max(0, Math.min(1, 1 - st.h / maxh)) : null; }
    const way = (HIST.data.links[String(st.l)] || []).filter((w) => w !== i);
    const subs = [...new Set((st.u || []).map(subFromName).filter(Boolean))];
    const un = (st.u || []).map((n) => String(n).toUpperCase());
    const p = { i, sector: sectorOf.get(i), x: st.X, y: st.Y, name: pname(i), meta: P[i] || null, owner, health: st.h ?? maxh, maxHealth: maxh,
      players: typeof st.p === 'number' ? st.p : 0, regen: 0, waypoints: way, campaign, event, kind, enemy, lib, regions: [], effects: 0, subs: presentes(subs, owner, enemy), flash: 0, rate: null,
      gloom: +st.g || 0, void: +st.o === 4 || un.includes('THE VOID') || un.includes('SIDEBOARD VOID'), gate: un.includes('VOID GATEWAY'), exo: +st.o > 0 && +st.o < 4 ? +st.o : 0, seaf: un.includes('HEAVY SEAF PRESENCE'), fratura: un.includes('FRACTURED PLANET'), buraco: i === 64 && un.includes('MERIDIAN BLACK HOLE') };
    planets.set(i, p);
    if (st.d === 'DSS Here') dss.push({ planetIndex: i });
  }
  for (const p of planets.values()) for (const w of p.waypoints) { (adj.get(p.i) || adj.set(p.i, new Set()).get(p.i)).add(w); (adj.get(w) || adj.set(w, new Set()).get(w)).add(p.i); }
  for (const p of planets.values()) if (p.event) for (const w of adj.get(p.i) || []) { const q = planets.get(w); if (q && q.owner === p.enemy) attacks.push({ source: w, target: p.i }); }
  HIST.status = { planetAttacks: attacks, spaceStations: dss.slice(0, 1) };
  return planets;
}

const EVT = {
  'planet won': (P_, F) => ['flag', 1, `${P_} libertado`],
  'defense won': (P_, F) => ['shield', 1, `${P_} defendido`],
  'defense lost': (P_, F) => ['warn', F, `${P_} caiu para os ${faction(F).name}`],
  'invasion won': (P_, F) => ['shield', 1, `Invasão repelida em ${P_}`],
  'invasion lost': (P_, F) => ['warn', F, `${P_} foi invadido pelos ${faction(F).name}`],
  'invasion start': (P_, F) => ['attack', F, `${faction(F).name} invadem ${P_}`],
  'planet flip': (P_, F) => ['warn', F, `${P_} passou para os ${faction(F).name}`],
  'campaign_start': (P_, F) => ['attack', 1, `Ofensiva começa em ${P_}`],
  'defense start': (P_, F) => ['shield', F, `${faction(F).name} atacam ${P_}`],
  'Major Order Start': (P_, F, txt) => ['target', 0, 'Nova Ordem Principal: ' + ((txt.split('|')[1] || '').replace(/is issued/i, '').replace(/^\s*[A-Z]\d+-\d+-\d+\s*/, '').trim() || '—')],
  'Major Order Won': () => ['medal', 0, 'Ordem Principal cumprida'],
  'Major Order Lost': () => ['warn', 0, 'Ordem Principal fracassou'],
  'dss_move': (P_) => ['rocket', 0, `DSS segue para ${P_}`],
  'void_added': (P_) => ['warn', 4, `O Void envolve ${P_}`],
  'void_removed': (P_) => ['planet', 0, `O Void deixa ${P_}`],
  'gloom_border': (P_) => ['warn', 2, `${P_} na borda do Gloom`],
  'light_gloom': (P_) => ['warn', 2, `Gloom leve chega a ${P_}`],
  'medium_gloom': (P_) => ['warn', 2, `Gloom cobre ${P_}`],
  'heavy_gloom': (P_) => ['warn', 2, `Gloom denso em ${P_}`],
  'exo_added': (P_) => ['ion', 4, `Exotempestade sobre ${P_}`],
  'no_gloom': (P_) => ['planet', 0, `O Gloom deixa ${P_}`],
  'full_occ': (P_, F, txt) => ['sector', F, `Setor ${(txt.match(/([^\s↳][^]*?) sector/) || [])[1] || ''} todo sob ${F === 1 ? 'a Superterra' : 'os ' + faction(F).name}`],
};
function histCaption(l) {
  const [type, F, pl, txt] = l; const fn = EVT[type]; if (!fn) return null;
  const P_ = pl.map((i) => pname(i)).join(' e ');
  const [icon, f, text] = fn(P_, F, txt || '');
  return { icon, f, text };
}
function histFeed(list, reset) {
  const box = $('histFeed');
  if (reset) { box.innerHTML = ''; vCap(); }
  if (list.length) { const c = list[list.length - 1]; vCap(c.text, '', c.f ? faction(c.f).color : ''); }
  for (const c of list) {
    const el = document.createElement('div');
    el.className = 'hev';
    const col = c.f ? faction(c.f).color : 'var(--acc)';
    el.style.borderLeftColor = col;
    el.innerHTML = `${c.f > 1 ? fic(c.f) : ic(c.icon)}<span>${esc(c.text)}</span>`;
    box.prepend(el);
    setTimeout(() => el.classList.add('old'), 5000);
  }
  while (box.children.length > 6) box.lastChild.remove();
}
// Ordens do arquivo da comunidade: [{ id, nome, de, ate }]. Ele esquece de retirar algumas (três ficaram meses na lista);
// nenhuma das outras passou de 15 dias, então esse é o limite.
function ordensHist(eventos) {
  const todas = [], abertas = new Map();
  for (const [, t, mo, log] of eventos) {
    if (mo) {
      const lista = new Map([...mo.matchAll(/([A-Z]\d+-\d+-\d+) ([^,]+)/g)].map((m) => [m[1], m[2].trim().replace(/^MAJOR ORDER\s*-\s*/i, '')]));
      for (const [id, o] of abertas) if (!lista.has(id)) { o.ate = Math.min(o.ate, t); abertas.delete(id); }
      for (const [id, nome] of lista) if (!abertas.has(id)) { const o = { id, nome, de: t, ate: t + 15 * 86400 }; abertas.set(id, o); todas.push(o); }
    }
    // quando a última ordem acaba a lista vem vazia e não é registrada: vale o aviso de fim
    for (const [tipo, , , txt] of log) if (tipo === 'Major Order Won' || tipo === 'Major Order Lost') { const o = abertas.get((txt.match(/[A-Z]\d+-\d+-\d+/) || [])[0]); if (o) o.ate = Math.min(o.ate, t); }
  }
  return todas.reverse(); // a mais nova primeiro
}

// a amostra guarda cada planeta como lista [índice, dono, vida, helldivers, regeneração]; a posição vem do WarInfo
const amostraStatus = (s) => ({ ...s, planetStatus: s.planetStatus.map(([index, owner, health, players, regenPerSecond]) => ({ index, owner, health, players, regenPerSecond })) });
let histUiAt = 0;
function histSeek(t, jumped) {
  const D = HIST.data; if (!D) return;
  const last = D.ts[D.ts.length - 1];
  HIST.t = Math.max(D.ts[0], Math.min(Math.max(last, Date.now() / 1000), t));
  // o arquivo da comunidade atrasa dias: depois do último registro, "hoje" é o mapa ao vivo (idx além do fim)
  const hoje = S.live && HIST.t > last && new Date(HIST.t * 1000).toDateString() === new Date().toDateString();
  const idx = hoje ? D.ts.length : lowerIdx(D.ts, HIST.t);
  if (idx !== HIST.idx) {
    const from = HIST.idx;
    histApply(idx);
    // legendas dos acontecimentos
    const caps = [];
    const lo = jumped || from < 0 || idx < from ? idx - 1 : from;
    for (const ev of D.events) if (ev[0] > lo && ev[0] <= idx) for (const l of ev[3]) { const c = histCaption(l); if (c) caps.push(c); }
    histFeed(caps.slice(-6), jumped || idx < from);
    HIST.idx = idx;
    const before = S.planets;
    const r = !hoje && idx >= D.nC ? D.rec[idx - D.nC] : null; // amostra do gravador
    if (r) { HIST.status = amostraStatus(r.s); S.planets = build(null, HIST.status, S.info, true); }
    else if (hoje) { HIST.status = null; S.planets = S.live; } // ataques e DSS também vêm do ao vivo
    else S.planets = histPlanets();
    if (jumped || idx < from) { JUMP.list = []; PFX.length = 0; }
    else {
      detectJumps(before, S.planets);
      if (from >= D.nC) for (const [i, p] of S.planets) { // o gravador não tem legendas: quem mudou de dono entre duas amostras
        const o = before.get(i); if (!o || o.owner === p.owner) continue;
        planetFx(i, p.owner === 1 ? 'won' : 'lost', p.owner === 1 ? o.owner : p.owner);
        histFeed([{ icon: p.owner === 1 ? 'flag' : 'warn', f: p.owner, text: p.owner === 1 ? `${p.name} libertado` : `${p.name} caiu para os ${faction(p.owner).name}` }]);
      }
      for (const ev of D.events) if (ev[0] > from && ev[0] <= idx) for (const [type, F, pl] of ev[3]) if (PFX_OF[type]) for (const i of pl) planetFx(i, PFX_OF[type], F || before.get(i)?.enemy);
    }
    S.fronts = [...S.planets.values()].filter((p) => p.campaign);
    S.moPlanets = new Set();
    SEC.key = null; buildSectors(); sectorStates();
    HIST.dirty = true;
  }
  // Ordem Principal vigente
  const day = Math.floor((HIST.t - DAY1) / 86400) + 1;
  const d = new Date(HIST.t * 1000);
  $('hsDay').textContent = 'DIA ' + day;
  $('hsDate').textContent = histFmt.format(d).replace(/ de /g, ' ').replace('.', '').toUpperCase() + ' · ' + histTime.format(d);
  // depois do arquivo da comunidade, a ordem vem do mapa ao vivo (hoje) ou da amostra, nunca da última que o arquivo guardou
  const ordens = hoje ? S.assign : idx >= D.nC ? D.rec[idx - D.nC]?.o : null;
  const mt = ordens ? ordens.map((x) => x.setting?.overrideTitle).filter(Boolean) : [...new Set((HIST.ordens ||= ordensHist(D.events)).filter((o) => o.de <= HIST.t && HIST.t < o.ate).map((o) => o.nome))];
  $('hsMo').innerHTML = mt.length ? ic('target') + `<span>${esc(mt.slice(0, 2).join(' · '))}${mt.length > 2 ? ` +${mt.length - 2}` : ''}</span>` : '';
  $('hRange').value = HIST.t;
  if (HIST.dirty && (performance.now() - histUiAt > 300 || !HIST.playing)) {
    histUiAt = performance.now(); HIST.dirty = false;
    renderHeader(); renderFronts();
    if (S.selected != null) renderDetail();
  }
}

async function histOpen() {
  if (HIST.on) return;
  HIST.on = true; document.body.classList.add('hist');
  $('histBar').hidden = false; $('histStamp').hidden = false; $('histFeed').hidden = false;
  $('liveText').textContent = 'Histórico'; $('live').className = 'live hist';
  if (!HIST.data) {
    $('hsDay').textContent = 'CARREGANDO HISTÓRICO…'; $('hsDate').textContent = 'Baixando cerca de 7 MB na primeira vez'; $('hsMo').textContent = '';
    try { await carregaHist(); }
    catch (e) { $('hsDay').textContent = 'HISTÓRICO INDISPONÍVEL'; $('hsDate').textContent = e.message; return; }
    if (!HIST.on) return;
  }
  const D = HIST.data; $('hRange').min = D.ts[0]; $('hRange').max = Math.max(D.ts[D.ts.length - 1], Date.now() / 1000); $('hRange').step = 60;
  $('hSrc').textContent = 'Arquivo até ' + histFmt.format(new Date(D.ts[D.ts.length - 1] * 1000));
  histReset(); HIST.idx = -1;
  histSeek(HIST.t || HIST.data.ts[HIST.data.ts.length - 1] - 30 * 86400, true);
}
function histClose() {
  if (!HIST.on) return;
  HIST.on = false; HIST.playing = false; JUMP.list = []; PFX.length = 0; document.body.classList.remove('hist');
  $('histBar').hidden = true; $('histStamp').hidden = true; $('histFeed').hidden = true;
  setPlay(false); setLive(true);
  if (S.status && S.info) build(S.status);
  renderMO();
}
function setPlay(on) { HIST.playing = on; $('hPlay').innerHTML = ic(on ? 'pause' : 'play'); $('hPlay').title = on ? 'Pausar (espaço)' : 'Reproduzir (espaço)'; }
let histLast = 0;
function histLoop(now) {
  if (HIST.on && HIST.playing && HIST.data) {
    const dt = Math.min(0.1, (now - histLast) / 1000);
    const end = Math.max(HIST.data.ts[HIST.data.ts.length - 1], Date.now() / 1000);
    histSeek(HIST.t + HIST.speed * dt);
    if (HIST.t >= end) setPlay(false);
  }
  histLast = now;
  requestAnimationFrame(histLoop);
}
requestAnimationFrame(histLoop);

$('hPlay').addEventListener('click', () => { if (HIST.data) { if (!HIST.playing && HIST.t >= +$('hRange').max - 60) histSeek(+$('hRange').min, true); setPlay(!HIST.playing); } });
// as setas andam o tempo escolhido na caixa de velocidade (1 hora, 6 horas, 1 dia...)
const passoTexto = () => [...$('hSpeed').options].find((o) => +o.value === HIST.speed)?.text.replace('/s', '') || '1 dia';
function passoTitulos() {
  const t = passoTexto();
  $('hBack').title = `Voltar ${t} (←)`; $('hFwd').title = `Avançar ${t} (→)`;
  for (const [a, s] of [['menos', 'Voltar'], ['mais', 'Avançar']]) { const b = document.querySelector(`[data-acao=${a}]`); if (b) b.title = `${s} ${t}`; }
}
$('hBack').addEventListener('click', () => histSeek(HIST.t - HIST.speed, true));
$('hFwd').addEventListener('click', () => histSeek(HIST.t + HIST.speed, true));
$('hSpeed').addEventListener('change', () => { HIST.speed = +$('hSpeed').value; passoTitulos(); });
passoTitulos();
$('hRange').addEventListener('input', () => histSeek(+$('hRange').value, true));
$('hDate').addEventListener('change', () => { const v = $('hDate').value; if (v) histSeek(Date.parse(v + 'T12:00:00Z') / 1000, true); $('hDate').blur(); });
$('hRange').addEventListener('change', () => $('hRange').blur());
$('hSpeed').addEventListener('change', () => $('hSpeed').blur());
$('hExit').addEventListener('click', histClose);
$('histOpen').addEventListener('click', () => (HIST.on ? histClose() : histOpen()));
$('hVideo').addEventListener('click', () => toggleVideo());
$('hVert').addEventListener('click', () => toggleVideo(true, true));
/* Cabeçalho e legenda do vídeo em pé */
function vCap(title = '', body = '', color = '') {
  $('vTitle').textContent = title; $('vSub').textContent = body;
  $('vFoot').style.setProperty('--cor', color || 'var(--acc)');
  $('vFoot').classList.toggle('empty', !title);
}
function paintVert() {
  if (!vert()) return;
  const t = HIST.on && HIST.t ? HIST.t : Date.now() / 1000;
  $('vDay').textContent = 'DIA ' + (Math.floor((t - DAY1) / 86400) + 1);
  $('vDate').textContent = histFmt.format(new Date(t * 1000)).replace(/ de /g, ' ').replace('.', '').toUpperCase();
}
function vLegenda() { $('vLegend').innerHTML = Object.entries(FACTIONS).map(([n, f]) => `<span style="color:${f.color}">${fic(+n)}${f.name}</span>`).join(''); }
vLegenda();
setInterval(paintVert, 250);
function toggleVideo(force, tall = false) {
  // apertar a outra tecla com o vídeo aberto troca o formato em vez de sair
  const on = force ?? (!document.body.classList.contains('video') || vert() !== tall);
  document.body.classList.toggle('video', on);
  document.body.classList.toggle('vert', on && tall);
  paintVert();
  if (on) { const h = $('videoHint'); h.hidden = false; h.classList.remove('out'); clearTimeout(h._t); h._t = setTimeout(() => h.classList.add('out'), 2500); }
}
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'h') { HIST.on ? histClose() : histOpen(); }
  else if (k === 'v') toggleVideo(undefined, e.shiftKey);
  else if (k === 'x') MARKS.clear();
  else if (k === 'escape' && document.body.classList.contains('video') && !tocando) toggleVideo(false);
  else if (HIST.on && e.key === ' ') { e.preventDefault(); $('hPlay').click(); }
  else if (HIST.on && e.key === 'ArrowRight') histSeek(HIST.t + (e.shiftKey ? 7 : 1) * HIST.speed, true);
  else if (HIST.on && e.key === 'ArrowLeft') histSeek(HIST.t - (e.shiftKey ? 7 : 1) * HIST.speed, true);
});

/* ================= Roteiro do vídeo em pé: cenas, cartões e painel compacto ================= */
const ROT_KEY = 'hd-roteiro-v1';
const CARTOES = { '': 'Sem cartão', despacho: 'Despacho', exito: 'Êxito', falha: 'Falha', alerta: 'Alerta', opcao: 'Opções', frentes: 'Onde estão os Helldivers', planeta: 'Planeta', ordem: 'Ordem Principal', dss: 'DSS' };
const ESTADOS = { andamento: 'Em andamento', exito: 'Êxito', falha: 'Fracasso' };
const ROT = { capa: '', reserva: null, titulo: '', fase: '', estado: 'andamento', tipo: '', texto: '', painel: false, planeta: null, movs: [], base: 98, cenas: [], atual: -1, ...loadJSON(ROT_KEY, {}) };
ROT.atual = -1;
// cenas salvas antes guardavam "subs" (selo parado no destino) e não tinham duração
function converte(o) {
  if (o.subs) o.movs = o.subs.map((m) => ({ id: m.id, k: m.k, origem: m.origem, de: m.de || [m.x, m.y], para: [m.x, m.y], quando: 1.5, leva: 2, etiqueta: true }));
  o.movs ||= []; o.setas ||= []; o.efeito ||= ''; o.alvo ??= null; delete o.subs;
}
converte(ROT); ROT.cenas.forEach((o) => { converte(o); o.dur ||= 5; });
let camTween = null;
let relogio = null; // início da cena em andamento; null = editando, tudo parado no destino
const inicio = new Map(); // movimento -> de onde sai nesta cena (onde a cena anterior o deixou)
let tocando = false, proxima = 0;

const rotSave = () => saveJSON(ROT_KEY, ROT);
// *palavra* vira destaque amarelo
const destaque = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<b>$1</b>');
const libDe = (p) => p.lib ?? (p.owner === 1 ? 1 : 0);
// ícone do jogo, baixado na hora; sem internet, fica o desenho do app
const gi = (k, cor, reserva) => (!SUBICON[k] ? ic(reserva)
  : k.startsWith('env_') ? `<img class="ic env" src="${SUBICON[k].src}" alt="">` // têm fundo próprio: como máscara virariam uma bola
  : sic({ key: k, color: cor, name: '' }));
const barra = (p, rotulo = p.name, icone = '') => {
  // o arquivo do histórico não registra o andamento das defesas
  if (p.kind === 'defesa' && p.lib == null) return `<div class="pbar"><div><span>${icone}${esc(rotulo)}</span><em>SOB ATAQUE</em></div></div>`;
  const v = libDe(p), cor = faction(p.kind === 'defesa' || v < 1 ? 1 : p.owner).color;
  return `<div class="pbar"><div><span>${icone}${esc(rotulo)}</span><em>${pct(v, 0)}</em></div><i><i style="width:${v * 100}%;background:${cor}"></i></i></div>`;
};

function painelHtml() {
  const ps = [...MARKS.keys()].map((i) => S.planets.get(i)).filter(Boolean).slice(0, 2);
  const byF = { 2: 0, 3: 0, 4: 0 };
  for (const p of S.planets.values()) if (p.campaign && byF[p.enemy] != null) byF[p.enemy] += p.players;
  const total = byF[2] + byF[3] + byF[4];
  const dist = total ? `<div class="dist">${[2, 3, 4].map((f) => `<i style="width:${(byF[f] / total) * 100}%;background:${FACTIONS[f].color}"></i>`).join('')}</div>
    <div class="distn">${[2, 3, 4].map((f) => `<span style="color:${FACTIONS[f].color}">${fic(f)}${pct(byF[f] / total, 0)}</span>`).join('')}<small>${ic('helmet')}Helldivers</small></div>` : '';
  return ps.map((p) => barra(p, p.kind === 'defesa' ? p.name + ' (defesa)' : p.name, fic(p.campaign ? p.enemy : p.owner))).join('') + dist;
}

const dado = (rotulo, valor, cor, icone) => `<div><dt>${icone ? ic(icone) : ''}${rotulo}</dt><dd${cor ? ` style="color:${cor}"` : ''}>${valor}</dd></div>`;
const totalHelldivers = () => [...S.planets.values()].reduce((a, p) => a + p.players, 0);
function frentesHtml(corpo) {
  const all = [...S.planets.values()], total = totalHelldivers() || 1, parte = (n) => Math.round((n / total) * 100) + '%';
  const frentes = [2, 3, 4].map((f) => [f, all.reduce((a, p) => a + (p.campaign && p.enemy === f ? p.players : 0), 0)]).sort((a, b) => b[1] - a[1]);
  const topo = all.filter((p) => p.campaign && p.players).sort((a, b) => b.players - a.players).slice(0, 4);
  return `<h3>${ic('helmet')}Onde estão os Helldivers</h3>
    <div class="rfrentes">${frentes.map(([f, n]) => `<div style="color:${FACTIONS[f].color}">${fic(f)}<span>${FACTIONS[f].name}</span><b>${parte(n)}</b><i style="width:${(n / total) * 100}%"></i></div>`).join('')}</div>
    <div class="rtopo">${topo.map((p) => `<div><span style="color:${faction(p.enemy).color}">${fic(p.enemy)}${esc(p.name)}</span><b>${parte(p.players)}</b></div>`).join('')}</div>${corpo}`;
}
function planetaHtml(corpo) {
  const p = S.planets.get(ROT.planeta); if (!p) return '';
  const m = p.meta || [], alvo = p.campaign ? p.enemy : p.owner, quem = faction(alvo), dono = faction(p.owner);
  const stats = HIST.on ? null : (S.summary?.planets_stats || []).find((x) => x.planetIndex === p.i);
  const extras = [...p.subs.map((sf) => [FACTIONS[sf.f].color, sic(sf) + esc(sf.name)]), ...alliesOf(p).map((v) => [v.color, sic(v) + esc(v === DSS ? 'DSS em órbita' : v.name)])];
  if (p.gloom) extras.push(['#f0c860', ic('fog') + GLOOM_NAME[p.gloom]]);
  if (p.void) extras.push(['#c8a6ff', ic('planet') + 'Envolvido pelo Void']);
  if (p.exo) extras.push(['#9fd6ff', ic('ion') + 'Exotempestade classe ' + p.exo]);
  if (S.moPlanets.has(p.i)) extras.push(['var(--acc)', ic('target') + 'Alvo da Ordem Principal']);
  // sem batalha no planeta não há barra: só a contagem das cidades e fábricas
  if (!p.campaign) for (const tipo of new Set(cidades(p).map((c) => c.tipo))) {
    const n = cidades(p).filter((c) => c.tipo === tipo);
    extras.push(['#f1f3f5', gi(n[0].icone === 'factory' ? 'Factory' : 'City', '#f1f3f5', n[0].icone) + n.length + ' × ' + tipo]);
  }
  return `<h3 style="color:${quem.color}">${fic(alvo)}${esc(p.name)}</h3>
    <small>${ic('sector')}Setor ${esc(m[1] || '—')}${m[2] ? ' &nbsp; ' + ic('leaf') + esc(bioma(m[2])) : ''}</small>
    ${p.campaign ? barraJogo(p) : ''}
    <dl>${dado('Controle', fic(p.owner) + esc(dono.name), dono.color, 'flag')}${p.campaign && quem !== dono ? dado('Frente', fic(alvo) + esc(quem.name), quem.color, 'attack') : ''}
      ${dado('Helldivers', fmt.format(p.players), '', 'helmet')}
      ${!HIST.on && p.event ? dado('Acaba em', dur(p.event.expireTime - warNow()), '', 'hourglass') : ''}
      ${falta(p).horas < 24 * 60 ? dado('Previsão', '~' + dur(falta(p).horas * 3600), '', 'hourglass') : ''}
      ${stats ? dado('Sucesso', stats.missionSuccessRate + '%', '', 'percent') + dado('Nossas baixas', fmtC.format(stats.deaths), '', 'skull') + dado('Inimigos mortos', fmtC.format(stats.bugKills + stats.automatonKills + stats.illuminateKills), '', 'crosshair') : ''}</dl>
    ${extras.length ? `<div class="tags">${extras.map(([cor, h]) => `<span style="color:${cor}">${h}</span>`).join('')}</div>` : ''}
    ${(m[3] || []).length ? `<div class="tags">${m[3].map((e) => `<span>${gi('env_' + e, '#f1f3f5', ENV_ICON[e] || 'warn')}${esc(ENV_PT[e] || window.HD_ENV?.[e] || e)}</span>`).join('')}</div>` : ''}${corpo}`;
}
function dssHtml(corpo) {
  const i = ((HIST.on && HIST.status) || S.status)?.spaceStations?.[0]?.planetIndex, p = S.planets.get(i);
  const ROTULO = { ativa: 'Ativa · faltam', prep: 'Em preparação', recarga: 'Pronta em', fora: '' };
  const acoes = dssActions().map((v) => `<div class="acao ${v.est}">${sic(v)}<b>${esc(v.name)}</b>
    <div class="st">${v.est === 'fora' ? `<span>${esc(v.text)}</span>` : `<span>${ROTULO[v.est]}</span><strong>${v.valor}</strong>`}</div>
    ${v.frac != null ? `<i class="prog"><i style="width:${v.frac * 100}%"></i></i>` : ''}${v.on ? `<p>${richText(v.desc)}</p>` : ''}</div>`).join('');
  return `<h3 style="color:${DSS.color}">${sic(DSS)}DSS</h3>
    <div class="onde">${p ? `<em>${ic('planet')}Em órbita${p.meta?.[1] ? ' · Setor ' + esc(p.meta[1]) : ''}</em><b style="color:${faction(p.campaign ? p.enemy : p.owner).color}">${fic(p.campaign ? p.enemy : p.owner)}${esc(p.name)}</b>` : '<b>Posição desconhecida</b>'}</div>
    ${acoes || '<small>As ações da DSS só existem ao vivo.</small>'}${corpo}`;
}

function cartaoHtml() {
  const linhas = ROT.texto.split('\n').map((l) => l.trim()).filter(Boolean);
  const corpo = linhas.length ? `<p>${linhas.map(destaque).join('<br>')}</p>` : '';
  if (ROT.tipo === 'opcao') return linhas.map((l, i) => `<div class="opc" style="animation-delay:${i * 0.35}s"><small>Opção ${i + 1}</small>${destaque(l)}</div>`).join('');
  if (ROT.tipo === 'planeta') return planetaHtml(corpo);
  if (ROT.tipo === 'dss') return dssHtml(corpo);
  if (ROT.tipo === 'frentes') return frentesHtml(corpo);
  if (ROT.tipo === 'ordem') {
    // ao vivo aproveita a Ordem Principal já montada no painel; no histórico só existem os títulos
    const ordem = HIST.on ? esc($('hsMo').textContent) : `<span>${esc($('moBrief').textContent)}</span><ol>${$('moTasks').innerHTML}</ol>`;
    return `<h3>${ic('target')}Ordem Principal</h3><div class="ordem">${ordem}</div>${corpo}`;
  }
  return `<h3>${ic({ despacho: 'news', exito: 'check', falha: 'close', alerta: 'warn' }[ROT.tipo])}${CARTOES[ROT.tipo]}</h3>${corpo}`;
}

let rotHtml = {}, rotSel = null, cartaoChave = '';
function put(id, html) { if (rotHtml[id] !== html) { rotHtml[id] = html; $(id).innerHTML = html; } }
// Fundo dos cartões: paisagem do bioma e a DSS em órbita, baixadas da wiki ao usar (arte do jogo não vem no app).
const ARTE = 'https://helldivers.wiki.gg/images/';
const ARTE_800 = (f) => `thumb/${f}/800px-${f}`;
const ARTE_DSS = ARTE_800('DSS_Phase_3_Orbit_1.png');
const ARTE_BIOMA = {
  arctic_glacier_tien_kwan: 'Arctic_glacier_base_Landscape.png', magma_base: 'Magma_Base_Landscape.png', primordial_bug: 'Supercolony_Landscape.png',
  deciduous_autumn: 'Autumn_Forest_Biome_Header.png', deciduous_fall: 'Autumn_Forest_Biome_Header.png', deciduous_crimson: 'Crimson_Forest_Biome_Header.png',
  deciduous_base: 'Deciduous_Grove_Biome_Header.png', oasis_bleak: 'Bleak_Oasis_Biome_Header.png', oasis_base: ARTE_800('Desert_Oasis_Landscape_Day.png'),
  cyberstan: ARTE_800('Cyberstan_Planet_Landscape_Day.png'), rift_active: 'Rift_active_landscape.png', super_earth: 'Super_Earth_landscape.png',
  blackhole: '', unknown: '',
};
// os demais seguem o nome do bioma: swamp_haunted → Swamp_haunted_Landscape.png
const arteBioma = (k) => (k ? ARTE_BIOMA[k] ?? k[0].toUpperCase() + k.slice(1) + '_Landscape.png' : '');
const jaBaixou = new Set(); // baixa antes, para o fundo não aparecer atrasado na gravação
function prebaixa(f) { if (f && !jaBaixou.has(f)) { jaBaixou.add(f); new Image().src = ARTE + f; } }
function rotPaint() {
  // clicar num planeta troca o planeta do cartão
  if (S.selected !== rotSel) { rotSel = S.selected; if (rotSel != null && ROT.tipo === 'planeta') ROT.planeta = rotSel; }
  rotData();
  if (!vert()) return; // fora do vídeo em pé nada disso aparece
  const temTitulo = !!ROT.titulo.trim();
  put('rTitulo', temTitulo ? `<b>${esc(ROT.titulo)}</b>${ROT.fase.trim() ? `<span class="${ROT.estado}">${ic({ andamento: 'flag', exito: 'check', falha: 'close' }[ROT.estado])}${esc(ROT.fase)}${ROT.estado === 'andamento' ? '' : ' · ' + ESTADOS[ROT.estado]}</span>` : ''}` : '');
  document.body.classList.toggle('rtitulo', temTitulo);
  const painel = ROT.painel ? painelHtml() : '';
  put('rPainel', painel);
  document.body.classList.toggle('rpainel', !!painel);
  $('app').style.setProperty('--base', (ROT.base >= 98 ? 100 : ROT.base) + 'cqh'); // 98 é o padrão: encostado embaixo, como sempre saiu no vídeo
  const c = $('rCartao'), html = ROT.tipo ? cartaoHtml() : '';
  const chave = ROT.tipo ? ROT.tipo + (ROT.tipo === 'planeta' ? ROT.planeta : '') : '';
  const troca = chave !== cartaoChave, havia = troca && !c.hidden;
  if (havia && !reduce) { // a cópia do cartão antigo sai; o de verdade já recebe o novo conteúdo
    const velho = c.cloneNode(true);
    velho.classList.add('sai'); velho.style.animation = '';
    velho.addEventListener('animationend', (e) => { if (e.target === velho) velho.remove(); });
    c.after(velho);
  }
  cartaoChave = chave;
  if (troca && html) toca('cartao');
  put('rCartao', html);
  c.hidden = !html;
  c.className = ROT.tipo;
  const arte = ROT.tipo === 'dss' ? ARTE_DSS : ROT.tipo === 'planeta' ? arteBioma(S.planets.get(ROT.planeta)?.meta?.[2]) : '';
  if (arte) { c.classList.add('arte'); c.style.setProperty('--arte', `url("${ARTE + arte}")`); }
  prebaixa(ARTE_DSS); for (const i of [ROT.planeta, ...ROT.cenas.map((v) => v.planeta)]) prebaixa(arteBioma(S.planets.get(i)?.meta?.[2]));
  document.body.classList.toggle('rcartao', !!html);
  // cartão alto encolhe até 80% para não cobrir o planeta do centro
  c.style.scale = '';
  const alto = c.offsetHeight, livre = $('app').clientHeight * (ROT.base - 57) / 100;
  if (html && alto > livre) c.style.scale = Math.max(0.75, livre / alto);
  if (troca && html) { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; c.style.animationDelay = havia ? '.25s' : ''; }
}
setInterval(rotPaint, 250);

/* Cenas */
function cenaAtual() {
  return { titulo: ROT.titulo, fase: ROT.fase, estado: ROT.estado, tipo: ROT.tipo, texto: ROT.texto, painel: ROT.painel, planeta: ROT.planeta, movs: structuredClone(ROT.movs), setas: structuredClone(ROT.setas), efeito: ROT.efeito, alvo: ROT.alvo, dur: ROT.cenas[ROT.atual]?.dur || 5,
    cam: [view.tx, view.ty, view.tz], t: HIST.on && HIST.data ? HIST.t : null, marcas: [...MARKS.keys()] };
}
async function irCena(n) {
  const c = ROT.cenas[n]; if (!c) return;
  ROT.atual = n;
  if (c.texto !== ROT.texto) cartaoChave = null; // mesmo tipo de cartão com outro texto também desliza
  for (const k of ['titulo', 'fase', 'estado', 'tipo', 'texto', 'painel', 'planeta']) ROT[k] = c[k];
  ROT.movs = structuredClone(c.movs);
  ROT.setas = structuredClone(c.setas || []);
  ROT.efeito = c.efeito || ''; ROT.alvo = c.alvo ?? null;
  inicio.clear();
  for (const m of ROT.movs) { const antes = ROT.cenas[n - 1]?.movs.find((v) => v.id === m.id); if (antes) inicio.set(m.id, antes.para); }
  clearTimeout(proxima);
  relogio = null;
  rotSel = S.selected;
  if (c.t && !HIST.on) await histOpen();
  else if (!c.t && HIST.on) histClose();
  if (ROT.atual !== n) return; // outra cena foi pedida enquanto o histórico baixava
  setPlay(false);
  for (const i of [...MARKS.keys()]) if (!c.marcas.includes(i)) MARKS.delete(i);
  for (const i of c.marcas) if (!MARKS.has(i)) MARKS.set(i, performance.now());
  // datas próximas correm junto com a câmera, para as barras e os carimbos animarem; saltos longos cortam direto
  let t = null;
  if (c.t && HIST.data) { if (Math.abs(c.t - HIST.t) <= 30 * 86400) t = [HIST.t, c.t]; else histSeek(c.t, true); }
  somZoom(view.z, c.cam[2]);
  camTween = { de: [view.x, view.y, view.z], para: c.cam, t, ini: performance.now(), dur: reduce ? 1 : 1400 };
  relogio = camTween.ini;
  if (tocando) proxima = setTimeout(() => (vert() && ROT.atual < ROT.cenas.length - 1 ? irCena(ROT.atual + 1) : tocar(false)), c.dur * 1000);
  requestAnimationFrame(rotAnda);
  rotForm(); rotPaint();
}
function rotAnda(now) {
  const a = camTween; if (!a) return;
  const k = Math.min(1, Math.max(0, (now - a.ini) / a.dur)), e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
  const [x, y, z] = a.de, [X, Y, Z] = a.para;
  view.x = view.tx = x + (X - x) * e; view.y = view.ty = y + (Y - y) * e;
  view.z = view.tz = z * (Z / z) ** e; // zoom em escala logarítmica: velocidade constante aos olhos
  if (a.t) histSeek(a.t[0] + (a.t[1] - a.t[0]) * e);
  if (k < 1) requestAnimationFrame(rotAnda); else camTween = null;
}
for (const ev of ['pointerdown', 'wheel']) cv.addEventListener(ev, () => { camTween = null; }, { passive: true });

/* Movimentos: um selo sai de um lugar e vai para outro, num segundo marcado da cena. */
const SUBLISTA = [...new Set(Object.values(SUBF))];
const MOVIVEIS = [['Helldiver', 'Helldivers'], ['DSS', 'DSS'], ['SEAF', 'SEAF'], ...SUBLISTA.map((v) => [v.key, v.name])];
const nomeDe = (k) => MOVIVEIS.find((v) => v[0] === k)?.[1] || k;
function selo(k) {
  const sf = SUBLISTA.find((v) => v.key === k);
  if (sf) return [FACTIONS[sf.f].color, subTinted(k, '#ffffff') || subTinted('fac' + sf.f, '#ffffff', FAC_IMG[sf.f]), k];
  if (k === 'Helldiver') return ['#ffe800', subTinted(k, '#ffe800')];
  return [(k === 'DSS' ? DSS : SEAF).color, subTinted(k, '#ffffff')];
}
// Posição (no mundo) e quanto do caminho já foi, no instante "seg" da cena
function onde(m, seg) {
  const de = inicio.get(m.id) || m.de;
  const k = Math.max(0, Math.min(1, (seg - m.quando) / Math.max(0.05, m.leva))), e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
  return { de, e, x: de[0] + (m.para[0] - de[0]) * e, y: de[1] + (m.para[1] - de[1]) * e };
}
const segundos = (t) => (relogio == null ? Infinity : (t - relogio) / 1000);
// Cenas de drama, no relógio da cena: o ataque a um planeta e a corrida dos Helldivers até ele.
let drama = { rel: null };
const entre = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const facAtaque = (p) => (p.campaign ? p.enemy : p.owner !== 1 ? p.owner
  : [...S.planets.values()].filter((q) => q.owner !== 1).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]?.owner || 2);
function plaquinha(x, y, texto, cor, k) { // do mesmo jeito da plaquinha de LIBERTADO/PERDIDO
  if (!k) return;
  ctx.globalAlpha = k; ctx.font = "600 13px 'Chakra Petch', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const w = ctx.measureText(texto).width / 2 + 7, h = 19, b = y - 5 * (1 - k);
  ctx.beginPath(); ctx.rect(x - w, b - h, w * 2, h); ctx.moveTo(x - 5, b); ctx.lineTo(x + 5, b); ctx.lineTo(x, b + 6); ctx.closePath();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.stroke(); ctx.fillStyle = cor; ctx.fill();
  ctx.fillStyle = '#0b0c0f'; ctx.fillText(texto, x, b - 5); ctx.globalAlpha = 1;
}
function drawDrama(t) {
  const p = vert() && ROT.efeito && S.planets.get(ROT.alvo);
  if (p) {
    if (drama.rel !== relogio) { if (drama.frota && !drama.frota.fica) drama.frota.end = Math.min(drama.frota.end, t); drama = { rel: relogio }; }
    const seg = segundos(t), vivo = relogio != null, [x, y] = toScreen(p.x, p.y);
    ctx.save();
    if (ROT.efeito === 'ataque') {
      const cor = faction(facAtaque(p)).color, bate = 1.7;
      if (vivo && seg >= bate) { // uma onda discreta saindo do planeta
        const k = ((seg - bate) / 1.8) % 1;
        ctx.globalAlpha = 0.6 * (1 - k); ctx.lineWidth = 2; ctx.strokeStyle = cor;
        ctx.beginPath(); ctx.arc(x, y, 14 + 34 * k, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      }
      ctx.fillStyle = cor; ctx.lineJoin = 'round';
      for (let n = 0; n < 3; n++) {
        const k = entre(seg, 0.9 + n * 0.15, 1.7 + n * 0.1); if (!k) continue;
        const ang = -Math.PI / 2 + 0.6 + (n * Math.PI * 2) / 3, ca = Math.cos(ang), sa = Math.sin(ang);
        const de = 70, ate = de - (de - 24) * (1 - (1 - k) ** 3);
        ctx.strokeStyle = 'rgba(5,6,8,.85)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + de * ca, y + de * sa); ctx.lineTo(x + (ate + 8) * ca, y + (ate + 8) * sa); ctx.stroke();
        ctx.strokeStyle = cor; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = 'rgba(5,6,8,.85)'; ctx.lineWidth = 2; ponta(x + ate * ca, y + ate * sa, ang + Math.PI, 11);
      }
      plaquinha(x, y - 34, 'SOB ATAQUE', cor, entre(seg, bate, bate + 0.25));
      if (vivo && seg >= bate && !drama.som) { drama.som = true; toca('cartao'); }
    } else {
      if (vivo && seg >= 1.2 && !drama.frota) { // o mesmo salto dos destróieres do mapa
        drama.frota = JUMP.list.find((g) => g.to === p.i && t < g.end); // já está lá: não salta de novo
        if (!drama.frota) {
          drama.frota = { to: p.i, ships: jumpSpots(4), t0: t, spread: 700, hold: 4000, end: Infinity, fica: !!p.campaign, dono: p.owner, escala: 0.65 };
          JUMP.list.push(drama.frota);
          somChegada(drama.frota.ships, 700);
        }
      }
      const n = Math.round(p.players * (1 - (1 - entre(seg, 1.4, 3.6)) ** 2));
      plaquinha(x, y - 34, `${fmt.format(n)} HELLDIVERS`, '#ffe900', entre(seg, 1.4, 1.65));
    }
    ctx.restore();
  } else if (drama.frota) { if (!drama.frota.fica) drama.frota.end = Math.min(drama.frota.end, t); drama = { rel: null }; }
}
function drawMovs(t) {
  if (!vert()) return;
  const R = 19 * encolhe();
  for (const m of ROT.movs) {
    const v = onde(m, segundos(t)), [cor, img, anim] = selo(m.k), [x, y] = toScreen(v.x, v.y);
    drawSeal(x, y, R, cor, img, undefined, anim || null, t);
    if (m.etiqueta) {
      ctx.font = "700 10px 'Chakra Petch', sans-serif"; ctx.textAlign = 'center';
      const w = ctx.measureText('ESPECULAÇÃO').width + 8;
      ctx.fillStyle = '#ffe900'; ctx.fillRect(x - w / 2, y + R + 2, w, 13);
      ctx.fillStyle = '#0b0c0d'; ctx.fillText('ESPECULAÇÃO', x, y + R + 12);
    }
  }
}
// Setas de ataque e cerco, postas à mão: guardam o número do planeta, então acompanham o mapa no histórico.
let mirando = null; // planeta de origem esperando o clique no destino
const nomePlaneta = (i) => S.planets.get(i)?.name || '?';
const pontas = (a) => [S.planets.get(a.de), S.planets.get(a.para ?? a.de)];
function ponta(x, y, ang, tam) {
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x - tam * Math.cos(ang - 0.5), y - tam * Math.sin(ang - 0.5));
  ctx.lineTo(x - tam * Math.cos(ang + 0.5), y - tam * Math.sin(ang + 0.5));
  ctx.closePath(); ctx.stroke(); ctx.fill();
}
function drawSetas(t) {
  if (!vert()) return;
  const s = encolhe(), seg = segundos(t);
  ctx.save(); ctx.lineJoin = 'round';
  for (const a of ROT.setas) {
    const [p, q] = pontas(a); if (!p || !q) continue;
    const jaEstava = ROT.cenas[ROT.atual - 1]?.setas?.some((b) => b.id === a.id); // veio da cena anterior: não cresce de novo
    const k = jaEstava ? 1 : Math.max(0, Math.min(1, (seg - a.quando) / Math.max(0.05, a.leva))); if (!k) continue;
    const cor = faction(a.cor || (a.para == null ? 1 : p.owner)).color;
    const [x1, y1] = toScreen(p.x, p.y);
    const traco = (desenha, larg) => { // contorno escuro e a cor por cima
      ctx.strokeStyle = 'rgba(5,6,8,.85)'; ctx.lineWidth = larg + 3; ctx.setLineDash([]); desenha();
      ctx.strokeStyle = cor; ctx.lineWidth = larg; desenha();
    };
    ctx.fillStyle = cor;
    if (a.para == null) { // cerco: anel tracejado que se fecha e quatro pontas apertando
      const R = 25 * s, giro = t / 2500;
      ctx.setLineDash([]); ctx.strokeStyle = 'rgba(5,6,8,.85)'; ctx.lineWidth = 6 * s;
      ctx.beginPath(); ctx.arc(x1, y1, R, giro, giro + k * Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = cor; ctx.lineWidth = 3 * s; ctx.setLineDash([9 * s, 5 * s]); ctx.stroke(); ctx.setLineDash([]);
      const aperta = R + (4 + 12 * (1 - k) + 2 * Math.sin(t / 250)) * s;
      for (let n = 0; n < 4; n++) {
        const ang = Math.PI / 4 + (n * Math.PI) / 2, d = aperta - 8 * s;
        ctx.strokeStyle = 'rgba(5,6,8,.85)'; ctx.lineWidth = 2;
        ponta(x1 + d * Math.cos(ang), y1 + d * Math.sin(ang), ang + Math.PI, 10 * s);
      }
      continue;
    }
    const [x2, y2] = toScreen(q.x, q.y), ang = Math.atan2(y2 - y1, x2 - x1), folga = 13 * s;
    const livre = Math.hypot(x2 - x1, y2 - y1) - 2 * folga; if (livre <= 0) continue;
    const e = 1 - (1 - k) ** 3, comp = livre * e, tam = Math.min(22 * s, comp);
    const ax = x1 + folga * Math.cos(ang), ay = y1 + folga * Math.sin(ang);
    const bx = ax + comp * Math.cos(ang), by = ay + comp * Math.sin(ang);
    const cx = bx - tam * 0.8 * Math.cos(ang), cy = by - tam * 0.8 * Math.sin(ang);
    traco(() => { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx, cy); ctx.stroke(); }, 8 * s);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3 * s; ctx.setLineDash([7 * s, 11 * s]); ctx.lineDashOffset = -t / 30;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx, cy); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
    ctx.strokeStyle = 'rgba(5,6,8,.85)'; ctx.lineWidth = 2; ponta(bx, by, ang, tam);
  }
  ctx.restore();
}
const setaEm = (sx, sy) => ROT.setas.findLastIndex((a) => {
  const [p, q] = pontas(a); if (!p || !q) return false;
  const [x1, y1] = toScreen(p.x, p.y), [x2, y2] = toScreen(q.x, q.y);
  if (a.para == null) return Math.abs(Math.hypot(sx - x1, sy - y1) - 25 * encolhe()) < 8;
  const dx = x2 - x1, dy = y2 - y1, u = Math.max(0, Math.min(1, ((sx - x1) * dx + (sy - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(sx - x1 - u * dx, sy - y1 - u * dy) < 8;
});
const novaSeta = (de, para) => { ROT.setas.push({ id: Date.now(), de, para, cor: +$('rCor').value, quando: 0.5, leva: 1.5 }); relogio = null; };
function mira(i) {
  mirando = i;
  ed.querySelector('[data-acao=seta]').textContent = i == null ? 'Seta daqui…' : 'Clique no destino (Esc cancela)';
}

// Parado, o selo dos Helldivers tem os destróieres em volta; em viagem, eles saem em dobra e voltam na chegada.
const frotas = new Map(); // movimento -> salto em andamento
function frotasDosMovs(t) {
  const seg = segundos(t), quer = new Map();
  if (vert()) for (const m of ROT.movs) {
    if (m.k !== 'Helldiver' || arrasto === m) continue;
    const de = inicio.get(m.id) || m.de, parado = Math.hypot(m.para[0] - de[0], m.para[1] - de[1]) < 1e-6;
    if (parado || seg >= m.quando + m.leva) quer.set(m.id, m.para);
    else if (seg < m.quando) quer.set(m.id, de);
  }
  for (const [id, g] of frotas) {
    const at = quer.get(id);
    if (!JUMP.movs.includes(g)) frotas.delete(id);
    else if (!at || at[0] !== g.at[0] || at[1] !== g.at[1]) { g.end = Math.min(g.end, t); frotas.delete(id); }
  }
  for (const [id, at] of quer) {
    if (frotas.has(id)) continue;
    const g = { at: [...at], ships: jumpSpots(JT.n), t0: t, spread: 600, end: Infinity };
    JUMP.movs.push(g); frotas.set(id, g);
    somChegada(g.ships, g.spread);
  }
}
const noMapa = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const movEm = (sx, sy) => ROT.movs.findLast((m) => { const v = onde(m, segundos(performance.now())), [x, y] = toScreen(v.x, v.y); return Math.hypot(sx - x, sy - y) < 22; });
const novoMov = (k, origem, ponto) => { const m = { id: Date.now(), k, origem, de: ponto, para: [...ponto], quando: 1.5, leva: 2 }; ROT.movs.push(m); return m; };
let arrasto = null;
// captura no contêiner: roda antes do arrasto do mapa e o impede
$('mapWrap').addEventListener('pointerdown', (e) => {
  if (e.button || !vert()) return;
  const [sx, sy] = noMapa(e);
  if (mirando != null) {
    const p = planetaEm(sx, sy, 22); if (!p) return; // arrastar o mapa continua valendo
    e.stopPropagation(); camTween = null;
    if (p.i !== mirando) { novaSeta(mirando, p.i); mira(null); rotSave(); rotForm(); }
    return;
  }
  relogio = null; // mexer num selo volta ao modo de edição
  let m = movEm(sx, sy);
  if (!m) {
    const b = BADGES.find((v) => Math.hypot(sx - v.x, sy - v.y) < v.r + 3); if (!b) return;
    m = novoMov(b.k, b.i, toWorld(b.x, b.y));
  }
  e.stopPropagation(); camTween = null; arrasto = m;
}, true);
window.addEventListener('pointermove', (e) => {
  if (!arrasto) return;
  const [sx, sy] = noMapa(e); // o selo não sai da moldura, senão não dá mais para pegá-lo
  arrasto.para = toWorld(Math.max(20, Math.min(W - 20, sx)), Math.max(20, Math.min(H - 20, sy)));
});
window.addEventListener('pointerup', () => { if (arrasto) { arrasto = null; rotSave(); rotForm(); } });
// botão direito num selo movido desfaz o movimento
$('mapWrap').addEventListener('contextmenu', (e) => {
  if (!vert()) return;
  const m = movEm(...noMapa(e)), n = m ? -1 : setaEm(...noMapa(e)); if (!m && n < 0) return;
  e.preventDefault(); e.stopPropagation();
  if (m) ROT.movs.splice(ROT.movs.indexOf(m), 1); else ROT.setas.splice(n, 1);
  rotSave(); rotForm();
}, true);

/* Tocar o roteiro: cada cena fica o seu tempo na tela e passa para a seguinte */
function tocar(sim) {
  tocando = sim && ROT.cenas.length > 0; clearTimeout(proxima);
  if (tocando) { irCena(0); narToca(); } else { narPara(); rotData(); }
}

/* Editor, fora da moldura 9:16 */
const ed = $('rot');
const opts = (o) => Object.entries(o).map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
ed.innerHTML = `<h2>Roteiro do vídeo</h2>
  <fieldset><legend>Data do mapa</legend>
    <div class="lin"><button class="key" data-acao="modo"></button><input type="date" id="rData"></div>
    <div id="rHist"><input type="range" id="rRange" step="60">
      <div class="lin"><button data-acao="menos" title="Voltar ${passoTexto()}">&#9664;</button><button data-acao="play"></button><button data-acao="mais" title="Avançar ${passoTexto()}">&#9654;</button><select id="rVel">${$('hSpeed').innerHTML}</select></div></div>
  </fieldset>
  <label>Título<input name="titulo" placeholder="Operação Trovão do Censo"></label>
  <label>Fase<input name="fase" placeholder="Fase 1: contenção"></label>
  <label>Situação da fase<select name="estado">${opts(ESTADOS)}</select></label>
  <label>Cartão<select name="tipo">${opts(CARTOES)}</select></label>
  <label>Texto do cartão<textarea name="texto" rows="3" placeholder="Use *asteriscos* para destacar. Em Opções, uma por linha."></textarea></label>
  <p id="rDica"></p>
  <label class="chk"><input type="checkbox" name="painel">Painel com os 2 primeiros alvos</label>
  <label>Posição das caixas (mais para a direita, mais embaixo)<input type="range" name="base" min="65" max="99" step="1"></label>
  <fieldset><legend>Movimentos</legend>
    <div class="lin"><select id="rSub">${MOVIVEIS.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select><button data-acao="movPor">Pôr no mapa</button></div>
    <p>Arraste um selo do planeta (subfacção, DSS ou SEAF) até o destino. "Pôr no mapa" cria um no planeta clicado. Botão direito desfaz.</p>
    <ul id="rMovs"></ul>
    <button data-acao="movVer">Ver os movimentos</button>
  </fieldset>
  <fieldset><legend>Setas de ataque e cerco</legend>
    <div class="lin"><button data-acao="seta">Seta daqui…</button><button data-acao="cerco">Cerco aqui</button></div>
    <label>Cor<select id="rCor"><option value="0">Automática</option>${[1, 2, 3, 4].map((f) => `<option value="${f}">${esc(FACTIONS[f].name)}</option>`).join('')}</select></label>
    <p>Clique num planeta do mapa e depois no botão. Botão direito na seta apaga.</p>
    <ul id="rSetas"></ul>
  </fieldset>
  <fieldset><legend>Drama</legend>
    <div class="lin"><button data-acao="ataque">Ataque aqui</button><button data-acao="mobiliza">Mobilizar para cá</button></div>
    <div class="lin"><button data-acao="dramaVer">Ver de novo</button><button data-acao="dramaTirar">Tirar</button></div>
    <p id="rDrama"></p>
  </fieldset>
  <button class="key" data-acao="salvar">Salvar como nova cena</button>
  <button class="key" data-acao="dia" title="Monta as cenas com a situação de agora">Montar roteiro do dia</button>
  <button class="key" data-acao="desfazer" hidden>Voltar às cenas anteriores</button>
  <ol></ol>
  <button class="key" data-acao="tocar"></button>
  <fieldset class="studio"><legend>Narração</legend>
    <p id="rNar"></p>
    <div class="lin"><button data-acao="narEscolher">Escolher áudio</button><button data-acao="narTirar">Tirar</button></div>
    <button data-acao="ritmo">Marcar as cenas no ritmo</button>
  </fieldset>
  <fieldset class="studio"><legend>Sons</legend>
    <p id="rSons">Nenhuma pasta escolhida.</p>
    <button data-acao="sonsEscolher">Escolher pasta dos sons</button>
    <p>Um arquivo por momento: zoom-in, zoom-out, clique, cartao e conquista (wav ou mp3). O botão Som silencia.</p>
  </fieldset>
  <fieldset class="studio"><legend>Publicar</legend>
    <button class="key" data-acao="exportar">Exportar vídeo (MP4)</button>
    <button data-acao="rascunho">Rascunho rápido (30 fps)</button>
    <label>Título da capa<input name="capa" placeholder="A queda de Tarsh"></label>
    <button data-acao="capa">Salvar capa (imagem)</button>
  </fieldset>
  <label class="chk"><input type="checkbox" id="rGuia">Mostrar o que o Shorts cobre (aproximado)</label>
  <p><kbd>T</kbd> toca ou para o roteiro · <kbd>N</kbd> próxima · <kbd>B</kbd> anterior · <kbd>R</kbd> esconde este editor</p>`;

// controles de data: refletem o histórico sem redesenhar o editor inteiro
function rotData() {
  if (ed.hidden) return;
  const on = HIST.on && !!HIST.data;
  const botao = (acao, texto) => { const b = ed.querySelector(`[data-acao=${acao}]`); if (b.textContent !== texto) b.textContent = texto; };
  botao('modo', HIST.on ? 'Voltar ao vivo' : 'Abrir histórico');
  botao('play', HIST.playing ? 'Pausar' : 'Reproduzir');
  botao('tocar', tocando ? 'Parar o roteiro' : 'Tocar o roteiro');
  $('rHist').hidden = $('rData').hidden = !on;
  ed.querySelector('[data-acao=desfazer]').hidden = !ROT.reserva;
  if (on) {
    const r = $('rRange'); r.min = $('hRange').min; r.max = $('hRange').max;
    if (document.activeElement !== r) r.value = HIST.t;
    if (document.activeElement !== $('rData')) $('rData').value = new Date(HIST.t * 1000).toISOString().slice(0, 10);
    $('rVel').value = HIST.speed;
  }
  const dica = ROT.tipo === 'planeta' ? (S.planets.has(ROT.planeta) ? 'Clique em outro planeta para trocar o cartão.' : 'Clique num planeta do mapa para preencher o cartão.') : '';
  if ($('rDica').textContent !== dica) $('rDica').textContent = dica;
}
function rotForm() {
  for (const el of ed.querySelectorAll('[name]')) if (el.type === 'checkbox') el.checked = ROT[el.name]; else el.value = ROT[el.name];
  ed.querySelector('ol').innerHTML = ROT.cenas.map((c, n) => `<li class="${n === ROT.atual ? 'on' : ''}">
    <button data-acao="ir" data-n="${n}">${n + 1}. ${esc([CARTOES[c.tipo || ''] === 'Sem cartão' ? 'Mapa' : CARTOES[c.tipo], c.t ? histFmt.format(new Date(c.t * 1000)) : 'ao vivo'].join(' · '))}</button>
    <input type="number" data-dur="${n}" value="${c.dur}" min="1" step="0.1" title="Quantos segundos a cena fica na tela">s
    <button data-acao="regravar" data-n="${n}" title="Gravar o que está na tela por cima desta cena">&#8635;</button>
    <button data-acao="apagar" data-n="${n}" title="Apagar cena">&#10005;</button></li>`).join('');
  $('rMovs').innerHTML = ROT.movs.map((m, n) => `<li><b>${esc(nomeDe(m.k))}</b>
    <span>aos <input type="number" data-mov="${n}" data-campo="quando" value="${m.quando}" min="0" step="0.5">s, leva <input type="number" data-mov="${n}" data-campo="leva" value="${m.leva}" min="0.5" step="0.5">s</span>
    <label><input type="checkbox" data-mov="${n}" data-campo="etiqueta"${m.etiqueta ? ' checked' : ''}>Mostrar "Especulação"</label>
    <button data-acao="movFora" data-n="${n}" title="Desfazer">&#10005;</button></li>`).join('');
  $('rDrama').textContent = ROT.efeito ? `${ROT.efeito === 'ataque' ? 'Ataque em' : 'Mobilização para'} ${nomePlaneta(ROT.alvo)}. Salve como cena.` : 'Clique num planeta e depois num botão.';
  $('rSetas').innerHTML = ROT.setas.map((a, n) => `<li><b>${esc(a.para == null ? 'Cerco em ' + nomePlaneta(a.de) : nomePlaneta(a.de) + ' → ' + nomePlaneta(a.para))}</b>
    <span>aos <input type="number" data-seta="${n}" data-campo="quando" value="${a.quando}" min="0" step="0.5">s, leva <input type="number" data-seta="${n}" data-campo="leva" value="${a.leva}" min="0" step="0.5">s</span>
    <button data-acao="setaFora" data-n="${n}" title="Apagar">&#10005;</button></li>`).join('');
}
ed.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.dur) { if (+el.value > 0) { const c = ROT.cenas[+el.dataset.dur]; c.dur = +el.value; delete c.auto; rotSave(); } return; }
  if (el.type === 'checkbox' && el.dataset.mov) { ROT.movs[+el.dataset.mov].etiqueta = el.checked; rotSave(); return; }
  if (el.dataset.mov) { if (el.value !== '' && +el.value >= 0) { ROT.movs[+el.dataset.mov][el.dataset.campo] = +el.value; rotSave(); } return; }
  if (el.dataset.seta) { if (el.value !== '' && +el.value >= 0) { ROT.setas[+el.dataset.seta][el.dataset.campo] = +el.value; rotSave(); } return; }
  if (el.id === 'rRange') { camTween = null; histSeek(+el.value, true); }
  if (el.id === 'rVel') { HIST.speed = +el.value; passoTitulos(); }
  if (el.id === 'rData' && el.value) { camTween = null; histSeek(Date.parse(el.value + 'T12:00:00Z') / 1000, true); }
  if (!el.name) return;
  ROT[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
  if (el.name === 'tipo' && el.value === 'planeta') { ROT.planeta = S.selected ?? [...MARKS.keys()][0] ?? null; }
  rotSave(); rotPaint();
});
ed.addEventListener('click', (e) => {
  const b = e.target.closest('[data-acao]'); if (!b) return;
  const n = +b.dataset.n, a = b.dataset.acao;
  b.blur();
  if (estudioAcao(a)) return;
  if (a === 'ir') return irCena(n);
  if (a === 'modo') { if (HIST.on) histClose(); else histOpen(); return rotData(); }
  if (a === 'play') { $('hPlay').click(); return rotData(); }
  if (a === 'menos' || a === 'mais') { histSeek(HIST.t + (a === 'mais' ? HIST.speed : -HIST.speed), true); return rotData(); }
  if (a === 'movPor') { const p = S.planets.get(S.selected); relogio = null; novoMov($('rSub').value, p?.i ?? null, p ? [p.x, p.y] : toWorld(CXf(), CY())); }
  if (a === 'movFora') ROT.movs.splice(n, 1);
  if (a === 'ataque' || a === 'mobiliza') { const p = S.planets.get(S.selected); if (!p) return; ROT.efeito = a; ROT.alvo = p.i; view.tx = p.x; view.ty = p.y; view.tz = 5; relogio = performance.now(); }
  if (a === 'dramaVer') return void (ROT.efeito && (relogio = performance.now()));
  if (a === 'dramaTirar') { ROT.efeito = ''; ROT.alvo = null; }
  if (a === 'seta') return mira(mirando != null || S.selected == null ? null : S.selected);
  if (a === 'cerco') { if (S.selected == null) return; novaSeta(S.selected, null); }
  if (a === 'setaFora') ROT.setas.splice(n, 1);
  if (a === 'movVer') return void (relogio = performance.now());
  if (a === 'tocar') return tocar(!tocando);
  if (a === 'salvar') ROT.atual = ROT.cenas.push(cenaAtual()) - 1;
  if (a === 'regravar') { ROT.cenas[n] = { ...cenaAtual(), dur: ROT.cenas[n].dur }; ROT.atual = n; }
  if (a === 'apagar') { tocar(false); ROT.cenas.splice(n, 1); ROT.atual = -1; }
  rotSave(); rotForm();
});
ed.addEventListener('keydown', (e) => e.stopPropagation()); // digitar não dispara os atalhos do mapa
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mirando != null) { e.stopImmediatePropagation(); mira(null); } }, true);
$('rGuia').addEventListener('change', (e) => document.body.classList.toggle('guia', e.target.checked));

function rotEditor() {
  if (!vert()) { toggleVideo(true, true); ed.hidden = false; }
  else ed.hidden = !ed.hidden;
  document.body.classList.toggle('guia', !ed.hidden && $('rGuia').checked);
  rotForm(); narTexto();
}
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'r') rotEditor();
  else if (vert() && k === 't') tocar(!tocando);
  else if (k === 'escape' && tocando) tocar(false);
  else if (vert() && (k === 'n' || e.key === 'PageDown')) { e.preventDefault(); irCena(Math.min(ROT.cenas.length - 1, ROT.atual + 1)); }
  else if (vert() && (k === 'b' || e.key === 'PageUp')) { e.preventDefault(); irCena(Math.max(0, ROT.atual - 1)); }
});
/* ================= Estúdio: roteiro do dia, narração, capa e gravação ================= */
$('app').insertAdjacentHTML('beforeend', '<div id="guia"><i>Título e busca</i><i>Botões</i><i>Canal e legenda</i></div>');
for (const el of ed.querySelectorAll('.studio')) el.hidden = !window.hd?.exportar; // gravar e narrar só no app instalado

function narToca() {
  narPara();
  if (!NAR.buf || GRAV.sons) return; // na exportação a narração entra na mixagem
  const ac = somPronto(); ac.resume();
  NAR.no = ac.createBufferSource(); NAR.no.buffer = NAR.buf; NAR.no.connect(ac.destination);
  if (NAR.dest) NAR.no.connect(NAR.dest);
  NAR.no.start();
}
function narPara() { try { NAR.no?.stop(); } catch {} NAR.no = null; }
async function narCarrega(r) {
  NAR.buf = r ? await somPronto().decodeAudioData(new Uint8Array(r.dados).buffer) : null;
  NAR.nome = r ? r.nome : '';
  narTexto();
}
const narTexto = () => { $('rNar').textContent = NAR.buf ? `${NAR.nome} · ${Math.round(NAR.buf.duration)} s (cenas: ${Math.round(ROT.cenas.reduce((a, c) => a + c.dur, 0))} s)` : 'Nenhum áudio escolhido.'; };
window.hd?.narracao?.().then(narCarrega).catch(() => narTexto());
window.hd?.sons?.().then(sonsCarrega).catch(() => {});
window.hd?.onProgresso?.((p) => { const s = $('pausaTxt'); if (s) s.textContent = `${Math.round(p * 100)}% · o mapa volta quando terminar.`; });
narTexto();

// Marcar no ritmo: a narração toca e cada Espaço encerra a cena atual no tempo em que foi apertado.
let ritmo = null;
async function marcarRitmo() {
  if (ritmo) return fimRitmo();
  if (!ROT.cenas.length) return toast('Narração', 'Salve as cenas primeiro.');
  tocar(false); await irCena(0);
  ritmo = performance.now(); narToca();
  ed.querySelector('[data-acao=ritmo]').textContent = 'Próxima cena (Espaço) · Esc para';
}
function fimRitmo() {
  ritmo = null; narPara();
  ed.querySelector('[data-acao=ritmo]').textContent = 'Marcar as cenas no ritmo';
  rotForm(); narTexto();
}
function bateRitmo() {
  const agora = performance.now(), n = ROT.atual;
  if (!ROT.cenas[n]) return fimRitmo();
  ROT.cenas[n].dur = Math.max(1, Math.round((agora - ritmo) / 100) / 10); delete ROT.cenas[n].auto;
  ritmo = agora; rotSave();
  if (n < ROT.cenas.length - 1) irCena(n + 1); else fimRitmo();
}
window.addEventListener('keydown', (e) => {
  if (!ritmo || (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'Escape')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.key === 'Escape') fimRitmo(); else if (!e.repeat) bateRitmo();
}, true);

const diaDaGuerra = (t) => Math.floor(((t || Date.now() / 1000) - DAY1) / 86400) + 1;
async function roteiroDoDia() {
  if (HIST.on) histClose();
  const todos = [...S.planets.values()];
  if (!todos.length) return;
  const titulo = 'Relatório de guerra'; // o dia já está no cabeçalho
  const cena = (o) => ({ auto: true, titulo, fase: '', estado: 'andamento', tipo: '', texto: '', painel: false, planeta: null, movs: [], dur: 5, t: null, cam: [0, 0, 1], marcas: [], ...o });
  const noPlaneta = (p, o) => cena({ cam: [p.x, p.y, 5], marcas: [p.i], ...o });
  const batalhas = todos.filter((p) => p.campaign && !p.void).sort((a, b) => b.players - a.players);
  const total = todos.reduce((a, p) => a + p.players, 0);
  const cenas = [cena({ tipo: 'despacho', texto: `*${fmt.format(total)}* Helldivers em combate\n*${batalhas.length}* planetas em disputa`, dur: 4 })];
  if (S.assign.length) cenas.push(cena({ tipo: 'ordem', dur: 6 }));
  // o que mudou de dono no último dia do arquivo da comunidade, que atrasa alguns dias: a cena diz a data
  try {
    const D = await carregaHist();
    const ROTULO = { 'planet won': 'Libertado', 'defense won': 'Defendido', 'invasion won': 'Defendido', 'defense lost': 'Perdido', 'invasion lost': 'Perdido', 'planet flip': 'Perdido' };
    const ate = D.events[D.events.length - 1][1];
    const mudou = D.events.filter((e) => e[1] > ate - 86400).flatMap((e) => e[3]).filter((l) => ROTULO[l[0]] && l[2]?.length)
      .map((l) => `${ROTULO[l[0]]}: *${pname(l[2][0])}*`);
    if (mudou.length) cenas.push(cena({ tipo: 'despacho', texto: `No dia ${new Date(ate * 1000).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}\n` + [...new Set(mudou)].slice(-4).join('\n') }));
  } catch {}
  const defesas = batalhas.filter((p) => p.kind === 'defesa'), ataques = batalhas.filter((p) => p.kind !== 'defesa');
  for (const p of [...defesas.slice(0, 2), ...ataques].slice(0, 3)) {
    cenas.push(noPlaneta(p, { tipo: 'planeta', planeta: p.i, texto: p.kind === 'defesa' ? `*${p.name}* está sob ataque` : `Ofensiva em *${p.name}*` }));
  }
  const dss = S.planets.get(S.status?.spaceStations?.[0]?.planetIndex);
  if (dss) cenas.push(noPlaneta(dss, { tipo: 'dss' }));
  // as suas cenas (e as geradas que você mexeu) vão se somando na reserva: nunca são jogadas fora
  const reserva = ROT.reserva || [], ja = new Set(reserva.map((c) => JSON.stringify(c)));
  const suas = [...reserva, ...ROT.cenas.filter((c) => !c.auto && !ja.has(JSON.stringify(c)))];
  ROT.reserva = suas.length ? suas : null;
  ROT.cenas = cenas; rotSave(); tocar(false); irCena(0);
}

function estudioAcao(a) {
  if (a === 'dia') roteiroDoDia();
  else if (a === 'desfazer') { [ROT.cenas, ROT.reserva] = [ROT.reserva, ROT.cenas.some((c) => !c.auto) ? ROT.cenas : null]; ROT.atual = -1; rotSave(); rotForm(); }
  else if (a === 'narEscolher') window.hd.narracaoEscolher().then((r) => r && narCarrega(r)).catch(() => toast('Narração', 'Não consegui abrir esse áudio.'));
  else if (a === 'sonsEscolher') window.hd.sonsEscolher().then(sonsCarrega).catch(() => toast('Sons', 'Não consegui ler essa pasta.'));
  else if (a === 'narTirar') window.hd.narracaoTirar().then(() => narCarrega(null));
  else if (a === 'ritmo') marcarRitmo();
  else if (a === 'exportar') publicar(a, () => window.hd.exportar(), 'Gravando o vídeo…');
  else if (a === 'rascunho') publicar(a, () => window.hd.exportar(true), 'Gravando o rascunho…');
  else if (a === 'capa') publicar(a, () => window.hd.capa({ cam: [view.tx, view.ty, view.tz], t: HIST.on ? HIST.t : null, planeta: S.selected ?? [...MARKS.keys()][0] ?? null, titulo: ROT.capa || ROT.titulo }), 'Montando a capa…');
  else return false;
  return true;
}
async function publicar(acao, fazer, aviso) {
  if (acao !== 'capa' && !ROT.cenas.length) return toast('Vídeo', 'Salve pelo menos uma cena antes de exportar.');
  tocar(false); rotSave();
  const b = ed.querySelector(`[data-acao=${acao}]`), antes = b.textContent;
  b.disabled = true; b.textContent = aviso;
  pausado = true; $('app').insertAdjacentHTML('beforeend', `<div id="pausa">${esc(aviso)}<small id="pausaTxt">O mapa volta quando terminar.</small>${acao === 'capa' ? '' : '<button class="key" id="pausaCancelar">Cancelar</button>'}</div>`);
  $('pausaCancelar')?.addEventListener('click', () => window.hd.cancelar());
  try {
    const f = await fazer();
    if (f) toast('Arquivo salvo', f);
  } catch (e) { toast('Não deu certo', e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')); }
  pausado = false; $('pausa')?.remove();
  b.disabled = false; b.textContent = antes;
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function prepara() {
  for (let n = 0; (!S.planets.size || S.firstLoad) && n < 200; n++) await espera(150);
  if (!S.planets.size) throw new Error('O mapa não carregou a tempo.');
  document.body.classList.add('gravando');
  toggleVideo(true, true); ed.hidden = true; S.selected = S.hover = null;
}
const aponta = (cam) => { camTween = null; view.x = view.tx = cam[0]; view.y = view.ty = cam[1]; view.z = view.tz = cam[2]; };
const noHistorico = async (t) => { if (t) { await histOpen(); histSeek(t, true); } else if (HIST.on) histClose(); };
const marca = (lista) => { MARKS.clear(); for (const i of lista) MARKS.set(i, performance.now()); };

// deixa o mapa parado na primeira cena, com tudo baixado
async function preparaRoteiro() {
  await prepara();
  const c = ROT.cenas[0];
  if (ROT.cenas.some((v) => v.t)) await histOpen();
  await noHistorico(c.t);
  aponta(c.cam); marca(c.marcas);
  Object.assign(ROT, { titulo: c.titulo, fase: c.fase, estado: c.estado, tipo: '', texto: '', painel: false, movs: [] });
  await narCarrega(await window.hd.narracao());
  await sonsCarrega(await window.hd.sons());
  for (const v of ROT.cenas) prebaixa(arteBioma(S.planets.get(v.planeta)?.meta?.[2]));
  prebaixa(ARTE_DSS);
  await espera(5000); // ícones, texturas e fundos chegam
}

// os sons anotados, cada um no seu instante, e a narração desde o começo
function mixar(sons, segundos) {
  const ac = new OfflineAudioContext(2, Math.ceil(segundos * 48000), 48000);
  const kit = jumpKit(ac), vol = ac.createGain(); vol.gain.value = 0.8; kit.out.connect(vol).connect(ac.destination);
  const fonte = (buf, saida, em) => { const no = ac.createBufferSource(); no.buffer = buf; no.connect(saida); no.start(em); return no; };
  const anterior = {}; // como no toca(): o som novo corta o anterior de mesmo nome
  for (const s of sons) {
    if (s.salto) for (const [at, far] of s.salto) jumpBoom(ac, kit, s.t + at, far, s.leave);
    else { anterior[s.nome]?.stop(s.t); anterior[s.nome] = fonte(SONS[s.nome].buf, vol, s.t); }
  }
  if (NAR.buf) fonte(NAR.buf, ac.destination, 0);
  return ac.startRendering();
}

const carregaScript = (src) => new Promise((ok, nao) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => nao(new Error('Não abriu ' + src)); document.head.append(s); });

// chamadas pela janela escondida de gravação (estudio.js)
window.hdEstudio = {
  // 60 fps de verdade: o relógio (relogio.js) só anda um quadro por vez, depois que o anterior foi fotografado
  async gravar() {
    await carregaScript('mediabunny.min.js'); // só esta janela precisa
    await preparaRoteiro();
    const M = window.Mediabunny, saida = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
    const video = new M.VideoSampleSource({ codec: 'avc', bitrate: 12e6 }), audio = new M.AudioBufferSource({ codec: 'aac', bitrate: 192e3 });
    saida.addVideoTrack(video, { frameRate: 60 }); saida.addAudioTrack(audio);
    await saida.start();
    const total = ROT.cenas.reduce((a, c) => a + c.dur, 0) * 60 + 24;
    window.__relogio.manual();
    GRAV.sons = []; GRAV.t0 = performance.now();
    tocar(true);
    let n = 0;
    for (let sobra = 24; tocando || sobra-- > 0; n++) {
      await window.__relogio.quadro();
      const quadro = new M.VideoSample(await window.hd.foto(Math.min(1, n / total)), { format: 'BGRX', codedWidth: 1080, codedHeight: 1920, timestamp: n / 60, duration: 1 / 60 });
      await video.add(quadro); // segura quando o codificador fica para trás
      quadro.close();
    }
    window.__relogio.solta();
    await audio.add(await mixar(GRAV.sons, n / 60));
    await saida.finalize();
    return new Uint8Array(saida.target.buffer);
  },
  // rascunho: grava a janela em tempo real, rápido e a ~30 fps
  async rascunho() {
    // o pedido de captura precisa vir antes de qualquer espera longa
    const tela = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, width: 1080, height: 1920 } });
    await preparaRoteiro();
    const ac = somPronto(); await ac.resume();
    NAR.dest = ac.createMediaStreamDestination(); SOM.vol.connect(NAR.dest);
    tela.addTrack(NAR.dest.stream.getAudioTracks()[0]);
    const tipo = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(tela, { mimeType: tipo, videoBitsPerSecond: 12e6 }), partes = [];
    rec.ondataavailable = (e) => partes.push(e.data);
    rec.start(1000);
    tocar(true);
    while (tocando) await espera(100);
    await espera(400);
    const fim = new Promise((ok) => (rec.onstop = ok)); rec.stop(); await fim;
    return new Uint8Array(await new Blob(partes).arrayBuffer());
  },
  async capa(o) {
    await prepara();
    await noHistorico(o.t);
    Object.assign(ROT, { titulo: '', tipo: '', texto: '', painel: false, movs: [] });
    aponta(o.cam); marca(o.planeta != null ? [o.planeta] : []);
    const p = S.planets.get(o.planeta);
    $('app').insertAdjacentHTML('beforeend', `<div id="capaTitulo"><small>Dia ${diaDaGuerra(o.t)}${p ? ' · ' + esc(p.name) : ''}</small><b>${esc(o.titulo || p?.name || 'Guerra Galáctica')}</b></div>`);
    await espera(4000);
  },
};

for (const b of document.querySelectorAll('[data-rot]')) b.addEventListener('click', rotEditor);
rotForm();

start();
}
