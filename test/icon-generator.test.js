'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const zlib = require('node:zlib');
const
{
  calculateChecksum,
  createMacIcon
} = require('../tools/make-icon');

test('macOS icon wraps a valid high-resolution PNG from the existing drawing', () =>
{
  assert.equal(calculateChecksum(Buffer.from('123456789')), 0xcbf43926);
  const generated = createMacIcon();
  const icon = fs.readFileSync(require('node:path').join(__dirname, '../assets/app.icns'));
  assert.equal(icon.toString('ascii', 0, 4), 'icns');
  assert.equal(icon.readUInt32BE(4), icon.length);
  assert.equal(icon.toString('ascii', 8, 12), 'ic10');
  assert.equal(icon.readUInt32BE(12), icon.length - 8);
  const png = icon.subarray(16);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 1024);
  assert.equal(png.readUInt32BE(20), 1024);
  let offset = 8;
  const data = [];
  while (offset < png.length)
  {
    const size = png.readUInt32BE(offset);
    assert.equal(calculateChecksum(png.subarray(offset + 4, offset + 8 + size)), png
      .readUInt32BE(offset + 8 + size));
    if (png.toString('ascii', offset + 4, offset + 8) === 'IDAT') data.push(png.subarray(
      offset + 8, offset + 8 + size));
    offset += size + 12;
  }
  assert.equal(offset, png.length);
  const generatedPng = generated.subarray(16);
  const generatedData = [];
  for (let position = 8; position < generatedPng.length;)
  {
    const size = generatedPng.readUInt32BE(position);
    if (generatedPng.toString('ascii', position + 4, position + 8) === 'IDAT') generatedData
      .push(generatedPng.subarray(position + 8, position + 8 + size));
    position += size + 12;
  }
  // Compression bytes may differ between Node/zlib versions; pixels must agree.
  assert.deepEqual(zlib.inflateSync(Buffer.concat(data)), zlib.inflateSync(Buffer.concat(
    generatedData)));
});
