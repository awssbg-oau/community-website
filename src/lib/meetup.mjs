const GROUP = 'aws-sbg-at-obafemi-awolowo-university';
export const MEETUP_URL = `https://www.meetup.com/${GROUP}/`;
const count = (n) => Number.isSafeInteger(n) && n >= 0;

export function parseMeetupPage(html) {
  const script = html.match(/<script\b(?=[^>]*\bid=["']__NEXT_DATA__["'])[^>]*>([\s\S]*?)<\/script>/i);
  if (!script) throw Error('Meetup page data unavailable');
  const cache = JSON.parse(script[1])?.props?.pageProps?.__APOLLO_STATE__;
  const group = Object.values(cache ?? {}).find(v => v.urlname === GROUP);
  if (!group || !count(group.stats?.memberCounts?.all)) throw Error('Meetup group data changed');
  const connections = Object.entries(group).filter(([key]) => key.startsWith('events(') && (key.includes('ACTIVE') || key.includes('PAST')));
  if (connections.length !== 2 || connections.some(([, c]) => !count(c.totalCount) || !Array.isArray(c.edges))) throw Error('Meetup event lists unavailable');
  const refs = [...new Set(connections.flatMap(([, c]) => c.edges.map(e => e.node?.__ref)))];
  const events = refs.map(ref => {
    const event = cache[ref];
    if (!event || !['ACTIVE', 'PAST'].includes(event.status) || event.group?.__ref !== `Group:${group.id}`) throw Error('Meetup event identity changed');
    const url = new URL(event.eventUrl);
    if (url.origin !== 'https://www.meetup.com' || url.pathname !== `/${GROUP}/events/${event.id}/`) throw Error('Untrusted Meetup event URL');
    const filtered = Object.entries(event).find(([k]) => k.startsWith('rsvps(') && k.includes('rsvpStatus') && k.includes('YES'))?.[1];
    const registered = filtered?.totalCount ?? event.going?.totalCount;
    if (!count(registered) || !event.title || !Number.isFinite(Date.parse(event.dateTime)) || (event.endTime && !Number.isFinite(Date.parse(event.endTime)))) throw Error('Meetup event fields unavailable');
    return { id: String(event.id), title: event.title, url: url.href, start: event.dateTime, end: event.endTime ?? null, mode: event.isOnline ? 'online' : 'in-person', venue: event.isOnline ? 'Online' : cache[event.venue?.__ref]?.name || 'See Meetup for venue', registered, capacity: count(event.maxTickets) && event.maxTickets > 0 ? event.maxTickets : null };
  });
  const totalEvents = connections.reduce((sum, [, c]) => sum + c.totalCount, 0);
  return { members: group.stats.memberCounts.all, totalEvents, complete: events.length === totalEvents, events };
}

export function mergeEvents(remote, local) {
  const entries = remote.map(event => {
    const existing = local.find(entry => entry.data.meetup === event.url);
    return { id: existing?.id ?? `meetup-${event.id}`, data: { ...existing?.data, title: existing?.data.title ?? event.title, start: new Date(event.start), end: event.end ? new Date(event.end) : undefined, mode: event.mode, venue: event.venue, meetup: event.url, kind: existing?.data.kind ?? 'talk', photos: existing?.data.photos ?? [], registered: event.registered, capacity: event.capacity, attended: undefined }, imported: !existing };
  });
  return [...entries, ...local.filter(entry => !remote.some(e => e.url === entry.data.meetup)).map(entry => ({ ...entry, data: { ...entry.data, attended: undefined } }))];
}

export function createMeetupService({ fetchPage, fallback, now = Date.now, ttl = 600_000, save = async () => {} }) {
  let current = fallback;
  let nextAttempt = 0;
  let pending;
  return { async get() {
    if (pending) return pending;
    if (current && now() < nextAttempt) return current;
    pending = (async () => {
      try {
        const parsed = parseMeetupPage(await fetchPage());
        current = { ...parsed, fetchedAt: new Date(now()).toISOString(), stale: false };
        await save(current).catch(() => {});
      } catch {
        if (!current) throw Error('Meetup unavailable and no saved snapshot');
        current = { ...current, stale: true };
      } finally { nextAttempt = now() + ttl; }
      return current;
    })();
    try { return await pending; } finally { pending = undefined; }
  } };
}
