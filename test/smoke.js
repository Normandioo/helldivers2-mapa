// Abre o app de verdade sem mostrar a janela, com um servidor falso no lugar da API, e espera o mapa carregar.
// Roda antes de publicar (npm test): um erro em main.js ou app.js não pode chegar aos apps instalados.
const { app, dialog } = require('electron');
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hd-teste-'));
app.setPath('userData', tmp); // não mexe nos dados do app instalado
process.env.HD_TESTE = '1';
process.env.HD_HIST_DIR = tmp;
// histórico falso: A1-1-1 nunca sai da lista, A1-1-2 vale do dia 20 ao 22
const D0 = 1707382800, dia = (n) => D0 + n * 86400;
const ordem = (id, nome) => `${id}, ${id} ${nome}, Liberate`;
const evento = (eind, d, mo, type, text, planet = [], faction = 1) => ({ eind, timestamp: dia(d), mo, log: [{ type, faction, planet, text }] });
// o arquivo para há 2 dias; depois o gravador viu o planeta 1 cair e o planeta 0 ser defendido
const agora = Math.floor(Date.now() / 1000), hoje = (agora - D0) / 86400;
const amostra = (t, donos, planetEvents) => ({ t, dados: require('zlib').gzipSync(JSON.stringify({ status: { planetStatus: donos.map((o, i) => [i, o, 5e5, 10, 1]), planetEvents }, ordens: [] })).toString('base64') });
const AMOSTRAS = [amostra(agora - 90000, [1, 1], [{ planetIndex: 0, race: 3 }]), amostra(agora - 80000, [1, 2], [])];
fs.writeFileSync(path.join(tmp, 'historydata.json'), JSON.stringify({ timestamps: [0, 20, 22, 30, hoje - 2].map(dia), events: [
  evento(0, 0, ordem('A1-1-1', 'ORDEM PRESA'), 'Major Order Start', 'A1-1-1 ORDEM PRESA is issued'),
  evento(1, 20, ordem('A1-1-1', 'ORDEM PRESA') + ',' + ordem('A1-1-2', 'ORDEM CERTA'), 'Major Order Start', 'A1-1-2 ORDEM CERTA is issued'),
  evento(2, 22, ordem('A1-1-1', 'ORDEM PRESA'), 'Major Order Won', 'A1-1-2 ORDEM CERTA is won'),
  evento(3, 30, null, 'planet won', '', [[0, 1]], 0)] }));
fs.writeFileSync(path.join(tmp, 'gstates.json'), require('zlib').deflateSync(JSON.stringify({ gstate: { 1: [{ eind: 0, t: 32, pl: 70 }, { eind: 3, t: 16 }] }, links: {} })));

const falhar = (e) => { console.error('FALHOU:', e.message || e); app.exit(1); };
process.on('uncaughtException', falhar);
setTimeout(() => falhar('o teste não terminou em 3 min'), 180000);

const DADOS = {
  'WarSeason/current/WarID': { id: 801 },
  'WarSeason/801/WarInfo': { planetInfos: [0, 1].map((i) => ({ index: i, sector: i, maxHealth: 1e6, position: { x: i * 0.2, y: 0 }, waypoints: [] })), planetRegions: [] },
  'WarSeason/801/Status': { time: 9.1e6, planetStatus: [0, 1].map((i) => ({ index: i, owner: i + 1, health: 5e5, players: i * 4321, regenPerSecond: 1 })), campaigns: [{ id: 1, planetIndex: 1, race: 2 }], planetEvents: [] },
};

// tudo que o processo principal carrega precisa ir no instalador
const { build } = require('../package.json');
for (const f of ['main.js', 'preload.js', ...['main', 'estudio', 'upstream'].flatMap((n) => [...fs.readFileSync(path.join(__dirname, '..', n + '.js'), 'utf8').matchAll(/require\('\.\/(\w+)'\)/g)].map((m) => m[1] + '.js'))]) {
  assert(build.files.includes(f), `${f} não está em build.files`);
}

