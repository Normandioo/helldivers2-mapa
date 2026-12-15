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

const falhar = (e) => { console.error('FALHOU:', e.message || e); app.exit(1); };
process.on('uncaughtException', falhar);
setTimeout(() => falhar('o teste não terminou em 3 min'), 180000);

const DADOS = {
  'WarSeason/current/WarID': { id: 801 },
  'WarSeason/801/WarInfo': { planetInfos: [0, 1].map((i) => ({ index: i, sector: i, maxHealth: 1e6, position: { x: i * 0.2, y: 0 }, waypoints: [] })), planetRegions: [] },
  'WarSeason/801/Status': { time: 1000, planetStatus: [0, 1].map((i) => ({ index: i, owner: i + 1, health: 5e5, players: i * 4321, regenPerSecond: 1 })), campaigns: [{ id: 1, planetIndex: 1, race: 2 }], planetEvents: [] },
};

// tudo que o processo principal carrega precisa ir no instalador
const { build } = require('../package.json');
for (const f of ['main.js', 'preload.js', ...['main', 'estudio', 'upstream'].flatMap((n) => [...fs.readFileSync(path.join(__dirname, '..', n + '.js'), 'utf8').matchAll(/require\('\.\/(\w+)'\)/g)].map((m) => m[1] + '.js'))]) {
  assert(build.files.includes(f), `${f} não está em build.files`);
}

const servidor = http.createServer((q, r) => r.end(JSON.stringify(DADOS[q.url.slice(1)] || null)));
servidor.listen(0, '127.0.0.1', () => {
  process.env.HD_UPSTREAM = `http://127.0.0.1:${servidor.address().port}/`;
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
