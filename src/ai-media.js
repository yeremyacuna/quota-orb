'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const dns = require('node:dns/promises');
const https = require('node:https');
const net = require('node:net');
const MAX_IMAGE = 20 * 1024 * 1024;
const MAX_IMAGES = 30;
const MAX_TOTAL_BYTES = 128 * 1024 * 1024;
const MAX_TOTAL_PIXELS = 160000000;

function publicAddress(address)
{
  if (net.isIP(address) === 4)
  {
    const [a, b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && [0, 168].includes(b)) ||
      (a === 198 && [18, 19, 51].includes(b)) || (a === 203 && b === 0));
  }
  return net.isIP(address) === 6 && /^[23]/i.test(address) &&
    !/^2001:db8:/i.test(address) && !address.includes('%');
}

function imageInfo(bytes)
{
  if (!Buffer.isBuffer(bytes) || bytes.length > MAX_IMAGE) throw Error('Invalid image size');
  let width, height, type;
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26,
      10
    ])))
  {
    width = bytes.readUInt32BE(16);
    height = bytes.readUInt32BE(20);
    type = 'png';
  }
  else if (bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216)
  {
    let offset = 2;
    while (offset + 4 < bytes.length)
    {
      if (bytes[offset] !== 255) break;
      const marker = bytes[offset + 1];
      const size = bytes.readUInt16BE(offset + 2);
      if (size < 2 || offset + 2 + size > bytes.length) break;
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker) &&
        size >= 7)
      {
        height = bytes.readUInt16BE(offset + 5);
        width = bytes.readUInt16BE(offset + 7);
        type = 'jpeg';
        break;
      }
      offset += size + 2;
    }
  }
  else if (bytes.length >= 30 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii',
      8, 12) === 'WEBP')
  {
    const chunk = bytes.toString('ascii', 12, 16);
    if (chunk === 'VP8X')
    {
      width = bytes.readUIntLE(24, 3) + 1;
      height = bytes.readUIntLE(27, 3) + 1;
    }
    else if (chunk === 'VP8 ' && bytes.subarray(23, 26).equals(Buffer.from([157, 1, 42])))
    {
      width = bytes.readUInt16LE(26) & 16383;
      height = bytes.readUInt16LE(28) & 16383;
    }
    else if (chunk === 'VP8L' && bytes[20] === 47)
    {
      width = (bytes[21] | ((bytes[22] & 63) << 8)) + 1;
      height = ((bytes[22] >> 6) | (bytes[23] << 2) | ((bytes[24] & 15) << 10)) + 1;
    }
    type = 'webp';
  }
  if (!type || !width || !height || width > 12000 || height > 12000 || width * height > 40000000)
    throw Error('Unsupported or oversized image');
  return {
    type,
    width,
    height
  };
}

function imageType(bytes)
{
  return imageInfo(bytes).type;
}

