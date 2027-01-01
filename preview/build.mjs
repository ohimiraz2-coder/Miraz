// npm run preview:page  ->  dist/page, the page for Claude
// npm run preview:site  ->  dist/site, the public website for Vercel and GitHub Pages
// Both work without a server. They use Preact in place of React: the same code, a fifth of the size.
import { cp, mkdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build, minify } from 'vite';

const site = process.argv.includes('--site');
// Vercel names the main address itself, also after a new domain is added there. The copy on GitHub Pages points to it too
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const address = process.env.SITE_URL ?? (vercel ? `https://${vercel}/` : 'https://mirazibnamin.vercel.app/');

const root = fileURLToPath(new URL('..', import.meta.url));
const kind = site ? 'site' : 'page', out = `${root}dist/${kind}`, tmp = `${root}dist/tmp`;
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
await build({ ...base, build: { ssr: `${root}preview/${kind}-server.jsx`, outDir: tmp, emptyOutDir: true, assetsInlineLimit: 0, rolldownOptions: { output: { entryFileNames: 'server.js' } } } });
// What a page needs at once comes in three files: the start, what all pages share, and its own part.
// What is loaded later, and only by some, stays apart.
const own = /app\/(sections\/(home|work|game|about|forms|cv|lost)\.|components\/(reviews|quick|field|tag)\.|lib\/barley\.|live\/(stage|cards|engine)\.)|preview\/(parts|site-client)/;
const split = site ? { manualChunks: id => (own.test(id) || id.endsWith('.css') ? undefined : 'base') } : {};
// the website gets new file names for every version, so nobody sees an old copy
const h = site ? '-[hash]' : '';
const made = await build({
  ...base,
  build: {
    outDir: out, emptyOutDir: true, assetsInlineLimit: 0, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 900, target: 'es2020',
    rolldownOptions: { input: `${root}preview/${kind}-client.jsx`, output: { ...split, entryFileNames: `app${h}.js`, chunkFileNames: `[name]${h}.js`, assetFileNames: a => (a.names?.[0]?.endsWith('.css') ? `app${h}.css` : `[name]${h}[extname]`) } },
  },
});
await cp(`${root}public/media`, `${out}/media`, { recursive: true });
await cp(`${root}public/miraz-ibn-amin-cv.pdf`, `${out}/miraz-ibn-amin-cv.pdf`);
const { html } = await import(pathToFileURL(`${tmp}/server.js`).href);
const frame = await readFile(`${root}preview/${kind}.html`, 'utf8');

if (!site) await writeFile(`${out}/index.html`, frame.replace('<!--app-->', () => html()));
else {
  const { person, projects, updated } = JSON.parse(await readFile(`${root}content/content.json`, 'utf8'));
  const files = [made].flat().flatMap(r => r.output).map(o => o.fileName);
  const real = kind => { const f = files.find(x => kind.test(x)); if (!f) throw new Error(`No file like ${kind}`); return f; };
  // the styles are part of every page, so the first picture needs one trip less
  const css = real(/^app-.*\.css$/), styles = (await readFile(`${out}/${css}`, 'utf8')).trim();
  if (styles.includes('</')) throw new Error('The styles cannot be put into the page');
  await unlink(`${out}/${css}`);

  const moved = { ...Object.fromEntries(projects.map(p => [p.slug, `work/${p.slug}/`])), record: 'cv/#conferences', certificates: 'cv/#certificates' };
  const early = (await minify('early.js', await readFile(`${root}preview/early.js`, 'utf8'))).code.trim();
  const author = {
    '@type': 'Person', '@id': `${address}#miraz`, name: person.name, url: address, image: `${address}media/miraz-ibn-amin.webp`, jobTitle: person.role,
    affiliation: { '@type': 'CollegeOrUniversity', name: 'Sher-e-Bangla Agricultural University', url: 'https://sau.edu.bd/' },
    address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' }, sameAs: person.links.map(l => l.url),
  };
  const plain = t => t.replaceAll('*', '');
  const pages = [
    { at: '', part: 'home', title: `${person.name} | ${person.role}`, description: person.description, data: { '@context': 'https://schema.org', ...author } },
    { at: 'cv', part: 'cv', title: `CV | ${person.name}`, description: `The full record of ${person.name}: education, papers, conferences, awards, experience, training and certificates.`, data: { '@context': 'https://schema.org', '@type': 'ProfilePage', url: `${address}cv/`, dateModified: updated, mainEntity: author } },
    ...projects.map(p => ({
      at: `work/${p.slug}`, part: 'work', title: `${p.title} | ${person.name}`, description: p.summary, type: 'article', image: `og/${p.slug}.jpg`,
      data: {
        '@context': 'https://schema.org', '@type': p.paper ? (p.paper.kind === 'Journal paper' ? 'ScholarlyArticle' : 'Thesis') : 'CreativeWork', name: plain(p.fullTitle), headline: p.title, description: p.summary,
        url: `${address}work/${p.slug}/`, image: `${address}og/${p.slug}.jpg`, author, ...(p.paper && { creativeWorkStatus: p.paper.state }),
      },
    })),
    { at: 'lost', part: 'lost', file: '404.html', title: `Page not found | ${person.name}`, description: 'This page does not exist.', data: {}, base: address },
  ];
  const safe = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  for (const p of pages) {
    const url = p.file ? address : address + (p.at ? `${p.at}/` : '');
    const fill = {
      at: p.at, name: safe(person.name), title: safe(p.title), description: safe(p.description), type: p.type ?? 'website', url, image: `${address}${p.image ?? 'og.jpg'}`,
      base: p.base ?? (p.at ? '../'.repeat(p.at.split('/').length) : './'), data: JSON.stringify(p.data).replace(/</g, '\\u003c'),
      early: `${p.at ? '' : `window.__moved=${JSON.stringify(moved)};`}${early}`,
    };
    const page = frame.replace('<!--app-->', () => html(p.at)).replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k])
      .replace('"app.js"', `"${real(/^app-.*\.js$/)}"`).replace('"base.js"', `"${real(/^base-.*\.js$/)}"`).replace('"part.js"', `"${real(new RegExp(`^${p.part}-.*\\.js$`))}"`).replace('"archivo.woff2"', `"${real(/^archivo-(?!more).*\.woff2$/)}"`)
      .replace('<link rel="stylesheet" href="app.css">', () => `<style>${styles}</style>`);
    const file = `${out}/${p.file ?? `${p.at ? `${p.at}/` : ''}index.html`}`;
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, p.file ? page.replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">') : page);
  }

  await writeFile(`${out}/miraz-ibn-amin.vcf`, await card(person));
  await writeFile(`${out}/site.webmanifest`, JSON.stringify({
    name: person.name, short_name: 'Miraz', description: person.description, start_url: './', scope: './', display: 'minimal-ui', background_color: '#ffffff', theme_color: '#ffffff',
    icons: [256, 512].map(n => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
  }));
  for (const f of ['favicon.svg', 'icon-256.png', 'icon-512.png', 'og.jpg', 'humans.txt']) await cp(`${root}public/${f}`, `${out}/${f}`);
  await cp(`${root}public/og`, `${out}/og`, { recursive: true });
  await writeFile(`${out}/.nojekyll`, '');
  await writeFile(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${address}sitemap.xml\n`);
  await writeFile(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter(p => !p.file).map(p => `<url><loc>${address}${p.at ? `${p.at}/` : ''}</loc><lastmod>${updated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
}
await rm(tmp, { recursive: true, force: true });
console.log(`Written to ${out}`);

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
