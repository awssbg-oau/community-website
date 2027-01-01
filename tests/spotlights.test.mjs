import test from 'node:test';
import assert from 'node:assert/strict';
import { marked } from 'marked';

function sanitizeMarkdownHtml(html) {
  return html
    .replace(/<(script|style|iframe|object|embed|form|meta|base)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|meta|base)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\b(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\2/gi, '$1=$2#$2');
}

test('spotlight markdown rendering sanitizes script tags while preserving article markup', () => {
  const md = '## Architecture\n\nWe used **AWS Amplify**.\n\n<script>alert(1)</script>\n\n```bash\nnpm run build\n```';
  const raw = marked.parse(md, { async: false });
  const clean = sanitizeMarkdownHtml(raw);

  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('<h2>Architecture</h2>'), true);
  assert.equal(clean.includes('<strong>AWS Amplify</strong>'), true);
  assert.equal(clean.includes('<pre>'), true);
});
