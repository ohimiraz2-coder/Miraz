// The field at the end of every page: one barley plant for each visitor.
// It is drawn once. A gust passes when it comes into view or is touched, and then it rests,
// so it costs a phone almost nothing.
import { useEffect, useRef } from 'react';
import { useCalm } from '~/lib/hooks.js';

const KINDS = 6, COMMON = 4; // plants side by side in the picture. The last two are black and only grow for who bred one
const kindOf = look => (look?.husk === 'black' ? 4 : 0) + (look?.rows === 'six' ? (look.husk === 'black' ? 1 : 2) : 0);
const noise = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

/** Where every plant stands. The first visitors have the front row, later ones stand behind them. */
function plan(count, w, h) {
  const size = Math.min(h * 0.94, 165), gap = size * 0.25, plants = [];
  for (let row = 0, i = 0; i < count && row < 60; row++) {
    const k = 1 / (1 + row * 0.17), slots = Math.max(1, Math.floor(w / (gap * k))), here = Math.min(slots, count - i);
    const y = h - (1 - k) * h * 0.62;
    for (let s = 0; s < here; s++, i++) {
      const x = ((s + 0.5 + (noise(i) - 0.5) * 0.7) / here) * w;
      plants.push({ i, x, y, size: size * k * (0.84 + 0.3 * noise(i + 0.3)), kind: Math.floor(noise(i + 0.6) * COMMON), flip: noise(i + 0.8) > 0.5 ? -1 : 1 });
    }
  }
  return plants.reverse(); // the far ones first
}

/** `look` and `name` belong to the barley line that this visitor bred in the game. */
export function Field({ count, mine, look, name, src }) {
  const ref = useRef(null), calm = useCalm();
  useEffect(() => {
    const canvas = ref.current, c = canvas.getContext('2d'), img = new Image();
    let plants = [], w = 0, h = 0, raf = 0, wind = 0, born = 0, on = false, gone = false;
    const draw = now => {
      const d = canvas.width / w, blow = calm ? 0 : Math.max(0, 1 - (now - wind) / 5200), grown = calm || !mine ? 1 : ease((now - born - 500) / 1500);
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, w, h);
      const pw = img.width / KINDS, ph = img.height;
      let tag = null;
      for (const p of plants) {
        const own = p.i + 1 === mine, high = p.size * (own ? grown * (look?.straw === 'short' ? 0.92 : 1.12) : 1), kind = own && look ? kindOf(look) : p.kind;
        if (high < 1) continue;
        const wave = Math.sin((now - wind) / 420 - p.x / 130 + p.i) * 0.5 + 0.5;
        const lean = blow * blow * (0.05 + 0.13 * wave) + 0.012 * (noise(p.i + 0.1) - 0.5);
        c.setTransform(d * p.flip, 0, -lean * d, d, p.x * d, p.y * d); // the foot stays, the ear leans
        c.drawImage(img, kind * pw, 0, pw, ph, (-high * pw) / ph / 2, -high, (high * pw) / ph, high);
        if (own) tag = { x: p.x + lean * high * 0.5, y: p.y - high * 0.46, on: grown };
      }
      c.setTransform(d, 0, 0, d, 0, 0);
      if (tag && tag.on > 0.9) {
        c.font = '600 13px Archivo, Arial, sans-serif';
        const word = name || 'You', tw = c.measureText(word).width + 16, tx = Math.min(w - tw - 4, tag.x + 5);
        c.fillStyle = '#2438f5';
        c.beginPath(); if (c.roundRect) c.roundRect(tx, tag.y - 11, tw, 22, 5); else c.rect(tx, tag.y - 11, tw, 22); c.fill();
        c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(word, tx + 8, tag.y + 0.5);
      }
      if (on && (blow > 0 || grown < 1)) raf = requestAnimationFrame(draw); else raf = 0;
    };
    const go = () => { if (!raf && img.complete && w) raf = requestAnimationFrame(draw); };
    const gust = () => { if (performance.now() - wind > 1600) wind = performance.now(); go(); };
    const size = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      if (!r.width || (r.width === w && r.height === h)) return;
      w = r.width; h = r.height; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
      plants = plan(count, w, h);
      go();
    };
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { born ||= performance.now(); gust(); } }, { threshold: 0.3 });
    img.onload = () => { if (gone) return; size(); ro.observe(canvas); io.observe(canvas); };
    img.src = src;
    canvas.addEventListener('pointerenter', gust); canvas.addEventListener('pointerdown', gust);
    return () => { gone = true; ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); canvas.removeEventListener('pointerenter', gust); canvas.removeEventListener('pointerdown', gust); };
  }, [count, mine, src, calm, name, look?.rows, look?.husk, look?.straw]);
  return <canvas ref={ref} aria-hidden="true" />;
}
