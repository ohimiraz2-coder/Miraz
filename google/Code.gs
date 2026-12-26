/**
 * The saving place behind the website of Miraz Ibn Amin.
 *
 * It writes every review and message into this Sheet, sends an email about it,
 * and gives the reviews back to the website. It can only touch this one Sheet.
 *
 * To take a review off the website, tick "Hide" in its row in the tab "Reviews".
 * The columns are found by their names in the first row, so please keep those names.
 *
 * @OnlyCurrentDoc
 */

const WEBSITE = 'https://ohimiraz2-coder.github.io/Miraz/';
const TABS = {
  Reviews: { Hide: 60, Date: 160, Name: 180, 'How we know each other': 170, 'Role and organization': 260, Review: 560, Email: 220, Id: 90 },
  Messages: { Date: 160, Name: 180, Email: 220, About: 180, Message: 620 },
};
const MIN_WORDS = 20, MAX_WORDS = 200, MAX_IN_TEN_MINUTES = 30;

/** Run this by hand. It makes the two tabs, or puts their columns in order. Nothing that is already there gets lost. */
function setup() {
  const book = SpreadsheetApp.getActive();
  book.setSpreadsheetTimeZone('Asia/Dhaka');
  Object.keys(TABS).forEach((name, i) => {
    let tab = book.getSheetByName(name);
    if (!tab) {
      const first = book.getSheets()[0];
      tab = i === 0 && first.getLastRow() === 0 ? first.setName(name) : book.insertSheet(name, i);
    }
    const columns = Object.keys(TABS[name]);
    columns.forEach((c, n) => {
      const at = names_(tab).indexOf(c);
      if (at === -1) { if (names_(tab).length > n) tab.insertColumnBefore(n + 1); tab.getRange(1, n + 1).setValue(c); }
      else if (at !== n) tab.moveColumns(tab.getRange(1, at + 1), n + 1);
      tab.setColumnWidth(n + 1, TABS[name][c]);
    });
    tab.getRange(1, 1, 1, columns.length).setFontWeight('bold').setBackground('#eef1fe');
    tab.getRange(1, 1, tab.getMaxRows(), columns.length).setVerticalAlignment('top').setWrap(true);
    tab.setFrozenRows(1);
  });
}

/** The website asks for the reviews. Emails are never given out. */
function doGet() {
  return answer_({ reviews: shown_() });
}

/** The website hands in a review or a message. */
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return refuse_('This could not be read. Please try again.'); }
  if (!d || typeof d !== 'object') return refuse_('This could not be read. Please try again.');
  if (d.website) return answer_({ ok: true }); // only robots fill the hidden field
  const review = d.kind === 'review';
  const v = {};
  ['name', 'email', 'relation', 'work', 'review', 'type', 'message', 'consent'].forEach(k => {
    v[k] = String(d[k] === undefined || d[k] === null ? '' : d[k]).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim();
  });
  ['name', 'email', 'relation', 'work', 'type'].forEach(k => { v[k] = v[k].replace(/\s+/g, ' '); });
  const errors = review ? checkReview_(v) : checkMessage_(v);
  if (Object.keys(errors).length) return answer_({ ok: false, errors: errors });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return refuse_('Many people are writing just now. Please try again in a minute.');
  try {
    if (review) {
      const again = rows_().find(r => r.email.toLowerCase() === v.email.toLowerCase() && r.review === v.review);
      if (again) return answer_({ ok: true, review: again.hide ? undefined : public_(again) }); // pressed twice
    }
    if (tooMany_()) return refuse_('Many people are writing just now. Please try again in ten minutes.');
    if (review) {
      v.id = Utilities.getUuid().slice(0, 8);
      add_('Reviews', { Name: v.name, 'How we know each other': v.relation, 'Role and organization': v.work, Review: v.review, Email: v.email, Id: v.id });
    } else add_('Messages', { Name: v.name, Email: v.email, About: v.type, Message: v.message });
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  notify_(review, v);
  return answer_(review ? { ok: true, review: public_(v) } : { ok: true });
}

function person_(v, errors) {
  if (!v.name) errors.name = 'Write your name.';
  else if (v.name.length > 120) errors.name = 'Use 120 characters or fewer.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) || v.email.length > 254) errors.email = 'Write a full email address.';
  return errors;
}

function checkMessage_(v) {
  const errors = person_(v, {});
  if (!v.type || v.type.length > 60) errors.type = 'Choose what this is about.';
  if (!v.message) errors.message = 'Write a short message.';
  else if (v.message.length > 5000) errors.message = 'Use 5,000 characters or fewer.';
  return errors;
}

