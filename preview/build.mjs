// npm run preview:page  ->  dist/page, the page for Claude
// npm run preview:site  ->  dist/site, the public website for Vercel and GitHub Pages
// Both work without a server.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const site = process.argv.includes('--site');
// Vercel names the main address itself, also after a new domain is added there. The copy on GitHub Pages points to it too
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const address = process.env.SITE_URL ?? (vercel ? `https://${vercel}/` : 'https://mirazibnamin.vercel.app/');

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}dist/${site ? 'site' : 'page'}`, tmp = `${root}dist/tmp`;
const base = { root, configFile: false, publicDir: false, base: './', logLevel: 'warn', resolve: { alias: { '~': `${root}app` } }, define: { 'process.env.NODE_ENV': '"production"', __SITE__: JSON.stringify(site) } };

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({ ...base, build: { ssr: `${root}preview/server.jsx`, outDir: tmp, emptyOutDir: true, assetsInlineLimit: 0 } });
// the website gets new file names for every version, so nobody sees an old copy
const h = site ? '-[hash]' : '';
const made = await build({
  ...base,
  build: {
    outDir: out, emptyOutDir: true, assetsInlineLimit: 0, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 900,
    rolldownOptions: { input: `${root}preview/client.jsx`, output: { entryFileNames: `app${h}.js`, chunkFileNames: `[name]${h}.js`, assetFileNames: a => (a.names?.[0]?.endsWith('.css') ? `app${h}.css` : `[name]${h}[extname]`) } },
  },
});
await cp(`${root}public/media`, `${out}/media`, { recursive: true });
await cp(`${root}public/miraz-ibn-amin-cv.pdf`, `${out}/miraz-ibn-amin-cv.pdf`);
const { html } = await import(pathToFileURL(`${tmp}/server.js`).href);
let page = (await readFile(`${root}preview/${site ? 'site' : 'page'}.html`, 'utf8')).replace('<!--app-->', () => html());
if (site) {
  const { person, updated } = JSON.parse(await readFile(`${root}content/content.json`, 'utf8'));
  const safe = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const fill = {
    title: safe(`${person.name} | ${person.role}`), description: safe(person.description), url: address,
    person: JSON.stringify({
      '@context': 'https://schema.org', '@type': 'Person', name: person.name, url: address, image: `${address}media/miraz-ibn-amin.webp`, jobTitle: person.role,
      affiliation: { '@type': 'CollegeOrUniversity', name: 'Sher-e-Bangla Agricultural University', url: 'https://sau.edu.bd/' },
      address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' }, sameAs: person.links.map(l => l.url),
    }).replace(/</g, '\\u003c'),
  };
  page = page.replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k]);
  const files = [made].flat().flatMap(r => r.output).map(o => o.fileName);
  for (const [name, kind] of [['app.js', /^app-.*\.js$/], ['app.css', /^app-.*\.css$/], ['archivo-latin-standard-normal.woff2', /^archivo-.*\.woff2$/]]) {
    const real = files.find(f => kind.test(f));
    if (!real) throw new Error(`No file for ${name}`);
    page = page.replaceAll(`"${name}"`, `"${real}"`);
  }
  for (const f of ['favicon.svg', 'icon-256.png', 'icon-512.png', 'og.jpg', 'humans.txt']) await cp(`${root}public/${f}`, `${out}/${f}`);
  await writeFile(`${out}/.nojekyll`, '');
  await writeFile(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${address}sitemap.xml\n`);
  await writeFile(`${out}/404.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Page not found</title><meta http-equiv="refresh" content="0; url=${address}"><p>This page does not exist. <a href="${address}">Go to the home page</a></p></html>\n`);
  await writeFile(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${address}</loc><lastmod>${updated}</lastmod></url></urlset>\n`);
}
await writeFile(`${out}/index.html`, page);
await rm(tmp, { recursive: true, force: true });
console.log(`Page written to ${out}`);
