const test = require('node:test'),
  assert = require('node:assert/strict');
const
{
  reviewMarkdown,
  quotaObservation
} = require("../../../src/review-report");
const
{
  resetText
} = require("../../../src/ui/shared/usage-state");
const
{
  validateSettings
} = require("../../../src/settings");
test('countdown includes minutes for multi-day resets and falls as the local clock advances', () =>
{
  const now = 100000;
  const reset = now / 1000 + 2 * 86400 + 3 * 3600 + 44 * 60;
  assert.equal(resetText(reset, 'es', now), '2 d 3 h 44 min');
  assert.equal(resetText(reset, 'es', now + 60000), '2 d 3 h 43 min');
  assert.equal(resetText(now / 1000, 'es', now), '-');
});
test('review Markdown preserves text fences and reports missing later observations honestly', () =>
{
  const text = reviewMarkdown(
  {
    title: 'Example',
    status: 'completed',
    folder: 'fixture',
    prompt: 'check ``` x',
    result: '<script>not executed</script>\n```',
    minimum: 30,
    createdAt: 1000,
    startedAt: 2000,
    finishedAt: 6500,
    quotaBefore:
    {
      remaining: 50,
      observedAt: 1000,
      resetsAt: 9999
    }
  });
  assert.ok(text.includes('Duración: 5 s'));
  assert.ok(text.includes('Sin observación oficial posterior disponible'));
  assert.ok(text.includes('````text'));
  assert.ok(text.includes('no miden el coste exacto'));
});
test('report observations exclude stale and non-official quota', () =>
{
  assert.equal(quotaObservation(
  {
    providers: [
    {
      id: 'codex',
      source: 'local'
    }]
  }), null);
  assert.equal(quotaObservation(
  {
    providers: [
    {
      id: 'codex',
      source: 'Codex account (official CLI)',
      stale: true
    }]
  }), null);
});
test('decorative effects are opt-in, validated and stored with appearance profiles', () =>
{
  assert.equal(validateSettings().appearance.orbEffect, 'none');
  assert.equal(validateSettings(
  {
    appearance:
    {
      orbEffect: 'unknown'
    }
  }).appearance.orbEffect, 'none');
  for (const orbEffect of ['turbo', 'energy', 'orbit', 'football']) assert.equal(
    validateSettings(
    {
      appearance:
      {
        orbEffect
      }
    }).appearance.orbEffect, orbEffect);
});
