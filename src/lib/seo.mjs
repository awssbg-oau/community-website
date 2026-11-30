export function siteOrigin(value) {
  if (!value) return undefined;
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw Error('PUBLIC_SITE_URL must be an absolute site origin without a path or credentials');
  if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname)) return undefined;
  return url.origin;
}

export function canonicalUrl(origin, pathname) {
  if (!origin) return undefined;
  const path = pathname === '/' ? '/' : `${pathname.replace(/\/+$/, '')}/`;
  return new URL(path, origin).href;
}

export function serializeSchema(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function organizationSchema(site, origin) {
  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: `${site.name} at ${site.school}`,
    alternateName: site.short,
    url: `${origin}/`,
    description: site.intro,
    sameAs: [site.links.meetup, site.links.linkedin, site.links.x].filter(Boolean),
  };
}

export function eventSchema(event, origin, site) {
  const data = event.data;
  const url = canonicalUrl(origin, `/events/${event.id}`);
  return {
    '@type': 'Event',
    '@id': `${url}#event`,
    name: data.title,
    description: data.highlight || `${data.title}, an AWS Student Builder Group OAU ${data.kind}.`,
    url,
    startDate: data.start.toISOString(),
    ...(data.end ? { endDate: data.end.toISOString() } : {}),
    eventAttendanceMode: `https://schema.org/${data.mode === 'online' ? 'OnlineEventAttendanceMode' : 'OfflineEventAttendanceMode'}`,
    location: data.mode === 'online'
      ? { '@type': 'VirtualLocation', url: data.meetup }
      : { '@type': 'Place', name: data.venue, ...(data.venueDetail ? { address: data.venueDetail } : {}) },
    organizer: { '@id': `${origin}/#organization`, name: `${site.name} OAU`, url: `${origin}/` },
    ...(data.photos?.length ? { image: data.photos.map(image => new URL(image, origin).href) } : {}),
  };
}
