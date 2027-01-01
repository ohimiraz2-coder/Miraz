// The public website. Every page is a real page with its own address, written when the site is
// built, so it also works before the script has arrived and search engines can read all of it.
import { useMemo } from 'react';
import { Page } from '~/components/frame.jsx';
import { ViewerProvider } from '~/components/viewer.jsx';
import { Platform } from '~/lib/platform.jsx';
import { saves, toggleTheme, useReviews, useSender } from './shared.jsx';

/** All addresses are relative to the start of the site, which every page names in its <base>. */
export const href = to => {
  const [, path, rest] = /^\/([^?#]*)(.*)$/.exec(to);
  return `${path ? `${path}/` : './'}${rest}`;
};
const Link = ({ to, ...rest }) => <a href={href(to)} {...rest} />;

function saveFile(file) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

/** `at` is the address without slashes around it: '', 'cv', 'work/solar-pumps' or 'lost'. */
export function Site({ at, children }) {
  const home = at === '', { reviews, addReview } = useReviews(home);
  const value = useMemo(() => ({ Link, media: p => p, useSender, toggleTheme, counts: true, instant: saves, saveFile, here: href(`/${at}`), reviews, addReview }), [at, reviews, addReview]);
  return (
    <Platform.Provider value={value}>
      <ViewerProvider><Page at={home ? 'home' : at.split('/')[0]}>{children}</Page></ViewerProvider>
    </Platform.Provider>
  );
}
