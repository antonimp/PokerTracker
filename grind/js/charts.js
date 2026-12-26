/* Starting-hand charts for 100bb 6-max. A simple, solid starting point written for this app, not solver output. */
const R = 'AKQJT98765432';
export function expand(text) {
  const out = new Set();
  for (const t of text.replace(/\s/g, '').split(',')) {
    if (!t) continue;
    const m = t.match(/^(.)(.)([so]?)(\+?)(?:-(.)(.)[so]?)?$/), i = R.indexOf(m[1]), j = R.indexOf(m[2]);
    if (m[1] === m[2]) {
      let hi = m[4] ? 0 : i, lo = i;
      if (m[5]) { const k = R.indexOf(m[5]); hi = Math.min(i, k); lo = Math.max(i, k); }
      for (let k = hi; k <= lo; k++) out.add(R[k] + R[k]);
    } else {
      let hi = m[4] ? i + 1 : j, lo = j;
      if (m[6]) { const k = R.indexOf(m[6]); hi = Math.min(j, k); lo = Math.max(j, k); }
      for (let k = hi; k <= lo; k++) out.add(m[1] + R[k] + m[3]);
    }
  }
  return out;
}
const RAW = {
  'open|UTG': ['55+,A2s+,K9s+,Q9s+,J9s+,T9s,98s,87s,76s,ATo+,KJo+', ''],
  'open|HJ': ['44+,A2s+,K8s+,Q9s+,J9s+,T8s+,97s+,87s,76s,65s,ATo+,KJo+,QJo', ''],
  'open|CO': ['22+,A2s+,K5s+,Q8s+,J8s+,T8s+,97s+,86s+,75s+,65s,54s,A8o+,A5o,KTo+,QTo+,JTo', ''],
  'open|BTN': ['22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,53s+,A2o+,K8o+,Q9o+,J9o+,T9o,98o', ''],
  'open|SB': ['22+,A2s+,K2s+,Q5s+,J7s+,T7s+,96s+,86s+,75s+,65s,54s,A2o+,K8o+,Q9o+,J9o+,T9o', ''],
  'raise|IP': ['TT+,AJs+,A5s-A4s,KJs+,AQo+', '22-99,ATs,A9s,KTs,QTs+,JTs,T9s,98s,87s,AJo,KQo'],
  'raise|SB': ['88+,ATs+,A5s-A4s,KTs+,QJs,JTs,AJo+,KQo', ''],
  'raise|BB': ['TT+,AQs+,A5s-A4s,KJs+,QJs,AQo+', '22-99,A2s-A3s,A6s-AJs,K4s-KTs,Q6s-QTs,J7s+,T7s+,96s+,85s+,75s+,64s+,53s+,43s,A5o-AJo,K9o+,Q9o+,J9o+,T9o,98o'],
  'three|early': ['QQ+,AKs,AKo,A5s', '88-JJ,AJs-AQs,KQs'],
  'three|late': ['QQ+,AKs,AKo,A5s-A4s', '77-JJ,ATs-AQs,KTs+,QTs+,JTs,T9s,98s,AQo'],
};
export const CHARTS = Object.fromEntries(Object.entries(RAW).map(([k, [r, c]]) => { const rs = expand(r), cs = expand(c); rs.forEach((h) => cs.delete(h)); return [k, { r: rs, c: cs }]; }));
export const SPOTS = [
  ['open|UTG', 'Open, first seat', "Everyone's still to act. You're first in, in the first seat."],
  ['open|HJ', 'Open, hijack', "The first seat folded. You're in the hijack."],
  ['open|CO', 'Open, cutoff', "Everyone folded to you in the cutoff."],
  ['open|BTN', 'Open, button', "Everyone folded to you on the button."],
  ['open|SB', 'Open, small blind', "Everyone folded to you in the small blind."],
  ['raise|IP', 'Facing a raise, not in the blinds', "One player raised. You're behind them and not in the blinds."],
  ['raise|SB', 'Facing a raise, small blind', "One player raised. You're in the small blind."],
  ['raise|BB', 'Facing a raise, big blind', "One player raised. You're in the big blind."],
  ['three|early', 'Opened early, got 3-bet', 'You opened from the first seat or hijack and got 3-bet.'],
  ['three|late', 'Opened late, got 3-bet', 'You opened from the cutoff, button or small blind and got 3-bet.'],
];
export const say = (spot, a) => a === 'F' ? 'Fold' : a === 'C' ? 'Call' : { open: 'Raise', raise: '3-bet', three: '4-bet' }[spot.split('|')[0]];
export const best = (spot, h) => CHARTS[spot].r.has(h) ? 'R' : CHARTS[spot].c.has(h) ? 'C' : 'F';
export const cell = (i, j) => i === j ? R[i] + R[i] : i < j ? R[i] + R[j] + 's' : R[j] + R[i] + 'o';
export const combos = (h) => h.length === 2 ? 6 : h[2] === 's' ? 4 : 12;
/** Hands next to a different answer on the grid: the ones worth drilling. */
export function edges(spot) {
  const o = [];
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) {
    const a = best(spot, cell(i, j));
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => i + x >= 0 && i + x < 13 && j + y >= 0 && j + y < 13 && best(spot, cell(i + x, j + y)) !== a)) o.push(cell(i, j));
  }
  return o;
}

