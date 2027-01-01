import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import content, { projects } from '~/lib/content.js';
import { Go } from '~/lib/platform.jsx';
import { CardScene } from '~/components/live.jsx';

export function Work() {
  const [filter, setFilter] = useState('All'), grid = useRef(null);
  const list = projects.filter(p => filter === 'All' || p.tags.includes(filter));
  // the browser itself moves the cards to their new places
  const choose = f => {
    const el = grid.current, paint = () => { flushSync(() => setFilter(f)); el.scrollLeft = 0; };
    if (f === filter) return;
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce), (max-width: 639px)').matches) return paint();
    el.dataset.moving = '';
    const change = document.startViewTransition(paint);
    change.ready.catch(() => {}); // the next change came first
    change.finished.finally(() => { delete el.dataset.moving; });
  };
  return (
    <section className="band" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <div className="head">
          <h2 id="work-title">Selected work</h2>
          <div className="chips" role="group" aria-label="Filter the projects">
            {['All', ...content.filters].map(f => <button key={f} type="button" aria-pressed={f === filter} onClick={() => choose(f)}>{f}</button>)}
          </div>
        </div>
        <p className="unseen" aria-live="polite">{list.length} projects shown</p>
        <ul className="grid" data-all={filter === 'All'} ref={grid}>
          {list.map(p => (
            <li key={p.slug} data-card={p.slug} style={{ '--name': `card-${p.slug}` }}>
              <article className="card">
                <CardScene name={p.scene} />
                <div className="card-text">
                  <p className="meta"><span>{p.category}</span><span>{p.year}</span></p>
                  <h3><Go to={`/work/${p.slug}`}>{p.title}</Go></h3>
                  <p>{p.summary}</p>
                  <p className="card-status">{p.status}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
