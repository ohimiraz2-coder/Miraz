import { useEffect, useRef, useState } from 'react';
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

/** How a barley cross is made, told with his own photos from the trial. */
function Story() {
  const [at, setAt] = useState(0), [shown, setShown] = useState(stages[0].id), [auto, setAuto] = useState(true), [seen, setSeen] = useState(false);
  const calm = useCalm(), box = useRef(null), playing = auto && !calm;
  const now = stages.find(s => s.id === shown), number = stages.indexOf(now) + 1; // the words change together with the picture
  const step = by => setAt(i => (i + by + stages.length) % stages.length);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div className="hero-show" ref={box} role="group" aria-label="How I breed barley, in photos from my own trial">
      <HeroStage state={stages[at].id} next={stages[(at + 1) % stages.length].id} label={now.alt} onShow={setShown} onSwipe={by => { step(by); setAuto(false); }} />
      <div className="tale">
        <div className="tale-line">
          <div className="tale-bars">
            {stages.map((s, i) => (
              <button key={s.id} type="button" aria-label={`${i + 1}. ${s.label}`} aria-current={i === at ? 'step' : undefined} data-done={i < at || undefined} onClick={() => { setAt(i); setAuto(false); }}>
                <span>{i === at && <i key={`${at}${playing}`} data-run={playing || undefined} style={{ animationPlayState: seen && shown === s.id ? 'running' : 'paused' }} onAnimationEnd={() => step(1)} />}</span>
              </button>
            ))}
          </div>
          {!calm && (
            <button type="button" className="tale-play" onClick={() => setAuto(a => !a)} aria-label={auto ? 'Pause' : 'Play'}>
              <Icon name={auto ? 'pause' : 'play'} size={17} />
            </button>
          )}
        </div>
        <div className="tale-text" key={now.id} aria-live={playing ? 'off' : 'polite'}>
          <p className="tale-title">{number}. {now.label}</p>
          <p>{now.caption}</p>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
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
      <Story />
    </section>
  );
}
