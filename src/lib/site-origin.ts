import { siteOrigin } from './seo.mjs';

export const publicOrigin = siteOrigin(process.env.PUBLIC_SITE_URL || import.meta.env.PUBLIC_SITE_URL);
