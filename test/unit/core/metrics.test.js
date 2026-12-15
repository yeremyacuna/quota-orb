// Goal: verify quota selection, derived metrics and projection limits.
'use strict';

const test = require('node:test'); // test
const assert = require('node:assert/strict'); // checking

const
{
  consumedToday,  // observed consumption today
  dailyBudget, // estimated daily allowance
  selectMetric, // selected metric object
  projectExhaustion, // estimated exhaustion timestamp or null
} = require("../../../src/metrics");

const now = new Date(2026, 9, 10, 12).getTime(); // fixed local reference date, in milliseconds

const weekly = {
  status: 'ok',
  remaining: 70,
  resetsAt: (now + 7 * 86400e3) / 1000,
};

const usage = {
  weekly, // shorthand for weekly: weekly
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
  }, 
];

// Test 1: read each selected window's remaining percentage.
test('selectable metrics preserve real 5 h and weekly windows', () =>
{
  assert.equal(selectMetric(usage, 'fiveHour', history, now).remaining, 80);  //true
  assert.equal(selectMetric(usage, 'weekly', history, now).remaining, 70);  // true
});


// Test 2: verify consumption, daily allowance and derived results.
test('today and daily budget are explicitly derived', () =>
{
  assert.equal(consumedToday(history, weekly, now), 5); // 75 at the first observation - 70 now = 5 points consumed.
  assert.equal(dailyBudget(weekly, now), 10); // 70 points remaining / 7 days until reset = 10 points per day.
  assert.equal(selectMetric(usage, 'today', history, now).derived, true);  // 'today' uses history to calculate consumption; derived marks a calculated metric. 
  assert.equal(selectMetric(usage, 'dailyBudget', history, now).remaining, 50);  // Spending 5 of a 10-point daily allowance leaves 50% of that allowance.

});

// Test 3: reject a projection based on only two observations.
test('projection stays unavailable with only two observations', () =>
{
  // Two observations cannot meet the minimum requirement of three.
  assert.equal(projectExhaustion(history, now), null);
});
