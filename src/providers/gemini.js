'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
function cliInstalled() {
  return (
    spawnSync(
      process.platform === 'win32' ? 'where.exe' : 'which',
      ['gemini'],
      { windowsHide: true, timeout: 3000 },
    ).status === 0
  );
}
function connectionState() {
  if (!cliInstalled()) return { status: 'missing-cli' };
  if (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS
  )
    return { status: 'connected', method: 'environment' };
  try {
    const settings = JSON.parse(
      fs.readFileSync(
        path.join(os.homedir(), '.gemini', 'settings.json'),
        'utf8',
      ),
    );
    const method =
      settings?.security?.auth?.selectedType || settings?.selectedAuthType;
    return method
      ? { status: 'connected', method: 'Gemini CLI' }
      : { status: 'noauth' };
  } catch {
    return { status: 'noauth' };
  }
}
async function getUsage() {
  const connection = connectionState();
  if (connection.status !== 'connected')
    return {
      id: 'gemini',
      name: 'Gemini',
      ...connection,
      hint:
        connection.status === 'missing-cli'
          ? 'Install Gemini CLI to connect.'
          : 'Open Gemini CLI and choose Sign in with Google.',
    };
  return {
    id: 'gemini',
    name: 'Gemini',
    status: 'manual',
    connected: true,
    hint: 'Connected through Gemini CLI. Google exposes quota details through /stats model inside the official CLI.',
  };
}
module.exports = {
  id: 'gemini',
  name: 'Gemini',
  availability: 'manual',
  hint: 'Official CLI connection; quota is viewed with /stats model.',
  getUsage,
  connectionState,
};
