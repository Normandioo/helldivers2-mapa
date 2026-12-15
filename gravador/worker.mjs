// Grava a guerra a cada 5 minutos na Cloudflare (Workers + D1), com o PC desligado. Instalação em LEIA.md.
const API = 'https://api.live.prod.thehelldiversgame.com/api/';

async function pega(caminho) {
  const r = await fetch(API + caminho, { headers: { 'User-Agent': 'helldivers-mapa', 'Accept-Language': 'pt-BR' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${caminho}: HTTP ${r.status}`);
  return r.json();
}

// gzip em base64: texto sai do banco sem a Cloudflare gastar CPU convertendo
async function compacta(texto) {
  const u = new Uint8Array(await new Response(new Blob([texto]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  let b = '';
  for (let i = 0; i < u.length; i += 8192) b += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(b);
}

export async function amostra(t) {
  const guerra = (await pega('WarSeason/current/WarID')).id;
  const [status, ordens] = await Promise.all([pega(`WarSeason/${guerra}/Status`), pega(`v2/Assignment/War/${guerra}`)]);
  // planeta: [índice, dono, vida, helldivers, regeneração por segundo] e, uma vez por hora, a posição
  const comPosicao = t % 3600 < 300;
  status.planetStatus = status.planetStatus.map((p) => [p.index, p.owner, p.health, p.players, p.regenPerSecond, ...comPosicao ? [p.position.x, p.position.y] : []]);
  delete status.globalEvents; // textos longos; o NewsFeed do jogo já guarda os despachos
  return { guerra, status, ordens };
}

// shortcut: nada é apagado; são ~600 MB por ano e um banco D1 grátis leva 500 MB. Antes de ~9 meses, ralear o antigo ou abrir outro banco.
export default {
  async scheduled(_evento, env) {
    const t = Math.floor(Date.now() / 1000);
    const a = await amostra(t);
    await env.DB.prepare('INSERT OR REPLACE INTO amostra (t, guerra, dados) VALUES (?, ?, ?)').bind(t, a.guerra, await compacta(JSON.stringify(a))).run();
  },
  // GET /historico?desde=<s>&ate=<s>&passo=<s>: uma amostra por intervalo de passo, até 500 por pedido (continue de onde parou com desde)
  async fetch(pedido, env) {
    const u = new URL(pedido.url);
    if (pedido.method !== 'GET' || u.pathname !== '/historico') return new Response('não encontrado', { status: 404 });
    const desde = Number(u.searchParams.get('desde')) || 0;
    const ate = Number(u.searchParams.get('ate')) || 9e9;
    const passo = Math.max(300, Math.floor(Number(u.searchParams.get('passo'))) || 1800);
    const { results } = await env.DB.prepare('SELECT MIN(t) AS t, guerra, dados FROM amostra WHERE t > ?1 AND t <= ?3 GROUP BY CAST(t / ?2 AS INTEGER) ORDER BY t LIMIT 500').bind(desde, passo, ate).all();
    return Response.json({ amostras: results }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  },
};
