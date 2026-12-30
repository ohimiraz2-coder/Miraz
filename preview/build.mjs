// npm run preview:page  ->  dist/page, the page for Claude
// npm run preview:site  ->  dist/site, the public website for Vercel and GitHub Pages
// Both work without a server. They use Preact in place of React: the same code, a fifth of the size.
import { cp, mkdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const site = process.argv.includes('--site');
// Vercel names the main address itself, also after a new domain is added there. The copy on GitHub Pages points to it too
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const address = process.env.SITE_URL ?? (vercel ? `https://${vercel}/` : 'https://mirazibnamin.vercel.app/');

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}dist/${site ? 'site' : 'page'}`, tmp = `${root}dist/tmp`;
const alias = [
  { find: '~', replacement: `${root}app` },
  { find: /^react$/, replacement: 'preact/compat' },
  { find: /^react-dom$/, replacement: 'preact/compat' },
  { find: /^react-dom\/client$/, replacement: 'preact/compat/client' },
  { find: /^react-dom\/server$/, replacement: 'preact-render-to-string' },
  { find: /^react\/jsx(-dev)?-runtime$/, replacement: 'preact/jsx-runtime' },
];
const base = { root, configFile: false, publicDir: false, base: './', logLevel: 'warn', resolve: { alias }, define: { 'process.env.NODE_ENV': '"production"', __SITE__: JSON.stringify(site) } };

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
  const real = (name, kind) => { const f = files.find(x => kind.test(x)); if (!f) throw new Error(`No file for ${name}`); return f; };
  page = page.replaceAll('"app.js"', `"${real('app.js', /^app-.*\.js$/)}"`).replaceAll('"archivo.woff2"', `"${real('archivo.woff2', /^archivo-(?!more).*\.woff2$/)}"`);
  // the styles are part of the page, so the first picture needs one trip less
  const css = real('app.css', /^app-.*\.css$/), styles = (await readFile(`${out}/${css}`, 'utf8')).trim();
  if (styles.includes('</')) throw new Error('The styles cannot be put into the page');
  page = page.replace('<link rel="stylesheet" href="app.css">', () => `<style>${styles}</style>`);
  await unlink(`${out}/${css}`);
  await writeFile(`${out}/miraz-ibn-amin.vcf`, await card(person));
  await writeFile(`${out}/site.webmanifest`, JSON.stringify({
    name: person.name, short_name: 'Miraz', description: person.description, start_url: './', scope: './', display: 'minimal-ui', background_color: '#ffffff', theme_color: '#ffffff',
    icons: [256, 512].map(n => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
  }));
  for (const f of ['favicon.svg', 'icon-256.png', 'icon-512.png', 'og.jpg', 'humans.txt']) await cp(`${root}public/${f}`, `${out}/${f}`);
  await writeFile(`${out}/.nojekyll`, '');
  await writeFile(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${address}sitemap.xml\n`);
  await writeFile(`${out}/404.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Page not found</title><meta http-equiv="refresh" content="0; url=${address}"><p>This page does not exist. <a href="${address}">Go to the home page</a></p></html>\n`);
  await writeFile(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${address}</loc><lastmod>${updated}</lastmod></url></urlset>\n`);
}
await writeFile(`${out}/index.html`, page);
await rm(tmp, { recursive: true, force: true });
console.log(`Page written to ${out}`);

/** The contact card for "Save my contact". It has no phone number and no street address, like the website. */
async function card(person) {
  const clean = t => t.replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n');
  const photo = (await readFile(`${root}preview/face.jpg`)).toString('base64');
  const words = person.name.split(' '), [city, country] = person.place.split(',').map(t => t.trim());
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0', `N:${clean(words.at(-1))};${clean(words.slice(0, -1).join(' '))};;;`, `FN:${clean(person.name)}`, `TITLE:${clean(person.role)}`,
    'ORG:Sher-e-Bangla Agricultural University', `EMAIL;TYPE=INTERNET:${person.email}`, `ADR;TYPE=WORK:;;;${clean(city)};;;${clean(country ?? '')}`, `URL:${address}`,
    ...person.links.flatMap((l, i) => [`item${i + 1}.URL:${l.url}`, `item${i + 1}.X-ABLabel:${clean(l.label)}`]), `PHOTO;ENCODING=b;TYPE=JPEG:${photo}`, 'END:VCARD',
  ];
  // a line has at most 75 characters, the next one goes on after a space
  return lines.map(l => l.match(/^.{1,75}|.{1,74}/g).join('\r\n ')).join('\r\n') + '\r\n';
}
