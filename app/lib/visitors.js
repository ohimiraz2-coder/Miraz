// How many people have opened the website.
// A website without its own server cannot count, so the number is kept by
// Abacus (abacus.jasoncameron.dev), a free counting service. It receives no
// name, email or cookie, only "one more" or "how many".
import { useEffect, useState } from 'react';
import content from './content.js';
import { usePlatform } from './platform.jsx';

const { counter, before } = content.visitors;
const MARK = 'visitor-counted', MINE = 'visitor-number';

/** Search engines, test browsers and previews on a computer are not visitors. */
const notAVisitor = () => navigator.webdriver
  || /bot|crawl|spider|slurp|headless|lighthouse|screenshot|vercel/i.test(navigator.userAgent.replace(/cubot/i, '')) // Cubot is a phone
  || /^(localhost|127\.|\[)/.test(location.hostname);

/** True the first time a browser comes. Where nothing can be remembered, nobody is counted twice. */
function firstTime() {
  try {
    if (notAVisitor() || localStorage.getItem(MARK)) return false;
    localStorage.setItem(MARK, 'yes');
    return true;
  } catch { return false; }
}

async function ask() {
  const first = firstTime();
  try {
    const answer = await fetch(`https://abacus.jasoncameron.dev/${first ? 'hit' : 'get'}/${counter}`, {
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(8000),
    });
    const { value } = await answer.json();
    if (!answer.ok || !Number.isSafeInteger(value) || value < 1) throw new Error('No number');
    const number = before + value;
    let mine = null;
    try {
      if (first) localStorage.setItem(MINE, number);
      mine = Number(localStorage.getItem(MINE)) || null;
    } catch { /* then it is just one of the field */ }
    return { number, mine: mine && mine <= number ? mine : null };
  } catch (e) {
    if (first) localStorage.removeItem(MARK); // count this visitor next time instead
    throw e;
  }
}

let asked; // one question for each page load, however often the footer is drawn

const UNKNOWN = { number: null, mine: null };

/** How many came, and which one this browser is. `number` is null while it is unknown. The page never waits for it. */
export function useVisitors() {
  const { counts } = usePlatform(), [found, setFound] = useState(UNKNOWN);
  useEffect(() => {
    if (!counts) return;
    let on = true;
    const look = () => {
      if (document.visibilityState !== 'visible') return; // a tab nobody has looked at yet
      document.removeEventListener('visibilitychange', look);
      asked ??= ask();
      asked.then(n => on && setFound(n), () => {});
    };
    document.addEventListener('visibilitychange', look);
    look();
    return () => { on = false; document.removeEventListener('visibilitychange', look); };
  }, [counts]);
  return found;
}
