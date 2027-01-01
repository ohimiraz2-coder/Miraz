import { renderToString } from 'react-dom/server';
import Cv from './parts/cv.jsx';
import Home from './parts/home.jsx';
import Lost from './parts/lost.jsx';
import Work from './parts/work.jsx';
import { Site } from './site.jsx';

const parts = { home: Home, cv: Cv, work: Work, lost: Lost };
export function html(at) {
  const [kind, slug] = at.split('/'), Part = parts[kind || 'home'];
  return renderToString(<Site at={at}><Part slug={slug} /></Site>);
}
