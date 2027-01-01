import content from '~/lib/content.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { CvButton } from './hero.jsx';

export function About() {
  const { media } = usePlatform(), a = content.about;
  return (
    <section className="band" id="about" aria-labelledby="about-title">
      <div className="wrap bio">
        <picture>
          <source type="image/avif" srcSet={`${media('media/miraz-ibn-amin-small.avif')} 480w, ${media('media/miraz-ibn-amin.avif')} 1000w`} sizes="(min-width: 900px) 480px, 62vw" />
          <img className="portrait" src={media('media/miraz-ibn-amin-small.webp')} srcSet={`${media('media/miraz-ibn-amin-small.webp')} 480w, ${media('media/miraz-ibn-amin.webp')} 1000w`} sizes="(min-width: 900px) 480px, 62vw" width="1000" height="1000" alt={a.photoAlt} loading="lazy" decoding="async" />
        </picture>
        <div>
          <h2 id="about-title">About me</h2>
          {a.bio.map((t, i) => <p key={i}>{t}</p>)}
          <h3>{a.interestsTitle}</h3>
          <ul className="ticks">{a.interests.map(t => <li key={t}>{t}</li>)}</ul>
          <div className="actions">
            <Go to="/cv" className="button">See my full CV</Go>
            <CvButton />
          </div>
        </div>
      </div>
    </section>
  );
}
