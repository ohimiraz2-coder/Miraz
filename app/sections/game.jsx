// Breed your own barley. Two parents are crossed, and the best plant is kept season after
// season until all of its children look alike. The rules are in app/lib/barley.js.
import { useEffect, useRef, useState } from 'react';
import { FIRST_WISH, SOWN, TRAITS, WORDS, best, join, line, look, lost, match, missing, nextWish, score, seedBank, sow, stable, tell, test } from '~/lib/barley.js';
import content, { person } from '~/lib/content.js';
import { useCalm } from '~/lib/hooks.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { Icon } from '~/components/bits.jsx';

const noun = { ...WORDS, black: 'a black husk', gold: 'a gold husk' };
const big = t => t[0].toUpperCase() + t.slice(1);
const count = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const wait = ms => new Promise(done => setTimeout(done, ms));
const buzz = pattern => { try { navigator.vibrate?.(pattern); } catch { /* not every phone can */ } };
const fresh = wish => ({ wish, lines: seedBank(wish), pair: [], beds: [], at: 0, turn: 0, anyway: false });
// plants in a bed are not soldiers: each one is turned and sized a little differently
const noise = n => { const x = Math.sin(n * 91.7 + 4.1) * 15731.7; return x - Math.floor(x); };

/** The words under the bed: what there is to see, and what to do next. */
function say(s, looks, end, won, copies, move, unfit) {
  const { wish, at } = s, now = s.beds[at - 1], all = list => join(list.map(w => noun[w]));
  if (move) {
    if (!move.stay) return now ? 'This one is the best of them. Its seeds go into the soil.' : 'These two fit, because together they have everything.';
    return now ? 'It pollinates itself, as barley does, and its seeds go into the soil.' : 'Pollen of the father goes to the mother, and her seeds go into the soil.';
  }
  if (!now) {
    const [m, f] = s.pair.map(i => s.lines[i]);
    if (!m) return 'Tap two plants to cross. Or just press the button, and two are chosen for you.';
    if (!f) return `Mother: ${tell(m)}. Now tap a father, or press the button.`;
    return unfit.length ? `Neither of them has ${all(unfit)}, so their children cannot have it. They need another father.` : 'Together they have everything. Now cross them.';
  }
  if (unfit.length && !end) return `${at === 1 ? `All ${SOWN} look the same: ${tell(looks[0])}. ` : ''}None of them can have ${all(unfit)}, because neither parent had it.`;
  if (at === 1 && copies) return 'Three genes in the order of the wish, two copies of each. Blue is what the farmer wants. Six blue dots breed true.';
  if (at === 1) return `The first generation. All ${SOWN} look the same: ${tell(looks[0])}. The rest is only hidden. A DNA test shows it.`;
  if (won) return `All ${SOWN} children look the same, and so will theirs. Your line breeds true after ${at + 1} seasons. Give it a name.`;
  if (s.anyway) return `It is not what the farmer asked for, but it breeds true and it is yours. Give it a name.`;
  if (end) return `This line breeds true, but the farmer asked for ${all(missing(looks[0], wish))}. ${unfit.length ? 'Choose other parents' : 'Go back a season'}, or keep it as it is.`;
  const no = lost([now.from], wish);
  if (no.length) return `None of them can have ${all(no)}, because the plant you kept had lost it. Go back a season.`;
  if (copies) {
    const all6 = copies.filter(c => score(c) === 6).length, mine = now.keep !== null && copies[now.keep], gone = mine && lost([now.plants[now.keep]], wish);
    if (!mine && all6) return all6 === 1 ? 'One plant has six blue dots. It will breed true, so tap it.' : `${all6} plants have six blue dots. They will breed true, so tap one of them.`;
    if (!mine) return 'No plant has six blue dots yet. Tap one that has many, with blue in every pair.';
    if (gone.length) return `It has no blue dot for ${all(gone)}, so that is lost for good. Better tap another one.`;
    return score(mine) === 6 ? 'Six blue dots. All of its children will look the same. Now grow its seeds.' : `${count[score(mine)]} of its six dots are blue, and nothing is lost. Now grow its seeds.`;
  }
  if (now.keep !== null) {
    const seen = looks[now.keep], miss = missing(seen, wish);
    if (!miss.length) return `${big(tell(seen))}. Just what the farmer asked for. Will its children look the same?`;
    const gone = lost([now.plants[now.keep]], wish).filter(w => TRAITS.some(t => t.strong === w)), hidden = miss.filter(w => !gone.includes(w));
    return `${big(tell(seen))}. ${gone.length ? `It has lost ${all(gone)} for good.` : ''}${gone.length && hidden.length ? ' ' : ''}${hidden.length ? `${big(all(hidden))} may still be hidden in it.` : ''}`;
  }
  const n = looks.filter(l => !missing(l, wish).length).length;
  if (n === SOWN) return `All ${SOWN} look right. Keep one and grow it once more to be sure.`;
  if (n === 0) return 'No plant has everything yet. Keep the closest one, or sow more seeds.';
  if (at === 2) return n === 1 ? 'The hidden traits are back. One plant has everything the farmer wants. Can you find it?' : `The hidden traits are back. ${n} plants have everything the farmer wants. Tap the one you like.`;
  return `${n} of ${SOWN} ${n === 1 ? 'is' : 'are'} right, so the line is not stable yet. Keep ${n === 1 ? 'that one' : 'one of them'} and go on.`;
}

