import { index, layout, route } from '@react-router/dev/routes';

export default [
  layout('routes/site.jsx', [
    index('routes/home.jsx'),
    route('cv', 'routes/cv.jsx'),
    route('work/:slug', 'routes/work.jsx'),
    route('*', 'routes/missing.jsx'),
  ]),
  route('inbox', 'routes/inbox.jsx'),
  route('api/theme', 'routes/theme.js'),
  route('sitemap.xml', 'routes/sitemap.js'),
];
