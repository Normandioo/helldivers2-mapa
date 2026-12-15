// Vídeo, capa e narração. A gravação roda numa segunda janela escondida, em 1080×1920, sem mexer na que está aberta.
const { BrowserWindow, ipcMain, dialog, app, session } = require('electron');
const fs = require('fs');
const path = require('path');

module.exports = (janela, preload) => {
  const guardada = () => path.join(app.getPath('userData'), 'narracao.txt'); // só o caminho do áudio escolhido
  const ler = (f) => ({ nome: path.basename(f), dados: fs.readFileSync(f) });
  ipcMain.handle('hd:narracao', () => { try { return ler(fs.readFileSync(guardada(), 'utf8')); } catch { return null; } });
  ipcMain.handle('hd:narracaoTirar', () => fs.rmSync(guardada(), { force: true }));
  ipcMain.handle('hd:narracaoEscolher', async () => {
    const r = await dialog.showOpenDialog(janela(), { title: 'Escolher a narração', properties: ['openFile'], filters: [{ name: 'Áudio', extensions: ['mp3', 'wav', 'm4a', 'ogg', 'opus', 'aac', 'flac'] }] });
    if (r.canceled) return null;
    fs.writeFileSync(guardada(), r.filePaths[0]);
    return ler(r.filePaths[0]);
  });

  // Sons do usuário: uma pasta dele com um arquivo por momento. Áudio do jogo não vem no app.
  const NOMES = ['zoom-out', 'zoom-in', 'clique', 'cartao', 'conquista'];
  const pastaSons = () => path.join(app.getPath('userData'), 'sons.txt');
  const lerSons = (pasta) => {
    const sons = {};
    for (const f of fs.readdirSync(pasta)) {
      const m = f.toLowerCase().match(/^(.*)\.(wav|mp3|ogg|m4a|opus|flac|aac)$/);
      if (m && NOMES.includes(m[1])) sons[m[1]] = fs.readFileSync(path.join(pasta, f));
    }
    return { pasta, sons };
  };
  ipcMain.handle('hd:sons', () => { try { return lerSons(fs.readFileSync(pastaSons(), 'utf8')); } catch { return null; } });
  ipcMain.handle('hd:sonsEscolher', async () => {
    const r = await dialog.showOpenDialog(janela(), { title: 'Escolher a pasta dos sons', properties: ['openDirectory'] });
    if (r.canceled) return null;
    fs.writeFileSync(pastaSons(), r.filePaths[0]);
    return lerSons(r.filePaths[0]);
  });

  const CANCELADA = 'Gravação cancelada.';
  let ocupado = false, parar = null;
  ipcMain.handle('hd:cancelar', () => parar?.());
  // quadros: a página recebe o relógio manual e pede uma foto por quadro
  async function estudio(fazer, { quadros = false, tempoReal = false } = {}) {
    if (ocupado) throw new Error('Já existe uma gravação em andamento.');
    ocupado = true;
    let w, limite;
    const dono = janela(), fechou = () => parar?.();
    try {
      const falha = new Promise((_, nao) => { parar = (m = CANCELADA) => nao(new Error(m)); });
      dono.once('closed', fechou); // fechar o app no meio não pode deixar a gravação presa escondida
      const dados = await dono.webContents.executeJavaScript('JSON.stringify(localStorage)'); // cenas e preferências
      const ses = session.fromPartition('estudio'); // sessão separada: o zoom daqui não vaza para a janela aberta
      ses.setDisplayMediaRequestHandler((req, cb) => cb({ video: req.frame })); // grava só a própria janela
      w = new BrowserWindow({ show: false, frame: false, enableLargerThanScreen: true, width: 1080, height: 1920, useContentSize: true,
        webPreferences: { preload, contextIsolation: true, nodeIntegration: false, sandbox: true, offscreen: true, backgroundThrottling: false, partition: 'estudio', autoplayPolicy: 'no-user-gesture-required' } });
      w.setContentSize(1080, 1920); // no construtor o Windows limita ao tamanho da tela
      w.webContents.setFrameRate(quadros ? 60 : 30);
      // se travar, o mapa não pode ficar em "Gravando" para sempre; na gravação quadro a quadro o prazo recomeça a cada foto
      const cenas = JSON.parse(JSON.parse(dados)['hd-roteiro-v1'] || '{}').cenas || [];
      const prazo = (tempoReal ? cenas.reduce((a, c) => a + (+c.dur || 5), 0) * 1000 : 0) + 5 * 60e3;
      limite = setTimeout(() => parar('A gravação travou e foi cancelada.'), prazo);
      w.webContents.ipc.handle('hd:foto', async (_e, p) => {
        limite.refresh();
        if (!dono.isDestroyed()) dono.webContents.send('hd:progresso', p);
        let img = await w.webContents.capturePage();
        if (img.getSize().width !== 1080) img = img.resize({ width: 1080, height: 1920 }); // tela com zoom do Windows
        return img.toBitmap();
      });
      return await Promise.race([falha, (async () => {
        const pagina = path.join(__dirname, 'renderer', 'index.html');
        await w.loadFile(pagina);
        await w.webContents.executeJavaScript(`localStorage.clear(); for (const [k, v] of Object.entries(${dados})) localStorage.setItem(k, v)`);
        await w.loadFile(pagina, quadros ? { query: { gravar: '1' } } : {});
        w.webContents.setZoomFactor(2); // 540×960 na página, como no vídeo em pé
        return fazer(w);
      })()]);
    } finally {
      clearTimeout(limite);
      if (!dono.isDestroyed()) dono.removeListener('closed', fechou);
      if (w && !w.isDestroyed()) w.destroy();
      parar = null; ocupado = false;
    }
  }

  const destino = async (title, nome, ext) => {
    const r = await dialog.showSaveDialog(janela(), { title, defaultPath: path.join(app.getPath(ext === 'mp4' ? 'videos' : 'pictures'), `${nome}-${new Date().toLocaleDateString('sv')}.${ext}`), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    return r.canceled ? null : r.filePath;
  };
  ipcMain.handle('hd:exportar', async (_e, rascunho) => {
    const f = await destino('Salvar o vídeo', 'guerra-galactica', 'mp4');
    if (!f) return null;
    try {
      fs.writeFileSync(f, await estudio((w) => w.webContents.executeJavaScript(`hdEstudio.${rascunho ? 'rascunho' : 'gravar'}()`, true), { quadros: !rascunho, tempoReal: !!rascunho }));
    } catch (e) { if (e.message === CANCELADA) return null; throw e; }
    return f;
  });
  ipcMain.handle('hd:capa', async (_e, o) => {
    const f = await destino('Salvar a capa', 'capa', 'png');
    if (!f) return null;
    await estudio(async (w) => {
      await w.webContents.executeJavaScript(`hdEstudio.capa(${JSON.stringify(o)})`, true);
      fs.writeFileSync(f, (await w.webContents.capturePage()).toPNG());
    });
    return f;
  });
};