/** Plants bend when a finger or the mouse brushes over them, and now and then a gust passes. */
function useWind(bed, key, calm, quiet) {
  useEffect(() => {
    const box = bed.current;
    if (calm || !box) return;
    const stems = [...box.querySelectorAll('.sway')].map(el => ({ el, slot: el.closest('.plant'), a: 0, v: 0, x: 0, y: 0, h: 1 }));
    const timers = new Set();
    let raf = 0, last = 0, from = null, seen = false;
    const step = now => {
      const dt = Math.min(0.03, Math.max(0.001, (now - last) / 1000));
      let moving = false;
      last = now;
      for (const s of stems) {
        s.v += (-s.a * 58 - s.v * 3.2) * dt;
        s.a = Math.max(-24, Math.min(24, s.a + s.v * dt));
        if (Math.abs(s.a) + Math.abs(s.v) * 0.1 > 0.03) moving = true; else s.a = s.v = 0;
        s.el.style.rotate = `${s.a.toFixed(2)}deg`;
      }
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const measure = () => {
      const b = box.getBoundingClientRect();
      for (const s of stems) { const r = s.slot.getBoundingClientRect(); s.x = r.left + r.width / 2 - b.left; s.y = r.top - b.top; s.h = r.height; }
      return b;
    };
    const brush = e => {
      const b = measure(), x = e.clientX - b.left, y = e.clientY - b.top, t = e.timeStamp;
      if (from && t > from.t) {
        const speed = Math.max(-2.6, Math.min(2.6, (x - from.x) / (t - from.t)));
        for (const s of stems) if (y > s.y - 10 && y < s.y + s.h) s.v += speed * 17 * Math.exp(-(((s.x - x) / 46) ** 2));
        go();
      }
      from = { x, t };
    };
    const leave = () => { from = null; };
    const gust = () => {
      const b = measure();
      for (const s of stems) { const t = setTimeout(() => { timers.delete(t); s.v += 13 + 9 * Math.random(); go(); }, (s.x / b.width) * 800 + Math.random() * 90); timers.add(t); }
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.4 });
    io.observe(box);
    const first = setTimeout(() => seen && gust(), 1500), often = setInterval(() => { if (seen && !document.hidden && !quiet.current) gust(); }, 7000);
    box.addEventListener('pointermove', brush, { passive: true }); box.addEventListener('pointerleave', leave); box.addEventListener('pointerup', leave);
    return () => { cancelAnimationFrame(raf); clearTimeout(first); clearInterval(often); timers.forEach(clearTimeout); io.disconnect(); box.removeEventListener('pointermove', brush); box.removeEventListener('pointerleave', leave); box.removeEventListener('pointerup', leave); };
  }, [key, calm]);
}

