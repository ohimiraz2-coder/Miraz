import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse, useFetcher, useRouteLoaderData } from 'react-router';
import font from '@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2?url';
import { person } from '~/lib/content.js';
import { getTheme } from '~/server/session.js';
import './styles/site.css';

export const links = () => [
  { rel: 'preload', href: font, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
  { rel: 'apple-touch-icon', href: '/icon-256.png' },
  { rel: 'manifest', href: '/manifest.json' },
  { rel: 'author', href: '/humans.txt', type: 'text/plain' },
];

export async function loader({ request }) {
  const { origin, pathname } = new URL(request.url);
  return { theme: await getTheme(request), origin, canonical: origin + (pathname === '/' ? '/' : pathname.replace(/\/$/, '')) };
}

export function Layout({ children }) {
  const root = useRouteLoaderData('root'), fetcher = useFetcher({ key: 'theme' });
  const theme = fetcher.formData?.get('theme') ?? root?.theme ?? undefined;
  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0f1c15" />
        <Meta />
        {root?.canonical && <link rel="canonical" href={root.canonical} />}
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() { return <Outlet />; }

export function ErrorBoundary({ error }) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="wrap lost">
      <h1>{missing ? 'This page does not exist' : 'Something went wrong'}</h1>
      <p className="lede">{missing ? 'The address may have changed.' : `Please try again in a moment, or write to ${person.email}.`}</p>
      <p><a className="button" href="/">Go to the home page</a></p>
    </main>
  );
}
