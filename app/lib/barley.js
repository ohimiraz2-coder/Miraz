// The genetics behind the breeding game. Three real barley genes on three different
// chromosomes, so they are passed on independently of each other:
// Vrs1 (2H): two rows are dominant over six. Blp1 (1H): the black husk is dominant over gold.
// sdw1 (3H): tall straw is dominant over short.
export const TRAITS = [
  { id: 'rows', strong: 'two', weak: 'six' },
  { id: 'husk', strong: 'black', weak: 'gold' },
  { id: 'straw', strong: 'tall', weak: 'short' },
];
export const SOWN = 16; // plants in one bed

/** Long words for the farmer's wish, short ones for lists. */
export const WORDS = { two: 'two rows', six: 'six rows', black: 'black husk', gold: 'gold husk', tall: 'tall straw', short: 'short straw' };
const brief = { ...WORDS, black: 'black', gold: 'gold', tall: 'tall', short: 'short' };
export const tell = look => TRAITS.map(t => brief[look[t.id]]).join(', ');
export const join = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

const coin = pair => pair[Math.random() < 0.5 ? 0 : 1];
const each = make => Object.fromEntries(TRAITS.map(t => [t.id, make(t)]));

/** A plant has two copies of every gene. 1 is the dominant copy, 0 the other one. */
export const line = look => each(t => (look[t.id] === t.strong ? [1, 1] : [0, 0]));
export const look = plant => each(t => (plant[t.id].includes(1) ? t.strong : t.weak));
export const child = (mother, father) => each(t => [coin(mother[t.id]), coin(father[t.id])]);
export const sow = (mother, father = mother) => Array.from({ length: SOWN }, () => child(mother, father));

/** True when all children of a plant will look like the plant itself. */
export const stable = plant => TRAITS.every(t => plant[t.id][0] === plant[t.id][1]);
/** What is missing from what was asked for. */
export const missing = (seen, wish) => TRAITS.filter(t => seen[t.id] !== wish[t.id]).map(t => wish[t.id]);
const asked = (wish, t) => (wish[t.id] === t.strong ? 1 : 0); // the copy of a gene that the farmer needs
/** What the children of these plants can never show, because the gene for it is not there any more. */
export const lost = (plants, wish) => TRAITS.filter(t => !plants.some(p => p[t.id].includes(asked(wish, t)))).map(t => wish[t.id]);
/** What a DNA test shows: for each of the three genes, which of its two copies are the ones that were asked for. */
export const test = (plant, wish) => TRAITS.map(t => plant[t.id].map(copy => copy === asked(wish, t)).sort((a, b) => b - a));
export const score = copies => copies.flat().filter(Boolean).length;

const ALL = [0, 1, 2, 3, 4, 5, 6, 7].map(n => each(t => ((n >> TRAITS.indexOf(t)) & 1 ? t.strong : t.weak)));
const same = (a, b) => TRAITS.every(t => a[t.id] === b[t.id]);

/** What a farmer may ask for: everything but the plant with all three dominant traits, which takes too long to make stable. */
export const WISHES = ALL.filter(w => TRAITS.some(t => w[t.id] === t.weak));
export const FIRST_WISH = WISHES.find(w => w.rows === 'six' && w.husk === 'black' && w.straw === 'short');

/** Six stable lines to choose the parents from. None of them is the wish itself, and each has something of it. Tall and short ones take turns. */
export function seedBank(wish) {
  const lines = ALL.filter(l => missing(l, wish).length % 3), by = form => lines.filter(l => l.straw === form), short = by('short').reverse();
  return by('tall').flatMap((l, i) => [l, short[i]]);
}

/** A new wish, never the one before. */
export function nextWish(now) {
  const others = WISHES.filter(w => !same(w, now));
  return others[Math.floor(Math.random() * others.length)];
}
