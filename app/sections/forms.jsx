import { useEffect, useId, useRef, useState } from 'react';
import content, { person } from '~/lib/content.js';
import { checks, countWords, read } from '~/lib/forms.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { CopyEmail } from '~/components/bits.jsx';

function Field({ name, label, hint, error, as: Tag = 'input', children, extra, ...rest }) {
  const id = useId();
  return (
    <div className="field" data-bad={Boolean(error)}>
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}-h`}>{hint}</p>}
      <Tag id={id} name={name} aria-invalid={error ? true : undefined} aria-describedby={[hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined} {...rest}>{children}</Tag>
      {(error || extra) && <div className="field-foot">{error ? <p className="error" id={`${id}-e`}>{error}</p> : <span />}{extra}</div>}
    </div>
  );
}

const Choice = ({ options, ask, ...rest }) => (
  <Field as="select" defaultValue="" {...rest}>
    <option value="" disabled>{ask}</option>
    {options.map(o => <option key={o}>{o}</option>)}
  </Field>
);

/** Checks before sending, keeps what was typed, and moves focus to the first problem. */
function useForm(kind) {
  const { useSender } = usePlatform();
  const sender = useSender(kind), form = useRef(null), done = useRef(null);
  const [local, setLocal] = useState({});
  const errors = { ...sender.result?.errors, ...local };
  const sent = sender.result?.ok ? sender.result : null;
  useEffect(() => { form.current?.querySelector('[aria-invalid]')?.focus(); }, [local, sender.result]);
  useEffect(() => { if (sent) done.current?.focus(); }, [sent]);
  return {
    ...sender, errors, sent, form, done,
    onSubmit(e) {
      const found = checks[kind](read(new FormData(e.currentTarget)));
      setLocal(found);
      if (Object.keys(found).length) { e.preventDefault(); return; }
      sender.onSubmit?.(e);
    },
  };
}

function Shell({ f, kind, label, busyLabel, children }) {
  const { Form, props = {} } = f;
  return (
    <Form {...props} ref={f.form} className="form" noValidate onSubmit={f.onSubmit}>
      <input type="hidden" name="kind" value={kind} />
      <div className="trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {children}
      {f.errors.form && <p className="error" role="alert">{f.errors.form}</p>}
      <button className="button" disabled={f.busy}>{f.busy ? busyLabel : label}</button>
    </Form>
  );
}

/** Where there is no server, the text goes out by email instead. */
function ByEmail({ sent, again }) {
  const [copied, setCopied] = useState(false);
  const href = `mailto:${person.email}?subject=${encodeURIComponent(sent.subject)}&body=${encodeURIComponent(sent.text)}`;
  const copy = async () => { try { await navigator.clipboard.writeText(`${sent.subject}\n\n${sent.text}`); setCopied(true); } catch { setCopied(false); } };
  return (
    <>
      <h3>One last step: send it by email</h3>
      <p>Your text is ready. Open it in your email app, or copy it and send it to <b>{person.email}</b>.</p>
      <div className="actions">
        <a className="button" href={href}>Open in email app</a>
        <button type="button" className="button plain" onClick={copy}>{copied ? 'Text copied' : 'Copy the text'}</button>
      </div>
      <textarea readOnly rows={6} value={`${sent.subject}\n\n${sent.text}`} aria-label="Your text" onFocus={e => e.target.select()} />
      <button type="button" className="textlink" onClick={again}>Change it</button>
    </>
  );
}

function Done({ f, title, text, children }) {
  return (
    <div className="done" ref={f.done} tabIndex={-1} role="status">
      {f.sent.byEmail ? <ByEmail sent={f.sent} again={f.reset} /> : <><h3>{title}</h3><p>{text}</p>{children}</>}
    </div>
  );
}

export function Reviews() {
  const { reviews: list, instant } = usePlatform(), f = useForm('review'), r = content.reviews;
  const [words, setWords] = useState(0), quotes = useRef(null);
  const mine = f.sent?.review?.id;
  const toMine = () => { const li = quotes.current?.querySelector('[data-mine]'); li?.scrollIntoView({ block: 'center' }); li?.focus({ preventScroll: true }); };
  return (
    <section className="band tinted" id="reviews" aria-labelledby="reviews-title">
      <div className="wrap reviews" data-many={list.length > 3}>
        <div>
          <div className="head">
            <h2 id="reviews-title">{list.length ? r.title : r.askTitle}</h2>
            {list.length > 1 && <a className="textlink to-form" href="#write-review" onClick={e => { e.preventDefault(); document.getElementById('write-review').scrollIntoView(); }}>Write a review</a>}
          </div>
          {list.length ? (
            <ul className="quotes" ref={quotes}>
              {list.map((q, i) => (
                <li key={q.id || `${q.name} ${i}`} data-mine={mine && q.id === mine ? true : undefined} tabIndex={mine && q.id === mine ? -1 : undefined}>
                  <blockquote><p>{q.review}</p></blockquote>
                  <p className="by"><b>{q.name}</b><span>{[q.work, q.relation].filter(Boolean).join('. ')}</span></p>
                </li>
              ))}
            </ul>
          ) : <p className="lede">{r.text}</p>}
        </div>
        <div className="panel" id="write-review">
          {f.sent && (
            <Done f={f} title="Thank you" text={instant ? 'Your review is on this page now.' : 'Your review is waiting for approval. It appears here once I have read it.'}>
              {mine && <button type="button" className="button plain" onClick={toMine}>See your review</button>}
            </Done>
          )}
          <div hidden={Boolean(f.sent)}>
              <h3>Write a review</h3>
              <p>{list.length ? r.text : `Use ${r.minWords} to ${r.maxWords} words.`} {instant ? 'It appears here right away.' : 'I read each one before it appears here.'}</p>
              <Shell f={f} kind="review" label="Send review" busyLabel="Sending">
                <Field name="name" label="Your name" autoComplete="name" maxLength={120} error={f.errors.name} />
                <Choice name="relation" label="How we know each other" ask="Choose one" options={r.relations} error={f.errors.relation} />
                <Field name="work" label="Your role and organization" hint="Optional. For example: M.Sc. student, University of Dhaka" autoComplete="organization-title" maxLength={160} error={f.errors.work} />
                <Field name="email" label="Your email" hint="Not shown on the site. I only use it to confirm the review is yours." type="email" inputMode="email" autoComplete="email" maxLength={254} error={f.errors.email} />
                <Field
                  as="textarea" name="review" label="Your review" rows={6} error={f.errors.review} onInput={e => setWords(countWords(e.target.value))}
                  extra={<p className="count" data-ok={words >= r.minWords && words <= r.maxWords}>{words} of {r.minWords} to {r.maxWords} words</p>}
                />
                <div className="field tick" data-bad={Boolean(f.errors.consent)}>
                  <label><input type="checkbox" name="consent" value="yes" aria-invalid={f.errors.consent ? true : undefined} /><span>My name and review may be shown on this website.</span></label>
                  {f.errors.consent && <p className="error">{f.errors.consent}</p>}
                </div>
              </Shell>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  const f = useForm('message'), c = content.contact;
  return (
    <section className="band contact" id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <div>
          <h2 id="contact-title">{c.title}</h2>
          <p className="lede">{c.text}</p>
          <p>{c.reviewHint} <Go to="/#write-review">Use the review form</Go></p>
          <p className="address" id="email-address">{person.email}</p>
          <CopyEmail email={person.email} className="button ghost" />
          <ul>{person.links.map(l => <li key={l.url}><a href={l.url} target="_blank" rel="noopener">{l.label}</a></li>)}</ul>
        </div>
        <div className="panel">
          {f.sent && <Done f={f} title="Message sent" text="Thank you for writing. I will reply to the email address you gave." />}
          <div hidden={Boolean(f.sent)}>
            <Shell f={f} kind="message" label="Send message" busyLabel="Sending">
              <Field name="name" label="Your name" autoComplete="name" maxLength={120} error={f.errors.name} />
              <Field name="email" label="Your email" type="email" inputMode="email" autoComplete="email" maxLength={254} error={f.errors.email} />
              <Choice name="type" label="What is it about?" ask="Choose one" options={c.types} error={f.errors.type} />
              <Field as="textarea" name="message" label="Message" rows={6} maxLength={5000} error={f.errors.message} />
            </Shell>
          </div>
        </div>
      </div>
    </section>
  );
}
