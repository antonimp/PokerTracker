/* Starting-hand charts for 100bb 6-max with rake and no ante, built by comparing published charts. SOURCES says which, and how. */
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
// open: a hand is in when more than half of the published charts open it; ties go to the one made for raked games
const RAW = {
  'open|UTG': ['22+,A2s+,K9s+,QTs+,JTs,T9s,98s,ATo+,KQo', ''],
  'open|HJ': ['22+,A2s+,K9s+,Q9s+,J9s+,T9s,98s,ATo+,KJo+,QJo', ''],
  'open|CO': ['22+,A2s+,K7s+,Q9s+,J9s+,T8s+,97s+,87s,76s,65s,A8o+,KTo+,QTo+,JTo', ''],
  'open|BTN': ['22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,54s,A2o+,K8o+,Q9o+,J9o+,T9o,98o', ''],
  'open|SB': ['22+,A2s+,K2s+,Q4s+,J7s+,T8s+,97s+,86s+,76s,65s,54s,A2o+,K8o+,Q9o+,J9o+', ''],
  'raise|early': ['TT+,AQs+,A5s-A4s,KQs,AQo+', ''],
  'raise|BTNe': ['TT+,AQs+,A5s-A4s,KQs,AQo+', '55-99,ATs-AJs,KJs,QJs,JTs,T9s'],
  'raise|BBe': ['JJ+,AQs+,A5s-A4s,AKo', '22-TT,A2s-A3s,A6s-AJs,K7s+,Q9s+,J9s+,T8s+,97s+,86s+,75s+,65s,54s,ATo-AQo,KJo+'],
  'raise|BTNl': ['TT+,AJs+,A5s-A2s,KJs+,AQo+', '22-99,A9s-ATs,KTs,QTs+,JTs,T9s,98s,87s,AJo,KQo'],
  'raise|SBl': ['88+,ATs+,A5s-A4s,KTs+,QTs+,JTs,AJo+,KQo', ''],
  'raise|BBl': ['TT+,AJs+,A5s-A2s,KJs+,QJs,AQo+', '22-99,A6s-ATs,K4s-KTs,Q6s-QTs,J7s+,T7s+,96s+,85s+,75s+,64s+,53s+,43s,A8o-AJo,K9o+,QTo+,JTo,T9o'],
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
  ['raise|early', 'Early raise, not button or big blind', "The first seat or hijack raised. You're in the hijack, cutoff or small blind."],
  ['raise|BTNe', 'Early raise, button', "The first seat or hijack raised. You're on the button."],
  ['raise|BBe', 'Early raise, big blind', "The first seat or hijack raised. You're in the big blind."],
  ['raise|BTNl', 'Late raise, button', "The cutoff raised. You're on the button."],
  ['raise|SBl', 'Late raise, small blind', "The cutoff or button raised. You're in the small blind."],
  ['raise|BBl', 'Late raise, big blind', "The cutoff, button or small blind raised. You're in the big blind."],
  ['three|early', 'Opened early, got 3-bet', 'You opened from the first seat or hijack and got 3-bet.'],
  ['three|late', 'Opened late, got 3-bet', 'You opened from the cutoff, button or small blind and got 3-bet.'],
];
/** Which chart to use against one raise: who raised matters as much as where you sit. */
export const raiseSpot = (me, opener) => { const early = opener === 'UTG' || opener === 'HJ'; return 'raise|' + (me === 'BB' ? (early ? 'BBe' : 'BBl') : me === 'BTN' ? (early ? 'BTNe' : 'BTNl') : me === 'SB' && !early ? 'SBl' : 'early'); };
export const threeSpot = (me) => 'three|' + (me === 'UTG' || me === 'HJ' ? 'early' : 'late');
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
export const PREV = { 'open|HJ': 'open|UTG', 'open|CO': 'open|HJ', 'open|BTN': 'open|CO', 'open|SB': 'open|BTN', 'raise|BTNe': 'raise|early', 'raise|BTNl': 'raise|BTNe', 'raise|SBl': 'raise|early', 'raise|BBl': 'raise|BBe', 'three|late': 'three|early' };
export const diff = (a, b) => { const x = new Set([...CHARTS[a].r, ...CHARTS[a].c]), y = new Set([...CHARTS[b].r, ...CHARTS[b].c]); return { add: compact(new Set([...x].filter((h) => !y.has(h)))), drop: compact(new Set([...y].filter((h) => !x.has(h)))) }; };

