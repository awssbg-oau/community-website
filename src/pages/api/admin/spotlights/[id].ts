import type { APIRoute } from 'astro';
import { getAdminFromCookies } from '../../../../lib/aws/auth';
import { deleteSpotlightFromDynamo } from '../../../../lib/aws/dynamo';

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const admin = await getAdminFromCookies(cookies);
  if (!admin) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const id = (params.id ?? '').trim();
  if (!id) {
    return Response.json({ error: 'Spotlight id is required.' }, { status: 400 });
  }

  try {
    await deleteSpotlightFromDynamo(id);
    return Response.json({ status: 'DELETED', id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete spotlight.';
    return Response.json({ error: message }, { status: 500 });
  }
};
