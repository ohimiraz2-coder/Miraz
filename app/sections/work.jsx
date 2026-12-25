import { useState } from 'react';
import { AnimatePresence, LazyMotion } from 'motion/react';
import * as m from 'motion/react-m';
import content, { project, projects } from '~/lib/content.js';
import { useCalm } from '~/lib/hooks.js';
import { Go } from '~/lib/platform.jsx';
import { CardScene, SceneStage } from '~/components/live.jsx';
import { Icon, Picture, Species } from '~/components/bits.jsx';
import { fromPhoto, useViewer } from '~/components/viewer.jsx';

const features = () => import('~/lib/motion.js').then(m => m.default);

export function Work() {
  const [filter, setFilter] = useState('All');
  const calm = useCalm();
  const list = projects.filter(p => filter === 'All' || p.tags.includes(filter));
  return (
    <section className="band" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <div className="head">
          <h2 id="work-title">Selected work</h2>
          <div className="chips" role="group" aria-label="Filter the projects">
            {['All', ...content.filters].map(f => <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
        </div>
        <p className="unseen" aria-live="polite">{list.length} projects shown</p>
        <LazyMotion features={features} strict>
          <ul className="grid" data-all={filter === 'All'}>
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map(p => (
                <m.li key={p.slug} layout={calm ? false : 'position'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : 0.35, ease: [0.3, 0, 0.2, 1] }}>
                  <article className="card">
                    <CardScene name={p.scene} />
                    <div className="card-text">
                      <p className="meta"><span>{p.category}</span><span>{p.year}</span></p>
                      <h3><Go to={`/work/${p.slug}`}>{p.title}</Go></h3>
                      <p>{p.summary}</p>
                      <p className="card-status">{p.status}</p>
                    </div>
                  </article>
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        </LazyMotion>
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
