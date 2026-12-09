'use strict';
const { getCodexUsage } = require('../codex');
module.exports = {
  id: 'codex',
  name: 'Codex',
  availability: 'supported',
  externalDomains: [],
  async getUsage(settings) {
    return {
      id: 'codex',
      name: 'Codex',
      ...getCodexUsage(Date.now(), settings.behavior.staleMinutes),
    };
  },
};
