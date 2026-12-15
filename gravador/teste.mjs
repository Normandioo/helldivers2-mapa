// node gravador/teste.mjs — grava uma amostra real num SQLite em memória (no lugar do D1) e lê de volta.
import assert from 'node:assert';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
import gravador from './worker.mjs';

const db = new DatabaseSync(':memory:');
db.exec(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
const env = { DB: { prepare: (sql) => ({ bind: (...a) => {
  const q = db.prepare(sql), p = sql.includes('?1') ? [Object.fromEntries(a.map((v, i) => ['?' + (i + 1), v]))] : a;
  return { run: async () => q.run(...p), all: async () => ({ results: q.all(...p) }) };
} }) } };

await gravador.scheduled({}, env);
const ler = async (q) => (await gravador.fetch(new Request('http://x/historico' + q), env)).json();
const { amostras } = await ler('?desde=0');
assert.equal(amostras.length, 1);
const a = JSON.parse(zlib.gunzipSync(Buffer.from(amostras[0].dados, 'base64')));
assert(a.status.planetStatus.length > 200 && a.status.planetStatus[0].length >= 5);
assert(Array.isArray(a.ordens));
assert.equal((await ler('?desde=' + amostras[0].t)).amostras.length, 0);
assert.equal((await ler('?desde=0&ate=' + (amostras[0].t - 1))).amostras.length, 0);
assert.equal((await gravador.fetch(new Request('http://x/outro'), env)).status, 404);

// raleio: 24 amostras de 5 em 5 minutos viram 2 quando o passo é de 1 hora
for (let i = 0; i < 24; i++) db.prepare('INSERT INTO amostra VALUES (?, 801, ?)').run(3600 + i * 300, 'x');
assert.equal((await ler('?desde=1&passo=3600')).amostras.filter((x) => x.dados === 'x').length, 2);

console.log('OK: gravou e leu', a.status.planetStatus.length, 'planetas,', amostras[0].dados.length, 'bytes por amostra,', a.status.campaigns.length, 'campanhas');
