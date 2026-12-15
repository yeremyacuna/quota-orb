// Goal: verify quota colors, reset-time text, percentages and timestamp units.
'use strict';

const test = require('node:test'); // test
const assert = require('node:assert');  // checking

// Import the public functions from src/lib/format.js with descriptive LOCAL names.
// Example: colorFor: colorForRemainingQuota keeps the exported name colorFor;
// this test file calls the same function through the alias colorForRemainingQuota.
const
{
  colorFor: colorForRemainingQuota,
  formatReset: formatTimeUntilReset,
  clampPct: clampQuotaPercentage,
  toEpochSeconds: convertToEpochSeconds,
} = require('../../../src/lib/format.js');

// Test 1: check colors at the boundaries between quota ranges.
/*
 * Steps for the assertion with a remaining quota of 40%:
 * 1. Call colorForRemainingQuota(40), the local alias of colorFor(40).
 * 2. Read the color returned by the function.
 * 3. Compare that result strictly with the expected color '#fbbf24'.
 * 4. If the values differ, throw an assertion error and fail this test case.
 */
// () => defines the callback that the runner executes; it is not a comparison.
test('remaining quota colors match their threshold boundaries', () =>
{
  assert.strictEqual(colorForRemainingQuota(100), '#34d399');
  assert.strictEqual(colorForRemainingQuota(40.5), '#34d399');
  assert.strictEqual(colorForRemainingQuota(40), '#fbbf24');
  assert.strictEqual(colorForRemainingQuota(15), '#fbbf24');
  assert.strictEqual(colorForRemainingQuota(14.9), '#f87171');
  assert.strictEqual(colorForRemainingQuota(0), '#f87171');
});

// Test 2: check reset-time text against a fixed reference date.
test('reset-time text uses days, hours, minutes or a dash', () =>
{
  // Date.UTC returns milliseconds; month 0 is January. A fixed date is repeatable.
  const nowMilliseconds = Date.UTC(2026, 0, 1);

  // This existing arrow helper adds a duration and returns a timestamp in seconds.
  const resetAfterMilliseconds = (milliseconds) =>
    (nowMilliseconds + milliseconds) / 1000;

  // e3 means multiplied by 1000; these durations are expressed in milliseconds.
  const millisecondsPerHour = 3600e3;
  const millisecondsPerDay = 24 * millisecondsPerHour;

  // Extra seconds do not change the complete days, hours or minutes displayed.
  assert.strictEqual(
    formatTimeUntilReset(
      resetAfterMilliseconds(5 * millisecondsPerDay + 9 * millisecondsPerHour + 30e3),
      nowMilliseconds,
    ),
    '5 d 9 h',
  );

  assert.strictEqual(
    formatTimeUntilReset(
      resetAfterMilliseconds(9 * millisecondsPerHour + 12 * 60e3 + 5e3),
      nowMilliseconds,
    ),
    '9 h 12 min',
  );

  assert.strictEqual(
    formatTimeUntilReset(resetAfterMilliseconds(42 * 60e3 + 5e3), nowMilliseconds),
    '42 min',
  );

  // A reset in the past and an unknown reset both display an em dash.
  assert.strictEqual(
    formatTimeUntilReset(resetAfterMilliseconds(-1000), nowMilliseconds),
    '—',
  );
  assert.strictEqual(formatTimeUntilReset(null, nowMilliseconds), '—');
});

// Test 3: check the valid percentage range and normalize date input to Unix seconds.
test('percentages are clamped and timestamps become Unix seconds', () =>
{
  // Values outside 0-100 reach the nearest boundary; invalid text stays unknown.
  assert.strictEqual(clampQuotaPercentage(120), 100);
  assert.strictEqual(clampQuotaPercentage(-5), 0);
  assert.strictEqual(clampQuotaPercentage('abc'), null);

  // Numeric separators improve readability; they do not change the number.
  assert.strictEqual(convertToEpochSeconds(1_800_000_000), 1_800_000_000);
  assert.strictEqual(convertToEpochSeconds(1_800_000_000_000), 1_800_000_000);

  // ISO text and Date.UTC must describe the same instant, expressed in seconds.
  assert.strictEqual(
    convertToEpochSeconds('2026-01-01T00:00:00Z'),
    Date.UTC(2026, 0, 1) / 1000,
  );
});