/* ---------- learning a chart: families, edges and differences */
const FAM = [['Pairs', (h) => h.length === 2], ...['A', 'K', 'Q', 'J'].map((r) => [`Suited ${{ A: 'aces', K: 'kings', Q: 'queens', J: 'jacks' }[r]}`, (h) => h[0] === r && h[2] === 's']), ['Smaller suited', (h) => 'T98765432'.includes(h[0]) && h[2] === 's'],
  ...['A', 'K', 'Q', 'J'].map((r) => [`Offsuit ${{ A: 'aces', K: 'kings', Q: 'queens', J: 'jacks' }[r]}`, (h) => h[0] === r && h[2] === 'o']), ['Smaller offsuit', (h) => 'T98765432'.includes(h[0]) && h[2] === 'o']];
/** Hands as short notation: K9s+, A5s–A4s, 77. */
export function compact(set) {
  const out = [], pairs = [...R].filter((r) => set.has(r + r));
  const runs = (list, first, one, plus, span) => { let i = 0; const ix = list.map((r) => R.indexOf(r)); while (i < ix.length) { let j = i; while (j + 1 < ix.length && ix[j + 1] === ix[j] + 1) j++; out.push(i === j ? one(R[ix[i]]) : ix[i] === first ? plus(R[ix[j]]) : span(R[ix[i]], R[ix[j]])); i = j + 1; } };
  runs(pairs, 0, (r) => r + r, (r) => `${r}${r}+`, (a, b) => `${a}${a}–${b}${b}`);
  for (const s of ['s', 'o']) for (const hi of R) { const ks = [...R].filter((r) => R.indexOf(r) > R.indexOf(hi) && set.has(hi + r + s)); if (ks.length) runs(ks, R.indexOf(hi) + 1, (r) => hi + r + s, (r) => `${hi}${r}${s}+`, (a, b) => `${hi}${a}${s}–${hi}${b}${s}`); }
  return out;
}
export const families = (spot) => { const c = CHARTS[spot]; return FAM.map(([n, f]) => ({ n, r: compact(new Set([...c.r].filter(f))), c: compact(new Set([...c.c].filter(f))) })); };
/** "What's the weakest hand you play in this family?" for every family without gaps. */
export function edgeQuestions(spot) {
  const c = CHARTS[spot], play = new Set([...c.r, ...c.c]), o = [];
  FAM.forEach(([n, f]) => {
    if (n.startsWith('Smaller')) return;
    const all = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const h = cell(i, j); if (f(h)) all.push(h); }
    all.sort((a, b) => R.indexOf(a.length === 2 ? a[0] : a[1]) - R.indexOf(b.length === 2 ? b[0] : b[1]));
    const n1 = all.filter((h) => play.has(h)).length;
    if (!all.slice(0, n1).every((h) => play.has(h))) return;
    const NONE = 'None, fold them all', right = n1 ? all[n1 - 1] : NONE;
    if (!n1) { o.push({ n, right, opts: [...all.slice(0, 3), NONE] }); return; }
    // four neighbours in order, with the right one anywhere among them
    const lo = Math.max(0, n1 - 4), hi = Math.min(n1 - 1, Math.max(0, all.length - 4)), at = lo + Math.floor(Math.random() * (hi - lo + 1)), opts = all.slice(at, at + 4);
    if (opts.length < 4) opts.push(NONE);
    else if (Math.random() < 0.4) { opts.splice(opts[0] === right ? 3 : 0, 1); opts.push(NONE); } // so "none" isn't always the answer when it shows
    o.push({ n, right, opts });
  });
  return o;
}
export const PREV = { 'open|HJ': 'open|UTG', 'open|CO': 'open|HJ', 'open|BTN': 'open|CO', 'open|SB': 'open|BTN', 'three|late': 'three|early' };
export const diff = (a, b) => { const x = new Set([...CHARTS[a].r, ...CHARTS[a].c]), y = new Set([...CHARTS[b].r, ...CHARTS[b].c]); return { add: compact(new Set([...x].filter((h) => !y.has(h)))), drop: compact(new Set([...y].filter((h) => !x.has(h)))) }; };
