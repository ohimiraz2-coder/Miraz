import { useRef, useState } from 'react';
import content, { certificate, certificates } from '~/lib/content.js';
import { Icon, Picture } from '~/components/bits.jsx';
import { CertificateButton, fromCertificate, fromPhoto, useViewer } from '~/components/viewer.jsx';

export function Awards() {
  const open = useViewer();
  const { prizes, prizePhoto, fellowships } = content;
  return (
    <section className="band" id="awards" aria-labelledby="awards-title">
      <div className="wrap">
        <h2 id="awards-title">Awards and fellowships</h2>
        <div className="prizes">
          <ol>
            {prizes.map(p => (
              <li key={p.title}>
                <p className="rank">{p.rank}</p>
                <h3>{p.title}</h3>
                <p>{p.note}</p>
                <p className="when">{p.when}</p>
                {p.certificate && <CertificateButton id={p.certificate} />}
              </li>
            ))}
          </ol>
          <figure>
            <button type="button" className="frame" onClick={() => open([fromPhoto({ ...prizePhoto, ratio: '1800/1200' })])} aria-label="Enlarge the award ceremony photo">
              <Picture name={prizePhoto.image} ratio="1800/1200" alt={prizePhoto.alt} />
            </button>
            <figcaption>{prizePhoto.caption}</figcaption>
          </figure>
        </div>
        <ul className="fellows">
          {fellowships.map(f => {
            const c = f.certificate && certificate(f.certificate);
            const view = c ? fromCertificate(c) : { src: `media/photos/${f.image}.webp`, title: f.title, line: f.when, alt: f.alt };
            return (
              <li key={f.title}>
                <button type="button" className="thumb" onClick={() => open([view, ...(f.more ?? []).map(fromPhoto)])} aria-label={`Enlarge: ${f.title}`}>
                  <Picture folder={c ? 'certificates' : 'photos'} name={c ? c.image : f.image} ratio="4/3" alt={f.alt} sizes="180px" />
                </button>
                <div><h3>{f.title}</h3><p>{f.note}</p></div>
                <p className="when">{f.when}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Record() {
  const [at, setAt] = useState(0), [all, setAll] = useState(false), tabs = useRef([]);
  const lists = content.records, list = lists[at];
  const FIRST = 4; // on a phone
  const show = i => { setAt(i); setAll(false); };
  const key = e => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    const n = (at + by + lists.length) % lists.length;
    show(n); tabs.current[n]?.focus();
  };
  return (
    <section className="band tinted" id="record" aria-labelledby="record-title">
      <div className="wrap">
        <div className="head">
          <h2 id="record-title">Conferences and training</h2>
          <div className="chips" role="tablist" aria-label="Lists" onKeyDown={key}>
            {lists.map((l, i) => (
              <button key={l.id} ref={el => { tabs.current[i] = el; }} type="button" role="tab" id={`tab-${l.id}`} aria-controls="record-panel" aria-selected={i === at} tabIndex={i === at ? 0 : -1} onClick={() => show(i)}>{l.label}</button>
            ))}
          </div>
        </div>
        <ul className="rows" data-all={all} role="tabpanel" id="record-panel" aria-labelledby={`tab-${list.id}`}>
          {list.items.map(x => (
            <li key={x.title}>
              <p className="when">{x.when}</p>
              <div>
                <h3>{x.title}</h3>
                {(x.role || x.place) && <p>{[x.role, x.place].filter(Boolean).join('. ')}</p>}
                {x.paper && <p className="paper">“{x.paper}”</p>}
              </div>
              {x.certificate ? <CertificateButton id={x.certificate} /> : <span />}
            </li>
          ))}
        </ul>
        {list.items.length > FIRST && !all && <button type="button" className="button plain more phone-only" onClick={() => setAll(true)}>{`Show all ${list.items.length}`}</button>}
      </div>
    </section>
  );
}

export function Certificates() {
  const open = useViewer(), [all, setAll] = useState(false);
  const FIRST = 10, items = certificates.map(fromCertificate);
  const list = all ? certificates : certificates.slice(0, FIRST);
  return (
    <section className="band" id="certificates" aria-labelledby="cert-title">
      <div className="wrap">
        <h2 id="cert-title">Certificates</h2>
        <ul className="wall" data-all={all}>
          {list.map((c, i) => (
            <li key={c.id}>
              <button type="button" onClick={() => open(items, i)} aria-label={`Open certificate: ${c.title}, ${c.issuer}`}>
                <span className="paper-box"><Picture folder="certificates" name={c.image} ratio={c.ratio} alt="" sizes="(min-width: 1000px) 230px, 45vw" /></span>
                <b>{c.title}</b><span>{c.issuer}</span>
              </button>
            </li>
          ))}
        </ul>
        {certificates.length > FIRST && (
          <button type="button" className="button plain more" onClick={() => setAll(a => !a)} aria-expanded={all}>{all ? 'Show fewer certificates' : `Show all ${certificates.length} certificates`}</button>
        )}
      </div>
    </section>
  );
}

export function Photos() {
  const open = useViewer(), track = useRef(null);
  const { gallery } = content, items = gallery.map(fromPhoto);
  const slide = by => {
    const el = track.current, step = el.firstElementChild.getBoundingClientRect().width + 20;
    el.scrollBy({ left: by * step * Math.max(1, Math.floor(el.clientWidth / step / 1.4)), behavior: 'smooth' });
  };
  return (
    <section className="band photos" id="photos" aria-labelledby="photos-title">
      <div className="wrap head">
        <h2 id="photos-title">Photos from events</h2>
        <div className="pair">
          <button type="button" className="round" onClick={() => slide(-1)} aria-label="Earlier photos"><Icon name="prev" /></button>
          <button type="button" className="round" onClick={() => slide(1)} aria-label="More photos"><Icon name="next" /></button>
        </div>
      </div>
      <ul className="track" ref={track} tabIndex={0} aria-label="Photos from events" onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); slide(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); slide(-1); } }}>
        {gallery.map((p, i) => (
          <li key={p.image} style={{ '--r': p.ratio }}>
            <button type="button" className="frame" onClick={() => open(items, i)} aria-label={`Enlarge photo: ${p.caption}`}>
              <Picture name={p.image} ratio={p.ratio} alt={p.alt} sizes="(min-width: 900px) 560px, 84vw" />
            </button>
            <p>{p.caption}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