/* ---------- the Charts section */
export const GROUPS = [['open', 'Opening', "Everyone folded to you. You raise or fold."], ['raise', 'Getting raised', 'Someone raised before you. Early means the first seat or hijack raised, late means anyone after them.'], ['three', 'Getting 3-bet', 'You opened and someone raised again. You 4-bet, call or fold.']];
/** A way to remember each chart: the lines to say, and the reason behind it. */
export const HOOKS = {
  'open|UTG': { say: ['Every pair and every suited ace.', 'Suited kings from the nine.', 'Suited queens and jacks from the ten.', 'Ten-nine and nine-eight suited.', 'Offsuit, only ace-ten or better, and king-queen.'], why: 'Five players can still wake up with a hand, so almost everything here is a pair, strong or suited.' },
  'open|HJ': { say: ['The first seat, plus four hands.', 'Queen-nine suited.', 'Jack-nine suited.', 'King-jack offsuit.', 'Queen-jack offsuit.'], why: 'One player fewer behind you, so one small step wider.' },
  'open|CO': { say: ['Every pair and every suited ace.', 'Suited kings from the seven.', 'Suited queens and jacks from the nine, tens from the eight.', 'Small suited cards: nine-seven, then neighbours down to six-five.', 'Offsuit, any two cards ten or higher.', 'Plus ace-nine and ace-eight offsuit.'], why: 'Only the button and blinds are left. Two big cards are now good enough without a suit.' },
  'open|BTN': { say: ['Every pair, every ace, every suited king.', 'Suited queens from the four, jacks and tens from the six.', 'Small suited cards: up to two gaps for nines and eights, one gap for sevens and sixes, then five-four.', 'Offsuit kings from the eight.', 'Offsuit queens, jacks and tens from the nine.', 'And nine-eight offsuit.'], why: "You act last on every street and only two players can stop you. It's the widest chart you have." },
  'open|SB': { say: ['The button, minus the nine weakest.', 'Drop jack-six, ten-seven and ten-six suited.', 'Drop nine-six, eight-five, seven-five and six-four suited.', 'Drop ten-nine and nine-eight offsuit.', 'Raise or fold. Never limp.'], why: "One player left, but he acts after you all hand, so the shakiest hands go." },
  'raise|early': { say: ['No calls. 3-bet or fold.', 'Pairs from tens.', 'Ace-queen or better, suited or not.', 'King-queen suited.', 'Two bluffs: ace-five and ace-four suited.'], why: "He raised with everyone still to act, so he's strong, and players behind you can still raise too. Calling here is how money leaks away." },
  'raise|BTNe': { say: ['3-bet the same hands as every other seat.', 'Now add calls, because you act last.', 'Call pairs from fives to nines.', 'Call ace-jack and ace-ten suited.', 'Call king-jack, queen-jack, jack-ten and ten-nine suited.', 'Offsuit, no calls at all.'], why: 'Acting last makes a few pairs and pretty suited hands worth a call. His range is still strong.' },
  'raise|BBe': { say: ['3-bet jacks or better, ace-queen suited and ace-king.', 'Two bluffs: ace-five and ace-four suited.', 'Call every other pair and suited ace.', 'Call suited kings from the seven, queens and jacks from the nine, tens from the eight.', 'Call small suited cards with one gap or none, down to seven-five, then six-five and five-four.', 'Offsuit, call only ace-ten to ace-queen, king-jack and king-queen.'], why: "You've already paid one blind, so you can call. But he raised from an early seat, so weak offsuit hands go." },
  'raise|BTNl': { say: ['3-bet tens or better, and ace-queen or better.', '3-bet ace-jack, king-jack and king-queen suited.', 'Four bluffs: ace-five down to ace-two suited.', 'Call every smaller pair, and ace-jack or king-queen offsuit.', 'Call ace-ten, ace-nine, king-ten, queen-jack and queen-ten suited.', 'And call suited neighbours from jack-ten down to eight-seven.'], why: 'The cutoff raises more hands, so you can fight back more. You also act last after the flop.' },
  'raise|SBl': { say: ['No calls. 3-bet or fold.', 'Pairs from eights.', 'Ace-jack and king-queen offsuit or better.', 'Suited aces, kings, queens and jacks from the ten.', 'Two bluffs: ace-five and ace-four suited.'], why: "You'd play the whole hand first to act, with the big blind still to come. Win it now or leave it." },
  'raise|BBl': { say: ['3-bet tens or better, ace-queen or better, and ace-jack suited.', '3-bet king-jack, king-queen and queen-jack suited.', 'Four bluffs: ace-five down to ace-two suited.', 'Call every other pair and suited ace.', 'Call suited kings from the four, queens from the six, jacks and tens from the seven.', 'Small suited cards the same as the button, plus five-three and four-three.', 'Offsuit, call aces from the eight, kings from the nine, any two cards ten or higher, and ten-nine.'], why: "He raises a lot of weak hands from a late seat, and you've already paid one blind. You call the most here." },
  'three|early': { say: ['4-bet queens, kings, aces and ace-king.', 'One bluff: ace-five suited.', 'Call eights to jacks.', 'Call ace-jack, ace-queen and king-queen suited.', 'Fold everything else, even ace-queen offsuit.'], why: 'You raised from a strong seat and he raised anyway. He means it.' },
  'three|late': { say: ['The same 4-bets, plus ace-four suited.', 'Calls start at sevens.', 'Ace-queen offsuit now calls.', 'Call suited cards ten or higher.', 'And ten-nine and nine-eight suited.'], why: 'You open wide from late seats, so he 3-bets wider too. You can fight back a little more.' },
};
export const famCells = (spot) => { const c = CHARTS[spot], all = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) all.push(cell(i, j)); return FAM.map(([n, f]) => ({ n, cells: all.filter(f) })).filter((x) => x.cells.some((h) => c.r.has(h) || c.c.has(h))); };
/** The earliest seat that opens a hand, or null. */
export const SEATS = [['open|UTG', 'First seat'], ['open|HJ', 'Hijack'], ['open|CO', 'Cutoff'], ['open|BTN', 'Button']];
export const firstSeat = (h) => { const i = SEATS.findIndex(([k]) => CHARTS[k].r.has(h)); return i < 0 ? 4 : i; };