async function downloadImage(source,
{
  signal,
  deadline
}, dependencies = {})
{
  const lookup = dependencies.lookup || dns.lookup;
  const get = dependencies.get || https.get;
  let current = source;
  for (let redirects = 0; redirects <= 3; redirects++)
  {
    if (signal?.aborted || Date.now() >= deadline) throw Error('Image deadline reached');
    const url = new URL(current);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.href.length >
      4096)
      throw Error('Unsupported image URL');
    const addresses = await new Promise((resolve, reject) =>
    {
      const timer = setTimeout(() => reject(Error('Image DNS timeout')), Math.max(1, Math.min(
        5000, deadline - Date.now())));
      const abort = () => reject(Error('Task cancelled'));
      signal?.addEventListener('abort', abort,
      {
        once: true
      });
      Promise.resolve(lookup(url.hostname,
      {
        all: true,
        verbatim: true
      })).then(resolve, reject).finally(() =>
      {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
      });
    });
    if (!addresses.length || addresses.some(item => !publicAddress(item.address)))
      throw Error('Image origin is not public');
    const response = await new Promise((resolve, reject) =>
    {
      // Pin the validated DNS result while preserving TLS hostname verification.
      const request = get(url,
      {
        signal,
        headers:
        {
          'User-Agent': 'QuotaOrb',
          Accept: 'image/png,image/jpeg,image/webp'
        },
        lookup: (_hostname, options, callback) => options.all ? callback(null,
          addresses) : callback(null, addresses[0].address, addresses[0].family)
      }, incoming =>
      {
        const location = incoming.headers.location;
        if ([301, 302, 303, 307, 308].includes(incoming.statusCode) && location)
        {
          incoming.resume();
          resolve(
          {
            location: new URL(location, url).href
          });
          return;
        }
        if (incoming.statusCode !== 200 || Number(incoming.headers['content-length']) >
          MAX_IMAGE)
        {
          incoming.resume();
          reject(Error('Image unavailable'));
          return;
        }
        const chunks = [];
        let size = 0;
        incoming.on('data', chunk =>
        {
          size += chunk.length;
          if (size > MAX_IMAGE) request.destroy(Error('Image too large'));
          else chunks.push(chunk);
        });
        incoming.on('end', () => resolve(
        {
          bytes: Buffer.concat(chunks)
        }));
        incoming.on('error', reject);
      });
      const timer = setTimeout(() => request.destroy(Error('Image timeout')),
        Math.max(1, Math.min(30000, deadline - Date.now())));
      request.once('close', () => clearTimeout(timer));
      request.on('error', reject);
    });
    if (response.bytes) return response.bytes;
    current = response.location;
  }
  throw Error('Too many image redirects');
}

function mediaDirectory(directory, job)
{
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(job.id || '')) throw Error('Invalid image owner');
  return path.join(directory, 'ai-media', job.id);
}

function containedFile(root, file)
{
  const lexicalRoot = path.resolve(root);
  const lexicalFile = path.resolve(file);
  const lexicalRelative = path.relative(lexicalRoot, lexicalFile);
  if (!lexicalRelative || lexicalRelative === '..' || lexicalRelative.startsWith('..' + path.sep) ||
    path.isAbsolute(lexicalRelative))
    throw Error('Image is outside the permitted output folder');
  // Reject model-supplied UNC paths and symlink escapes before filesystem resolution.
  let current = lexicalRoot;
  for (const part of lexicalRelative.split(path.sep))
  {
    current = path.join(current, part);
    if (fs.lstatSync(current).isSymbolicLink()) throw Error('Image path contains a symbolic link');
  }
  const realRoot = fs.realpathSync(root);
  const realFile = fs.realpathSync(file);
  const relative = path.relative(realRoot, realFile);
  if (!relative || relative.startsWith('..' + path.sep) || path.isAbsolute(relative) || fs
    .lstatSync(file).isSymbolicLink())
    throw Error('Image is outside the permitted output folder');
  return realFile;
}

