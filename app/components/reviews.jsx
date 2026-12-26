// The numbered list of reviews. Each one is short at first and opens in place.
import { useEffect, useRef, useState } from 'react';

export const FIRST = 15; // how many are shown before "Show all"

function Review({ review: q, number, mine }) {
  const [open, setOpen] = useState(mine), [cut, setCut] = useState(q.review.length > 170);
  const text = useRef(null), about = useRef(null);
  // "See more" is there only where something really is cut off
  useEffect(() => {
    if (open) return;
    let on = true;
    const look = () => {
      const words = text.current, line = about.current;
      if (on && words && line) setCut(words.scrollHeight > words.clientHeight + 2 || line.scrollWidth > line.clientWidth + 1);
    };
    const ro = new ResizeObserver(look);
    ro.observe(text.current);
    document.fonts.ready.then(look);
    return () => { on = false; ro.disconnect(); };
  }, [open, q.review]);
  return (
    <li data-open={open} data-mine={mine || undefined} tabIndex={mine ? -1 : undefined}>
      <span className="num" aria-hidden="true">{number}</span>
      <div>
        <p className="by"><b>{q.name}</b><span ref={about}>{[q.relation, q.work].filter(Boolean).join('. ')}</span></p>
        <div className="words">
          <blockquote><p ref={text}>{q.review}</p></blockquote>
          {(cut || open) && (
            <button type="button" className="textlink" aria-expanded={open} onClick={() => setOpen(o => !o)}>
              {open ? 'See less' : 'See more'}<span className="unseen">: review by {q.name}</span>
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

export function ReviewList({ list, mine, all, setAll, listRef }) {
  const shown = all ? list : list.slice(0, FIRST);
  return (
    <>
      <ol className="quotes" data-small={list.length > 6} ref={listRef}>
        {shown.map((q, i) => <Review key={q.id || `${q.name} ${i}`} review={q} number={i + 1} mine={Boolean(mine) && q.id === mine} />)}
      </ol>
      {list.length > FIRST && (
        <button type="button" className="button plain more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? `Show only the first ${FIRST}` : `Show all ${list.length} reviews`}
        </button>
      )}
    </>
  );
}
