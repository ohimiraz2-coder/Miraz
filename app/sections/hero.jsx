import { useEffect, useState } from 'react';
import content, { person } from '~/lib/content.js';
import { useCalm } from '~/lib/hooks.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { HeroStage } from '~/components/live.jsx';
import { Icon } from '~/components/bits.jsx';

const { stages } = content;

export function CvButton({ className = 'button plain' }) {
  const { media, CvLink } = usePlatform();
  if (CvLink) return <CvLink className={className}>Download CV</CvLink>;
  return <a className={className} href={media(person.cv)} download={person.cvName}>Download CV</a>;
}

export function Hero() {
  const [at, setAt] = useState(0), [auto, setAuto] = useState(true);
  const calm = useCalm(), playing = auto && !calm;
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => { if (!document.hidden) setAt(i => (i + 1) % stages.length); else setAt(i => i); }, at === 0 ? 6500 : 8000);
    return () => clearTimeout(t);
  }, [at, playing]);
  return (
    <section className="hero wrap" id="top" aria-labelledby="hero-title">
      <div className="hero-text">
        <p className="status"><i aria-hidden="true" />{person.status}</p>
        <h1 id="hero-title">{person.headline}</h1>
        <p className="lede">{person.intro}</p>
        <div className="actions">
          <Go to="/#work" className="button">View my work</Go>
          <CvButton />
        </div>
      </div>
      <div className="hero-show">
        <HeroStage state={stages[at].id} label={`3D model. ${stages[at].caption}`} onTouch={() => setAuto(false)} />
        <div className="steps" role="group" aria-label="What the model shows">
          {stages.map((s, i) => (
            <button key={s.id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setAuto(false); }}>{s.label}</button>
          ))}
          {!calm && (
            <button type="button" className="step-play" onClick={() => setAuto(a => !a)} aria-label={auto ? 'Pause the slideshow' : 'Play the slideshow'}>
              <Icon name={auto ? 'pause' : 'play'} size={16} />
            </button>
          )}
        </div>
        <p className="caption">{stages[at].caption}</p>
      </div>
    </section>
  );
}