/* ---------- where the charts come from */
export const SOURCES = {
  how: [
    ['Opening', 'Between four and eight published charts were compared for each seat. A hand is in when more than half of them open it. When they split evenly, the chart made for games with a fee on every pot decides, because that is what NL10 is.'],
    ['Getting raised', "There's a chart for early raises and one for late raises, because the sources defend much less against an early raise. The hands start from the GTO Max charts, and BeyondGTO's solver totals were used as a check. Where the two disagree, these charts sit between them or on the tighter side."],
    ['Getting 3-bet', 'Checked against two published guides. They agree on the big hands and the ace-five bluff. Hands at the edge, such as ace-queen offsuit or ten-nine suited, are close either way.'],
  ],
  limits: "These are simplified charts, not solver output for NL10, and no free solver chart made for it turned up. Published charts differ at the edges, so a hand right on the edge is worth very little whichever way you play it. The big mistakes are the hands far outside.",
  links: [['GTO Max', 'Every spot, for games with a fee. Never use its live helper, because CoinPoker bans that', 'https://gtomax.ai/free-poker-rta-charts'], ['BeyondGTO', 'How often each seat defends, from a solver', 'https://beyondgto.com/defense'], ['Poker Range Calculator', 'Opening charts', 'https://pokerrangecalculator.com'], ['PokerAI', 'Opening charts from Deepsolver', 'https://pokerai.bet'], ['ACE Solver', 'Playing against a 3-bet', 'https://acesolver.com/guides/facing-a-3-bet'], ['Pailiku', 'Playing against a 3-bet', 'https://pailiku.com']],
  changed: ['The first seat plays every pair, and drops Q9s, J9s, 87s, 76s and KJ offsuit.', 'The hijack, cutoff and small blind are a little tighter overall. The cutoff changed most.', 'The button is the same except for one hand, 53s.', 'The three "getting raised" charts are now six, split by who raised. The old ones called too much against early raises.', 'The two 3-bet charts are the same.'],
};
