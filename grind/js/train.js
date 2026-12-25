/* Practice questions. Each has { type, key, html parts, opts, best, why }. */
import { CHARTS, SPOTS, best, say, edges, cell } from './charts.js';
import { SLIPS, worst } from './analyse.js';
import { drawOuts } from './cards.js';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const R = '23456789TJQKA', S = 'shdc';
const suited = (h) => { const a = pick(S); let b = a; if (h.length === 2 || h[2] === 'o') do { b = pick(S); } while (b === a); return [h[0] + a, h[1] + b]; };
export const DRILLS = [
  ['mix', 'Mixed practice', 'A bit of everything, leaning on what you get wrong'],
  ['spots', 'Your own hands', 'Real decisions from your imported hands'],
  ['open', 'Opening', 'Raise or fold from each seat'],
  ['raise', 'Facing a raise', '3-bet, call or fold'],
  ['three', 'Facing a 3-bet', '4-bet, call or fold'],
  ['price', 'The price of a call', 'How often you need to win'],
  ['outs', 'Counting outs', 'How many cards finish your draw'],
  ['size', 'Bet sizes', 'How big to make it'],
];
function chartQ(kind, miss) {
  const spots = SPOTS.filter(([k]) => k.startsWith(kind + '|')).map((x) => x[0]);
  const again = Object.keys(miss).filter((k) => k.startsWith(kind + '|') && miss[k] > 0 && spots.includes(k.split('|').slice(0, 2).join('|')));
  let spot, hand;
  if (again.length && Math.random() < 0.35) { const k = pick(again).split('|'); spot = k[0] + '|' + k[1]; hand = k[2]; }
  else { spot = pick(spots); const r = Math.random(); hand = r < 0.62 ? pick(edges(spot)) : r < 0.85 ? pick([...CHARTS[spot].r, ...CHARTS[spot].c]) : cell(Math.floor(Math.random() * 13), Math.floor(Math.random() * 13)); }
  const b = best(spot, hand), keys = kind === 'open' ? ['F', 'R'] : ['F', 'C', 'R'], info = SPOTS.find((x) => x[0] === spot);
  return { type: kind, key: spot + '|' + hand, title: info[1], text: info[2], cards: suited(hand), opts: keys.map((k) => say(spot, k)), best: keys.indexOf(b), why: `${hand} is a ${say(spot, b).toLowerCase()} here.`, spot, hand };
}
function priceQ() {
  const pot = pick([6, 8, 10, 12, 15, 18, 20, 24, 30, 40]), f = pick([0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1, 1.5, 2]), bet = Math.max(1, Math.round(pot * f)), need = Math.round(100 * bet / (pot + 2 * bet));
  const set = new Set([need]); let g = 0; while (set.size < 4 && g++ < 60) { const d = need + pick([-15, -11, -8, -6, 6, 8, 11, 15, 19]); if (d > 7 && d < 60 && [...set].every((x) => Math.abs(x - d) > 3)) set.add(d); }
  const o = [...set].sort((a, b) => a - b);
  return { type: 'price', key: 'price', title: 'What do you need to call?', text: `The pot is ${pot}bb. They bet ${bet}bb.`, opts: o.map((x) => x + '%'), best: o.indexOf(need), why: `You pay ${bet}bb to win a final pot of ${pot + 2 * bet}bb, so you need ${need}%.` };
}
function outsQ() {
  for (let t = 0; t < 4000; t++) {
    const d = []; while (d.length < 5) { const c = pick(R) + pick(S); if (!d.includes(c)) d.push(c); }
    const hole = d.slice(0, 2), flop = d.slice(2), n = drawOuts(hole, flop).length;
    if (!n || (n < 8 && Math.random() < 0.6)) continue;
    const set = new Set([n]); for (const x of [4, 8, 9, 12, 15, 3, 6]) if (set.size < 4) set.add(x);
    const o = [...set].sort((a, b) => a - b), one = Math.round(100 * n / 47), two = Math.round(100 * (1 - (47 - n) * (46 - n) / (47 * 46)));
    return { type: 'outs', key: 'outs', title: 'Count your outs', text: 'How many cards give you a straight or a flush?', cards: hole, board: flop, opts: o.map((x) => x + ' cards'), best: o.indexOf(n), why: `${n} cards. That's about ${one}% on the next card, or ${two}% if you'll see both.` };
  }
  return priceQ();
}
function sizeQ() {
  const o = pick([2, 2.5, 3]), r = Math.floor(Math.random() * 5), bb = (x) => (Math.round(x * 2) / 2) + 'bb';
  const mk = (title, text, right, wrong, why, extra) => { const a = [right, ...wrong].sort((x, y) => parseFloat(x) - parseFloat(y)); return { type: 'size', key: 'size', title, text, opts: a, best: a.indexOf(right), why, ...extra }; };
  if (r === 0) return mk('Size your 3-bet', `The cutoff raises to ${o}bb. You're on the button with AK.`, bb(o * 3), [bb(o * 2), bb(o * 5)], '3 times the raise when you act last after the flop.', { cards: ['As', 'Kd'] });
  if (r === 1) return mk('Size your 3-bet', `The button raises to ${o}bb. You're in the big blind with AQ suited.`, bb(o * 4), [bb(o * 2), bb(o * 6)], '4 times the raise from the blinds, because you play the rest of the hand out of position.', { cards: ['Ah', 'Qh'] });
  if (r === 2) { const t = pick([9, 10, 12]); return mk('Size your 4-bet', `You raise kings, and get 3-bet to ${t}bb.`, bb(t * 2.3), [bb(t * 1.5), bb(t * 4)], 'About 2.3 times. Big enough to charge them, small enough to leave them room to go wrong.', { cards: ['Kh', 'Ks'] }); }
  if (r === 3) return mk('Size your open', `One player limps. You're on the button with AJ.`, '4bb', ['2bb', '8bb'], '3bb, plus 1bb for each limper.', { cards: ['Ad', 'Jc'] });
  const p = pick([9, 12, 15]); return mk('Size your flop bet', `You're heads-up with ace-king. The pot is ${p}bb and the board has a flush draw and a straight draw.`, bb(p * 2 / 3), [bb(p / 4), bb(p * 2)], 'Two thirds of the pot. Draws call and pay to chase.', { cards: ['As', 'Kd'], board: ['Kh', '9h', '8c'] });
}
/** Decisions from your own hands: clear mistakes, mixed with clear good plays so the answer isn't always fold. */
export function spotPool(H) {
  const pool = [];
  for (const h of H) {
    const w0 = worst(h), s = w0 && !['mwpair', 'limp', 'small'].includes(w0[0]) ? w0 : null;
    if (s) { const w = { v3b: 4, stack: 6, river: 5, mwbluff: 4, shove: 6, callr: 1, open: 1, flat: 3, miss: 2, value: 5 }[s[0]]; pool.push({ h, i: s[1], tag: s[0], w: w * (Math.abs(h.net / h.bb) > 40 ? 2 : 1) }); }
    else if (!w0 && h.spot && h.spot[2] !== 'F' && best(h.spot[0], h.name) === h.spot[2] && edges(h.spot[0]).includes(h.name)) pool.push({ h, i: h.spot[1], tag: null, w: 2 });
  }
  return pool;
}
export function spotQ(pool, recent) {
  const p = pool.filter((x) => !recent.includes(x.h.id)); if (!p.length) return null;
  let r = Math.random() * p.reduce((a, x) => a + x.w, 0), x = p[0]; for (x of p) { r -= x.w; if (r <= 0) break; }
  const a = x.h.acts[x.i], b = x.h.bb, st = a[0], tc = a[6], pre = st === 'P';
  const left = x.h.seats.find((z) => z[0] === x.h.me)[1] - x.h.ante - x.h.acts.slice(0, x.i).filter((z) => z[1] === x.h.me).reduce((t, z) => t + z[3], 0);
  const word = (k) => k === 'raise' ? (pre && x.h.spot && x.h.spot[1] === x.i ? say(x.h.spot[0], 'R') : 'Raise') : { fold: 'Fold', call: 'Call', check: 'Check', bet: 'Bet' }[k];
  const keys = tc > 0 ? ['fold', 'call', 'raise'] : ['check', 'bet'];
  const did = a[2] === 'bet' && tc > 0 ? 'raise' : a[2];
  let right = did, why;
  if (x.tag) { const w = SLIPS[x.tag][2]; right = w === 'F' ? (tc > 0 ? 'fold' : 'check') : w === 'R' ? 'raise' : w === 'B' ? 'bet' : (tc > 0 ? 'fold' : 'check'); why = SLIPS[x.tag][1]; }
  else why = `${x.h.name} is a ${say(x.h.spot[0], x.h.spot[2]).toLowerCase()} on the chart. You got this one right.`;
  const opts = keys.map((k) => word(k) + (k === 'call' ? ` ${Math.round(Math.min(tc, left) / b * 10) / 10}bb` : ''));
  return { type: 'spots', key: 'spots', h: x.h, i: x.i, title: 'Your own hand', opts, best: keys.indexOf(right), did: keys.indexOf(did), why };
}
export function question(kind, ctx) {
  if (kind === 'mix') {
    const bag = ['open', 'raise', 'three', 'price', 'outs', 'size', ...(ctx.pool.length ? ['spots', 'spots', 'spots'] : [])];
    for (const k of ['open', 'raise', 'three', 'price', 'outs', 'size']) { const s = ctx.score[k]; if (s && s.n >= 10 && s.ok / s.n < 0.75) bag.push(k, k); }
    kind = pick(bag);
  }
  if (kind === 'spots') return spotQ(ctx.pool, ctx.recent) || chartQ('raise', ctx.miss);
  return kind === 'price' ? priceQ() : kind === 'outs' ? outsQ() : kind === 'size' ? sizeQ() : chartQ(kind, ctx.miss);
}