// como a API de verdade: 10 despachos por pedido, dos mais antigos para os mais novos
const DESPACHOS = Array.from({ length: 25 }, (_, i) => ({ id: i, published: 9e6 + i * 3600, message: 'despacho ' + i }));
const servidor = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), de = Number(u.searchParams.get('fromTimestamp')) || 0;
  if (u.pathname === '/gravador') return r.end(JSON.stringify({ amostras: AMOSTRAS.filter((a) => a.t > +u.searchParams.get('desde') && a.t <= +u.searchParams.get('ate')) }));
  r.end(JSON.stringify(u.pathname === '/NewsFeed/801' ? DESPACHOS.filter((x) => x.published > de).slice(0, 10) : DADOS[u.pathname.slice(1)] || null));
});
servidor.listen(0, '127.0.0.1', () => {
  process.env.HD_UPSTREAM = `http://127.0.0.1:${servidor.address().port}/`;
  process.env.HD_REC = process.env.HD_UPSTREAM + 'gravador';
  let principal;
  app.on('browser-window-created', (_e, win) => {
    const wc = win.webContents;
    wc.on('console-message', (e, level, msg) => { const m = String(msg ?? e.message); if (/Uncaught/.test(m)) falhar(m); });
    if (principal) return; // a janela de gravação só tem o console conferido
    principal = win;
    wc.once('did-finish-load', async () => {
      const ler = () => wc.executeJavaScript("[liveText.textContent, totalPlayers.textContent]");
      let v = await ler();
      while (v[0] !== 'Ao vivo' || v[1].replace(/\D/g, '') !== '4321') { await new Promise((ok) => setTimeout(ok, 250)); v = await ler(); }
      assert(!win.isVisible(), 'a janela apareceu');
      console.log('OK: o mapa carregou');
      while (!(await wc.executeJavaScript('news.textContent')).includes('despacho')) await new Promise((ok) => setTimeout(ok, 100));
      assert(/despacho 24(?!\d)/.test(await wc.executeJavaScript('news.firstElementChild.textContent')), 'o despacho mais novo não apareceu');
      console.log('OK: os despachos são os mais novos');
      const ordemNo = (n) => wc.executeJavaScript(`hRange.value = ${dia(n)}; hRange.dispatchEvent(new Event('input')); hsMo.textContent`);
      await wc.executeJavaScript('histOpen.click()');
      while (!/^DIA/.test(await wc.executeJavaScript('hsDay.textContent'))) await new Promise((ok) => setTimeout(ok, 100));
      assert.deepStrictEqual([await ordemNo(5), await ordemNo(21), await ordemNo(25)], ['ORDEM PRESA', 'ORDEM CERTA', '']);
      await wc.executeJavaScript('hExit.click()');
      console.log('OK: a ordem do histórico é a do dia');
      // resumo da ausência: 3 dias fora, depois de abrir de novo
      assert(await wc.executeJavaScript('drawer.hidden'), 'o resumo abriu sem ausência');
      await wc.executeJavaScript(`localStorage.setItem('hd-visto-v1', ${agora - 3 * 86400})`);
      wc.reload(); await new Promise((ok) => wc.once('did-finish-load', ok));
      while (!(await wc.executeJavaScript("document.getElementById('resumo').textContent"))) await new Promise((ok) => setTimeout(ok, 100));
      const linhas = (id) => wc.executeJavaScript(`[...document.querySelectorAll('#${id} li')].map((l) => l.textContent)`);
      const mudou = (await linhas('resumo')).filter((t) => /Perdido|Defendido|Libertado/.test(t));
      assert(mudou.length === 2 && mudou.some((t) => /Perdidocontra Terminídeos/.test(t)) && mudou.some((t) => /Defendidocontra Autômatos/.test(t)), 'resumo errado: ' + mudou);
      await wc.executeJavaScript('verOrdens.click()'); await new Promise((ok) => setTimeout(ok, 100));
      assert(/ORDEM CERTACumprida/.test((await linhas('ordens')).join()), 'ordens erradas');
      await wc.executeJavaScript("document.querySelector('#ordensFiltro [data-v=falha]').click()");
      assert.deepStrictEqual(await linhas('ordens'), ['Nenhuma ordem.']);
      await wc.executeJavaScript("closeDrawer.click(); document.querySelector('#fronts li').click()"); await new Promise((ok) => setTimeout(ok, 300));
      const placar = await wc.executeJavaScript("[...document.querySelectorAll('#detailBody .placar b')].map((b) => b.textContent).join()");
      assert.strictEqual(placar, '1,0,1', 'ficha errada: ' + placar);
      await wc.executeJavaScript('closeDetail.click()');
      console.log('OK: resumo, ordens e ficha do planeta');
      // shortcut: só fora do CI, onde o codificador H.264 não foi testado; ligar lá depois de conferir
      if (!process.env.CI) {
        const video = path.join(tmp, 'teste.mp4');
        dialog.showSaveDialog = async () => ({ filePath: video });
        const cena = { titulo: 'Teste', fase: '', estado: 'andamento', tipo: '', texto: '', painel: false, planeta: null, efeito: '', alvo: null, cam: [0, 0, 1], marcas: [], movs: [], setas: [], dur: 1 };
        await wc.executeJavaScript(`localStorage.setItem('hd-roteiro-v1', ${JSON.stringify(JSON.stringify({ movs: [], setas: [], cenas: [cena] }))})`);
        await wc.executeJavaScript('window.hd.exportar()').catch(falhar);
        assert(fs.statSync(video).size > 1e5, 'o vídeo exportado saiu vazio');
        console.log('OK: exportou o vídeo');
      }
      app.exit(0);
    });
  });
  require('../main.js');
});
