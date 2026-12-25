import { env } from 'cloudflare:workers';
import { createCookie, createCookieSessionStorage } from 'react-router';
import { digest } from './store.js';

export const themeCookie = createCookie('theme', { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
export async function getTheme(request) {
  const t = await themeCookie.parse(request.headers.get('Cookie'));
  return t === 'dark' || t === 'light' ? t : null;
}

export const hasPassword = () => Boolean(env.ADMIN_PASSWORD);

async function storage(request) {
  return createCookieSessionStorage({
    cookie: { name: '__inbox', path: '/', httpOnly: true, sameSite: 'strict', secure: new URL(request.url).protocol === 'https:', maxAge: 60 * 60 * 24 * 7, secrets: [await digest(`cookie:${env.ADMIN_PASSWORD}`)] },
  });
}
export async function isOwner(request) {
  if (!hasPassword()) return false;
  const s = await (await storage(request)).getSession(request.headers.get('Cookie'));
  return s.get('owner') === true;
}
export async function signIn(request, password) {
  const [a, b] = await Promise.all([digest(`p:${password}`), digest(`p:${env.ADMIN_PASSWORD}`)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  if (diff) return null;
  const st = await storage(request), s = await st.getSession();
  s.set('owner', true);
  return st.commitSession(s);
}
export async function signOut(request) {
  const st = await storage(request);
  return st.destroySession(await st.getSession(request.headers.get('Cookie')));
}
