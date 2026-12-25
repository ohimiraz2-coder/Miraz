import { env } from 'cloudflare:workers';
import { person } from '~/lib/content.js';
import { checks, read } from '~/lib/forms.js';
import { newId, save, tooMany } from './store.js';

const KEEP = { message: ['name', 'email', 'type', 'message'], review: ['name', 'email', 'relation', 'work', 'review'] };

/** Handles both forms on the home page. */
export async function receive(request) {
  if (Number(request.headers.get('Content-Length')) > 60_000) return { kind: 'message', errors: { form: 'That is too long to send.' } };
  const d = read(await request.formData());
  const kind = d.kind === 'review' ? 'review' : 'message';
  if (d.website) return { kind, ok: true }; // only robots fill the hidden field
  const errors = checks[kind](d);
  if (Object.keys(errors).length) return { kind, errors };
  try {
    if (await tooMany(request, 'send', 5)) return { kind, errors: { form: 'You have sent several already. Please wait ten minutes and try again.' } };
    const record = { id: newId(), at: Date.now(), ...Object.fromEntries(KEEP[kind].map(k => [k, d[k] ?? ''])) };
    if (kind === 'review') record.shown = false;
    await save(kind, record);
    await notify(kind, record);
    return { kind, ok: true };
  } catch (error) {
    console.error('Could not save', kind, error);
    return { kind, errors: { form: `This could not be saved just now. Please write to ${person.email} instead.` } };
  }
}

/** Optional. With a RESEND_API_KEY secret, every new entry is also emailed to the owner. */
async function notify(kind, r) {
  if (!env.RESEND_API_KEY) return;
  const text = kind === 'review'
    ? `${r.name} (${r.relation}${r.work ? `, ${r.work}` : ''}) wrote a review:\n\n${r.review}\n\nEmail: ${r.email}\nOpen your inbox at /inbox to approve it.`
    : `${r.name} <${r.email}>\nAbout: ${r.type}\n\n${r.message}`;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(4000),
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Portfolio <onboarding@resend.dev>', to: [person.email], reply_to: r.email, subject: kind === 'review' ? `New review from ${r.name}` : `Portfolio message from ${r.name}`, text }),
    });
    if (!res.ok) console.error('Email notice failed', res.status);
  } catch (error) { console.error('Email notice failed', error); }
}
