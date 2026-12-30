import content from '~/lib/content.js';
import { Picture } from '~/components/bits.jsx';
import { CertificateButton, fromPhoto, useViewer } from '~/components/viewer.jsx';
import { usePlatform } from '~/lib/platform.jsx';
import { CvButton } from './hero.jsx';

function Timeline({ title, items }) {
  return (
    <section className="line">
      <h3>{title}</h3>
      <ol>
        {items.map(x => (
          <li key={x.when + x.title}>
            <p className="when">{x.when}</p>
            <div>
              <h4>{x.title}</h4>
              <p className="place">{x.place}</p>
              <p>{x.note}</p>
              {x.certificate && <CertificateButton id={x.certificate} />}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function About() {
  const { media } = usePlatform(), open = useViewer(), a = content.about;
  return (
    <section className="band" id="about" aria-labelledby="about-title">
      <div className="wrap">
        <div className="bio">
          <picture>
            <source type="image/avif" srcSet={`${media('media/miraz-ibn-amin-small.avif')} 480w, ${media('media/miraz-ibn-amin.avif')} 1000w`} sizes="(min-width: 900px) 380px, 60vw" />
            <img className="portrait" src={media('media/miraz-ibn-amin-small.webp')} srcSet={`${media('media/miraz-ibn-amin-small.webp')} 480w, ${media('media/miraz-ibn-amin.webp')} 1000w`} sizes="(min-width: 900px) 380px, 60vw" width="1000" height="1000" alt={a.photoAlt} loading="lazy" decoding="async" />
          </picture>
          <div>
            <h2 id="about-title">About me</h2>
            {a.bio.map((t, i) => <p key={i}>{t}</p>)}
            <h3>{a.interestsTitle}</h3>
            <ul className="ticks">{a.interests.map(t => <li key={t}>{t}</li>)}</ul>
            <CvButton />
          </div>
        </div>

        <section className="skills" aria-labelledby="skills-title">
          <h3 id="skills-title">{a.skillsTitle}</h3>
          <ol>
            {a.skills.map(s => <li key={s.stage}><h4>{s.stage}</h4><ul>{s.items.map(i => <li key={i}>{i}</li>)}</ul></li>)}
          </ol>
          <dl>{a.languages.map(l => <div key={l.name}><dt>{l.name}</dt><dd>{l.level}</dd></div>)}</dl>
        </section>

        <div className="past">
          <div>
            <Timeline title="Education" items={content.education} />
            <figure>
              <button type="button" className="frame" onClick={() => open([fromPhoto(a.field)])} aria-label={`Enlarge photo: ${a.field.caption}`}>
                <Picture name={a.field.image} ratio={a.field.ratio} alt={a.field.alt} />
              </button>
              <figcaption>{a.field.caption}</figcaption>
            </figure>
          </div>
          <Timeline title="Experience and service" items={content.experience} />
        </div>
      </div>
    </section>
  );
}
