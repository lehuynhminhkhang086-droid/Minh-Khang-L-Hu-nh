const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lumenDesktop', {
  isDesktopExe: true,
  platform: process.platform,
  getServerUrl: () => ipcRenderer.invoke('lumen:get-server-url'),
  setServerUrl: (url) => ipcRenderer.invoke('lumen:set-server-url', url),
  toggleFullscreen: () => ipcRenderer.invoke('lumen:toggle-fullscreen'),
});
