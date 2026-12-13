'use strict';
const
{
  contextBridge,
  ipcRenderer
} = require('electron');
contextBridge.exposeInMainWorld('quotaConfirmation',
{
  load: () => ipcRenderer.invoke('confirmation:read'),
  answer: accepted => ipcRenderer.invoke('confirmation:answer', accepted),
});
