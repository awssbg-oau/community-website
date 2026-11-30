import test from 'node:test';
import assert from 'node:assert/strict';
import { siteOrigin, canonicalUrl, serializeSchema, eventSchema } from '../src/lib/seo.mjs';

test('does not publish a preview host or malformed canonical origin', () => {
  assert.equal(siteOrigin(undefined), undefined);
  assert.equal(siteOrigin('http://localhost:4321'), undefined);
  assert.equal(canonicalUrl(undefined, '/events/'), undefined);
  assert.throws(() => siteOrigin('https://example.org/wrong-base'));
  assert.throws(() => siteOrigin('https://user:secret@example.org'));
  assert.equal(canonicalUrl(siteOrigin('https://example.org'), '/events/?utm_source=test'.split('?')[0]), 'https://example.org/events/');
});

test('schema serialization cannot close the JSON-LD script element', () => {
  const text = serializeSchema({ name: '</script><script>alert(1)</script>' });
  assert.equal(text.includes('</script>'), false);
  assert.equal(JSON.parse(text).name, '</script><script>alert(1)</script>');
});

test('event schema preserves factual times and locations without inferring attendance or offers', () => {
  const data = { title: 'A workshop', start: new Date('2026-12-01T19:00:00+01:00'), kind: 'workshop', mode: 'online', venue: 'Online', meetup: 'https://www.meetup.com/example/events/123/', registered: 32, photos: [] };
  const schema = eventSchema({ id: 'workshop', data }, 'https://example.org', { name: 'Community' });
  assert.equal(schema.startDate, '2026-12-01T18:00:00.000Z');
  assert.equal(schema.location['@type'], 'VirtualLocation');
  assert.equal(schema.location.url, data.meetup);
  for (const field of ['attendee', 'maximumAttendeeCapacity', 'offers', 'eventStatus', 'endDate']) assert.equal(field in schema, false);
});
