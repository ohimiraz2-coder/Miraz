// The public website has no server of its own. A small Google script keeps the
// reviews and messages in a private Sheet and gives the reviews back.
// The script is in google/Code.gs, its address in content/content.json.
import content from '~/lib/content.js';

async function ask(options, seconds) {
  const answer = await fetch(content.store, {
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(seconds * 1000), ...options,
  });
  return answer.json();
}

const text = v => (typeof v === 'string' ? v : '');
const tidy = r => ({ id: text(r?.id), name: text(r?.name), relation: text(r?.relation), work: text(r?.work), review: text(r?.review) });

/** Every review that is not hidden, in the order of the rows in the Sheet. */
export async function load() {
  const { reviews } = await ask({}, 20);
  if (!Array.isArray(reviews)) throw new Error('No list');
  return reviews.map(tidy).filter(r => r.name && r.review).reverse(); // the script answers with the last row first
}

/** Hands in one form. Sent as plain text, so the browser needs only one request. */
export async function send(entry) {
  const answer = await ask({ method: 'POST', body: JSON.stringify(entry) }, 20);
  if (typeof answer?.ok !== 'boolean') throw new Error('No answer');
  return { ok: answer.ok, errors: answer.errors, review: answer.review && tidy(answer.review) };
}
