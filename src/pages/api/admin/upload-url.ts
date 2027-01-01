import type { APIRoute } from 'astro';
import { getAdminFromCookies } from '../../../lib/aws/auth';
import { createPresignedImageUpload } from '../../../lib/aws/s3';

export const POST: APIRoute = async ({ request, cookies }) => {
  const admin = await getAdminFromCookies(cookies);
  if (!admin) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const folder = String(body.folder ?? 'spotlights');
    const contentType = String(body.contentType ?? '');
    const sizeBytes = Number(body.sizeBytes ?? 0);

    const result = await createPresignedImageUpload({ folder, contentType, sizeBytes });
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not prepare upload URL.';
    return Response.json({ error: message }, { status: 400 });
  }
};
