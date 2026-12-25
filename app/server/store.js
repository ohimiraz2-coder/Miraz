// Everything people send lives in one Cloudflare KV namespace called STORE.
//   message:<id>   a message from the contact form
//   review:<id>    a review, waiting or shown
//   public:reviews the shown reviews, ready for the home page in one read
import { env } from 'cloudflare:workers';

const PUBLIC = 'public:reviews';
const kv = () => { if (!env.STORE) throw new Error('No STORE binding'); return env.STORE; };
export const newId = () => `${(9e12 - Date.now()).toString(36)}-${crypto.randomUUID().slice(0, 8)}`; // newest first

export async function save(kind, record) {
  await kv().put(`${kind}:${record.id}`, JSON.stringify(record));
}

export async function list(kind, limit = 200) {
  const { keys } = await kv().list({ prefix: `${kind}:`, limit });
  const all = await Promise.all(keys.map(k => kv().get(k.name, 'json')));
  return all.filter(Boolean);
}

export const find = (kind, id) => kv().get(`${kind}:${id}`, 'json');

export async function publicReviews() {
  try { return (await kv().get(PUBLIC, 'json')) ?? []; } catch { return []; }
}

const shownPart = ({ id, name, relation, work, review, at }) => ({ id, name, relation, work, review, at });

export async function setShown(id, shown) {
  const r = await find('review', id);
  if (!r) return;
  await save('review', { ...r, shown });
  const rest = (await publicReviews()).filter(x => x.id !== id);
  await kv().put(PUBLIC, JSON.stringify(shown ? [shownPart(r), ...rest].sort((a, b) => b.at - a.at) : rest));
}

export async function remove(kind, id) {
  if (kind === 'review') await setShown(id, false);
  await kv().delete(`${kind}:${id}`);
}

/** Counts tries per visitor. The address is hashed and forgotten after ten minutes. */
export async function tooMany(request, what, max) {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  const hash = await digest(`${what}:${ip}`);
  const key = `rate:${hash.slice(0, 24)}`;
  const n = Number(await kv().get(key)) || 0;
  if (n >= max) return true;
  await kv().put(key, String(n + 1), { expirationTtl: 600 });
  return false;
}

export async function digest(text) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
