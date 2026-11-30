const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  me: () => ipcRenderer.invoke('me'),
  connect: () => ipcRenderer.invoke('connect'),
  signOut: () => ipcRenderer.invoke('sign-out'),
  scan: () => ipcRenderer.invoke('scan'),
  openProfile: (username) => ipcRenderer.invoke('open-profile', username),
  onProgress: (fn) => ipcRenderer.on('progress', (_e, p) => fn(p)),
});
