'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  consumedToday,
  dailyBudget,
  selectMetric,
  projectExhaustion,
} = require("../../../src/metrics");

const now = new Date(2026, 9, 10, 12).getTime();
const weekly = {
  status: 'ok',
  remaining: 70,
  resetsAt: (now + 7 * 86400e3) / 1000,
};
const usage = {
  weekly,
  fiveHour:
  {
    status: 'ok',
    remaining: 80,
    resetsAt: (now + 2 * 3600e3) / 1000,
  },
};
const history = [
{
  at: new Date(2026, 9, 10, 1).getTime(),
  weeklyRemaining: 75,
  weeklyResetsAt: weekly.resetsAt,
},
{
  at: now,
  weeklyRemaining: 70,
  weeklyResetsAt: weekly.resetsAt
}, ];

test('selectable metrics preserve real 5 h and weekly windows', () =>
{
  assert.equal(selectMetric(usage, 'fiveHour', history, now).remaining, 80);
  assert.equal(selectMetric(usage, 'weekly', history, now).remaining, 70);
});
test('today and daily budget are explicitly derived', () =>
{
  assert.equal(consumedToday(history, weekly, now), 5);
  assert.equal(dailyBudget(weekly, now), 10);
  assert.equal(selectMetric(usage, 'today', history, now).derived, true);
  assert.equal(selectMetric(usage, 'dailyBudget', history, now).remaining, 50);
});
test('projection stays unavailable with only two observations', () =>
{
  assert.equal(projectExhaustion(history, now), null);
});
