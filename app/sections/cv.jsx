// The whole record on one page: study, papers, talks, awards, work, skills, courses and certificates.
import { useEffect, useRef, useState } from 'react';
import content, { certificates, conferences, papers } from '~/lib/content.js';
import { useSection } from '~/lib/hooks.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { Picture, Species } from '~/components/bits.jsx';
import { CertificateButton, fromCertificate, useViewer } from '~/components/viewer.jsx';
import { picturesOf } from './awards.jsx';
import { CvButton } from './hero.jsx';
import { AskForCopy } from './project.jsx';

const { cv, education, experience, prizes, fellowships, about } = content;
const list = id => content.records.find(r => r.id === id).items;
const PARTS = [
  ['education', 'Education', education.length], ['papers', cv.papers.title, papers.length], ['conferences', 'Conferences', conferences.length],
  ['honours', 'Awards and fellowships', prizes.length + fellowships.length], ['experience', 'Experience and service', experience.length], ['skills', 'Skills and languages'],
  ['training', 'Training', list('training').length], ['workshops', 'Workshops and seminars', list('workshops').length], ['certificates', 'Certificates', certificates.length],
];
/** The places on this page, for links that come from outside. */
export const CV_PARTS = PARTS.map(p => p[0]);

function Part({ id, text, children }) {
  const [, title] = PARTS.find(p => p[0] === id);
  return <section id={id} aria-labelledby={`${id}-title`}><h2 id={`${id}-title`}>{title}</h2>{text && <p className="soft">{text}</p>}{children}</section>;
}

/** One line of a list: when, what, where, and what can be opened. */
function Row({ when, title, children, side }) {
  return (
    <li>
      <p className="when">{when}</p>
      <div><h3>{title}</h3>{children}</div>
      {side && <div className="row-side">{side}</div>}
    </li>
  );
}

function Certificates() {
  const open = useViewer(), [all, setAll] = useState(false), items = certificates.map(fromCertificate);
  return (
    <>
      <ul className="wall" data-all={all}>
        {certificates.map((c, i) => (
          <li key={c.id}>
            <button type="button" onClick={() => open(items, i)} aria-label={`Open certificate: ${c.title}, ${c.issuer}`}>
              <span className="paper-box"><Picture folder="certificates" name={c.image} ratio={c.ratio} alt="" sizes="(min-width: 1000px) 210px, 45vw" /></span>
              <b>{c.title}</b><span>{c.issuer}</span>
            </button>
          </li>
        ))}
      </ul>
      {!all && <button type="button" className="button plain more phone-only" onClick={() => setAll(true)}>{`Show all ${certificates.length} certificates`}</button>}
    </>
  );
}

export function CvPage() {
  const { here = '' } = usePlatform(), now = useSection(CV_PARTS), open = useViewer(), index = useRef(null);
  // on a phone the index is one line: the part you are reading stays in view
  useEffect(() => {
    const a = now && index.current.querySelector('[aria-current]');
    if (a && index.current.scrollWidth > index.current.clientWidth) index.current.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
  }, [now]);
  const event = x => <Row key={x.title} when={x.when} title={x.title} side={x.certificate && <CertificateButton id={x.certificate} />}>{(x.role || x.place) && <p>{[x.role, x.place].filter(Boolean).join('. ')}</p>}{x.paper && <p className="soft">“{x.paper}”</p>}</Row>;
  return (
    <div className="wrap cv">
      <header className="cv-head">
        <h1>{cv.title}</h1>
        <p className="lede">{cv.text}</p>
        <CvButton className="button" />
      </header>
      <nav className="cv-index" aria-label="On this page">
        <ul ref={index}>{PARTS.map(([id, label, n]) => <li key={id}><a href={`${here}#${id}`} aria-current={now === id ? 'true' : undefined}>{label}{n && <span>{n}</span>}</a></li>)}</ul>
      </nav>
      <div className="cv-body">
        <Part id="education">
          <ul className="rows">{education.map(x => <Row key={x.title} when={x.when} title={x.title}><p>{x.place}</p><p className="soft">{x.note}</p></Row>)}</ul>
        </Part>
        <Part id="papers" text={cv.papers.text}>
          <ul className="rows">
            {papers.map(p => (
              <Row key={p.slug} when={p.paper.state} title={<Species>{p.fullTitle}</Species>}>
                <p>{[p.paper.kind, p.paper.venue].filter(Boolean).join('. ')}</p>
                <p className="links-row"><Go to={`/work/${p.slug}`} className="textlink">About this study</Go><AskForCopy slug={p.slug} /></p>
              </Row>
            ))}
          </ul>
        </Part>
        <Part id="conferences"><ul className="rows">{conferences.map(event)}</ul></Part>
        <Part id="honours">
          <ul className="rows">
            {prizes.map(x => <Row key={x.title} when={x.when} title={`${x.rank}, ${x.title}`} side={x.certificate && <CertificateButton id={x.certificate} />}><p>{x.note}</p></Row>)}
            {fellowships.map(f => (
              <Row key={f.title} when={f.when} title={f.title} side={f.certificate ? <CertificateButton id={f.certificate} /> : f.show && <button type="button" className="textlink" onClick={() => open(picturesOf(f))}>{`See ${f.show}`}<span className="unseen">: {f.title}</span></button>}><p>{f.note}</p></Row>
            ))}
          </ul>
        </Part>
        <Part id="experience">
          <ul className="rows">{experience.map(x => <Row key={x.when + x.title} when={x.when} title={x.title} side={x.certificate && <CertificateButton id={x.certificate} />}><p>{x.place}</p><p className="soft">{x.note}</p></Row>)}</ul>
        </Part>
        <Part id="skills">
          <div className="skills">
            <ul>{about.skills.map(s => <li key={s.stage}><h3>{s.stage}</h3><ul>{s.items.map(i => <li key={i}>{i}</li>)}</ul></li>)}</ul>
            <dl>{about.languages.map(l => <div key={l.name}><dt>{l.name}</dt><dd>{l.level}</dd></div>)}</dl>
          </div>
        </Part>
        <Part id="training"><ul className="rows">{list('training').map(event)}</ul></Part>
        <Part id="workshops"><ul className="rows">{list('workshops').map(event)}</ul></Part>
        <Part id="certificates"><Certificates /></Part>
      </div>
    </div>
  );
}
