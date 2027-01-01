import { defineConfig } from 'astro/config';
import awsAmplify from 'astro-aws-amplify';
import { siteOrigin } from './src/lib/seo.mjs';

export default defineConfig({
  site: siteOrigin(process.env.PUBLIC_SITE_URL),
  trailingSlash: 'always',
  output: 'server',
  adapter: awsAmplify(),
  devToolbar: { enabled: false },
});
