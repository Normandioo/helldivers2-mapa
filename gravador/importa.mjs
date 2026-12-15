// Importação única dos dias que o gravador perdeu: converte fotos do repositório sebsebmc/helldivers-history
// para o formato das amostras e escreve um .sql para o D1. Uso: node importa.mjs saida.sql <sha>...
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const [saida, ...shas] = process.argv.slice(2);
if (!saida || !shas.length) throw new Error('uso: node importa.mjs saida.sql <sha>...');
const REPO = 'sebsebmc/helldivers-history';
const INICIO = 1706040313; // WarInfo.startDate: o relógio da guerra conta segundos a partir daqui
const DONO = { Humans: 1, Terminids: 2, Automaton: 3, Illuminate: 4 };
const unix = (iso) => Math.floor(Date.parse(iso) / 1000);

async function json(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'helldivers-mapa' } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

const linhas = [];
for (const sha of shas) {
  const c = await json(`https://api.github.com/repos/${REPO}/commits/${sha}`);
  const t = unix(c.commit.committer.date);
  const f = await json(`https://raw.githubusercontent.com/${REPO}/${sha}/801_full_v1.json`);
  if (!f.planets?.length) throw new Error(`${sha}: foto sem planetas`);
  const guerra = 801;
  const status = {
    time: t - INICIO,
    planetStatus: f.planets.map((p) => [p.index, DONO[p.currentOwner], p.health, p.statistics?.playerCount ?? 0, p.regenPerSecond, p.position.x, p.position.y]),
    campaigns: f.campaigns.map((k) => ({ id: k.id, planetIndex: k.planet.index, type: k.type, count: k.count, race: DONO[k.faction] })),
    planetEvents: f.planets.filter((p) => p.event).map((p) => ({ id: p.event.id, planetIndex: p.index, eventType: p.event.eventType, race: DONO[p.event.faction], health: p.event.health, maxHealth: p.event.maxHealth, startTime: unix(p.event.startTime) - INICIO, expireTime: unix(p.event.endTime) - INICIO, campaignId: p.event.campaignId, jointOperationIds: p.event.jointOperationIds })),
    planetAttacks: f.planets.flatMap((p) => (p.attacking || []).map((alvo) => ({ source: p.index, target: alvo }))),
  };
  // o repositório só traz o título em inglês, e as ordens antigas vêm com o título genérico: nesse caso fica "Ordem Principal"
  const ordens = (f.assignments || []).map((a) => { const t = a.title?.['en-US'] || ''; return { setting: { overrideTitle: /^major order$/i.test(t) ? 'Ordem Principal' : t } }; });
  const dados = gzipSync(JSON.stringify({ guerra, status, ordens })).toString('base64');
  linhas.push(`INSERT OR REPLACE INTO amostra (t, guerra, dados) VALUES (${t}, ${guerra}, '${dados}');`);
  console.log(sha, new Date(t * 1000).toISOString(), `${f.planets.length} planetas, ${status.planetEvents.length} defesas, ${(dados.length / 1024).toFixed(1)} KB`);
}
writeFileSync(saida, linhas.join('\n') + '\n');
