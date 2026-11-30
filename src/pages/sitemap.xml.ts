import { getCollection } from 'astro:content';
import { getCommunityEvents } from '../lib/community';
import { publicOrigin } from '../lib/site-origin';
import { canonicalUrl } from '../lib/seo.mjs';

export async function GET() {
  if (!publicOrigin) return new Response('Set PUBLIC_SITE_URL to enable the production sitemap.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
  const [{ events }, items] = await Promise.all([getCommunityEvents(), getCollection('showcase')]);
  const paths = ['/', '/events/', '/spotlight/', '/join/', ...events.map(event => `/events/${event.id}/`), ...items.filter(item => !item.data.sample).map(item => `/spotlight/${item.id}/`)];
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...new Set(paths)].map(path => `<url><loc>${escape(canonicalUrl(publicOrigin, path)!)}</loc></url>`).join('')}</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
}
