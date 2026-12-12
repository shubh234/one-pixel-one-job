import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { GAMES } from './src/data/games.js';

const SITE = 'https://playretro.pages.dev';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function metaBlock({ title, description, url, image }) {
  return [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="PlayRetro" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  ].join('\n    ');
}

// After the build, write a static page for every game at /play/<slug>/ with its own title,
// description and share-card image (link previews on X / WhatsApp / Discord can't run JS),
// plus a sitemap and robots.txt. The pages boot the same SPA, which opens the game from the URL.
function playRetroPages() {
  return {
    name: 'playretro-pages',
    apply: 'build',
    closeBundle() {
      const dist = path.resolve('dist');
      const indexPath = path.join(dist, 'index.html');
      if (!fs.existsSync(indexPath)) return;
      const base = fs.readFileSync(indexPath, 'utf8');
      const hasOg = (slug) => fs.existsSync(path.join(dist, 'og', `${slug}.png`));

      const homeTitle = `PlayRetro — Play ${GAMES.length} classic & pixel games in your browser`;
      const homeDesc = `${GAMES.length} classic & retro browser games. Zero downloads, no signup. Just open a game and play.`;
      const home = base.replace(
        '</head>',
        `    ${metaBlock({ title: homeTitle, description: homeDesc, url: `${SITE}/`, image: `${SITE}/og/home.png` })}\n  </head>`
      );
      fs.writeFileSync(indexPath, home);

      for (const g of GAMES) {
        const title = `${g.name} — Play free on PlayRetro`;
        const description = `${g.description} Controls: ${g.controls}. Free, no download, no signup.`;
        const url = `${SITE}/play/${g.slug}`;
        const image = `${SITE}/og/${hasOg(g.slug) ? g.slug : 'home'}.png`;
        const html = base
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
          .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(description)}" />`)
          .replace('</head>', `    ${metaBlock({ title, description, url, image })}\n  </head>`);
        const dir = path.join(dist, 'play', g.slug);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), html);
      }

      const today = new Date().toISOString().slice(0, 10);
      const urls = [`${SITE}/`, ...GAMES.map((g) => `${SITE}/play/${g.slug}`)];
      fs.writeFileSync(
        path.join(dist, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`)
          .join('\n')}\n</urlset>\n`
      );
      fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
    },
  };
}

export default defineConfig({
  plugins: [playRetroPages()],
});
