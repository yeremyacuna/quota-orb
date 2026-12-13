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
