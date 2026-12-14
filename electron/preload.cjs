const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('data:load'),
  save: (data) => ipcRenderer.invoke('data:save', data),
  dataPath: () => ipcRenderer.invoke('data:path'),
  saveText: (opts) => ipcRenderer.invoke('file:saveText', opts),
  openText: (opts) => ipcRenderer.invoke('file:openText', opts),
  showDataFolder: () => ipcRenderer.invoke('shell:showDataFolder'),
});
