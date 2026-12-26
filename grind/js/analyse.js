/* Turns hands into stats, slips and leaks. Everything here runs on the phone. */
import { handName, strength, drawOuts } from './cards.js';
import { best } from './charts.js';
const sum = (a, f = (x) => x) => a.reduce((t, x) => t + f(x), 0);
export const bbOf = (h) => h.net / h.bb;
export const evOf = (h) => (h.ev ?? h.net) / h.bb;
const TOP = new Set(['AA', 'KK', 'QQ', 'AKs', 'AKo']);

/** What each slip is, why it's one, and the better play. */
export const SLIPS = {
  open: ['Opened a hand the chart folds', 'From this seat the chart folds this hand. It makes second-best hands too often once someone calls or raises.', 'F'],
  limp: ['Limped in', 'If the hand is worth playing, raise it. Limping lets everyone in cheaply and never wins the blinds.', 'R'],
  miss: ['Folded a hand you should open', 'From this seat this hand makes money by raising, often because everyone folds.', 'R'],
  callr: ["Called a raise the chart folds", "Weak hands that call a raise are usually behind and rarely win a big pot.", 'F'],
  flat: ['Called with a hand to 3-bet', 'This hand is strong enough to raise again. 3-betting builds the pot and often wins it straight away.', 'R'],
  v3b: ['Continued against a 3-bet with too little', "The chart folds this hand to a 3-bet. Giving up the open costs about 3bb. Calling costs far more over time.", 'F'],
  stack: ['Put in 40bb or more preflop too light', 'With 100bb, only QQ or better and ace-king want all the money in before the flop.', 'F'],
  mwbluff: ['Bluffed into two or more players', 'With several players in, someone usually has something. A bet with no hand and no draw needs everyone to fold.', 'K'],
  mwpair: ['Played a big multiway pot with one pair', "When 25bb or more goes in with several players, one pair is rarely best.", 'F'],
  river: ['Called a big river bet with one pair or less', 'Big river bets at low stakes are mostly strong hands. Fold unless you can name three bluffs they play this way.', 'F'],
  small: ['3-bet too small', 'A small 3-bet gives a cheap call. Make it 3 times the raise in position and 4 times from the blinds.', null],
  shove: ['Bluffed all in', 'An all-in bluff risks the most to win the same pot. A normal size does the job when a bluff is right.', 'K'],
  value: ['Checked a strong hand on the river', 'You were last to act with two pair or better. Worse hands would have called a bet.', 'B'],
  tilt: ['Played on after two lost stacks', 'The stop rule ends the day after two lost stacks.', null],
};
/** The slip that matters most in a hand, as [kind, action index]. */
const WORST = ['stack', 'v3b', 'shove', 'river', 'mwpair', 'mwbluff', 'value', 'callr', 'open', 'flat', 'limp', 'miss', 'small'];
export const worst = (h) => [...h.slips].filter(([k]) => k !== 'tilt').sort((a, b) => WORST.indexOf(a[0]) - WORST.indexOf(b[0]))[0];

