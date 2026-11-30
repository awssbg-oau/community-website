import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import { siteOrigin } from './src/lib/seo.mjs';

export default defineConfig({
  site: siteOrigin(process.env.PUBLIC_SITE_URL),
  trailingSlash: 'always',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  devToolbar: { enabled: false },
});
