// Draws the picture of a new barley line: the plant in its soil, its name, its traits and
// its parents. Loaded only when somebody wants to keep one.
const W = 1080, H = 1350, INK = '#12241b', SOFT = '#53635a', BLUE = '#2438f5';
const FONT = 'Archivo, Arial, sans-serif';

async function load(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** Breaks a text into lines that fit, in the font that is set. */
function lines(c, text, width) {
  const out = [''];
  for (const word of text.split(' ')) {
    const last = out[out.length - 1], next = last ? `${last} ${word}` : word;
    if (c.measureText(next).width > width && last) out.push(word); else out[out.length - 1] = next;
  }
  return out;
}

export async function drawTag({ name, seen, parents, seasons, looked, media, site }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d');
  const [plant, soil] = await Promise.all([load(media(`media/plants/barley-${seen.rows}-${seen.husk}.webp`)), load(media('media/plants/soil.webp')), document.fonts.load(`640 100px Archivo`), document.fonts.load(`500 40px Archivo`)]);
  c.fillStyle = '#f2f5ee'; c.fillRect(0, 0, W, H);

  // the plant stands on the left, short ones deeper in the picture
  const high = 1230, wide = (high * plant.width) / plant.height, ground = H - 122, down = seen.straw === 'short' ? high * 0.27 : 0;
  c.save(); c.beginPath(); c.rect(0, 0, W, ground + 30); c.clip();
  c.drawImage(plant, 232 - wide / 2, ground + 46 - high + down, wide, high);
  c.restore();
  const sh = (W * soil.height) / soil.width * 1.25;
  c.drawImage(soil, 0, ground, W * 1.25, sh);
  c.fillStyle = '#3a281b'; c.fillRect(0, ground + sh - 2, W, H);

  const x = 470, room = W - x - 64;
  let y = 176;
  c.textBaseline = 'alphabetic';
  c.fillStyle = BLUE; c.font = `600 34px ${FONT}`; c.fillText('A new barley line', x, y);
  let size = 104, rows;
  do { size -= 4; c.font = `640 ${size}px ${FONT}`; rows = lines(c, name, room); } while (size > 48 && (rows.length > 3 || rows.some(t => c.measureText(t).width > room)));
  c.fillStyle = INK; y += 34;
  for (const t of rows) { y += size * 1.04; c.fillText(t, x, y); }
  y += 76;
  const put = (label, text) => {
    c.fillStyle = SOFT; c.font = `500 30px ${FONT}`; c.fillText(label, x, y); y += 46;
    c.fillStyle = INK; c.font = `600 38px ${FONT}`; for (const t of lines(c, text, room)) { c.fillText(t, x, y); y += 48; }
    y += 26;
  };
  const nice = t => t[0].toUpperCase() + t.slice(1);
  put('Looks', nice([seen.rows === 'two' ? 'two rows' : 'six rows', `${seen.husk} husk`, `${seen.straw} straw`].join(', ')));
  put('Mother', nice(parents[0])); put('Father', nice(parents[1]));
  put('Work', `${seasons} seasons, ${looked} plants`);
  c.fillStyle = '#fff'; c.font = `600 32px ${FONT}`; c.fillText(site, x, H - 40);

  const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
  const safe = name.replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim() || 'My barley';
  return new File([blob], `${safe}.png`, { type: 'image/png' });
}
