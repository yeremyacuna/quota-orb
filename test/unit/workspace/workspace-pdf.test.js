'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  pdfHTML
} = require('../../../src/workspace-pdf');
const
{
  buildPrompt
} = require('../../../src/ai-files');

test(
  'PDF documents escape generated content, block external resources and mark incomplete responses',
  () =>
  {
    const html = pdfHTML(
    {
      title: '<script>bad()</script>',
      provider: 'codex',
      language: 'es',
      partial: true,
      result: JSON.stringify(
      {
        message: 'Documento <img src="https://example.invalid/picture">',
        files: []
      })
    });
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(html.includes('&lt;img'));
    assert.ok(!html.includes('<img '));
    assert.ok(!html.includes('<script>'));
    assert.ok(html.includes("default-src 'none'"));
    assert.ok(html.includes('Respuesta incompleta'));
    assert.throws(() => pdfHTML(
    {
      result: '  '
    }), /No response/);
  });

test('PDF generation asks for document text instead of binary files or invented attachments', () =>
{
  const prompt = buildPrompt(
  {
    mode: 'generate',
    outputFormat: 'pdf',
    prompt: 'A short report',
    language: 'es'
  }, []);
  assert.ok(prompt.includes('entire requested document'));
  assert.ok(prompt.includes('Do not generate PDF bytes'));
  assert.ok(prompt.includes('Spanish'));
  assert.ok(prompt.includes('Do not call tools'));
  const ordinary = buildPrompt(
  {
    mode: 'generate',
    outputFormat: 'text-files',
    prompt: 'HTML'
  }, []);
  assert.ok(ordinary.includes('Return complete text files'));
});

test('PDF embeds only received image data with captions and visible source attribution', () =>
{
  const html = pdfHTML(
  {
    title: 'Illustrated document',
    language: 'es',
    result: 'Before\n[[image:1]]\nAfter',
    images: [
    {
      data: 'data:image/png;base64,aGVsbG8=',
      caption: '<script>Caption</script>',
      source: 'https://example.test/photo.jpg',
      kind: 'web'
    },
    {
      data: 'https://example.test/unfetched.jpg',
      caption: 'Unfetched'
    }],
    mediaWarnings: ['Unavailable photo'],
  });
  assert.equal((html.match(/<img /g) || []).length, 1);
  assert.ok(html.indexOf('Before') < html.indexOf('<figure>'));
  assert.ok(html.indexOf('<figure>') < html.indexOf('After'));
  assert.ok(html.includes('&lt;script&gt;Caption'));
  assert.ok(html.includes('Fuente: https://example.test/photo.jpg'));
  assert.ok(html.includes('Unavailable photo'));
  assert.ok(!html.includes('src="https:'));
});

test('tool permissions are explicit and do not authorize shell execution or fake images', () =>
{
  const prompt = buildPrompt(
  {
    mode: 'generate',
    outputFormat: 'pdf',
    prompt: 'A visual document',
    allowWeb: true,
    allowImages: true
  }, []);
  assert.ok(prompt.includes('permits the official web-search tool'));
  assert.ok(prompt.includes('permits the official image-generation tool'));
  assert.ok(prompt.includes('shell execution are not authorized'));
  assert.ok(prompt.includes('actual path returned by permitted image generation'));
});
