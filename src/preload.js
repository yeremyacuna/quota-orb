'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const on = (channel, fn) => {
  const listener = (_event, value) => fn(value);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};
contextBridge.exposeInMainWorld('quotaOrb', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (value) => ipcRenderer.invoke('settings:set', value),
  resetSettings: () => ipcRenderer.invoke('settings:reset'),
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  action: (name, value) => ipcRenderer.invoke('app:action', { name, value }),
  connectClaude: () => ipcRenderer.invoke('provider:claude-login'),
  connectGemini: () => ipcRenderer.invoke('provider:gemini-login'),
  saveProviderSecret: (id, value) =>
    ipcRenderer.invoke('provider:secret-set', { id, value }),
  forgetProviderSecret: (id) =>
    ipcRenderer.invoke('provider:secret-forget', id),
  onSettings: (fn) => on('settings:changed', fn),
  onUsageRefresh: (fn) => on('usage:refresh', fn),
  onUsage: (fn) => on('usage:update', fn),
  onExpanded: (fn) => on('widget:expanded', fn),
  widgetHover: (value) => ipcRenderer.send('widget:hover', !!value),
  widgetLayout: (providerCount) =>
    ipcRenderer.send('widget:layout', Number(providerCount)),
  dragStart: (x, y) =>
    ipcRenderer.send('widget:drag-start', { x: Number(x), y: Number(y) }),
  dragMove: (x, y) =>
    ipcRenderer.send('widget:drag-move', { x: Number(x), y: Number(y) }),
  dragEnd: () => ipcRenderer.send('widget:drag-end'),
});
