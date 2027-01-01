import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { getAdminFromCookies } from '../../../../lib/aws/auth';
import {
  getSpotlightFromDynamo,
  listSpotlightsFromDynamo,
  putSpotlightToDynamo,
  slugifySpotlightId,
  type SpotlightRecord,
} from '../../../../lib/aws/dynamo';

const SpotlightInputSchema = z.object({
  id: z.string().trim().optional(),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  kind: z.enum(['build', 'win', 'moment', 'announcement', 'article']),
  by: z.string().trim().min(2, 'Author name is required').max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  summary: z.string().trim().max(320).optional().or(z.literal('')),
  stack: z.array(z.string().trim().min(1)).max(12).default([]),
  link: z.string().trim().url('Link must be a valid URL').optional().or(z.literal('')),
  linkLabel: z.string().trim().max(48).optional().or(z.literal('')),
  photo: z.string().trim().optional().or(z.literal('')),
  body: z.string().trim().min(10, 'Write at least a short body in Markdown'),
  published: z.boolean().default(true),
});

export const GET: APIRoute = async ({ cookies }) => {
  const admin = await getAdminFromCookies(cookies);
  if (!admin) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const items = await listSpotlightsFromDynamo(true);
    return Response.json({ items });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list spotlights.';
    return Response.json({ error: message }, { status: 500 });
  }
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const admin = await getAdminFromCookies(cookies);
  if (!admin) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = SpotlightInputSchema.safeParse(raw);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return Response.json({ error: firstIssue?.message ?? 'Invalid spotlight data.' }, { status: 400 });
    }

    const data = parsed.data;
    const id = slugifySpotlightId(data.id || data.title);
    if (!id) {
      return Response.json({ error: 'Could not derive a valid URL slug from the title.' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const existing = await getSpotlightFromDynamo(id).catch(() => null);

    const record: SpotlightRecord = {
      id,
      title: data.title,
      kind: data.kind,
      by: data.by,
      date: data.date,
      summary: data.summary || undefined,
      stack: data.stack,
      link: data.link || undefined,
      linkLabel: data.linkLabel || undefined,
      photo: data.photo || undefined,
      body: data.body,
      sample: false,
      published: data.published,
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    await putSpotlightToDynamo(record);
    return Response.json({ item: record }, { status: existing ? 200 : 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save spotlight.';
    return Response.json({ error: message }, { status: 500 });
  }
};
