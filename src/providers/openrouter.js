'use strict';
module.exports = {
  id: 'openrouter',
  name: 'OpenRouter',
  availability: 'experimental',
  requiresKey: true,
  externalDomains: ['openrouter.ai'],
  hint: 'Shows remaining account credits; this is not a weekly rate-limit window.',
  async getUsage(_settings, context = {})
  {
    const key = context.secrets?.get('openrouter');
    if (!key)
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        status: 'noauth',
        hint: 'Add an OpenRouter management key in Dashboard.',
      };
    try
    {
      const res = await fetch('https://openrouter.ai/api/v1/credits',
      {
        headers:
        {
          Authorization: `Bearer ${key}`,
          Accept: 'application/json'
        },
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      });
      if (res.status === 401 || res.status === 403)
        return {
          id: 'openrouter',
          name: 'OpenRouter',
          status: 'noauth',
          hint: 'The OpenRouter management key was rejected.',
        };
      if (!res.ok) throw new Error('unavailable');
      const data = (await res.json())?.data,
        total = data?.total_credits,
        used = data?.total_usage;
      if (!Number.isFinite(total) || !(total > 0) || !Number.isFinite(used))
        return {
          id: 'openrouter',
          name: 'OpenRouter',
          status: 'nodata',
          hint: 'OpenRouter returned no usable credit total.',
        };
      const remaining = Math.max(
        0,
        Math.min(100, (100 * (total - used)) / total),
      );
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        status: 'ok',
        source: 'OpenRouter management API · credits',
        metric:
        {
          status: 'ok',
          remaining,
          resetsAt: null,
          label: 'credits'
        },
        weekly:
        {
          status: 'nodata'
        },
        fiveHour:
        {
          status: 'nodata'
        },
        updatedAt: Date.now(),
        balance:
        {
          remaining: Math.max(0, total - used),
          total
        },
      };
    }
    catch
    {
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        status: 'error',
        hint: 'OpenRouter credits are temporarily unavailable.',
      };
    }
  },
};
