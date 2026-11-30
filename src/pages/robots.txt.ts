import { publicOrigin } from '../lib/site-origin';

export function GET() {
  const body = publicOrigin
    ? `User-agent: *\nAllow: /\nDisallow: /design/\n\nSitemap: ${publicOrigin}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
