// The same checks run in the browser and again on the server.
import content from './content.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LINK = /https?:\/\/|www\./i;
const { minWords, maxWords, relations } = content.reviews;

export const countWords = text => (String(text).match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’.\-]*/gu) ?? []).length;

function person(d, errors, why) {
  if (!d.name) errors.name = 'Write your name.';
  else if (d.name.length > 120) errors.name = 'Use 120 characters or fewer.';
  if (!EMAIL.test(d.email ?? '') || d.email.length > 254) errors.email = why;
}

export function checkMessage(d) {
  const errors = {};
  person(d, errors, 'Write an email address I can reply to.');
  if (!content.contact.types.includes(d.type)) errors.type = 'Choose what this is about.';
  if (!d.message) errors.message = 'Write a short message.';
  else if (d.message.length > 5000) errors.message = `Use 5,000 characters or fewer. You have ${d.message.length}.`;
  return errors;
}

export function checkReview(d) {
  const errors = {};
  person(d, errors, 'Write your email address. It is not shown on the site.');
  if (!relations.includes(d.relation)) errors.relation = 'Choose how we know each other.';
  if (LINK.test(d.name)) errors.name = 'Leave out web links.';
  if ((d.work ?? '').length > 160) errors.work = 'Use 160 characters or fewer.';
  else if (LINK.test(d.work)) errors.work = 'Leave out web links.';
  const n = countWords(d.review ?? '');
  if (n < minWords) errors.review = `Write at least ${minWords} words. You have ${n}.`;
  else if (n > maxWords) errors.review = `Keep it to ${maxWords} words. You have ${n}.`;
  else if (d.review.length > 3000) errors.review = 'Use 3,000 characters or fewer.';
  else if (LINK.test(d.review)) errors.review = 'Leave out web links.';
  if (d.consent !== 'yes') errors.consent = 'Tick this box so your review can be shown.';
  return errors;
}

export const checks = { message: checkMessage, review: checkReview };
export const read = form => Object.fromEntries([...form].map(([k, v]) => [k, typeof v === 'string' ? v.trim() : '']));
