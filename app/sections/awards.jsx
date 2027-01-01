import { useRef } from 'react';
import content, { certificate } from '~/lib/content.js';
import { Icon, Picture } from '~/components/bits.jsx';
import { CertificateButton, fromCertificate, fromPhoto, useViewer } from '~/components/viewer.jsx';

/** What opens for a fellowship: its certificate, its poster or its photos. */
export function picturesOf(f) {
  const c = f.certificate && certificate(f.certificate);
  return [c ? fromCertificate(c) : { src: `media/photos/${f.image}.webp`, title: f.title, line: f.when, alt: f.alt }, ...(f.more ?? []).map(fromPhoto)];
}

function Fellowships() {
  const open = useViewer();
  return (
    <ul className="fellows">
      {content.fellowships.map(f => {
        const c = f.certificate && certificate(f.certificate);
        return (
          <li key={f.title}>
            <button type="button" className="thumb" onClick={() => open(picturesOf(f))} aria-label={`Enlarge: ${f.title}`}>
              <Picture folder={c ? 'certificates' : 'photos'} name={c ? c.image : f.image} ratio="4/3" alt={f.alt} sizes="180px" />
            </button>
            <div><h3>{f.title}</h3><p>{f.note}</p></div>
            <p className="when">{f.when}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function Awards() {
  const open = useViewer(), { prizes, prizePhoto } = content;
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
        <Fellowships />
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
