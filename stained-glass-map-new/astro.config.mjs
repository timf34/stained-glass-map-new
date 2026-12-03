import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { prepareWindowLight } from './scripts/prepare-window-light.mjs';

// https://astro.build/config
export default defineConfig({
  integrations: [
    { name: 'window-light', hooks: { 'astro:config:setup': prepareWindowLight } },
    react() // For interactive islands (Map, Filters, Modals)
  ],
  output: 'static', // Fully static site
  site: 'https://stainedglassmap.com', // Update with your domain
});