function checkReview_(v) {
  const errors = person_(v, {});
  const link = /https?:\/\/|www\./i;
  if (link.test(v.name)) errors.name = 'Leave out web links.';
  if (!v.relation || v.relation.length > 60) errors.relation = 'Choose how we know each other.';
  if (v.work.length > 160) errors.work = 'Use 160 characters or fewer.';
  else if (link.test(v.work)) errors.work = 'Leave out web links.';
  const n = (v.review.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’.\-]*/gu) || []).length;
  if (n < MIN_WORDS) errors.review = 'Write at least ' + MIN_WORDS + ' words. You have ' + n + '.';
  else if (n > MAX_WORDS) errors.review = 'Keep it to ' + MAX_WORDS + ' words. You have ' + n + '.';
  else if (v.review.length > 3000) errors.review = 'Use 3,000 characters or fewer.';
  else if (link.test(v.review)) errors.review = 'Leave out web links.';
  if (v.consent !== 'yes') errors.consent = 'Tick this box so your review can be shown.';
  return errors;
}

/** The column names in the first row. */
const names_ = tab => (tab.getLastColumn() ? tab.getRange(1, 1, 1, tab.getLastColumn()).getValues()[0].map(String) : []);

/** Every review in the Sheet, oldest first. */
function rows_() {
  const tab = SpreadsheetApp.getActive().getSheetByName('Reviews'), n = tab.getLastRow() - 1, names = names_(tab);
  if (n < 1) return [];
  const at = Object.keys(TABS.Reviews).reduce((o, c) => { o[c] = names.indexOf(c); return o; }, {});
  if (at.Review < 0 || at.Name < 0 || at.Hide < 0) throw new Error('A column name in the first row is missing');
  return tab.getRange(2, 1, n, names.length).getValues()
    .map(r => ({ name: r[at.Name], relation: r[at['How we know each other']], work: r[at['Role and organization']], review: r[at.Review], email: r[at.Email], hide: r[at.Hide] === true, id: r[at.Id] }))
    .map(r => Object.keys(r).reduce((o, k) => { o[k] = k === 'hide' ? r[k] : String(r[k] === undefined ? '' : r[k]).trim(); return o; }, {}))
    .filter(r => r.name && r.review);
}

const public_ = r => ({ id: r.id, name: r.name, relation: r.relation, work: r.work, review: r.review });
const shown_ = () => rows_().filter(r => !r.hide).reverse().map(public_);

/**
 * Adds one row at the end. The quote mark in front tells Google Sheets that a value is plain text.
 * Without it a stranger could send a formula, and the Sheet would run it. It is not part of the saved text.
 */
function add_(name, entry) {
  const tab = SpreadsheetApp.getActive().getSheetByName(name), row = tab.getLastRow() + 1, names = names_(tab);
  if (Object.keys(entry).some(c => names.indexOf(c) < 0)) throw new Error('A column name in the first row is missing');
  names.forEach((c, n) => {
    const cell = tab.getRange(row, n + 1);
    if (c === 'Hide') cell.insertCheckboxes();
    else if (c === 'Date') cell.setValue(new Date()).setNumberFormat('d mmm yyyy, h:mm am/pm');
    else if (entry[c]) cell.setValue("'" + entry[c]);
  });
}

function tooMany_() {
  const cache = CacheService.getScriptCache(), n = Number(cache.get('sent')) || 0;
  if (n >= MAX_IN_TEN_MINUTES) return true;
  cache.put('sent', String(n + 1), 600);
  return false;
}

/** Tells the owner of the Sheet. A failed email never loses the review. */
function notify_(review, v) {
  try {
    const book = SpreadsheetApp.getActive();
    const about = ['How you know each other: ' + v.relation, v.work && 'Role and organization: ' + v.work, 'Email: ' + v.email].filter(Boolean).join('\n');
    const text = review
      ? [v.name + ' wrote a review. It is on your website now.', v.review, about, 'See it: ' + WEBSITE + '#reviews', 'To take it off the website, open your Sheet and tick Hide in its row: ' + book.getUrl()]
      : [v.message, v.name + '\n' + v.email, 'Press Reply to answer. All messages are in your Sheet: ' + book.getUrl()];
    MailApp.sendEmail({
      to: book.getOwner().getEmail(), replyTo: v.email, name: 'Your website',
      subject: review ? 'New review from ' + v.name : v.type + ': message from ' + v.name,
      body: text.join('\n\n'),
    });
  } catch (x) { console.error('The email notice failed', x); }
}

const refuse_ = why => answer_({ ok: false, errors: { form: why } });
const answer_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
