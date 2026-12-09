'use strict';
const { getCodexUsage } = require('../codex');
const { getLiveCodexUsage } = require('../codex-live');
module.exports = {
  id: 'codex',
  name: 'Codex',
  availability: 'supported',
  sourceType: 'official-cli-with-local-fallback',
  async getUsage(settings) {
    const live = await getLiveCodexUsage();
    if (live) return { id: 'codex', name: 'Codex', ...live };
    return {
      id: 'codex',
      name: 'Codex',
      ...getCodexUsage(Date.now(), settings.behavior.staleMinutes),
    };
  },
};
