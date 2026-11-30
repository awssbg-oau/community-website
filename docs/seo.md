# Search and sharing readiness

## Implemented

- Shared page metadata provides descriptive titles, descriptions, canonical URLs, Open Graph URLs, locale and 1200 × 630 PNG previews, plus Twitter large-image cards.
- Organization, WebSite and WebPage JSON-LD identify the community and each indexable page. Event detail pages add factual Event JSON-LD with real dates, delivery mode, venue and organizer. RSVP totals are not described as verified attendance, and no offers, ratings, cancellation status or fictitious people are added to structured data.
- `/sitemap.xml` lists the homepage, events directory, join page, community spotlight directory, current local/imported event detail routes and genuine spotlight entries. It uses the same cached event service as the visible pages. Sample spotlight entries, the internal design page and missing pages are excluded.
- `/robots.txt` advertises the production sitemap. Internal design and sample spotlight pages are marked noindex. Missing pages and unknown event IDs return real HTTP 404 responses with noindex rather than redirecting to the event directory.
- One primary heading was verified on every sitemap route. Descriptions and canonical URLs are generated server-side, so crawlers do not need client JavaScript to discover them. Canonical URLs exclude tracking queries and fragments.
- JSON-LD serialization escapes HTML script delimiters. Origin configuration rejects path/credential-bearing values and suppresses localhost URLs.

## Production activation

No public production domain is recorded in the repository configuration, README or GitHub repository homepage. Set `PUBLIC_SITE_URL` to the actual public origin, for example the HTTPS origin selected for deployment, **both when building and when running** the Node server. Do not use the example validation domain from tests. A rebuild is required because spotlight detail pages are prerendered.

Without this setting, pages deliberately emit noindex, canonical/social-image absolute URLs and JSON-LD are omitted, robots disallows crawling and the sitemap returns 503. This prevents the local preview or an unknown deployment hostname becoming the canonical indexed website.

After deploying with the verified public origin:

1. Confirm HTTPS, preferred hostname redirects and public 200 responses for canonical URLs.
2. Check `/robots.txt`, `/sitemap.xml`, the social-preview PNG and representative page source on the public host.
3. Verify ownership in Google Search Console, submit the sitemap and inspect the homepage and an event URL. Search Console ownership and deployment have not been performed by this local pass.
4. Validate event pages with Google's Rich Results Test. Search appearance eligibility and indexing are determined by search engines; structured data does not guarantee rich results or rankings.
5. Replace demonstration content and supply actual volunteer photographs and approved role descriptions before public launch.

## Verification performed

Production build passed. Ten automated tests passed, including origin/canonical safety, JSON-LD script escaping and factual event schema. A production server using a test origin served nine sitemap routes; all were HTTP 200 with matching canonical and Open Graph URL, social preview metadata, indexable robots directive, one H1 and parseable JSON-LD. Event schemas were present on event detail routes. Sample/design noindex and both missing-route and missing-event HTTP 404/noindex were verified. The test build was replaced by a normal unconfigured local build afterwards.

This pass does not claim a live Lighthouse score, search-engine submission, public indexing, improved ranking or public deployment. Field performance should be checked on the deployed host with real traffic and final photographs.
