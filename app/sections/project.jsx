import { conferences, project } from '~/lib/content.js';
import { ask } from '~/lib/ask.js';
import { Go } from '~/lib/platform.jsx';
import { ProjectStage, Still } from '~/components/live.jsx';
import { Icon, Picture, Species } from '~/components/bits.jsx';
import { CertificateButton, fromPhoto, useViewer } from '~/components/viewer.jsx';

/** Opens the contact form with a request for this paper already written. */
export const AskForCopy = ({ slug, className = 'textlink', children = 'Ask for a copy' }) => <Go to={`/?about=${slug}#contact`} className={className} onClick={() => ask(slug)}>{children}</Go>;

export function ProjectPage({ slug }) {
  const p = project(slug), open = useViewer(), talks = conferences.filter(c => c.project === slug);
  // the state of a paper has its own place
  const facts = [{ label: 'Year', value: p.year }, ...p.facts.filter(f => !p.paper || f.label !== 'Status')];
  return (
    <article className="case">
      <div className="split">
        <header className="split-text">
          <Go to="/#work" className="back"><Icon name="prev" size={18} />All work</Go>
          <h1>{p.title}</h1>
          <p className="lede">{p.summary}</p>
        </header>
        <div className="split-show"><ProjectStage key={p.scene} name={p.scene} label={p.alt} /></div>
        <dl className="facts">{facts.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
      </div>
      <div className="wrap case-body">
        {p.paper && (
          <aside className="case-paper">
            <p className="quiet">{p.paper.kind}</p>
            <h2><Species>{p.fullTitle}</Species></h2>
            <p>{[p.paper.state, p.paper.venue].filter(Boolean).join(', ')}</p>
            <AskForCopy slug={slug} className="button plain" />
          </aside>
        )}
        <div className="story">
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
          {talks.length > 0 && (
            <section>
              <h2>{talks.length === 1 ? 'The talk' : 'Talks'}</h2>
              <ul className="talks">
                {talks.map(t => (
                  <li key={t.title}>
                    <p className="when">{t.when}</p>
                    <div>
                      <p><b>{t.title}</b></p>
                      <p className="soft">{[t.role, t.place].filter(Boolean).join('. ')}</p>
                      {t.certificate && <CertificateButton id={t.certificate} />}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      <nav className="next" aria-label="More work">
        <div className="wrap">
          <Go to={`/work/${p.next.slug}`}>
            <span className="next-text"><span>Next project</span><b>{p.next.title}</b></span>
            <span className="next-show"><Still name={p.next.scene} card loading="lazy" decoding="async" /></span>
          </Go>
        </div>
      </nav>
    </article>
  );
}
