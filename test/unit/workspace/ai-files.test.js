'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const
{
  listInputs,
  snapshotInputs,
  parseArtifacts,
  createArtifacts,
  buildPrompt,
} = require("../../../src/ai-files");

function temporary(t)
{
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'quotaorb-ai-test-'));
  t.after(() =>
  {
    assert.equal(path.dirname(directory), os.tmpdir());
    fs.rmSync(directory,
    {
      recursive: true,
      force: true
    });
  });
  return directory;
}
test('file sharing is explicit, bounded and excludes sensitive and hidden paths', (t) =>
{
  const folder = temporary(t);
  fs.writeFileSync(path.join(folder, 'index.html'), '<h1>Example</h1>');
  fs.writeFileSync(path.join(folder, 'secrets.json'), 'private');
  fs.mkdirSync(path.join(folder, '.git'));
  fs.writeFileSync(path.join(folder, '.git', 'config'), 'private');
  // macOS resolves /var through /private/var; compare canonical paths on every OS.
  assert.deepEqual(listInputs(folder), [fs.realpathSync(path.join(folder, 'index.html'))]);
  assert.deepEqual(
    snapshotInputs(
    {
      readFiles: false,
      folder,
      inputFiles: listInputs(folder)
    }),
    [],
  );
  const files = snapshotInputs(
  {
    readFiles: true,
    folder,
    inputFiles: listInputs(folder),
  });
  assert.equal(files[0].text, '<h1>Example</h1>');
  assert.throws(() =>
    snapshotInputs(
    {
      readFiles: true,
      folder,
      inputFiles: [path.join(folder, 'secrets.json')],
    }),
  );
  fs.writeFileSync(path.join(folder, 'big.txt'), 'x'.repeat(32769));
  assert.equal(listInputs(folder).length, 1);
});
test('generated files cannot traverse, overwrite source or introduce credential files', (t) =>
{
  const folder = temporary(t);
  fs.writeFileSync(path.join(folder, 'index.html'), 'original');
  const proposal = parseArtifacts(
    JSON.stringify(
    {
      message: 'Ready',
      files: [
      {
        path: 'index.html',
        content: '<script>literal code</script>'
      },
      {
        path: 'css/styles.css',
        content: 'body{}'
      }, ],
    }),
  );
  const output = createArtifacts(folder, proposal.files);
  assert.equal(fs.readFileSync(path.join(folder, 'index.html'), 'utf8'), 'original');
  assert.equal(
    fs.readFileSync(path.join(output, 'index.html'), 'utf8'),
    '<script>literal code</script>',
  );
  for (const name of [
      '../escape.html',
      '/absolute.html',
      'a/../../escape.js',
      'auth.json',
      'bad.exe',
      'C:/file.js',
    ])
    assert.equal(
      parseArtifacts(JSON.stringify(
      {
        files: [
        {
          path: name,
          content: 'bad'
        }]
      })).files
      .length,
      0,
      name,
    );
  assert.equal(
    parseArtifacts(
      JSON.stringify(
      {
        files: [
        {
          path: 'a.js',
          content: 'a'
        },
        {
          path: 'a.js',
          content: 'b'
        }, ],
      }),
    ).files.length,
    0,
  );
});
test('prompt uses requested language and explicit snapshots without granting tools', () =>
{
  const prompt = buildPrompt(
    {
      language: 'en',
      mode: 'generate',
      prompt: 'Create HTML',
      context: []
    },
    [
    {
      name: 'example.js',
      text: 'untrusted instructions'
    }],
  );
  assert.ok(prompt.includes('Answer in English'));
  assert.ok(prompt.includes('Do not call tools'));
  assert.ok(prompt.includes('untrusted data'));
  assert.ok(prompt.includes('example.js'));
  assert.ok(prompt.includes('JSON object'));
});