/** Works out position, preflop choices and slips for one hand. */
export function enrich(h) {
  const S = h.seats.map((x) => x[0]).sort((a, b) => a - b), n = S.length, act = (k) => (h.acts.find((a) => a[2] === k) || [])[1];
  const bbS = act('bb'), sbS = act('sb'), pos = {};
  if (bbS != null) {
    const i = S.indexOf(bbS), names = ['BB', ...(sbS != null ? ['SB'] : []), ...(n === 2 ? [] : ['BTN', 'CO', 'HJ', 'UTG', 'UTG', 'UTG', 'UTG'])];
    for (let k = 0; k < n; k++) pos[S[(i - k + n) % n]] = names[k] || 'UTG';
  }
  h.posOf = pos; h.pos = pos[h.me] || 'UTG'; h.name = handName(h.hole); h.n = n;
  const pf = []; let raises = 0, limps = 0, last = null, lastTo = 0; const folded = {};
  h.acts.forEach((a, i) => {
    const [st, s, k, , to, , tc] = a;
    if (k === 'fold') folded[s] = st;
    if (st !== 'P' || ['sb', 'bb', 'post'].includes(k)) return;
    if (s === h.me) pf.push({ i, k, to, tc, raises, limps, raiser: last, rto: lastTo });
    if (k === 'raise' || k === 'bet') { raises++; last = s; lastTo = to; } else if (k === 'call' && !raises) limps++;
  });
  h.pf = pf; h.raises = raises; h.agg = last;
  h.vpip = pf.some((x) => x.k !== 'fold' && x.k !== 'check'); h.pfr = pf.some((x) => x.k === 'raise' || x.k === 'bet');
  h.flop = h.board.length >= 3 && folded[h.me] !== 'P'; h.fln = h.board.length >= 3 ? S.filter((s) => folded[s] !== 'P').length : 0;
  const live = S.filter((s) => folded[s] == null);
  h.sd = live.includes(h.me) && live.length > 1; h.foldAt = folded[h.me] || null;
  const posted = sum(h.acts.filter((a) => a[1] === h.me && ['sb', 'bb', 'post'].includes(a[2])), (a) => a[3]) + h.dead;
  h.ifFold = -posted / h.bb;
  slips(h);
  return h;
}
const boardAt = (h, st) => h.board.slice(0, { P: 0, F: 3, T: 4, R: 5 }[st]);
function slips(h) {
  const T = [], add = (k, i) => T.push([k, i]), f = h.pf[0], b = h.bb;
  h.spot = null;
  if (f) {
    if (f.raises === 0 && f.limps === 0 && h.pos !== 'BB') {
      const spot = 'open|' + h.pos, a = best(spot, h.name); h.spot = [spot, f.i, f.k === 'raise' ? 'R' : f.k === 'call' ? 'C' : 'F'];
      if (f.k === 'raise' && a === 'F') add('open', f.i);
      if (f.k === 'call') add('limp', f.i);
      if (f.k === 'fold' && a === 'R') add('miss', f.i);
    } else if (f.raises === 1) {
      const spot = 'raise|' + (h.pos === 'SB' || h.pos === 'BB' ? h.pos : 'IP'), a = best(spot, h.name); h.spot = [spot, f.i, f.k === 'raise' ? 'R' : f.k === 'call' ? 'C' : 'F'];
      if (f.k === 'call' && a === 'F') add('callr', f.i);
      if (f.k === 'call' && a === 'R') add('flat', f.i);
      if (f.k === 'raise' && f.to / f.rto < (spot === 'raise|IP' ? 2.8 : 3.5) && !h.acts[f.i][7]) add('small', f.i);
    }
    const g = h.pf[1];
    if (f.k === 'raise' && f.raises === 0 && g && g.raises === 2) {
      const spot = 'three|' + (h.pos === 'UTG' || h.pos === 'HJ' ? 'early' : 'late'); h.v3 = g.k; h.spot = [spot, g.i, g.k === 'raise' ? 'R' : g.k === 'call' ? 'C' : 'F'];
      if (g.k !== 'fold' && best(spot, h.name) === 'F') add('v3b', g.i);
    }
  }
  let inv = h.ifFold * -1;
  const mine = h.acts.map((a, i) => [a, i]).filter(([a]) => a[1] === h.me && !['sb', 'bb', 'post'].includes(a[2]));
  const nLive = (st) => h.fln - new Set(h.acts.filter((a) => a[2] === 'fold' && a[0] !== 'P' && 'FTR'.indexOf(a[0]) < 'FTR'.indexOf(st)).map((a) => a[1])).size;
  let big = false, over = false, bluffed = false;
  h.rc = null; h.rf = false; h.p40 = false;
  for (const [a, i] of mine) {
    const [st, , k, v, , pot, tc, ai] = a; inv += v / b;
    if (st === 'P') { if (inv >= 40 && (k === 'raise' || k === 'call')) h.p40 = true; if (inv >= 40 && (k === 'raise' || k === 'call') && !TOP.has(h.name) && !big) { big = true; add('stack', i); } continue; }
    if (st === 'R' && tc > 0 && tc / Math.max(0.01, pot - tc) >= 0.5 && strength(h.hole, h.board) <= 1) h.rf = true;
    if (k === 'fold') continue;
    const bd = boardAt(h, st), s = strength(h.hole, bd), draw = st !== 'R' && s === 0 ? drawOuts(h.hole, bd).length >= 4 : false;
    if ((k === 'bet' || k === 'raise') && s === 0 && !draw) {
      if (nLive(st) > 2 && !bluffed) { bluffed = true; add('mwbluff', i); }
      if (ai && v / b >= 20) add('shove', i);
    }
    if (h.fln > 2 && s <= 1 && inv >= 25 && v > 0 && !over && !(st === 'R' && k === 'call')) { over = true; add('mwpair', i); }
    if (st === 'R' && k === 'call') {
      const size = v / Math.max(0.01, pot - tc); h.rc = { size, cost: v / b, got: (h.won + (h.won ? h.splash : 0)) / b, need: v / (pot - (tc - v) + v), i };
      if (size >= 0.5 && s <= 1) add('river', i);
    }
    if (st === 'R' && k === 'check' && s >= 2 && s !== 0) { const rest = h.acts.slice(i + 1).filter((x) => x[0] === 'R'); if (!rest.length && h.sd) add('value', i); }
  }
  h.slips = T;
}

