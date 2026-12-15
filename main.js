const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { getWar } = require('./upstream');
process.env.HD_CACHE_DIR = process.env.HD_CACHE_DIR || app.getPath('userData');

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#000000',
    title: 'Mapa da Guerra Galáctica',
    show: !process.env.HD_TESTE, // npm test abre sem aparecer
    icon: path.join(__dirname, 'renderer', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.on('will-navigate', (e) => e.preventDefault()); // a ponte window.hd é só para a tela do app
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
}

ipcMain.handle('hd:get', async (_e, p) => {
  try {
    return { ok: true, ...(await getWar(String(p))) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});
ipcMain.handle('hd:version', () => app.getVersion());
require('./estudio')(() => win, path.join(__dirname, 'preload.js'));

/* Atualização automática: procura versões novas nas Releases do GitHub,
   baixa em segundo plano e instala ao reiniciar. */
function setupUpdates() {
  if (!app.isPackaged) return;
  let autoUpdater;
  try {
    ({ autoUpdater } = require('electron-updater'));
  } catch {
    return;
  }
  const send = (state, extra = {}) => win && !win.isDestroyed() && win.webContents.send('hd:update', { state, ...extra });
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  let pronta = null; // versão já baixada, esperando reiniciar
  autoUpdater.on('update-available', (i) => { pronta = null; send('baixando', { version: i.version }); });
  autoUpdater.on('download-progress', (p) => send('baixando', { percent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', (i) => send('pronta', { version: i.version }));
  autoUpdater.on('update-not-available', () => send('atual'));
  autoUpdater.on('checking-for-update', () => send('verificando'));
  autoUpdater.on('error', (e) => send('erro', { message: String(e?.message || e).slice(0, 120) }));
  ipcMain.handle('hd:install', () => autoUpdater.quitAndInstall(true, true));
  // Verifica assim que a janela carrega, a cada 10 minutos e sempre que o app volta ao primeiro plano.
  // O download é diferencial (blockmap): só baixa as partes do instalador que mudaram.
  let last = 0, busy = false;
  const check = (force) => {
    if (busy || (!force && Date.now() - last < 2 * 60 * 1000)) return;
    last = Date.now();
    autoUpdater.checkForUpdates().catch(() => {});
  };
  autoUpdater.on('download-progress', () => { busy = true; });
  autoUpdater.on('update-downloaded', (i) => { busy = true; pronta = i.version; });
  autoUpdater.on('error', () => { busy = false; });
  ipcMain.handle('hd:check', () => (pronta ? send('pronta', { version: pronta }) : busy ? send('baixando') : check(true)));
  if (win.webContents.isLoading()) win.webContents.once('did-finish-load', () => check(true)); else check(true);
  win.on('focus', () => check(false));
  setInterval(() => check(true), 10 * 60 * 1000);
}

// Uma cópia só: uma segunda não enxerga os dados salvos e o que se faz nela se perde.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (!win || win.isDestroyed()) return createWindow();
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(() => {
    createWindow();
    setupUpdates();
    app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
  });
}
app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