/** Small things fly in an arc from one place to others and then are gone. */
function fly(box, kind, from, to, { high, time, spread = 0 }) {
  const runs = to.map((p, i) => {
    const el = document.createElement('i'), late = spread * noise(i + 3), mid = (from.x + p.x) / 2, top = Math.min(from.y, p.y) - high * (0.55 + 0.9 * noise(i));
    el.className = `flying ${kind}`;
    box.append(el);
    const turn = 200 + 500 * noise(i + 7), at = (x, y, r) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(0)}deg)`;
    const run = el.animate([
      { transform: at(from.x + 10 * (noise(i + 1) - 0.5), from.y + 46 * (noise(i + 2) - 0.5), 0), opacity: 0, easing: 'cubic-bezier(.2, .6, .5, 1)' },
      { opacity: 1, offset: 0.12 },
      { transform: at(mid, top, turn / 2), opacity: 1, offset: 0.46, easing: 'cubic-bezier(.5, 0, .8, .5)' },
      { transform: at(p.x, p.y, turn), opacity: 1 },
    ], { duration: time, delay: late, fill: 'both' });
    return new Promise(done => { run.onfinish = run.oncancel = done; setTimeout(done, time + late + 300); }).then(() => el.remove());
  });
  return Promise.all(runs);
}

function Ear({ seen, eager }) {
  const { media } = usePlatform(), src = media(`media/plants/barley-${seen.rows}-${seen.husk}`);
  return <picture><source type="image/avif" srcSet={`${src}.avif`} /><img src={`${src}.webp`} width="360" height="1176" alt="" loading={eager ? 'eager' : 'lazy'} decoding={eager ? 'sync' : 'async'} draggable="false" /></picture>;
}

function Plant({ i, seen, turn, delay, pressed, onPick, still, first, name }) {
  const r = noise(i + turn * 17), size = 0.94 + 0.1 * noise(i + turn * 29 + 5);
  return (
    <button
      type="button" className="plant" data-i={i} aria-pressed={still ? undefined : pressed} aria-disabled={still || undefined} tabIndex={first ? 0 : -1} aria-label={name}
      onClick={onPick} style={{ '--late': `${delay}ms`, '--down': seen.straw === 'short' ? '27%' : '0%', '--flip': r > 0.5 ? -1 : 1, '--size': size.toFixed(3), zIndex: 1 + Math.round(r * 6) }}
    >
      <span className="grow"><span className="sway"><Ear seen={seen} eager={turn > 0} /></span></span>
    </button>
  );
}

/** The result of a DNA test, in the same order as the farmer's wish. Blue copies are the ones that were asked for. */
const Genes = ({ copies, late }) => (
  <span className="genes" aria-hidden="true" data-full={score(copies) === 6 || undefined} style={{ '--late': `${late}ms` }}>
    {copies.map((pair, i) => <span key={i}>{pair.map((on, k) => <i key={k} data-on={on || undefined} />)}</span>)}
  </span>
);

/** The tag with the name of the new line. What is written on it is also drawn on the picture to keep. */
function Tag({ name, setName, seen, seasons }) {
  return (
    <div className="line-tag">
      <svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 118C58 78 18 62 26 30 32 6 88 4 94 30c7 32-32 48-34 88" fill="none" stroke="#c0392b" strokeWidth="2.4" strokeDasharray="5 3.5" /></svg>
      <label>
        <span className="unseen">Name of your barley line</span>
        <input value={name} onChange={e => setName(e.target.value.slice(0, 18))} placeholder="Name your barley" maxLength={18} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }} />
      </label>
      <p>{big(tell(seen))}</p>
      <p>{seasons} seasons</p>
    </div>
  );
}

export function Game() {
  const c = content.cross, calm = useCalm(), platform = usePlatform(), { counts, saveFile } = platform;
  const [s, setS] = useState(() => fresh(FIRST_WISH)), [move, setMove] = useState(null), [name, setName] = useState(''), [focus, setFocus] = useState(0), [origin, setOrigin] = useState(null), [shares, setShares] = useState(false), [busy, setBusy] = useState(''), [dna, setDna] = useState(false);
  const bed = useRef(null), buttons = useRef(null), alive = useRef(true), quiet = useRef(false), [met, setMet] = useState(false), [near, setNear] = useState(false);
  useEffect(() => { alive.current = true; try { setShares(navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }) === true); } catch { /* then it can only be saved */ } return () => { alive.current = false; }; }, []);
  const now = s.beds[s.at - 1], plants = now ? now.plants : s.lines.map(line), looks = plants.map(look);
  const end = s.at > 1 && stable(now.from), won = end && !missing(looks[0], s.wish).length, named = won || (end && s.anyway);
  const [mother, father] = s.pair, ready = now ? now.keep !== null : s.pair.length === 2;
  const unfit = ready || now ? lost(s.pair.map(i => line(s.lines[i])), s.wish) : []; // what no child of these parents can have
  const dead = s.at > 1 && !end && lost([now.from], s.wish).length > 0;
  // the soil is fetched when somebody comes near, and the first plants come up when they are here
  useEffect(() => {
    const on = (set, how) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { set(true); io.disconnect(); } }, how); io.observe(bed.current); return io; };
    const both = [on(setNear, { rootMargin: '900px' }), on(setMet, { threshold: 0.25 })];
    return () => both.forEach(io => io.disconnect());
  }, []);
  // once there is something to press, the button comes into view
  useEffect(() => { if (ready) buttons.current.scrollIntoView({ block: 'nearest' }); }, [ready]);
  // the button that was pressed is gone after a season, so the focus goes to what comes next
  useEffect(() => {
    const now = document.activeElement;
    if (!s.turn || (now && now !== document.body && !buttons.current.contains(now))) return;
    (s.at > 1 && !end ? bed.current.querySelector('[tabindex="0"]') : buttons.current.querySelector('button'))?.focus({ preventScroll: true });
  }, [s.turn]);
  const going = move && move.stay;
  quiet.current = Boolean(move);
  useWind(bed, s.turn, calm, quiet);

  // what the chips above the bed say about the plants that are chosen
  const chosen = named || end ? [now.from] : now ? (now.keep !== null ? [now.plants[now.keep]] : []) : s.pair.map(i => line(s.lines[i]));
  const has = t => chosen.length > 0 && (now ? look(chosen[0])[t.id] === s.wish[t.id] : !lost(chosen, s.wish).includes(s.wish[t.id]));

  // the name goes with the visitor to the field at the end of the page
  useEffect(() => {
    if (!named || !counts) return;
    const t = setTimeout(() => {
      try { localStorage.setItem('my-barley', JSON.stringify({ name: name.trim(), look: looks[0] })); dispatchEvent(new Event('my-barley')); } catch { /* it stays a plant without a name */ }
    }, 500);
    return () => clearTimeout(t);
  }, [named, name, s.turn]);

  const spot = (i, part = 0.34) => { const b = bed.current.getBoundingClientRect(), r = bed.current.querySelector(`[data-i="${i}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2 - b.left, y: r.top + r.height * part - b.top }; };
  /** Sixteen places in the soil, as they will be, whatever stands in the bed now. */
  const places = () => { const b = bed.current.getBoundingClientRect(); return [...bed.current.querySelectorAll('.plot-row')].flatMap(row => { const r = row.getBoundingClientRect(); return Array.from({ length: SOWN / 2 }, (_, i) => ({ x: r.left - b.left + ((i + 0.5) / (SOWN / 2)) * r.width, y: r.bottom - b.top - 40 })); }); };

  /** The old plants go, their seeds fly, and the new ones come up where the seeds fell. */
  const grow = async (from, next, pollen) => {
    setMove({ stay: [from, pollen].filter(i => i !== undefined) });
    let source = null;
    if (!calm) try {
      if (pollen !== undefined) { await wait(260); await fly(bed.current, 'dust', spot(pollen, 0.28), Array.from({ length: 16 }, (_, i) => { const p = spot(from, 0.26); return { x: p.x + 18 * (noise(i) - 0.5), y: p.y + 60 * noise(i + 9) }; }), { high: 46, time: 760, spread: 260 }); buzz(10); }
      if (!alive.current) return;
      source = spot(from);
      setMove({ stay: [], from });
      await fly(bed.current, looks[from].husk === 'black' ? 'seed dark' : 'seed', source, places(), { high: 70, time: 720, spread: 160 });
      if (!alive.current) return;
    } catch { bed.current?.querySelectorAll('.flying').forEach(el => el.remove()); } // without the flight the seeds still grow
    setOrigin(source);
    setS(v => ({ ...next(v), turn: v.turn + 1 }));
    setFocus(0);
    setMove(null);
  };
  const add = (v, bedded) => ({ ...v, beds: [...v.beds.slice(0, v.at), bedded], at: v.at + 1, anyway: false });

  const keep = (v, i) => ({ ...v, beds: v.beds.map((b, k) => (k === v.at - 1 ? { ...b, keep: i } : b)) });
  /** What is chosen for the visitor is seen for a moment before it goes on. */
  const show = async (chosen, then) => {
    buzz(8);
    setMove({});
    setS(chosen);
    await wait(1100);
    if (alive.current) then();
  };
  // the large button always goes on: what nobody has chosen yet, it chooses
  const cross = () => {
    if (move) return;
    const go = pair => grow(pair[0], v => add({ ...v, pair }, { from: null, plants: sow(line(v.lines[pair[0]]), line(v.lines[pair[1]])), keep: null, more: 0 }), pair[1]);
    if (s.pair.length === 2) return go(s.pair);
    const pair = match(s.lines, s.wish, mother);
    show(v => ({ ...v, pair }), () => go(pair));
  };
  const next = () => {
    if (move) return;
    const go = i => {
      const parent = now.plants[i];
      if (stable(parent)) setTimeout(() => buzz([14, 60, 14, 60, 30]), 900);
      grow(i, v => add(v, { from: parent, plants: sow(parent), keep: null, more: 0 }));
    };
    const i = s.at === 1 ? 7 : now.keep ?? best(now.plants, s.wish);
    if (i === undefined) return more();
    if (s.at === 1 || now.keep !== null) return go(i);
    show(v => keep(v, i), () => go(i));
  };
  const more = () => { if (move) return; setOrigin(null); setS(v => { const b = v.beds[v.at - 1]; return { ...v, beds: [...v.beds.slice(0, v.at - 1), { ...b, plants: sow(b.from), keep: null, more: b.more + 1 }], turn: v.turn + 1 }; }); };
  const to = at => { if (move || at === s.at) return; setOrigin(null); setS(v => ({ ...v, at, turn: v.turn + 1, anyway: false })); };
  /** Back to choose again: the plant that did not work is not kept any more. */
  const back = () => { if (move) return; setOrigin(null); setS(v => ({ ...keep({ ...v, at: v.at - 1 }, null), turn: v.turn + 1, anyway: false })); };
  const otherFather = () => { if (move) return; buzz(8); setS(v => ({ ...v, pair: match(v.lines, v.wish, v.pair[0]) })); };
  const again = () => { setOrigin(null); setName(''); setS(v => ({ ...fresh(nextWish(v.wish)), turn: v.turn + 1 })); };
  const wish = () => { if (!move) again(); };

  const pick = i => {
    setFocus(i);
    if (move || s.at === 1 || end) return;
    buzz(8);
    setS(v => {
      if (v.at === 0) { const pair = v.pair.includes(i) ? v.pair.filter(x => x !== i) : v.pair.length < 2 ? [...v.pair, i] : [v.pair[0], i]; return { ...v, pair }; }
      return keep(v, v.beds[v.at - 1].keep === i ? null : i);
    });
  };
  const keys = e => {
    const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: plants.length / 2, ArrowUp: -plants.length / 2 }[e.key];
    if (!by || e.target.tagName === 'INPUT') return;
    e.preventDefault();
    const i = (focus + by + plants.length) % plants.length;
    setFocus(i);
    bed.current.querySelector(`[data-i="${i}"]`)?.focus();
  };

  const looked = s.beds.slice(1, s.at).reduce((n, b) => n + SOWN * (1 + b.more), 0);
  const picture = async how => {
    if (busy) return;
    setBusy(how);
    try {
      const { drawTag } = await import('~/components/tag.js');
      const file = await drawTag({ name: name.trim() || 'My barley', seen: looks[0], parents: s.pair.map(i => tell(s.lines[i])), seasons: s.at + 1, looked, media: platform.media, site: person.site.replace(/^https?:\/\/|\/$/g, '') });
      if (how === 'share') await navigator.share({ files: [file], title: `${name.trim() || 'My barley'}, a new barley line`, text: `I bred my own barley in ${s.at + 1} seasons: ${person.site}#cross` }).catch(() => {});
      else await saveFile(file);
    } catch { /* the tag stays on the page */ }
    if (alive.current) setBusy('');
  };

  const copies = dna && now ? plants.map(p => test(p, s.wish)) : null;
  const half = plants.length / 2, words = say(s, looks, end, won, copies, move, unfit);
  const late = i => { if (!origin) return i * 26; const w = bed.current?.clientWidth || 1, x = ((i % half) + 0.5) / half, wide = (bed.current?.querySelector('.plot-row')?.clientWidth || w) < w * 0.8 ? (Math.floor(i / half) + x) / 2 : x; return Math.round(Math.abs(wide * w - origin.x) * 0.55 + 60 * noise(i)); };
  return (
    <section className="band tinted game" id="cross" aria-labelledby="cross-title">
      <div className="wrap">
        <div className="game-head">
          <h2 id="cross-title">{c.title}</h2>
          <p className="lede">{c.text}</p>
        </div>
        <div className="game-panel">
          <div className="game-top">
            <div className="wish">
              <p id="wish-title">The farmer wants</p>
              <ul aria-labelledby="wish-title">{TRAITS.map(t => <li key={t.id} data-has={has(t) || undefined} data-fixed={(end && has(t)) || undefined}>{has(t) && <Icon name="check" size={16} />}{big(WORDS[s.wish[t.id]])}</li>)}</ul>
              <button type="button" className="textlink" onClick={wish}>Another wish</button>
            </div>
            <div className="game-side">
              <ol className="seasons" aria-label="Seasons">
                {['Parents', ...s.beds.map((_, i) => `F${i + 1}`)].map((t, i) => <li key={t}><button type="button" aria-current={i === s.at ? 'step' : undefined} onClick={() => to(i)}>{t}</button></li>)}
              </ol>
              {now && <button type="button" className="dna" aria-pressed={dna} onClick={() => setDna(!dna)}><Icon name="dna" size={16} />DNA test</button>}
            </div>
          </div>
          <div className="bed" ref={bed} role="group" aria-label={now ? `Bed with ${SOWN} plants, generation F${s.at}` : 'Six barley lines to choose from'} data-at={Math.min(s.at, 2)} data-move={going ? 'yes' : undefined} data-met={met || undefined} data-chosen={(now && now.keep !== null) || undefined} onKeyDown={keys}>
            {[0, 1].map(r => (
              <div className="plot-row" key={r}>
                {plants.slice(r * half, (r + 1) * half).map((_, k) => {
                  const i = r * half + k, seen = looks[i], tag = now ? (now.keep === i ? 'Kept' : '') : i === mother ? 'Mother' : i === father ? 'Father' : '';
                  return (
                    <div className="slot" key={`${s.turn} ${i}`} data-goes={(going && !going.includes(i)) || undefined} data-tied={tag ? 'yes' : undefined}>
                      <Plant i={i} seen={seen} turn={s.turn} delay={late(i)} pressed={Boolean(tag)} still={s.at === 1 || end} first={i === focus} name={`${now ? 'Plant' : 'Line'} ${i + 1}: ${tell(seen)}${copies ? `. ${count[score(copies[i])]} of six copies are right` : ''}`} onPick={() => pick(i)} />
                      {tag && <span className="tied" aria-hidden="true">{tag}</span>}
                      {copies && <Genes copies={copies[i]} late={late(i) + (origin ? 650 : 0)} />}
                      {!now && <span className="plot-name" aria-hidden="true">{big(tell(seen))}</span>}
                    </div>
                  );
                })}
                <span className="soil" aria-hidden="true" style={near ? { '--soil': `url(${platform.media('media/plants/soil.webp')})` } : undefined} />
              </div>
            ))}
            {named && !move && <Tag name={name} setName={setName} seen={looks[0]} seasons={s.at + 1} />}
          </div>
          <div className="game-foot">
            <p className="say" aria-live="polite">{words}</p>
            <div className="actions" ref={buttons}>
              {s.at === 0 && !unfit.length && <button type="button" className="button" aria-busy={Boolean(move) || undefined} onClick={cross}>Cross them</button>}
              {s.at === 0 && unfit.length > 0 && <>
                <button type="button" className="button" onClick={otherFather}>Find a better father</button>
                <button type="button" className="button plain" onClick={cross}>Cross anyway</button>
              </>}
              {s.at === 1 && !unfit.length && <button type="button" className="button" aria-busy={Boolean(move) || undefined} onClick={next}>Sow their seeds</button>}
              {s.at > 0 && unfit.length > 0 && !named && <button type="button" className="button" onClick={() => to(0)}>Other parents</button>}
              {s.at === 1 && unfit.length > 0 && <button type="button" className="button plain" onClick={next}>Sow anyway</button>}
              {s.at > 1 && !end && !dead && <>
                <button type="button" className="button" aria-busy={Boolean(move) || undefined} onClick={next}>{ready ? 'Grow its seeds' : 'Grow the best one'}</button>
                <button type="button" className="button plain" onClick={more}>Sow {SOWN} more</button>
              </>}
              {!unfit.length && ((dead && !end) || (end && !named)) && <button type="button" className="button" onClick={back}>Back a season</button>}
              {end && !named && <button type="button" className="button plain" onClick={() => setS(v => ({ ...v, anyway: true }))}>Keep it as it is</button>}
              {named && <>
                {shares ? <button type="button" className="button" aria-busy={busy === 'share' || undefined} onClick={() => picture('share')}><Icon name="share" size={18} />Share it</button> : null}
                {saveFile && <button type="button" className={shares ? 'button plain' : 'button'} aria-busy={busy === 'save' || undefined} onClick={() => picture('save')}><Icon name="save" size={18} />Save the picture</button>}
                <button type="button" className={shares || saveFile ? 'textlink' : 'button'} onClick={again}>Breed another one</button>
              </>}
            </div>
            {named && <p className="hint">{c.field.replace('{n}', s.at + 1)}{counts && <> Your barley also stands in <Go to="/#visitors">the field of visitors</Go>.</>}</p>}
          </div>
        </div>
        <p className="hint game-note">{c.note}</p>
      </div>
    </section>
  );
}
