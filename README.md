# AWS Student Builder Group OAU

The community website for the AWS Student Builder Group at Obafemi Awolowo University, Ile-Ife. It shows what the group does, upcoming and past events, the team, member spotlights and how to join.

Built with [Astro](https://astro.build) and its Node standalone adapter. Event pages and community statistics render on requests using cached public Meetup data. A static-only host cannot run this version.

## Pages

| Route | What it shows |
| :-- | :-- |
| `/` | Home: intro, next event, past events, team, voices and how to join |
| `/spotlight` | Builds, wins and moments from members |
| `/spotlight/<id>` | One spotlight entry |
| `/design` | The design system: colours, type, components and states |

## Getting Started

You need Node.js 22.23.4 or newer.

```sh
npm install
npm run dev
```

The dev server runs at `http://localhost:4321`.

| Command | Action |
| :-- | :-- |
| `npm run dev` | Start the local dev server |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Serve the built site locally |

## Project Structure

```text
src/
├── components/         UI pieces: header, footer, event board, lead cards, mascot
├── content/            Markdown content, one file per entry
│   ├── events/
│   ├── showcase/
│   ├── team/
│   └── voices/
├── content.config.ts   Schemas for every content collection
├── data/site.json      Group name, intro, links and stats
├── layouts/            Base page layout
├── lib/                Event sorting and icon helpers
├── pages/              Routes
├── scripts/            Client-side motion and interactions
└── styles/             Design tokens and global styles
public/                 Static files served as is
```

## Updating Content

Most updates need no code changes. Add or edit a Markdown file in `src/content/` and the site picks it up on the next build. A wrong or missing field fails the build with a clear message.

### Events

Add a file to `src/content/events/`. Meetup events are discovered automatically. Optional local event files enrich those entries and preserve written recaps. Upcoming and past sections are evaluated on each page request.

```md
---
title: End-of-Year Hangout 2026
kind: hangout
start: 2026-12-05T12:00:00+01:00
end: 2026-12-05T18:00:00+01:00
mode: in-person
venue: Ọpọlọ Innovation Hub
meetup: https://www.meetup.com/aws-sbg-at-obafemi-awolowo-university/events/317175152/
---

A short description of the event.
```

- `kind`: `kickoff`, `workshop`, `talk`, `lab` or `hangout`
- `mode`: `online` or `in-person`
- Optional: `end`, `venueDetail`, `attended`, `highlight`, `photos`, `audience`
- Write times with the `+01:00` offset (WAT).

### Team

Add a file to `src/content/team/` with `name`, `role`, `unit` (`leadership`, `tech`, `events`, `community` or `design`) and `order`. `photo`, `linkedin`, `x`, `instagram` and `github` are optional.

### Spotlight

Add a file to `src/content/showcase/` with `title`, `kind` (`build`, `win`, `moment`, `announcement` or `article`), `by` and `date`. `summary`, `stack`, `link`, `linkLabel` and `photo` are optional. The Markdown body becomes the entry's page.

### Voices

Add a file to `src/content/voices/` with `quote`, `name` and `detail`.

### Placeholder Entries

Entries marked `sample: true` are placeholders. Replace them with real details and remove the flag.

### Links and Stats

Group links (Meetup, membership form, LinkedIn, X) live in `src/data/site.json`. The live member count comes from Meetup; the old manual count remains in the file for historical content compatibility.

## Design

Colours, type and spacing are tokens in `src/styles/tokens.css`. Change them there rather than in components. Run the dev server and open `/design` to see every token and component in one place.

## Links

- [Meetup](https://www.meetup.com/aws-sbg-at-obafemi-awolowo-university/)
- [Linktree](https://linktr.ee/awssbgoau)
- [LinkedIn](https://www.linkedin.com/company/aws-student-builder-group-oau)
- [X](https://x.com/awssbgoau)


## Meetup updates

Run `npm run build`, then `HOST=127.0.0.1 PORT=4321 npm start` for the production Node server. Deploy `dist/` with its installed production dependencies to a Node-capable host; no hosting service is provisioned by this change. `npm run dev` runs locally. `npm test` checks the parser, merging and cache behavior.

The server reads the public group page at most once per ten minutes per process when a visitor requests an event-backed page. New events published on Meetup appear without editing Markdown or rebuilding. No browser requests go directly to Meetup, no credentials are required, and no attendee identities are retained. This uses undocumented website data, so schema changes or blocked responses fall back to the last successful snapshot instead of publishing zero counts.

The snapshot is stored at `.cache/meetup.json`; set `MEETUP_CACHE_PATH` to a writable persistent path for persistence across releases. A bundled aggregate snapshot is the cold-start fallback. Read-only deployments retain updates in memory only. Multiple server processes each have their own cache; no shared distributed cache is configured. Refresh occurs on page requests, not continuously in an already-open tab.

Meetup's public group page exposes a recent event window (currently up to four upcoming and four past events). The site reports the advertised group event count but explicitly labels incomplete listings and links to the full Meetup calendar. It does not invent a complete registration total when the archive is truncated. No private GraphQL endpoint or undocumented pagination API is used.

### Adding or enriching an event

1. Publish the event on the group's Meetup calendar. The next successful refresh discovers it and creates its detail page automatically.
2. Optional: add a Markdown entry in `src/content/events/` with that exact Meetup URL to add a `kind`, highlight, venue detail, audience note or photos. Existing local URLs and written recaps stay available. Local titles take precedence; Meetup remains authoritative for dates, venue and RSVP numbers.
3. Public RSVP numbers use the requested attendee wording on the website. They do not establish verified attendance. Existing legacy `attended` values are not used as registration fallbacks.

### Volunteer spotlight

Add one Markdown file per volunteer to `src/content/volunteers/`. Profiles are grouped automatically by `team`: `tech`, `events`, `community` or `design`. Add any number of people per team; the layout wraps into compact rows. Team buttons filter a single compact grid on the homepage. Each selection starts with at most eight profiles and shows a remaining count when needed. Show more expands that selection inline; Show less collapses it, and changing teams resets it. Without JavaScript, the homepage stays capped at eight. Leadership remains in the separate team collection. Regular cards display names and portraits only. Each team has its own patterned photo mat; the image is inset so the design remains visible around opaque photographs. The role and contribution fields remain required in profile data and are displayed only for featured profiles.

```yaml
---
name: Full name
team: events
role: Event photographer
contribution: A specific contribution they made to the community.
photo: /volunteers/photo.jpg
order: 1
sample: false
published: true
---
```

Place photos in `public/volunteers/`. `photo` and `linkedin` are optional. `order` sorts people within their team; use `published: false` for drafts. The sixteen included sample profiles are marked `sample: true`. Replace their names, roles, contributions and portraits, then set `sample: false`. Existing profiles without `team` default to `community`. Set `featured: true` to place a person in the compact Featured volunteer row, outside the filtered template grid. The featured entry includes the approved Community Website Designer & Developer role; supply the actual portrait when available.

## Search metadata and production origin

Set `PUBLIC_SITE_URL` to the real HTTPS origin at **build time and runtime**, then rebuild and deploy the Node server. It enables canonical URLs, absolute social previews, structured data and `/sitemap.xml`. The local preview intentionally remains noindex until a public origin is configured; `/robots.txt` blocks crawling and the sitemap returns 503 in that state.

See [Search and sharing readiness](docs/seo.md) for implemented metadata, verification and the remaining public-domain, deployment and Search Console steps.
