'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const
{
  EventEmitter
} = require('node:events');
const
{
  Readable
} = require('node:stream');
const
{
  publicAddress,
  imageType,
  downloadImage,
  collectImages,
  loadImages,
  removeImages
} = require('../../../src/ai-media');
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=',
  'base64');

function fixture(t)
{
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quota-media-'));
  const working = path.join(root, 'working');
  const generated = path.join(root, 'generated');
  fs.mkdirSync(working);
  fs.mkdirSync(generated);
  t.after(() =>
  {
    assert.equal(fs.realpathSync(path.dirname(root)), fs.realpathSync(os.tmpdir()));
    fs.rmSync(root,
    {
      recursive: true,
      force: true
    });
  });
  return {
    root,
    working,
    generated,
    job:
    {
      id: 'fixture',
      allowImages: true,
      allowWeb: true,
      timeoutSeconds: 120
    },
    context:
    {
      working,
      startedAt: Date.now() - 1000,
      signal: new AbortController().signal
    }
  };
}

test('image downloads reject private, local, mapped and non-HTTPS origins', async () =>
{
  for (const address of ['127.0.0.1', '10.0.0.1', '169.254.169.254', '172.16.0.1',
      '192.168.1.1',
      '100.64.0.1', '::1', '::ffff:127.0.0.1', 'fe80::1', 'fc00::1', '2001:db8::1'
    ])
    assert.equal(publicAddress(address), false, address);
  assert.equal(publicAddress('8.8.8.8'), true);
  assert.equal(publicAddress('2001:4860:4860::8888'), true);
  let connections = 0;
  const dependencies = {
    lookup: async () => [
    {
      address: '127.0.0.1',
      family: 4
    }],
    get: () =>
    {
      connections++;
    }
  };
  await assert.rejects(downloadImage('https://example.test/photo.png',
  {
    deadline: Date.now() + 1000
  }, dependencies), /not public/);
  await assert.rejects(downloadImage('http://example.test/photo.png',
  {
    deadline: Date.now() + 1000
  }, dependencies), /Unsupported/);
  assert.equal(connections, 0);
});

test('redirected images are resolved and checked again before connecting', async () =>
{
  let connections = 0;
  const dependencies = {
    lookup: async host => [
    {
      address: host === 'example.test' ? '8.8.8.8' : '127.0.0.1',
      family: 4
    }],
    get: (_url, _options, callback) =>
    {
      connections++;
      const request = new EventEmitter();
      request.destroy = error => request.emit('error', error);
      queueMicrotask(() =>
      {
        const incoming = Readable.from([]);
        incoming.statusCode = 302;
        incoming.headers = {
          location: 'https://private.test/image.png'
        };
        callback(incoming);
        request.emit('close');
      });
      return request;
    },
  };
  await assert.rejects(downloadImage('https://example.test/image.png',
  {
    deadline: Date.now() + 1000
  }, dependencies), /not public/);
  assert.equal(connections, 1);
});

test('media accepts actual PNG/JPEG signatures and bounds decoded dimensions', () =>
{
  assert.equal(imageType(png), 'png');
  assert.throws(() => imageType(Buffer.from('<svg><script>bad()</script></svg>')),
    /Unsupported/);
  const oversized = Buffer.from(png);
  oversized.writeUInt32BE(50000, 16);
  assert.throws(() => imageType(oversized), /oversized/);
});

test('generated images are imported only from this task output and removed with the record',
  async t =>
  {
    const f = fixture(t);
    const source = path.join(f.generated, 'image.png');
    fs.writeFileSync(source, png);
    const result = await collectImages(f.job, JSON.stringify(
      {
        images: [
        {
          kind: 'generated',
          source,
          caption: '<script>Caption</script>'
        }]
      }), f.root,
      f.context,
      {
        generatedDirectory: f.generated
      });
    assert.equal(result.media.length, 1);
    const job = {
      ...f.job,
      ...result
    };
    assert.ok(loadImages(job, f.root)[0].data.startsWith('data:image/png;base64,'));
    removeImages(job, f.root);
    assert.deepEqual(loadImages(job, f.root), []);
    assert.ok(fs.existsSync(source), 'official client cache is never deleted');
  });

