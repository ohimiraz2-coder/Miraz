// Private page for the owner: read messages, approve or remove reviews.
import { useState } from 'react';
import { Form, data, redirect, useNavigation } from 'react-router';
import { hasPassword, isOwner, signIn, signOut } from '~/server/session.js';
import { list, remove, setShown, tooMany } from '~/server/store.js';

export const meta = () => [{ title: 'Inbox' }, { name: 'robots', content: 'noindex, nofollow' }];
export const headers = () => ({ 'Cache-Control': 'no-store' });

export async function loader({ request }) {
  if (!hasPassword()) return { step: 'setup' };
  if (!(await isOwner(request))) return { step: 'sign-in' };
  const [messages, reviews] = await Promise.all([list('message'), list('review')]);
  return { step: 'open', messages, reviews };
}

export async function action({ request }) {
  const form = await request.formData(), what = form.get('do'), id = String(form.get('id') ?? '');
  if (!hasPassword()) return null;
  if (what === 'sign-in') {
    if (await tooMany(request, 'sign-in', 8)) return data({ error: 'Too many tries. Wait ten minutes.' }, { status: 429 });
    const cookie = await signIn(request, String(form.get('password') ?? ''));
    return cookie ? redirect('/inbox', { headers: { 'Set-Cookie': cookie } }) : data({ error: 'That password is not right.' }, { status: 401 });
  }
  if (!(await isOwner(request))) return redirect('/inbox');
  if (what === 'sign-out') return redirect('/inbox', { headers: { 'Set-Cookie': await signOut(request) } });
  if (what === 'show' || what === 'hide') await setShown(id, what === 'show');
  if (what === 'delete') await remove(form.get('kind') === 'review' ? 'review' : 'message', id);
  return { ok: true };
}

const time = at => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' });

function Act({ id, kind, act, children, className = 'button plain small' }) {
  return (
    <Form method="post">
      <input type="hidden" name="do" value={act} /><input type="hidden" name="id" value={id} /><input type="hidden" name="kind" value={kind} />
      <button className={className}>{children}</button>
    </Form>
  );
}

function Remove({ id, kind }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="textlink" onClick={() => setSure(true)}>Delete</button>;
  return (
    <span className="actions">
      <Act id={id} kind={kind} act="delete" className="button danger small">Delete for good</Act>
      <button type="button" className="textlink" onClick={() => setSure(false)}>Keep</button>
    </span>
  );
}

const Review = ({ r }) => (
  <>
    <p className="when">{time(r.at)}. {r.relation}</p>
    <h3>{r.name}</h3>
    {r.work && <p>{r.work}</p>}
    <p className="body">{r.review}</p>
    <p className="when">Written from {r.email}</p>
  </>
);

export default function Inbox({ loaderData: d, actionData }) {
  const busy = useNavigation().state !== 'idle';
  if (d.step === 'setup') return (
    <main className="wrap lost">
      <h1>Choose a password first</h1>
      <p className="lede">In Cloudflare, open this project, go to Settings, then Variables and Secrets. Add a secret named ADMIN_PASSWORD and give it a long password. Then come back to this page.</p>
    </main>
  );
  if (d.step === 'sign-in') return (
    <main className="wrap lost">
      <h1>Inbox</h1>
      <Form method="post" className="form">
        <input type="hidden" name="do" value="sign-in" />
        <div className="field" data-bad={Boolean(actionData?.error)}>
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required aria-describedby="why" />
          {actionData?.error && <p className="error" id="why" role="alert">{actionData.error}</p>}
        </div>
        <button className="button" disabled={busy}>Open inbox</button>
      </Form>
    </main>
  );
  const waiting = d.reviews.filter(r => !r.shown), shown = d.reviews.filter(r => r.shown);
  return (
    <main className="wrap inbox" aria-busy={busy}>
      <div className="head">
        <h1>Inbox</h1>
        <div className="actions">
          <a className="textlink" href="/">See the website</a>
          <Form method="post"><input type="hidden" name="do" value="sign-out" /><button className="button plain small">Sign out</button></Form>
        </div>
      </div>
      <section>
        <h2>Reviews waiting for you ({waiting.length})</h2>
        {waiting.length ? <ul>{waiting.map(r => <li key={r.id}><Review r={r} /><div className="actions"><Act id={r.id} act="show" kind="review" className="button small">Show on the website</Act><Remove id={r.id} kind="review" /></div></li>)}</ul>
          : <p className="lede">Nothing is waiting. Share your website link and ask people to write one.</p>}
      </section>
      <section>
        <h2>Messages ({d.messages.length})</h2>
        {d.messages.length ? <ul>{d.messages.map(m => (
          <li key={m.id}>
            <p className="when">{time(m.at)}. {m.type}</p><h3>{m.name}</h3><p className="body">{m.message}</p>
            <div className="actions"><a className="button small" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.type}`)}`}>Reply to {m.email}</a><Remove id={m.id} kind="message" /></div>
          </li>))}</ul> : <p className="lede">No messages yet.</p>}
      </section>
      <section>
        <h2>Reviews on the website ({shown.length})</h2>
        {shown.length ? <ul>{shown.map(r => <li key={r.id}><Review r={r} /><div className="actions"><Act id={r.id} act="hide" kind="review">Take off the website</Act><Remove id={r.id} kind="review" /></div></li>)}</ul>
          : <p className="lede">None yet. Changes can take up to a minute to appear.</p>}
      </section>
    </main>
  );
}
