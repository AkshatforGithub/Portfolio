// @ts-check
import { defineConfig } from 'astro/config';

// Vercel sets VERCEL_PROJECT_PRODUCTION_URL at build time (e.g. akshat-portfolio-xyz.vercel.app),
// so canonical and Open Graph URLs follow whatever production domain the project gets.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site: host ? `https://${host}` : 'http://localhost:4321',
  // Catalyst moved from a case study to "Also built"; keep old links working.
  redirects: {
    '/work/catalyst': 'https://github.com/AkshatforGithub/Catalyst',
    '/work/relay': 'https://github.com/AkshatforGithub/Relay-support-bot',
  },
});
