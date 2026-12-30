// A small game with real genetics: two true breeding parents, their F1 and sixteen F2 plants.
// Vrs1 (two rows, dominant) lies on chromosome 2H and Blp1 (black, dominant) on 1H, so the two
// are passed on independently of each other.
import { useEffect, useRef, useState } from 'react';
import content from '~/lib/content.js';
import { usePlatform } from '~/lib/platform.jsx';
import { Icon } from '~/components/bits.jsx';

const ROWS = [['two', '2 rows'], ['six', '6 rows']], HUSKS = [['gold', 'Gold'], ['black', 'Black']];
const say = p => `${p.rows === 'two' ? 'two' : 'six'} rows, ${p.husk}`;
const key = p => `${p.rows}-${p.husk}`;
const pick = pair => pair[Math.random() < 0.5 ? 0 : 1];
const PLANTS = 16, KINDS = [['two', 'black'], ['two', 'gold'], ['six', 'black'], ['six', 'gold']].map(([rows, husk]) => ({ rows, husk }));

/** Both copies of both genes. A capital letter is dominant. */
const genes = p => ({ rows: p.rows === 'two' ? 'V' : 'v', husk: p.husk === 'black' ? 'B' : 'b' });
const looks = (rows, husk) => ({ rows: rows.includes('V') ? 'two' : 'six', husk: husk.includes('B') ? 'black' : 'gold' });

function breed(mother, father) {
  const m = genes(mother), f = genes(father), rows = [m.rows, f.rows], husk = [m.husk, f.husk];
  return { first: looks(rows, husk), grow: () => Array.from({ length: PLANTS }, () => looks([pick(rows), pick(rows)], [pick(husk), pick(husk)])), split: { rows: m.rows !== f.rows, husk: m.husk !== f.husk } };
}

function Ear({ look, ...rest }) {
  const { media } = usePlatform(), src = media(`media/plants/${key(look)}`);
  return <picture><source type="image/avif" srcSet={`${src}.avif`} /><img src={`${src}.webp`} width="300" height="696" alt="" loading="lazy" decoding="async" draggable="false" {...rest} /></picture>;
}

function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="either">
      <legend className="unseen">{legend}</legend>
      {options.map(([v, label]) => <label key={v} data-look={v}><input type="radio" name={name} value={v} checked={v === value} onChange={() => onChange(v)} /><span>{label}</span></label>)}
    </fieldset>
  );
}

function Parent({ title, look, set }) {
  return (
    <div className="parent">
      <p className="parent-name">{title}</p>
      <Ear key={key(look)} look={look} />
      <Choice legend={`Rows of the ${title.toLowerCase()}`} name={`${title}-rows`} options={ROWS} value={look.rows} onChange={rows => set({ ...look, rows })} />
      <Choice legend={`Husk of the ${title.toLowerCase()}`} name={`${title}-husk`} options={HUSKS} value={look.husk} onChange={husk => set({ ...look, husk })} />
    </div>
  );
}

/** What grew, against what is to be expected. */
function Tally({ plants, split, first }) {
  // three quarters show the dominant form, one quarter the hidden one, for each gene on its own
  const share = p => PLANTS * ['rows', 'husk'].reduce((s, t) => s * (split[t] ? (p[t] === first[t] ? 0.75 : 0.25) : Number(p[t] === first[t])), 1);
  const rows = KINDS.map(p => ({ p, n: plants.filter(x => key(x) === key(p)).length, share: share(p) })).filter(r => r.n || r.share).sort((a, b) => b.share - a.share);
  return (
    <ul className="tally">
      {rows.map(({ p, n, share: s }) => <li key={key(p)}><span>{say(p)}</span><i aria-hidden="true"><b data-look={p.husk} style={{ width: `${(n / PLANTS) * 100}%` }} /></i><span className="tally-n"><b>{n}</b>{s < PLANTS && <small>, expected {s}</small>}</span></li>)}
    </ul>
  );
}

