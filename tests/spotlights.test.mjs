import test from 'node:test';
import assert from 'node:assert/strict';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

test('spotlight markdown rendering sanitizes script tags while preserving article markup', () => {
  const md = '## Architecture\n\nWe used **AWS Amplify**.\n\n<script>alert(1)</script>\n\n```bash\nnpm run build\n```';
  const raw = marked.parse(md, { async: false });
  const clean = sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['h1', 'h2', 'h3', 'h4', 'img', 'pre', 'code', 'blockquote', 'hr']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'title', 'loading'],
      a: ['href', 'name', 'target', 'rel'],
      code: ['class'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
  });

  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('<h2>Architecture</h2>'), true);
  assert.equal(clean.includes('<strong>AWS Amplify</strong>'), true);
  assert.equal(clean.includes('<pre>'), true);
});
