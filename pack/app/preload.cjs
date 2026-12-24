const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('BenDesktop', {
  fullscreen: () => ipcRenderer.invoke('window-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window-state'),
  quit: () => ipcRenderer.send('window-close')
})