export function CrossGame() {
  const c = content.cross, panel = useRef(null), moved = useRef(false);
  const [mother, setMother] = useState({ rows: 'two', husk: 'gold' }), [father, setFather] = useState({ rows: 'six', husk: 'black' });
  const [step, setStep] = useState(0), [plants, setPlants] = useState([]), [turn, setTurn] = useState(0), [dust, setDust] = useState(false);
  const { first, grow, split } = breed(mother, father), mixed = split.rows + split.husk;
  const rare = mixed === 2 ? plants.filter(p => key(p) === 'six-gold').length : 0;
  useEffect(() => { if (moved.current) panel.current?.focus({ preventScroll: true }); }, [step]);
  const told = step === 1 ? `First generation: every plant has ${say(first)}.` : step === 2 ? `Second generation: ${KINDS.map(p => [p, plants.filter(x => key(x) === key(p)).length]).filter(([, n]) => n).map(([p, n]) => `${n} with ${say(p)}`).join(', ')}.` : '';
  const to = n => { moved.current = true; setStep(n); };
  const cross = () => { setDust(true); setTimeout(() => { setDust(false); to(1); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 950); };
  const sow = () => { setPlants(grow()); setTurn(t => t + 1); to(2); };
  return (
    <section className="band tinted cross" id="cross" aria-labelledby="cross-title">
      <div className="wrap">
        <div className="cross-text">
          <h2 id="cross-title">{c.title}</h2>
          <p className="lede">{c.text}</p>
        </div>
        <div className="cross-panel" ref={panel} tabIndex={-1} role="group" aria-labelledby="cross-title" data-step={step}>
          <p className="unseen" aria-live="polite">{told}</p>
          {step === 0 && (
            <>
              <div className="parents">
                <Parent title="Mother" look={mother} set={setMother} />
                <Icon name="close" size={20} />
                <Parent title="Father" look={father} set={setFather} />
                {dust && <div className="pollen" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--y': `${(i * 37) % 60}px`, '--d': `${(i * 53) % 300}ms` }} />)}</div>}
              </div>
              <button type="button" className="button wide" onClick={cross} disabled={dust}>Cross them</button>
            </>
          )}
          {step === 1 && (
            <div className="child">
              <Ear look={first} loading="eager" />
              <div>
                <h3>First generation (F1)</h3>
                <p>Every plant looks the same: <b>{say(first)}</b>.</p>
                <p>{mixed === 0 ? 'Both parents were alike, so their children are too.' : mixed === 2 ? 'Two rows and the black husk are dominant. The other forms are still there, only hidden.' : 'The dominant form shows. The other one is still there, only hidden.'}</p>
                <div className="actions">
                  <button type="button" className="button" onClick={sow}>Grow their children</button>
                  <button type="button" className="textlink" onClick={() => to(0)}>Other parents</button>
                </div>
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="family">
              <h3>Second generation (F2)</h3>
              <ul className="ears" key={turn} aria-label={`${PLANTS} plants of the second generation`}>
                {plants.map((p, i) => <li key={i} style={{ '--i': i }} data-rare={(mixed === 2 && key(p) === 'six-gold') || undefined}><Ear look={p} loading="eager" decoding="sync" /></li>)}
              </ul>
              <Tally plants={plants} split={split} first={first} />
              <p className="verdict">{mixed === 0 ? 'No differences, so there is nothing to choose from. A breeder needs variety.' : mixed === 1 ? 'The hidden form is back, in about one plant of four. Now a breeder can choose.' : rare ? <><b>You found {rare === 1 ? 'the rare one' : `${rare} rare ones`}!</b> Only about one plant in 16 has six rows and a gold husk.</> : 'No plant with six rows and a gold husk this time. Only about one in 16 has both. Try again!'}</p>
              <div className="actions">
                <button type="button" className="button" onClick={sow}><Icon name="again" size={19} />Grow again</button>
                <button type="button" className="textlink" onClick={() => to(0)}>Other parents</button>
              </div>
            </div>
          )}
        </div>
        <p className="hint cross-note">{c.note}</p>
      </div>
    </section>
  );
}
