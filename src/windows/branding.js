'use strict';
const
{
  app
} = require('electron');
const path = require('node:path');
const APPLICATION_ID = 'com.yeremyacuna.quotaorb';

function applicationId()
{
  // Development Electron windows must not join the installed application's taskbar group.
  return app.isPackaged ? APPLICATION_ID : APPLICATION_ID + '.development';
}

function applicationIcon()
{
  return app.isPackaged ?
    path.join(process.resourcesPath, 'app.ico') :
    path.join(__dirname, '../../assets/app.ico');
}

function brandWindow(win)
{
  if (process.platform !== 'win32') return;
  win.setIcon(applicationIcon());
  win.setAppDetails(
  {
    appId: applicationId(),
    appIconPath: applicationIcon(),
    appIconIndex: 0,
    relaunchDisplayName: 'Quota Orb',
    relaunchCommand: app.isPackaged ?
      '"' + process.execPath + '"' :
      '"' + process.execPath + '" "' + app.getAppPath() + '"',
  });
}
module.exports = {
  APPLICATION_ID,
  applicationId,
  applicationIcon,
  brandWindow,
};