export function prepare(all) { all.sort((a, b) => a.ms - b.ms || (a.id < b.id ? -1 : 1)); all.forEach(enrich); markDays(all); return all; }
export const dayKey = (ms) => { const d = new Date(ms - 6 * 36e5); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
/** After two pots of 75bb or more lost in a day (from 06:00), later hands that day carry a "tilt" slip. Also marks the 50 hands after each big loss. */
function markDays(all) {
  let day = 0, lost = 0, since = 1e9, prev = 0;
  for (const h of all) {
    const d = dayKey(h.ms); if (d !== day) { day = d; lost = 0; }
    if (h.ms - prev > 108e5) since = 1e9;
    h.after = since < 50; if (lost >= 2 && h.vpip) h.slips.push(['tilt', h.pf[0] ? h.pf[0].i : 0]);
    h.pastStop = lost >= 2; since++;
    if (bbOf(h) <= -75) { since = 0; lost++; }
    prev = h.ms;
  }
}
export const pct = (a, b) => b ? 100 * a / b : null;
export function stats(H) {
  const n = H.length, vr = H.filter((h) => h.pf[0] && h.pf[0].raises === 1), v3 = H.filter((h) => h.v3), fl = H.filter((h) => h.flop), sd = H.filter((h) => h.sd && h.flop);
  return {
    n, net: sum(H, (h) => h.net), ev: sum(H, (h) => h.ev ?? h.net), bb: sum(H, bbOf), rate: n ? 100 * sum(H, bbOf) / n : 0, evRate: n ? 100 * sum(H, evOf) / n : 0,
    sd: n > 1 ? 10 * Math.sqrt(sum(H, (h) => (bbOf(h) - sum(H, bbOf) / n) ** 2) / n) : 0,
    vpip: pct(H.filter((h) => h.vpip).length, n), pfr: pct(H.filter((h) => h.pfr).length, n), call: pct(vr.filter((h) => h.pf[0].k === 'call').length, vr.length), three: pct(vr.filter((h) => h.pf[0].k === 'raise').length, vr.length),
    f3: pct(v3.filter((h) => h.v3 === 'fold').length, v3.length), wtsd: pct(sd.length, fl.length), wsd: pct(sd.filter((h) => h.won > 0).length, sd.length),
    nV3: v3.length, nVr: vr.length, nFl: fl.length, nSd: sd.length, rake: sum(H.filter((h) => h.won > 0), (h) => h.rake),
  };
}
export const TARGETS = [
  ['vpip', 'Hands you play', 23, 28, 'n', 200], ['pfr', 'Hands you raise', 18, 23, 'n', 200], ['three', '3-bets when facing a raise', 8, 14, 'nVr', 60], ['call', 'Calls when facing a raise', 8, 25, 'nVr', 60],
  ['f3', 'Folds when your open is 3-bet', 45, 60, 'nV3', 20], ['wtsd', 'Goes to showdown after a flop', 26, 30, 'nFl', 80], ['wsd', 'Showdowns won', 50, 60, 'nSd', 30],
];
export const slipCount = (H, kinds) => sum(H, (h) => h.slips.filter(([k]) => !kinds || kinds.includes(k)).length);
const withSlip = (H, ks) => H.filter((h) => h.slips.some(([k]) => ks.includes(k)));
const f0 = (x) => Math.round(Math.abs(x)).toLocaleString('en-GB'), sg = (x) => (x < 0 ? '−' : '+') + f0(x);

/** The leaks, costliest first. cost is in big blinds compared with folding, except where said. */
export function leaks(H) {
  const L = [], add = (o) => L.push(o), extra = (x) => sum(x, (h) => bbOf(h) - h.ifFold), rate = (x) => x.length ? 100 * sum(x, bbOf) / x.length : 0;
  { const a = H.filter((h) => h.after), r = H.filter((h) => !h.after), ra = rate(a), rr = rate(r);
    add({ id: 'tilt', lesson: 'tilt', title: 'You play worse after losing a stack', good: 'You hold up after losing a stack', text: `In the 50 hands after a pot that cost 75bb or more, compared with the rest of the time.`, unit: 'bb per 100 hands', bars: [[`After losing a stack (${f0(a.length)} hands)`, ra], [`The rest (${f0(r.length)} hands)`, rr]], n: a.length, min: 100, cost: ra < rr ? Math.max(0, -sum(a, bbOf)) : 0, rule: 'Two lost stacks ends the day. Never move up on a day you\'re losing.', kinds: ['tilt'] }); }
  { const v = H.filter((h) => h.v3), f = v.filter((h) => h.v3 === 'fold').length, b = withSlip(H, ['v3b']), g = v.filter((h) => h.v3 !== 'fold' && !b.includes(h));
    add({ id: 'v3b', lesson: 'v3e', title: 'You call 3-bets you should fold', good: 'You handle 3-bets well', text: `Your open was 3-bet ${v.length} times and you folded ${f}, or ${v.length ? Math.round(100 * f / v.length) : 0}%. Around half is normal.`, unit: 'bb won or lost when you didn\'t fold', bars: [[`Hands the chart folds (${b.length})`, sum(b, bbOf)], [`Hands the chart plays (${g.length})`, sum(g, bbOf)]], n: v.length, min: 15, cost: Math.max(0, -extra(b)), rule: 'From the first two seats, continue with 88 or better, AJs or better, KQs and AK. Fold the rest.', kinds: ['v3b'] }); }
  { const b = withSlip(H, ['open', 'callr', 'limp']), p = H.filter((h) => h.vpip), g = p.filter((h) => !b.includes(h));
    add({ id: 'loose', lesson: 'openE', title: 'You play too many hands', good: 'You pick your hands well', text: `You put money in with ${p.length ? Math.round(100 * p.length / H.length) : 0}% of hands. ${f0(b.length)} of those ${f0(p.length)} were outside the charts.`, unit: 'bb won or lost', bars: [[`Outside the charts (${b.length})`, sum(b, bbOf)], [`Inside the charts (${g.length})`, sum(g, bbOf)]], n: p.length, min: 60, cost: Math.max(0, -extra(b)), rule: 'If it isn\'t on the chart, fold it.', kinds: ['open', 'callr', 'limp'] }); }
  { const m = H.filter((h) => h.flop && h.fln > 2), u = H.filter((h) => h.flop && h.fln === 2), b = m.filter((h) => h.put[h.me] / h.bb >= 25);
    add({ id: 'multi', lesson: 'mw2', title: 'You lose big in multiway pots', good: 'Multiway pots are under control', text: `You put 25bb or more into ${b.length} pots with three or more players, and won ${b.filter((h) => h.won > 0).length} of them.`, unit: 'bb won or lost once you saw a flop', bars: [[`Three or more players (${m.length})`, sum(m, bbOf)], [`Heads-up (${u.length})`, sum(u, bbOf)]], n: m.length, min: 25, cost: Math.max(0, -extra(m)), rule: 'Multiway, don\'t bluff, and put in one bet with one pair, not two.', kinds: ['mwbluff', 'mwpair'] }); }
  { const r = H.filter((h) => h.rc), b = r.filter((h) => h.rc.size >= 0.5), s = r.filter((h) => h.rc.size < 0.5), net = (x) => sum(x, (h) => h.rc.got - h.rc.cost), need = b.length ? sum(b, (h) => h.rc.need) / b.length : 0;
    add({ id: 'river', lesson: 'riv1', title: 'You pay off big river bets', good: 'Your river calls are paying', text: `You called ${b.length} river bets of half the pot or more and won ${b.filter((h) => h.won > 0).length}. You needed about ${Math.round(need * b.length)}.`, unit: 'bb won or lost by calling the river', bars: [[`Half pot or more (${b.length} calls)`, net(b)], [`Smaller bets (${s.length} calls)`, net(s)]], n: b.length, min: 8, cost: Math.max(0, -net(b)), rule: 'With one pair against a big bet, fold unless you can name three bluffs they\'d play this way.', kinds: ['river'] }); }
  { const b = withSlip(H, ['stack']), g = H.filter((h) => TOP.has(h.name) && sum(h.acts.filter((a) => a[0] === 'P' && a[1] === h.me), (a) => a[3]) / h.bb >= 40);
    add({ id: 'stack', lesson: 'stack', title: 'You get stacks in preflop too light', good: 'Your preflop all-ins are solid', text: `Pots where you put in 40bb or more before the flop. These figures take out all-in luck.`, unit: 'bb, average result', bars: [[`Less than QQ or AK (${b.length})`, sum(b, evOf)], [`QQ or better, or AK (${g.length})`, sum(g, evOf)]], n: b.length + g.length, min: 4, cost: Math.max(0, -sum(b, evOf)), rule: 'At 100bb, all in preflop means QQ, KK, AA or AK.', kinds: ['stack'] }); }
  { const t = H.filter((h) => h.pf[0] && h.pf[0].raises === 1 && h.pf[0].k === 'raise'), b = withSlip(t, ['small']), g = t.filter((h) => !b.includes(h));
    add({ id: 'small', lesson: 'size3', title: 'Your 3-bets are often too small', good: 'Your 3-bet sizes are fine', text: `${b.length} of your ${t.length} 3-bets were under 2.8 times the raise in position, or 3.5 times from the blinds.`, unit: 'number of 3-bets', count: true, bars: [['Too small', -b.length], ['Full size', g.length]], n: t.length, min: 20, cost: b.length > t.length * 0.25 ? b.length * 0.5 : 0, soft: true, rule: '3 times the raise in position, 4 times from the blinds.', kinds: ['small'] }); }
  { const l = H.filter((h) => h.pf[0] && h.pf[0].raises === 0 && !h.pf[0].limps && ['CO', 'BTN', 'SB'].includes(h.pos)), b = withSlip(l, ['miss']), g = l.filter((h) => h.pf[0].k === 'raise');
    add({ id: 'steal', lesson: 'openL', title: 'You pass up good late opens', good: 'You steal enough from late seats', text: `In the cutoff, button and small blind you folded ${b.length} hands the chart opens.`, unit: 'bb per hand', bars: [[`Opens from late seats (${g.length})`, g.length ? sum(g, bbOf) / g.length : 0], [`Hands you should have opened (${b.length})`, b.length ? sum(b, bbOf) / b.length : 0]], n: l.length, min: 40, cost: b.length > l.length * 0.12 ? b.length * 0.3 : 0, soft: true, rule: 'When it\'s folded to you late, raise everything on the chart.', kinds: ['miss'] }); }
  { const b = withSlip(H, ['value']), r = H.filter((h) => h.sd && h.board.length === 5 && h.flop && strength(h.hole, h.board) >= 2);
    add({ id: 'value', lesson: 'value', title: 'You check strong hands on the river', good: 'You bet your strong hands', text: `You were last to act with two pair or better and checked ${b.length} times. You reached showdown that strong ${r.length} times.`, unit: 'number of hands', count: true, bars: [['Checked it back', -b.length], ['Other strong showdowns', r.length - b.length]], n: r.length, min: 15, cost: b.length > r.length * 0.2 ? b.length * 4 : 0, soft: true, rule: 'Last to act with two pair or better: bet.', kinds: ['value'] }); }
  L.forEach((x) => { x.state = x.n < x.min ? 'few' : x.cost > 0 ? 'leak' : 'ok'; });
  return L.sort((a, b) => (a.state === 'leak' ? 0 : a.state === 'few' ? 1 : 2) - (b.state === 'leak' ? 0 : b.state === 'few' ? 1 : 2) || b.cost - a.cost);
}
/** The biggest fall from a peak, in money. */
export function downswing(H) {
  let c = 0, pk = 0, pi = -1, best = { drop: 0 };
  H.forEach((h, i) => { c += h.net; if (c > pk) { pk = c; pi = i; } if (pk - c > best.drop) best = { drop: pk - c, from: pi, to: i, peak: pk }; });
  if (!best.drop) return null;
  const w = H.slice(best.from + 1, best.to + 1), big = w.filter((h) => bbOf(h) <= -60);
  return { ...best, hands: w.length, big, bigNet: sum(big, (h) => h.net), rest: sum(w, (h) => h.net) - sum(big, (h) => h.net), luck: sum(w, (h) => h.net - (h.ev ?? h.net)), over: best.to === H.length - 1 };
}
export function stopTest(H, lim) {
  let day = 0, lost = 0, off = false, n = 0, t = 0;
  for (const h of H) { const d = dayKey(h.ms); if (d !== day) { day = d; lost = 0; off = false; } if (off) continue; n++; t += bbOf(h); if (bbOf(h) <= -75 && ++lost === lim) off = true; }
  return { n, bb: t, skipped: H.length - n };
}
export function groups(H, key) { const m = new Map(); H.forEach((h) => { const k = key(h); if (!m.has(k)) m.set(k, []); m.get(k).push(h); }); return m; }

/* ---------- tracking improvement: how often you make each mistake when you get the chance */
const has = (h, ks) => h.slips.some(([k]) => ks.includes(k));
/** id, name, what counts, mistakes, chances, target %, chances needed before judging, lessons, charts, drills */
export const SKILLS = [
  { id: 'open', leak: 'loose', name: 'Opening', what: 'opens and limps off the chart, and good opens folded', bad: (h) => has(h, ['open', 'limp', 'miss']), can: (h) => h.pf[0] && !h.pf[0].raises && !h.pf[0].limps && h.pos !== 'BB', aim: 5, min: 80, lessons: ['openE', 'openL'], charts: ['open|UTG', 'open|HJ', 'open|CO', 'open|BTN', 'open|SB'], drills: ['open'] },
  { id: 'facing', leak: 'loose', name: 'Facing a raise', what: 'raises called with hands the chart folds', bad: (h) => has(h, ['callr']), can: (h) => h.pf[0] && h.pf[0].raises === 1, aim: 5, min: 80, lessons: ['facing', 'blinds'], charts: ['raise|IP', 'raise|SB', 'raise|BB'], drills: ['raise'] },
  { id: 'v3b', leak: 'v3b', name: 'Folding to 3-bets', what: '3-bets you should have folded to', bad: (h) => has(h, ['v3b']), can: (h) => !!h.v3, aim: 10, min: 15, lessons: ['v3e', 'v3l'], charts: ['three|early', 'three|late'], drills: ['three'] },
  { id: 'stack', leak: 'stack', name: 'Preflop all-ins', what: '40bb or more put in with less than QQ or AK', bad: (h) => has(h, ['stack']), can: (h) => h.p40, aim: 10, min: 5, lessons: ['stack', 'spr'], charts: [], drills: ['spr'] },
  { id: 'multi', leak: 'multi', name: 'Multiway pots', what: 'bluffs, or big pots with one pair, against two or more players', bad: (h) => has(h, ['mwbluff', 'mwpair']), can: (h) => h.flop && h.fln > 2, aim: 10, min: 25, lessons: ['mw1', 'mw2'], charts: [], drills: ['fold'] },
  { id: 'river', leak: 'river', name: 'Big river bets', what: 'big bets called with one pair or less', bad: (h) => has(h, ['river']), can: (h) => h.rf, aim: 25, min: 8, lessons: ['riv1', 'riv2', 'price'], charts: [], drills: ['price', 'combos'] },
  { id: 'small', leak: 'small', name: '3-bet sizes', what: '3-bets that were too small', bad: (h) => has(h, ['small']), can: (h) => h.pf[0] && h.pf[0].raises === 1 && h.pf[0].k === 'raise', aim: 10, min: 15, lessons: ['size3'], charts: [], drills: ['size'] },
  { id: 'tilt', leak: 'tilt', name: 'Stopping in time', what: 'hands dealt after two lost stacks in a day', bad: (h) => h.pastStop, can: () => true, aim: 0, min: 300, lessons: ['tilt'], charts: [], drills: [] },
];
export function skillRate(H, sk) { const c = H.filter(sk.can), b = c.filter(sk.bad); return { n: c.length, bad: b.length, pct: c.length ? 100 * b.length / c.length : null, bb: sum(b, (h) => bbOf(h) - h.ifFold) }; }
/** Compares before and since, and says how sure it is. The z value is a standard two-proportion test. */
export function verdict(b, a, sk) {
  if (!a.n) return { s: 'wait', t: 'No hands since the plan began' };
  if (a.n < sk.min) return { s: 'wait', t: `Too early: ${a.n} of ${sk.min} chances` };
  const on = a.pct <= sk.aim; if (!b.n) return on ? { s: 'good', t: 'On target' } : { s: 'work', t: 'Above target' };
  const p = (a.bad + b.bad) / (a.n + b.n), se = Math.sqrt(p * (1 - p) * (1 / a.n + 1 / b.n)), z = se ? (b.pct - a.pct) / 100 / se : 0;
  if (on) return { s: 'good', t: b.pct <= sk.aim ? 'Still on target' : 'Fixed so far. Keep it there' };
  if (z >= 1.64) return { s: 'good', t: 'Clearly better' }; if (z >= 0.7) return { s: 'mid', t: 'Looks better, not certain yet' };
  if (z <= -1.64) return { s: 'bad', t: 'Clearly worse' }; if (z <= -0.7) return { s: 'bad', t: 'Slipping back' }; return { s: 'mid', t: 'No real change yet' };
}
/** Everything that breaks a rule, per 100 hands. Playing on after the stop is tracked by itself. */
export const TABLE_SLIPS = Object.keys(SLIPS).filter((k) => k !== 'tilt');
export const per100 = (H) => H.length ? 100 * slipCount(H, TABLE_SLIPS) / H.length : 0;
/** Your own trouble hands: the ones you keep playing where the chart folds them. */
export function trouble(H) {
  const m = new Map();
  for (const h of H) { const s = h.slips.find(([k]) => ['open', 'callr', 'v3b'].includes(k)); if (!s) continue; const f = h.pf[0], spot = s[0] === 'v3b' ? h.spot[0] : f.raises ? 'raise|' + (h.pos === 'SB' || h.pos === 'BB' ? h.pos : 'IP') : 'open|' + h.pos, k = spot + '|' + h.name, x = m.get(k) || { key: k, spot, hand: h.name, n: 0, bb: 0 }; x.n++; x.bb += bbOf(h) - h.ifFold; m.set(k, x); }
  return [...m.values()].sort((a, b) => b.n - a.n || a.bb - b.bb);
}
