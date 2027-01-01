import content, { projects } from '~/lib/content.js';

export function loader({ request }) {
  const { origin } = new URL(request.url);
  const urls = ['/', '/cv', ...projects.map(p => `/work/${p.slug}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${origin}${u}</loc><lastmod>${content.updated}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