test('old or unrelated local files and missing image permission cannot be imported', async t =>
{
  const f = fixture(t);
  const old = path.join(f.generated, 'old.png');
  const unrelated = path.join(f.root, 'unrelated.png');
  fs.writeFileSync(old, png);
  fs.utimesSync(old, 1, 1);
  fs.writeFileSync(unrelated, png);
  const result = await collectImages(f.job, JSON.stringify(
    {
      images: [old, unrelated].map(source => (
      {
        kind: 'generated',
        source
      }))
    }), f.root,
    f.context,
    {
      generatedDirectory: f.generated
    });
  assert.equal(result.media.length, 0);
  assert.equal(result.mediaWarnings.length, 2);
  let downloads = 0;
  const denied = await collectImages(
    {
      ...f.job,
      allowWeb: false
    }, JSON.stringify(
    {
      images: [
      {
        kind: 'web',
        source: 'https://example.test/photo.png'
      }]
    }), f.root,
    f.context,
    {
      download: async () =>
      {
        downloads++;
        return png;
      }
    });
  assert.equal(denied.media.length, 0);
  assert.equal(downloads, 0);
});

test('web images retain provenance and invalid images produce visible warnings', async t =>
{
  const f = fixture(t);
  const result = await collectImages(f.job, JSON.stringify(
  {
    images: [
    {
      kind: 'web',
      source: 'https://example.test/photo.png?temporary=public',
      caption: 'Source photo'
    },
    {
      kind: 'web',
      source: 'https://example.test/missing.png',
      caption: 'Missing image'
    }]
  }), f.root, f.context,
  {
    download: async source => source.includes('missing') ? Buffer.from('not an image') :
      png
  });
  assert.equal(result.media.length, 1);
  assert.equal(result.media[0].source, 'https://example.test/photo.png');
  assert.match(result.mediaWarnings[0], /^Missing image: unsupported image format or size$/);
});

test('model-supplied paths outside allowed roots are rejected before resolving filesystem targets',
  async t =>
  {
    const f = fixture(t);
    const target = process.platform === 'win32' ? '\\\\untrusted.invalid\\share\\image.png' :
      '/untrusted-target/image.png';
    const original = fs.realpathSync;
    let targetResolved = false;
    fs.realpathSync = candidate =>
    {
      if (candidate === target)
      {
        targetResolved = true;
        throw Error('Untrusted path must not be resolved');
      }
      return original(candidate);
    };
    try
    {
      const result = await collectImages(f.job, JSON.stringify(
        {
          images: [
          {
            kind: 'generated',
            source: target
          }]
        }),
        f.root, f.context,
        {
          generatedDirectory: f.generated
        });
      assert.equal(result.media.length, 0);
      assert.equal(targetResolved, false);
    }
    finally
    {
      fs.realpathSync = original;
    }
  });

test('a document can retain more than six original-resolution images', async t =>
{
  const f = fixture(t);
  const result = await collectImages(f.job, JSON.stringify(
    {
      images: Array.from(
        {
          length: 8
        }, (_item, index) =>
        (
        {
          kind: 'web',
          source: 'https://example.test/' + index + '.png',
          caption: 'Image ' + index
        }))
    }),
    f.root, f.context,
    {
      download: async () => png
    });
  assert.equal(result.media.length, 8);
  assert.equal(loadImages(
  {
    ...f.job,
    ...result
  }, f.root).length, 8);
  assert.deepEqual(result.mediaWarnings, []);
});

test('the document image budget prevents excessive decoded memory without resizing accepted images',
  async t =>
  {
    const f = fixture(t);
    const largeHeader = Buffer.from(png);
    largeHeader.writeUInt32BE(4000, 16);
    largeHeader.writeUInt32BE(4000, 20);
    const result = await collectImages(f.job, JSON.stringify(
      {
        images: Array.from(
          {
            length: 11
          }, (_item, index) =>
          (
          {
            kind: 'web',
            source: 'https://example.test/' + index + '.png',
            caption: 'Image ' + index
          }))
      }),
      f.root, f.context,
      {
        download: async () => largeHeader
      });
    assert.equal(result.media.length, 10);
    assert.match(result.mediaWarnings[0], /^Image 10: exceeds the document image capacity$/);
    const saved = fs.readFileSync(path.join(f.root, 'ai-media', f.job.id, result.media[0]
      .file));
    assert.deepEqual(saved, largeHeader);
  });
