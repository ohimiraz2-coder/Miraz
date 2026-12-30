import { useEffect, useRef, useState } from 'react';
import content, { person } from '~/lib/content.js';
import { useCalm } from '~/lib/hooks.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { HeroStage } from '~/components/live.jsx';
import { Icon } from '~/components/bits.jsx';

const { stages, quick } = content;

export function CvButton({ className = 'button plain', children = 'Download CV' }) {
  const { media, CvLink } = usePlatform();
  if (CvLink) return <CvLink className={className}>{children}</CvLink>;
  return <a className={className} href={media(person.cv)} download={person.cvName}>{children}</a>;
}

/** Sends the address of the website through the phone's own share menu, or copies it. */
export function useShare() {
  const [state, setState] = useState('');
  useEffect(() => { if (!state) return; const t = setTimeout(() => setState(''), 2600); return () => clearTimeout(t); }, [state]);
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: person.name, text: `${person.name}, ${person.role}`, url: person.site }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(person.site); setState('Copied'); } catch { setState('No access'); }
  };
  return [state, share];
}

/** LinkedIn, ORCID, email, CV and share, right at the start. */
function QuickLinks() {
  const [state, share] = useShare();
  return (
    <ul className="links" aria-label="Find me here">
      {person.links.map(l => <li key={l.url}><a href={l.url} target="_blank" rel="noopener"><Icon name={l.icon} />{l.label}</a></li>)}
      <li><a href={`mailto:${person.email}`}><Icon name="contact" />Email</a></li>
      <li className="links-cv"><CvButton className="">{<><Icon name="paper" />CV</>}</CvButton></li>
      <li><button type="button" onClick={share}><Icon name={state === 'Copied' ? 'check' : 'share'} /><span aria-live="polite">{state || 'Share'}</span></button></li>
    </ul>
  );
}

/** The round portrait. Like in the apps everybody knows, the ring means: tap me, there is a story. */
function Hello() {
  const { media } = usePlatform(), [View, setView] = useState(null), [seen, setSeen] = useState(false), loading = useRef(null);
  useEffect(() => { try { setSeen(localStorage.getItem('quick-seen') === 'yes'); } catch { /* stays new */ } }, []);
  const get = () => (loading.current ??= import('~/components/quick.jsx').catch(() => { loading.current = null; }));
  const open = async () => {
    const m = await get();
    if (!m) return;
    setView(() => m.Quick);
    setSeen(true);
    try { localStorage.setItem('quick-seen', 'yes'); } catch { /* shown as new again next time */ }
  };
  const face = media('media/face'), n = quick.slides.length, part = (2 * Math.PI * 37) / n;
  return (
    <div className="hello">
      <button type="button" className="face" onClick={open} onPointerDown={get} onPointerEnter={get} data-seen={seen || undefined} aria-label={quick.title}>
        <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="37" fill="none" strokeWidth="3.4" strokeLinecap="round" strokeDasharray={`${(part - 7.4).toFixed(2)} 7.400`} /></svg>
        <picture><source type="image/avif" srcSet={`${face}.avif`} /><img src={`${face}.webp`} width="192" height="192" alt="" /></picture>
      </button>
      <div>
        <p className="status">{person.status}</p>
        <button type="button" className="textlink" onClick={open} onPointerEnter={get}><Icon name="play" size={15} />{quick.title}</button>
      </div>
      {View && <View onClose={() => setView(null)} />}
    </div>
  );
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
      <Hello />
      <h1 id="hero-title">{person.headline}</h1>
      <QuickLinks />
      <Story />
      <div className="hero-more">
        <p className="lede">{person.intro}</p>
        <div className="actions">
          <Go to="/#work" className="button">View my work</Go>
          <CvButton />
        </div>
      </div>
    </section>
  );
}
