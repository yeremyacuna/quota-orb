'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const zlib = require('node:zlib');
const
{
  calculateChecksum,
  createMacIcon,
  createIcon,
  createWindowsIcon
} = require("../../../tools/make-icon");

function pngPixels(png)
{
  const compressed = [];
  for (let offset = 8; offset < png.length;)
  {
    const length = png.readUInt32BE(offset);
    const body = png.subarray(offset + 4, offset + 8 + length);
    assert.equal(calculateChecksum(body), png.readUInt32BE(offset + 8 + length));
    if (png.toString('ascii', offset + 4, offset + 8) === 'IDAT')
    {
      compressed.push(png.subarray(offset + 8, offset + 8 + length));
    }
    offset += length + 12;
  }
  return zlib.inflateSync(Buffer.concat(compressed));
}

test('macOS icon wraps a valid high-resolution PNG from the existing drawing', () =>
{
  assert.equal(calculateChecksum(Buffer.from('123456789')), 0xcbf43926);
  const generated = createMacIcon();
  const icon = fs.readFileSync(require('node:path').join(__dirname, "../../../assets/app.icns"));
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

test('Windows ICO contains native-size RGBA drawings for desktop and high-DPI views', () =>
{
  const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
  const icon = fs.readFileSync(require('node:path').join(__dirname, '../../../assets/app.ico'));
  const generated = createWindowsIcon();
  assert.equal(icon.readUInt16LE(0), 0);
  assert.equal(icon.readUInt16LE(2), 1);
  assert.equal(icon.readUInt16LE(4), sizes.length);
  assert.equal(generated.readUInt16LE(4), sizes.length);
  let expectedOffset = 6 + sizes.length * 16;

  for (const [index, size] of sizes.entries())
  {
    const entry = 6 + index * 16;
    assert.equal(icon[entry] || 256, size);
    assert.equal(icon[entry + 1] || 256, size);
    assert.equal(icon.readUInt16LE(entry + 6), 32);
    const length = icon.readUInt32LE(entry + 8);
    const offset = icon.readUInt32LE(entry + 12);
    assert.equal(offset, expectedOffset);
    const png = icon.subarray(offset, offset + length);
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
    // Compare decoded pixels: Node/zlib versions can produce different compression bytes.
    assert.deepEqual(pngPixels(png), pngPixels(createIcon(size, true)));
    const generatedLength = generated.readUInt32LE(entry + 8);
    const generatedOffset = generated.readUInt32LE(entry + 12);
    assert.deepEqual(pngPixels(png), pngPixels(generated.subarray(generatedOffset,
      generatedOffset + generatedLength)));
    expectedOffset += length;
  }
  assert.equal(expectedOffset, icon.length);
});

test('application and tray assets include high-resolution representations', () =>
{
  const path = require('node:path');
  for (const [name, size] of [['app.png', 1024], ['tray.png', 32], ['tray@2x.png', 64], ['tray@3x.png', 96]])
  {
    const png = fs.readFileSync(path.join(__dirname, '../../../assets', name));
    assert.equal(png.readUInt32BE(16), size, name);
    assert.equal(png.readUInt32BE(20), size, name);
  }
});
