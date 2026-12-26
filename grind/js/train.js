/* Practice questions. Each has { type, key, html parts, opts, best, why }. */
import { CHARTS, SPOTS, SEATS, firstSeat, best, say, edges, cell } from './charts.js';
import { SLIPS, worst } from './analyse.js';
import { drawOuts, describe, texture } from './cards.js';
import { SPOTBANK } from './lessons.js';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const R = '23456789TJQKA', S = 'shdc';
const suited = (h) => { const a = pick(S); let b = a; if (h.length === 2 || h[2] === 'o') do { b = pick(S); } while (b === a); return [h[0] + a, h[1] + b]; };
export const DRILLS = [
  ['mix', 'Mixed practice', 'A bit of everything, leaning on what you get wrong', ''],
  ['spots', 'Your own hands', 'Real decisions from your imported hands', ''],
  ['mine', 'Your trouble hands', 'The ones you keep playing where the chart folds', ''],
  ['open', 'Opening', 'Raise or fold from each seat', 'Before the flop'],
  ['raise', 'Facing a raise', '3-bet, call or fold', 'Before the flop'],
  ['three', 'Facing a 3-bet', '4-bet, call or fold', 'Before the flop'],
  ['forgot', 'Hands you forget', 'Every chart hand you\'ve got wrong, until you get it right', 'Before the flop'],
  ['seat', 'From which seat?', 'The earliest seat that opens a hand', 'Before the flop'],
  ['name', 'Name the chart', 'See the shape, say the spot', 'Before the flop'],
  ['sets', 'Small pairs', 'Is there enough behind to call?', 'Before the flop'],
  ['fold', 'Fold, call or bet', 'Spots with one clear answer', 'After the flop'],
  ['size', 'Bet sizes', 'How big to make it', 'After the flop'],
  ['board', 'Read the board', 'Dry or wet, and what size that means', 'After the flop'],
  ['read', 'What do you have?', 'Name your hand at a glance', 'After the flop'],
  ['price', 'The price of a call', 'How often you need to win', 'The maths'],
  ['outs', 'Counting outs', 'How many cards finish your draw', 'The maths'],
  ['two4', 'The 2 and 4 rule', 'Outs into a percentage', 'The maths'],
  ['odds', 'Is the draw worth it?', 'Your chance against the price', 'The maths'],
  ['bluffp', 'How often must a bluff work?', 'Your bet against the pot', 'The maths'],
  ['combos', 'Count the ways', 'How many ways he can have a hand', 'The maths'],
  ['spr', 'Stack to pot', 'How committed are you?', 'The maths'],
];
export const MIXED = DRILLS.map((d) => d[0]).filter((k) => !['mix', 'spots', 'mine', 'forgot', 'name'].includes(k));
function chartQ(kind, miss, only, exact) {
  const spots = only ? [only] : SPOTS.filter(([k]) => k.startsWith(kind + '|')).map((x) => x[0]);
  const again = Object.keys(miss).filter((k) => k.startsWith(kind + '|') && miss[k] > 0 && spots.includes(k.split('|').slice(0, 2).join('|')));
  let spot, hand;
  if (exact) { const k = exact.split('|'); kind = k[0]; }
  if (exact) { const k = exact.split('|'); spot = k[0] + '|' + k[1]; hand = k[2]; }
  else if (again.length && Math.random() < 0.35) { const k = pick(again).split('|'); spot = k[0] + '|' + k[1]; hand = k[2]; }
  else { spot = pick(spots); const r = Math.random(); hand = r < 0.62 ? pick(edges(spot)) : r < 0.85 ? pick([...CHARTS[spot].r, ...CHARTS[spot].c]) : cell(Math.floor(Math.random() * 13), Math.floor(Math.random() * 13)); }
  const b = best(spot, hand), keys = kind === 'open' ? ['F', 'R'] : ['F', 'C', 'R'], info = SPOTS.find((x) => x[0] === spot);
  return { type: kind, key: spot + '|' + hand, title: info[1], text: info[2], cards: suited(hand), opts: keys.map((k) => say(spot, k)), best: keys.indexOf(b), why: `${hand} is a ${say(spot, b).toLowerCase()} here.`, spot, hand };
}
function priceQ() {
  const pot = pick([6, 8, 10, 12, 15, 18, 20, 24, 30, 40]), f = pick([0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1, 1.5, 2]), bet = Math.max(1, Math.round(pot * f)), need = Math.round(100 * bet / (pot + 2 * bet));
  return { type: 'price', key: 'price', title: 'What do you need to call?', text: `The pot is ${pot}bb. They bet ${bet}bb.`, ...nums(need, [6, 11, 16, 21], '%', 6, 70), why: `You pay ${bet}bb to win a final pot of ${pot + 2 * bet}bb, so you need ${need}%.` };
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
  const o = pick([2, 2.5, 3]), r = Math.floor(Math.random() * 9), bb = (x) => (Math.round(x * 2) / 2) + 'bb';
  const mk = (title, text, right, wrong, why, extra) => { const n = parseFloat(right), w = shuffle([0.4, 0.62, 1.6, 2.2, 3].map((f) => bb(n * f)).filter((x) => Math.abs(parseFloat(x) - n) >= 1)).slice(0, 2), a = [right, ...(w.length === 2 && w[0] !== w[1] ? w : wrong)].sort((x, y) => parseFloat(x) - parseFloat(y)); return { type: 'size', key: 'size', title, text, opts: a, best: a.indexOf(right), why, ...extra }; };
  if (r === 0) return mk('Size your 3-bet', `The cutoff raises to ${o}bb. You're on the button with AK.`, bb(o * 3), [bb(o * 2), bb(o * 5)], '3 times the raise when you act last after the flop.', { cards: ['As', 'Kd'] });
  if (r === 1) return mk('Size your 3-bet', `The button raises to ${o}bb. You're in the big blind with AQ suited.`, bb(o * 4), [bb(o * 2), bb(o * 6)], '4 times the raise from the blinds, because you play the rest of the hand out of position.', { cards: ['Ah', 'Qh'] });
  if (r === 2) { const t = pick([9, 10, 12]); return mk('Size your 4-bet', `You raise kings, and get 3-bet to ${t}bb.`, bb(t * 2.3), [bb(t * 1.5), bb(t * 4)], 'About 2.3 times. Big enough to charge them, small enough to leave them room to go wrong.', { cards: ['Kh', 'Ks'] }); }
  if (r === 3) return mk('Size your open', `One player limps. You're on the button with AJ.`, '4bb', ['2bb', '8bb'], '3bb, plus 1bb for each limper.', { cards: ['Ad', 'Jc'] });
  if (r === 5) return mk('Size your 3-bet', `The cutoff raises to ${o}bb and the button calls. You're in the big blind with queens.`, bb(o * 5), [bb(o * 2.5), bb(o * 9)], '4 times the raise from the blinds, plus one raise for the caller.', { cards: ['Qs', 'Qh'] });
  if (r === 6) { const n = pick([2, 3]); return mk('Size your open', `${n === 2 ? 'Two' : 'Three'} players limp. You're in the cutoff with kings.`, 3 + n + 'bb', ['3bb', '14bb'], '3bb, plus 1bb for each limper.', { cards: ['Ks', 'Kd'] }); }
  if (r === 7) { const q = pick([12, 18, 24, 30]); return mk('Size your river bet', `You have two pair and he checks to you. The pot is ${q}bb.`, bb(q * 2 / 3), [bb(q / 5), bb(q * 3)], 'Two thirds to the full pot. Worse hands call, and this is where your profit is.', { cards: ['Ac', 'Js'], board: ['As', 'Jd', '7c', '4h', '2s'] }); }
  if (r === 8) { const q = pick([6, 9, 12]); return mk('Size your flop bet', `Heads-up, you raised and he checks. The pot is ${q}bb.`, bb(q / 3), [bb(q), bb(q * 2)], 'A dry board. A third of the pot gets the same folds for less.', { cards: ['Ah', 'Kc'], board: ['Qs', '7d', '2c'] }); }
  const p = pick([9, 12, 15]); return mk('Size your flop bet', `You're heads-up with ace-king. The pot is ${p}bb and the board has a flush draw and a straight draw.`, bb(p * 2 / 3), [bb(p / 4), bb(p * 2)], 'Two thirds of the pot. Draws call and pay to chase.', { cards: ['As', 'Kd'], board: ['Kh', '9h', '8c'] });
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const deal = (n) => { const d = []; while (d.length < n) { const c = pick(R) + pick(S); if (!d.includes(c)) d.push(c); } return d; };
/** Number options around the right one. */
function nums(right, offs, unit, lo = 0, hi = 1e9) {
  const v = [...new Set(offs.flatMap((x) => [x, -x]).map((x) => Math.round((right + x) * 10) / 10))].filter((x) => x > lo && x < hi), dn = shuffle(v.filter((x) => x < right)), up = shuffle(v.filter((x) => x > right));
  const k = Math.max(3 - up.length, Math.min(dn.length, Math.floor(Math.random() * 4))), o = [right, ...dn.slice(0, k), ...up.slice(0, 3 - k)].sort((a, b) => a - b);
  return { opts: o.map((x) => x + unit), best: o.indexOf(right) }; }
/** Right answer first in the source, shuffled here. */
export const mcq = (o) => { const i = shuffle(o.map((_, k) => k)); return { opts: i.map((k) => o[k]), best: i.indexOf(0) }; };
function two4Q() {
  const n = pick([2, 4, 6, 8, 9, 12, 15]), two = Math.random() < 0.5, v = two ? 4 * n - Math.max(0, n - 8) : 2 * n;
  return { type: 'two4', key: 'two4', title: `${n} outs`, text: two ? "You're all in on the flop, with two cards to come. About how often do you hit?" : 'One card to come. About how often do you hit?', ...nums(v, [-16, -12, -8, 8, 12, 16, 20], '%', 1, 90), why: two ? `${n} times 4 is ${4 * n}%${n > 8 ? `, less ${n - 8} for the outs above 8, which gives ${v}%` : ''}.` : `${n} times 2 is ${v}%.` };
}
const DR = [['a flush draw', 9], ['an open-ended straight draw', 8], ['a gutshot', 4], ['a flush draw and a gutshot', 12], ['a flush draw and an open-ended straight draw', 15]];
function oddsQ() {
  for (let t = 0; t < 200; t++) {
    const [name, n] = pick(DR), pot = pick([10, 15, 20, 30, 40]), bet = Math.max(1, Math.round(pot * pick([0.2, 1 / 3, 0.5, 2 / 3, 1]))), have = 100 * n / 46, need = 100 * bet / (pot + 2 * bet); if (Math.abs(have - need) < 4) continue;
    return { type: 'odds', key: 'odds', title: 'Call or fold?', text: `It's the turn and you have ${name}. The pot is ${pot}bb and he bets ${bet}bb. There's no money left behind.`, opts: ['Fold', 'Call'], best: have > need ? 1 : 0, why: `${n} outs is about ${Math.round(have)}% on the river. You need ${Math.round(need)}%. So ${have > need ? 'call' : 'fold'}.` };
  }
}
function bluffQ() {
  const pot = pick([6, 9, 10, 12, 15, 20, 24, 30, 40]), f = pick([1 / 3, 0.5, 2 / 3, 1, 1.5, 2]), bet = Math.round(pot * f), v = Math.round(100 * bet / (pot + bet));
  return { type: 'bluffp', key: 'bluffp', title: 'How often must it work?', text: `The pot is ${pot}bb. You bluff ${bet}bb.`, ...nums(v, [-20, -15, -9, 9, 14, 19], '%', 9, 85), why: `${bet} divided by ${pot + bet} is ${v}%. If he folds more often than that, the bluff makes money.` };
}
function combosQ() {
  const W = [...R].reverse().join(''), b = deal(3), pr = Math.random() < 0.45, br = b.map((c) => c[0]), seen = (r) => b.filter((c) => c[0] === r).length;
  const rk = () => Math.random() < 0.6 ? pick(br) : pick([...W]);
  if (pr) { const r = rk(), n = 4 - seen(r), v = n * (n - 1) / 2; return { type: 'combos', key: 'combos', title: `How many ways can he have ${r}${r}?`, text: 'Count the cards you can\'t see.', board: b, ...nums(v, [-3, -2, 2, 3, 6, 9], '', -1), why: `${n} of them left. ${n} times ${n - 1}, divided by 2, is ${v}.` }; }
  let x = rk(), y = pick([...W]); while (y === x) y = pick([...W]); if (W.indexOf(x) > W.indexOf(y)) [x, y] = [y, x]; const v = (4 - seen(x)) * (4 - seen(y));
  return { type: 'combos', key: 'combos', title: `How many ways can he have ${x}${y}?`, text: 'Suited and offsuit together.', board: b, ...nums(v, [-7, -4, -3, 3, 4, 8], '', 0), why: `${4 - seen(x)} times ${4 - seen(y)} is ${v}.` };
}
function sprQ() {
  const [pot, st] = pick([[6.5, 97], [20, 90], [48, 77], [12, 48], [15, 30], [10, 95], [25, 50], [8, 40], [22, 88]]), v = Math.round(10 * st / pot) / 10;
  if (Math.random() < 0.5) return { type: 'spr', key: 'spr', title: 'Stack to pot', text: `The pot is ${pot}bb on the flop and you both have ${st}bb behind. What's the ratio?`, ...nums(v, [-6, -3, -1.5, 1.5, 3, 6, 9], '', 0.3), why: `${st} divided by ${pot} is ${st % pot ? 'about ' : ''}${v}.` };
  const o = ['Fine to go all in heads-up', 'Bet twice, then slow down', 'Keep the pot medium']; return { type: 'spr', key: 'spr', title: 'You flop top pair, good kicker', text: `The pot is ${pot}bb and you both have ${st}bb behind.`, opts: o, best: v < 3 ? 0 : v <= 7 ? 1 : 2, why: `The ratio is about ${v}. ${v < 3 ? 'Under 3, top pair is enough.' : v <= 7 ? 'Between 3 and 7, one pair bets twice and then slows down.' : 'Above 7, you want two pair or better for a whole stack.'}` };
}
function setsQ() {
  for (let t = 0; t < 99; t++) {
    const p = pick(['22', '33', '44', '55', '66']), c = pick([1.5, 2.5, 3, 6, 9, 11, 14]), st = pick([30, 40, 60, 100, 150, 200]), x = st / c; if (x > 12.5 && x < 18) continue;
    return { type: 'sets', key: 'sets', title: 'Call to hit a set?', text: `It costs you ${c}bb to call. You both have ${st}bb behind.`, cards: suited(p), opts: ['Fold', 'Call'], best: x >= 15 ? 1 : 0, why: `15 times ${c} is ${Math.round(15 * c)}bb. You have ${st}bb behind, so ${x >= 15 ? "there's enough to win" : "there isn't enough to win"}.` };
  }
}
function boardQ() {
  for (let t = 0; t < 400; t++) {
    const b = deal(3), x = texture(b); if (x.word === 'in between') continue; const why = x.word === 'dry' ? `Different suits and little to draw to${x.why.includes('a pair on the board') ? ', and the board is paired' : ''}.` : `It has ${x.why.join(' and ')}.`.replace('has a straight is', 'has a flush or straight threat: a straight is');
    if (Math.random() < 0.5) return { type: 'board', key: 'board', title: 'Dry or wet?', text: 'Read the flop.', board: b, opts: ['Dry', 'Wet'], best: x.word === 'dry' ? 0 : 1, why };
    return { type: 'board', key: 'board', title: "You raised, he called, and you have a good hand", text: 'How much do you bet on this flop?', board: b, opts: ['One third of the pot', 'Two thirds of the pot', 'Twice the pot'], best: x.word === 'dry' ? 0 : 1, why: `${x.word === 'dry' ? 'A dry board, so a small bet does the job.' : 'A wet board, so charge the draws.'} ${why}` };
  }
}
const GR = { strong: 'Two pair or better', overpair: 'An overpair', top: 'Top pair', middle: 'Second pair, or a pair with one card above', low: 'A weaker pair', draw: 'A draw, no pair', nothing: 'Nothing' };
function readQ() {
  const want = pick(Object.keys(GR));
  for (let t = 0; t < 3000; t++) { const d = deal(5), x = describe(d.slice(0, 2), d.slice(2)); if (x.group !== want) continue; const others = shuffle(Object.keys(GR).filter((k) => k !== want)).slice(0, 3), ks = Object.keys(GR).filter((k) => k === want || others.includes(k)); return { type: 'read', key: 'read', title: 'What do you have?', text: 'The best description.', cards: d.slice(0, 2), board: d.slice(2), opts: ks.map((k) => GR[k]), best: ks.indexOf(want), why: `You have ${x.text}.` }; }
  return boardQ();
}
function foldQ(recent) {
  const p = SPOTBANK.filter((x) => !recent.includes(x[0] + x[1] + x[4])), x = pick(p.length ? p : SPOTBANK);
  return { type: 'fold', key: 'fold', rid: x[0] + x[1] + x[4], title: { F: 'On the flop', T: 'On the turn', R: 'On the river' }[x[3]], text: x[2], cards: x[0].split(' '), board: (x[1] + ' ' + x[4]).trim().split(' '), ...mcq(x[5]), why: x[6] };
}
function seatQ() {
  const pool = ['open|UTG', 'open|HJ', 'open|CO', 'open|BTN'].flatMap(edges), h = pick(pool), i = firstSeat(h), o = [...SEATS.map((x) => x[1]), 'None of them'];
  return { type: 'seat', key: 'seat', title: 'Earliest seat?', text: "Everyone folds to you. What's the earliest seat you'd open this from?", cards: suited(h), opts: o, best: i, why: i === 4 ? `No seat opens ${h}.` : `${h} opens from the ${o[i].toLowerCase()}${i < 3 ? ' and every later seat' : ' only'}.` };
}
function nameQ() {
  const s = pick(SPOTS), near = shuffle(SPOTS.filter((x) => x !== s)).slice(0, 3), o = SPOTS.filter((x) => x === s || near.includes(x));
  return { type: 'name', key: 'name', title: 'Which chart is this?', text: s[0].startsWith('open') || s[0] === 'raise|SB' ? 'Blue raises.' : 'Dark blue raises, light blue calls.', grid: s[0], opts: o.map((x) => x[1]), best: o.indexOf(s), why: `It's "${s[1]}".` };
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
  let only = null; if (kind.includes('|')) { only = kind; kind = kind.split('|')[0]; }
  if (kind === 'mix') {
    const bag = [...MIXED, 'open', 'raise', 'three', 'fold', 'fold', ...(ctx.pool.length ? ['spots', 'spots', 'spots', 'spots'] : [])];
    for (const k of MIXED) { const s = ctx.score[k]; if (s && s.n >= 10 && s.ok / s.n < 0.75) bag.push(k, k, k); }
    kind = pick(bag);
  }
  // a third of chart questions come from hands you've really misplayed
  const mine = (ctx.mine || []).filter((x) => kind === 'mine' || (only ? x.spot === only : x.spot.startsWith(kind + '|')));
  if (kind === 'mine' || (['open', 'raise', 'three'].includes(kind) && mine.length > 4 && Math.random() < 0.33)) {
    // trouble hands, with some good hands from the same seat so the answer isn't always fold
    if (mine.length && (kind !== 'mine' || Math.random() < 0.65)) { let r = Math.random() * mine.reduce((t, x) => t + x.n, 0), x = mine[0]; for (x of mine) { r -= x.n; if (r <= 0) break; } return { ...chartQ('', ctx.miss, null, x.key), note: x.n }; }
    const s = mine.length ? pick(mine).spot : 'open|UTG'; return chartQ('', ctx.miss, null, s + '|' + pick([...CHARTS[s].r, ...CHARTS[s].c]));
  }
  if (kind === 'forgot') { const k = Object.keys(ctx.miss).filter((x) => ctx.miss[x] > 0 && CHARTS[x.split('|').slice(0, 2).join('|')]); return k.length ? chartQ('', ctx.miss, null, pick(k)) : chartQ(pick(['open', 'raise', 'three']), ctx.miss); }
  if (kind === 'spots') return spotQ(ctx.kinds && ctx.pool.some((x) => ctx.kinds.includes(x.tag)) ? ctx.pool.filter((x) => !x.tag || ctx.kinds.includes(x.tag)) : ctx.pool, ctx.recent) || chartQ('raise', ctx.miss);
  const F = { price: priceQ, outs: outsQ, size: sizeQ, two4: two4Q, odds: oddsQ, bluffp: bluffQ, combos: combosQ, spr: sprQ, sets: setsQ, board: boardQ, read: readQ, fold: () => foldQ(ctx.recent), seat: seatQ, name: nameQ };
  return F[kind] ? F[kind]() : chartQ(kind, ctx.miss, only);
}
