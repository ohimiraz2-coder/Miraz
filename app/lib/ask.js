// "Ask for a copy" on a paper opens the contact form with the words already in it.
// Another page tells the form through the address, the same page through this event.
export const asked = { slug: null };
export const ask = slug => { asked.slug = slug; dispatchEvent(new Event('asked')); };
