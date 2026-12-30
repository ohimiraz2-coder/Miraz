import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import content, { project, projects } from '~/lib/content.js';
import { Go } from '~/lib/platform.jsx';
import { CardScene, SceneStage } from '~/components/live.jsx';
import { Icon, Picture, Species } from '~/components/bits.jsx';
import { fromPhoto, useViewer } from '~/components/viewer.jsx';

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
            <li key={p.slug} style={{ '--name': `card-${p.slug}` }}>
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

export function CaseStudy({ slug }) {
  const p = project(slug), open = useViewer();
  return (
    <article className="case">
      <header className="wrap case-head">
        <Go to="/#work" className="back"><Icon name="prev" size={18} />All work</Go>
        <h1>{p.title}</h1>
        <p className="lede">{p.summary}</p>
      </header>
      <div className="case-show"><SceneStage key={p.scene} name={p.scene} label={`3D model for ${p.title}`} /></div>
      <div className="wrap case-body">
        <dl className="facts">
          <div><dt>Year</dt><dd>{p.year}</dd></div>
          {p.facts.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
        </dl>
        <div className="story">
          {p.fullTitle !== p.title && <p className="full"><Species>{p.fullTitle}</Species></p>}
          {p.story.map(s => (
            <section key={s.heading}><h2>{s.heading}</h2>{s.text.map((t, i) => <p key={i}>{t}</p>)}</section>
          ))}
          {p.photo && (
            <figure>
              <button type="button" className="frame" onClick={() => open([fromPhoto(p.photo)])} aria-label={`Enlarge photo: ${p.photo.caption}`}>
                <Picture name={p.photo.image} ratio={p.photo.ratio} alt={p.photo.alt} />
              </button>
              <figcaption>{p.photo.caption}</figcaption>
            </figure>
          )}
        </div>
      </div>
      <nav className="wrap next" aria-label="More work">
        <Go to={`/work/${p.next.slug}`}><span>Next project</span><b>{p.next.title}</b></Go>
      </nav>
    </article>
  );
}
