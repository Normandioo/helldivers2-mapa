const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hd', {
  get: (p) => ipcRenderer.invoke('hd:get', p),
  version: () => ipcRenderer.invoke('hd:version'),
  onUpdate: (cb) => ipcRenderer.on('hd:update', (_e, info) => cb(info)),
  installUpdate: () => ipcRenderer.invoke('hd:install'),
  checkUpdate: () => ipcRenderer.invoke('hd:check'),
  exportar: () => ipcRenderer.invoke('hd:exportar'),
  capa: (o) => ipcRenderer.invoke('hd:capa', o),
  narracao: () => ipcRenderer.invoke('hd:narracao'),
  narracaoEscolher: () => ipcRenderer.invoke('hd:narracaoEscolher'),
  narracaoTirar: () => ipcRenderer.invoke('hd:narracaoTirar'),
  sons: () => ipcRenderer.invoke('hd:sons'),
  sonsEscolher: () => ipcRenderer.invoke('hd:sonsEscolher'),
});
