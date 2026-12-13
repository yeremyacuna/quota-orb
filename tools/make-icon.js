'use strict';
const zlib = require('node:zlib'); // compressor
const fs = require('node:fs');  // files
const path = require('node:path');

// PNG files include CRC checksums to detect damaged chunks.
const crcTable = Array.from({ length: 256 }, (_, n) => 
{
  let c = n;
  for (let bit = 0; bit < 8; bit++)
 {
    if (c & 1) 
    {
      c = 0xedb88320 ^ (c >>> 1);
    } 
    else 
    {
      c = c >>> 1;
    }
  }
  return c >>> 0;
});

// Calculate and verify that they are not damaged
function calculateChecksum(buffer) 
{
  let c = 0xffffffff;
  for (const byte of buffer) 
  {
    c = crcTable[(c ^ byte) & 255] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// Each PNG chunk contains length, type/data, and a checksum.
function createChunk(type, data) 
{
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);

  const body = Buffer.concat([Buffer.from(type), data]);

  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(calculateChecksum(body));

  return Buffer.concat([length, body, checksum]);
}

// Calculate RGBA bytes for each pixel, then encode them as a PNG.
function createIcon(size, appIcon) {
  // Four bytes per pixel: red, green, blue, alpha (transparent).
  // Each scanline also starts with a PNG filter byte.
  const bytesPerRow = size * 4 + 1;

  const raw = Buffer.alloc(size * bytesPerRow);
  const center = (size - 1) / 2;
  
  const outer = size * 0.43;
  const inner = size * 0.28;

  for (let y = 0; y < size; y++) 
  {
    for (let x = 0; x < size; x++) 
    {
      const offset = y * bytesPerRow + 1 + x * 4;
      const distance = Math.hypot(x - center, y - center);
      
      const edge = Math.max(0, Math.min(1, Math.min(outer - distance, distance - inner) + 0.5));
      const angle = Math.atan2(y - center, x - center);
      
      let gap = 1;
      if (angle > -1.3 && angle < -0.2) {
        gap = 0.22;
      }

      let background = 0;
      if (appIcon && distance < size * 0.48) {
        background = Math.max(0, Math.min(1, size * 0.48 - distance + 0.5));
      }

      raw[offset] = appIcon ? 20 : 52;
      raw[offset + 1] = appIcon ? 184 : 211;
      raw[offset + 2] = appIcon ? 166 : 153;
      raw[offset + 3] = Math.round(255 * Math.max(background * 0.30, edge * gap));
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0); // Width.
  header.writeUInt32BE(size, 4); // Height.

  header[8] = 8; // Eight bits per color channel.
  header[9] = 6; // RGBA color type.

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const compressedPixels = zlib.deflateSync(raw);

  return Buffer.concat(
  [
    signature,
    createChunk('IHDR', header),
    createChunk('IDAT', compressedPixels),
    createChunk('IEND', Buffer.alloc(0)),
  ]
  );
}

// ICNS wraps a PNG representation; the drawing algorithm stays the same.
function createMacIcon() 
{
  const png = createIcon(1024, true);
 
  const chunk = Buffer.alloc(8);
  chunk.write('ic10', 0, 'ascii');
  chunk.writeUInt32BE(png.length + 8, 4);
 
  const header = Buffer.alloc(8);
  header.write('icns', 0, 'ascii');
  header.writeUInt32BE(png.length + 16, 4);
 
  return Buffer.concat([header, chunk, png]);
}

// Give Windows a native drawing at each size instead of scaling one large bitmap.
function createWindowsIcon()
{
  const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
  const images = sizes.map((size) => createIcon(size, true));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // ICO image type.
  header.writeUInt16LE(sizes.length, 4);

  let offset = header.length + sizes.length * 16;
  const entries = sizes.map((size, index) =>
  {
    const entry = Buffer.alloc(16);
    entry[0] = size === 256 ? 0 : size; // Zero represents 256 pixels in ICO.
    entry[1] = entry[0];
    entry.writeUInt16LE(1, 4); // One color plane.
    entry.writeUInt16LE(32, 6); // RGBA: 32 bits per pixel.
    entry.writeUInt32LE(images[index].length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += images[index].length;
    return entry;
  });

  return Buffer.concat([header, ...entries, ...images]);
}

// Importing pure drawing helpers does not overwrite existing assets.
if (require.main === module) 
{
  const assets = path.join(__dirname, '..', 'assets');

  fs.writeFileSync(path.join(assets, 'tray.png'), createIcon(32, false));
  fs.writeFileSync(path.join(assets, 'tray@2x.png'), createIcon(64, false));
  fs.writeFileSync(path.join(assets, 'tray@3x.png'), createIcon(96, false));
  fs.writeFileSync(path.join(assets, 'app.png'), createIcon(1024, true));
  fs.writeFileSync(path.join(assets, 'app.ico'), createWindowsIcon());
  fs.writeFileSync(path.join(assets, 'app.icns'), createMacIcon());

  console.log('Application PNG, multi-size Windows ICO, macOS ICNS and tray PNGs written');
}

module.exports = { calculateChecksum, createChunk, createIcon, createMacIcon, createWindowsIcon };
