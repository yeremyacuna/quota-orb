'use strict';
const fs = require('node:fs');
const path = require('node:path');

function createSecretStore(userData, safeStorage)
{
  const file = path.join(userData, 'provider-secrets.json');
  let encrypted = {};
  try
  {
    encrypted = JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  catch
  {}
  const save = () =>
    fs.writeFileSync(file, JSON.stringify(encrypted),
    {
      mode: 0o600
    });
  return {
    available: () => safeStorage.isEncryptionAvailable(),
    set(id, value)
    {
      if (!safeStorage.isEncryptionAvailable())
        throw new Error('OS encryption is unavailable');
      encrypted[id] = safeStorage
        .encryptString(String(value))
        .toString('base64');
      save();
    },
    get(id)
    {
      try
      {
        return safeStorage.decryptString(Buffer.from(encrypted[id], 'base64'));
      }
      catch
      {
        return null;
      }
    },
    forget(id)
    {
      delete encrypted[id];
      save();
    },
    has(id)
    {
      return typeof encrypted[id] === 'string';
    },
  };
}
module.exports = {
  createSecretStore
};
