import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { getCollection } from 'astro:content';
import fallback from '../data/meetup-snapshot.json';
import { MEETUP_URL, createMeetupService, mergeEvents } from './meetup.mjs';

const snapshotPath = resolve(process.env.MEETUP_CACHE_PATH || '.cache/meetup.json');
let saved = fallback;
try {
  const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'));
  if (snapshot.fetchedAt && Array.isArray(snapshot.events) && Number.isSafeInteger(snapshot.members) && snapshot.events.every((event) => event.url?.startsWith(MEETUP_URL) && Number.isSafeInteger(event.registered))) saved = snapshot;
} catch {}
const service = createMeetupService({
  fallback: { ...saved, stale: true },
  fetchPage: async () => {
    const response = await fetch(MEETUP_URL, { signal: AbortSignal.timeout(8000), redirect: 'error', headers: { Accept: 'text/html' } });
    if (!response.ok) throw Error(`Meetup returned ${response.status}`);
    const html = await response.text();
    if (html.length > 8_000_000) throw Error('Meetup response too large');
    return html;
  },
  save: async (snapshot) => {
    await mkdir(dirname(snapshotPath), { recursive: true });
    const temp = `${snapshotPath}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(snapshot));
    await rename(temp, snapshotPath);
  },
});

export async function getCommunityEvents() {
  const [snapshot, local] = await Promise.all([service.get(), getCollection('events')]);
  return { snapshot, events: mergeEvents(snapshot.events, local) };
}
