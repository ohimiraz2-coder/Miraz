// Wraps every public page and connects it to the server.
import { Link, Outlet, useActionData, useFetcher, useLocation, useRouteLoaderData } from 'react-router';
import { Page } from '~/components/frame.jsx';
import { ViewerProvider } from '~/components/viewer.jsx';
import content from '~/lib/content.js';
import { Platform } from '~/lib/platform.jsx';
import { publicReviews } from '~/server/store.js';

export async function loader() { return { reviews: await publicReviews() }; }

function useSender(kind) {
  const fetcher = useFetcher({ key: `send-${kind}` }), page = useActionData();
  const result = fetcher.data ?? (page?.kind === kind ? page : null);
  return { Form: fetcher.Form, props: { method: 'post', action: '/?index' }, busy: fetcher.state !== 'idle', result };
}

const PageLink = ({ to, ...rest }) => <Link to={to} viewTransition={!to.startsWith('/#') || undefined} prefetch="intent" {...rest} />;

function saveFile(file) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export default function Site({ loaderData }) {
  const root = useRouteLoaderData('root'), themer = useFetcher({ key: 'theme' });
  const { pathname } = useLocation();
  const theme = themer.formData?.get('theme') ?? root?.theme;
  const toggleTheme = () => {
    const now = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    themer.submit({ theme: now === 'dark' ? 'light' : 'dark' }, { method: 'post', action: '/api/theme' });
  };
  const value = { Link: PageLink, media: p => `/${p}`, useSender, theme, toggleTheme, reviews: [...content.reviews.items, ...[...(loaderData?.reviews ?? [])].reverse()], counts: true, saveFile, here: pathname };
  return <Platform.Provider value={value}><ViewerProvider><Page at={pathname === '/' ? 'home' : pathname.split('/')[1]}><Outlet /></Page></ViewerProvider></Platform.Provider>;
}
