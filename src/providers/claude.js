'use strict';
const { getClaudeUsage } = require('../claude');
module.exports = {
  id: 'claude', name: 'Claude', availability: 'experimental', externalDomains: ['api.anthropic.com'],
  async getUsage(settings) {
    const weekly = await getClaudeUsage({ autoRefresh: settings.privacy.claudeAutoRefresh });
    return { id: 'claude', name: 'Claude', ...weekly, weekly, fiveHour: { status: 'nodata' }, updatedAt: Date.now(), stale: !!weekly.stale };
  },
};
