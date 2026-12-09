'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('electron doctor contains actionable recovery guidance', () => {
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'tools', 'electron-doctor.js'),
    'utf8',
  );
  assert.match(source, /Node\.js 22 LTS/);
  assert.match(source, /electron\\\\Cache/);
  assert.match(source, /electron\/install\.js/);
});
