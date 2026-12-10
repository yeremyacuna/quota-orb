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
  getSetupState: () => ipcRenderer.invoke('setup:state'),
  setupAction: (provider, action) =>
    ipcRenderer.invoke('setup:action', { provider, action }),
  getUpdateState: () => ipcRenderer.invoke('updates:state'),
  updateAction: (action) => ipcRenderer.invoke('updates:action', action),
  onUpdate: (fn) => on('updates:state', fn),
  action: (name, value) => ipcRenderer.invoke('app:action', { name, value }),
  connectClaude: () => ipcRenderer.invoke('provider:claude-login'),
  openAntigravity: () => ipcRenderer.invoke('provider:antigravity-open'),
  saveProviderSecret: (id, value) =>
    ipcRenderer.invoke('provider:secret-set', { id, value }),
  forgetProviderSecret: (id) =>
    ipcRenderer.invoke('provider:secret-forget', id),
  onSettings: (fn) => on('settings:changed', fn),
  onUsageRefresh: (fn) => on('usage:refresh', fn),
  onUsage: (fn) => on('usage:update', fn),
  onExpanded: (fn) => on('widget:expanded', fn),
  onWidgetVisible: (fn) => on('widget:visible', fn),
  widgetHover: (value, height) =>
    ipcRenderer.send('widget:hover', { expanded: !!value, height }),
  detailsReady: (reducedMotion) =>
    ipcRenderer.send('widget:details-ready', reducedMotion === true),
  closeDetails: () => ipcRenderer.send('widget:close-details'),
  onFlyoutClosing: (fn) => on('flyout:closing', fn),
  onFlyoutOpened: (fn) => on('flyout:opened', fn),
  onWidgetVisibilityAnimation: (fn) => on('widget:visibility', fn),
  widgetLayout: (providerCount) =>
    ipcRenderer.send('widget:layout', Number(providerCount)),
  flyoutLayout: (height) => ipcRenderer.send('flyout:layout', Number(height)),
  dragStart: (x, y) =>
    ipcRenderer.send('widget:drag-start', { x: Number(x), y: Number(y) }),
  dragMove: (x, y) =>
    ipcRenderer.send('widget:drag-move', { x: Number(x), y: Number(y) }),
  dragEnd: () => ipcRenderer.send('widget:drag-end'),
});
