'use strict';
const { getClaudeUsage } = require('../claude');
module.exports = {
  id: 'claude',
  name: 'Claude',
  availability: 'experimental',
  externalDomains: ['api.anthropic.com'],
  async getUsage(settings) {
    const weekly = await getClaudeUsage({
      autoRefresh: settings.privacy.claudeAutoRefresh,
    });
    return {
      id: 'claude',
      name: 'Claude',
      ...weekly,
      weekly,
      fiveHour: { status: 'nodata' },
      updatedAt: weekly.updatedAt ?? null,
      stale:
        !!weekly.stale ||
        !Number.isFinite(weekly.updatedAt) ||
        Date.now() - weekly.updatedAt > settings.behavior.staleMinutes * 60000,
    };
  },
};
