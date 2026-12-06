# Akshat — portfolio

Astro static site, deployed on Vercel (project `akshat-portfolio`).

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # outputs dist/
npm run check     # type-check
```

## Adding a project

Add a Markdown file to `src/content/projects/` (schema in `src/content.config.ts`) and its cover image to `src/assets/projects/`. Cards on the home page and the `/work/<file-name>/` case-study page are generated from it, ordered by `order`.
