import { defineConfig } from 'astro/config';
import amplify from '@aws-amplifygen3/adapter-astro';
import { siteOrigin } from './src/lib/seo.mjs';

export default defineConfig({
  site: siteOrigin(process.env.PUBLIC_SITE_URL),
  trailingSlash: 'always',
  output: 'server',
  adapter: amplify(),
  vite: {
    ssr: {
      noExternal: ['@hugeicons/core-free-icons'],
    },
  },
  devToolbar: { enabled: false },
});