async function collectImages(job, result, directory,
{
  working,
  startedAt,
  signal
}, dependencies = {})
{
  const media = [],
    mediaWarnings = [];
  let totalBytes = 0,
    totalPixels = 0;
  let proposal;
  try
  {
    proposal = JSON.parse(result.match(/```json\s*([\s\S]*?)```/i)?.[1] || result);
  }
  catch
  {
    return {
      media,
      mediaWarnings
    };
  }
  const generated = dependencies.generatedDirectory || path.join(process.env.CODEX_HOME || path
    .join(os.homedir(), '.codex'), 'generated_images');
  const deadline = startedAt + job.timeoutSeconds * 1000;
  if (Array.isArray(proposal.images) && proposal.images.length > MAX_IMAGES)
    mediaWarnings.push(job.language === 'es' ?
      'La colección supera la capacidad de exportación de esta tarea (30 imágenes).' :
      'The collection exceeds this task export capacity (30 images).');
  for (const image of (Array.isArray(proposal.images) ? proposal.images : []).slice(0,
      MAX_IMAGES))
  {
    try
    {
      if (signal?.aborted) throw Error('Task cancelled');
      let bytes;
      if (image.kind === 'web' && job.allowWeb)
        bytes = await (dependencies.download || downloadImage)(image.source,
        {
          signal,
          deadline
        });
      else if (image.kind === 'generated' && job.allowImages)
      {
        let file;
        for (const root of [working, generated])
        {
          try
          {
            file = containedFile(root, path.resolve(working, image.source));
            break;
          }
          catch
          {}
        }
        if (!file) throw Error('Unverified generated image');
        const stat = fs.statSync(file);
        if (!stat.isFile() || stat.size > MAX_IMAGE || stat.mtimeMs < startedAt)
          throw Error('Image was not generated by this task');
        bytes = fs.readFileSync(file);
      }
      else throw Error('Image permission not granted');
      const
      {
        type,
        width,
        height
      } = imageInfo(bytes);
      if (totalBytes + bytes.length > MAX_TOTAL_BYTES || totalPixels + width * height >
        MAX_TOTAL_PIXELS)
        throw Error('Document image capacity exceeded');
      const folder = mediaDirectory(directory, job);
      fs.mkdirSync(folder,
      {
        recursive: true
      });
      const file = path.join(folder, crypto.randomUUID() + '.' + type);
      fs.writeFileSync(file, bytes,
      {
        flag: 'wx',
        mode: 0o600
      });
      totalBytes += bytes.length;
      totalPixels += width * height;
      media.push(
      {
        file: path.basename(file),
        caption: String(image.caption || '').slice(0, 500),
        source: image.kind === 'web' ? new URL(image.source).origin + new URL(image.source)
          .pathname : '',
        kind: image.kind
      });
    }
    catch (error)
    {
      const es = job.language === 'es';
      const reason = /capacity/i.test(error.message) ?
        (es ? 'supera la capacidad de imágenes del documento' :
          'exceeds the document image capacity') :
        /permission/i.test(error.message) ? (es ? 'falta el permiso de esta herramienta' :
          'tool permission was not granted') :
        /generated|permitted|symbolic|Unverified/i.test(error.message) ?
        (es ? 'no se pudo verificar como salida de esta tarea' :
          'could not be verified as this task output') :
        /size|oversized|Unsupported or/i.test(error.message) ?
        (es ? 'formato o tamaño no admitido' : 'unsupported image format or size') :
        /deadline|timeout|cancelled/i.test(error.message) ?
        (es ? 'se agotó el tiempo o se canceló la tarea' :
          'time expired or the task was cancelled') :
        (es ? 'no se pudo descargar o leer la imagen' :
          'the image could not be downloaded or read');
      mediaWarnings.push(String(image.caption || 'Image').slice(0, 300) + ': ' + reason);
    }
  }
  return {
    media,
    mediaWarnings
  };
}

function loadImages(job, directory)
{
  const folder = mediaDirectory(directory, job);
  const result = [];
  let totalBytes = 0,
    totalPixels = 0;
  for (const image of (job.media || []).slice(0, MAX_IMAGES))
  {
    try
    {
      if (path.basename(image.file) !== image.file) continue;
      const file = containedFile(folder, path.join(folder, image.file));
      if (fs.statSync(file).size > MAX_IMAGE) continue;
      const bytes = fs.readFileSync(file);
      const
      {
        type,
        width,
        height
      } = imageInfo(bytes);
      if (totalBytes + bytes.length > MAX_TOTAL_BYTES || totalPixels + width * height >
        MAX_TOTAL_PIXELS) continue;
      totalBytes += bytes.length;
      totalPixels += width * height;
      result.push(
      {
        ...image,
        data: 'data:image/' + type + ';base64,' + bytes.toString('base64')
      });
    }
    catch
    {}
  }
  return result;
}

function removeImages(job, directory)
{
  const folder = mediaDirectory(directory, job);
  const root = path.join(fs.realpathSync(directory), 'ai-media');
  if (fs.existsSync(folder) && !fs.lstatSync(root).isSymbolicLink() && !fs.lstatSync(folder)
    .isSymbolicLink() &&
    path.dirname(fs.realpathSync(folder)) === root)
    fs.rmSync(folder,
    {
      recursive: true
    });
}
module.exports = {
  publicAddress,
  imageType,
  downloadImage,
  collectImages,
  loadImages,
  removeImages
};
