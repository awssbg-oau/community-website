import { defineConfig } from 'astro/config';
import { siteOrigin } from './src/lib/seo.mjs';

export default defineConfig({
  site: siteOrigin(process.env.PUBLIC_SITE_URL),
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
