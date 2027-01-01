import { hydrateRoot } from 'react-dom/client';
import '~/styles/site.css';
import { Site } from './site.jsx';

// each page brings only its own part of the code
const parts = {
  home: () => import('./parts/home.jsx'), cv: () => import('./parts/cv.jsx'), work: () => import('./parts/work.jsx'), lost: () => import('./parts/lost.jsx'),
};
const root = document.getElementById('app'), { at } = root.dataset, [kind, slug] = at.split('/');
const { default: Part } = await parts[kind || 'home']();
hydrateRoot(root, <Site at={at}><Part slug={slug} /></Site>);
