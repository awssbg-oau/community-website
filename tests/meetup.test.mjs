import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { parseMeetupPage, mergeEvents, createMeetupService } = await import('../src/lib/meetup.mjs').catch(() => ({}));
const fixture = JSON.parse(await readFile(new URL('./meetup-fixture.json', import.meta.url)));
const html = (value) => `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(value)}</script>`;

test('uses normalized registrations, discovers missing events and positive capacity', () => {
  assert.equal(typeof parseMeetupPage, 'function');
  const data = parseMeetupPage(html(fixture));
  assert.equal(data.members, 169);
  assert.equal(data.totalEvents, 4);
  assert.equal(data.complete, true);
  assert.equal(data.events.length, 4);
  assert.equal(data.events.find(e => e.id === '317175152').registered, 30);
  assert.equal(data.events.find(e => e.id === '317175152').capacity, 70);
  assert.equal(data.events.find(e => e.id === '317195016').capacity, null);
});

test('rejects challenged pages and incomplete or foreign records instead of publishing zeros', () => {
  assert.equal(typeof parseMeetupPage, 'function');
  assert.throws(() => parseMeetupPage('<h1>Access denied</h1>'));
  const broken = structuredClone(fixture);
  broken.props.pageProps.__APOLLO_STATE__['Event:317175152'].going = null;
  assert.throws(() => parseMeetupPage(html(broken)));
  const foreign = structuredClone(fixture);
  foreign.props.pageProps.__APOLLO_STATE__['Event:317175152'].eventUrl = 'https://example.com/';
  assert.throws(() => parseMeetupPage(html(foreign)));
});

test('reports the group total without pretending its public window is a full archive', () => {
  assert.equal(typeof parseMeetupPage, 'function');
  const partial = structuredClone(fixture);
  const group = partial.props.pageProps.__APOLLO_STATE__['Group:38703003'];
  Object.entries(group).find(([key]) => key.includes('PAST'))[1].totalCount = 12;
  const data = parseMeetupPage(html(partial));
  assert.equal(data.totalEvents, 13);
  assert.equal(data.complete, false);
});

test('deduplicates local events, retains editorial additions and does not infer attendance', () => {
  assert.equal(typeof mergeEvents, 'function');
  const live = parseMeetupPage(html(fixture));
  const events = mergeEvents(live.events, [{id:'hangout',data:{meetup:live.events[0].url,title:'Local title',venueDetail:'Top floor',attended:99}}]);
  assert.equal(events.length,4);
  const event = events.find(e=>e.id==='hangout');
  assert.equal(event.data.registered,30);
  assert.equal(event.data.venueDetail,'Top floor');
  assert.equal(event.data.title,'Local title');
  assert.equal(event.data.attended,undefined);
});

test('caches requests, coalesces refreshes and retains last good data after failures', async () => {
  assert.equal(typeof createMeetupService, 'function');
  let calls=0;
  let now=0;
  const service=createMeetupService({fetchPage:async()=>{calls++;if(calls>1)throw Error('offline');return html(fixture);},now:()=>now,ttl:100,save:async()=>{}});
  const first=await service.get();
  assert.equal(first.members,169);
  await Promise.all([service.get(),service.get()]);
  assert.equal(calls,1);
  now=101;
  const failed=await service.get();
  assert.equal(calls,2);
  assert.equal(failed.members,169);
  assert.equal(failed.stale,true);
  await service.get();
  assert.equal(calls,2);
});

test('coalesces simultaneous cold-start requests into one fetch', async () => {
  let calls = 0;
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  const service = createMeetupService({fetchPage: async () => { calls++; await ready; return html(fixture); }});
  const one = service.get();
  const two = service.get();
  release();
  const results = await Promise.all([one, two]);
  assert.equal(calls, 1);
  assert.equal(results[0].events.length, 4);
  assert.deepEqual(results[0], results[1]);
});

test('serves a bundled or disk snapshot when a cold-start fetch is unavailable', async () => {
  const service = createMeetupService({fetchPage: async () => { throw Error('blocked'); },fallback:{...parseMeetupPage(html(fixture)),fetchedAt:'2026-11-30T11:00:00Z'}});
  const result = await service.get();
  assert.equal(result.members,169);
  assert.equal(result.fetchedAt,'2026-11-30T11:00:00Z');
  assert.equal(result.stale,true);
});
