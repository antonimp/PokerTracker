/* Cards, hand ranking and all-in equity. A card is an int: rank (0 = deuce … 12 = ace) * 4 + suit. */
export const RANKS = '23456789TJQKA', SUITS = 'shdc';
export const toInt = (c) => RANKS.indexOf(c[0]) * 4 + SUITS.indexOf(c[1]);
const rc = new Uint8Array(13), sc = new Uint8Array(4), sm = new Uint16Array(4);
const straight = (m) => { // highest rank of a straight, or -1
  for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h;
  return (m & 0x100f) === 0x100f ? 3 : -1;
};
/** Score for 5 to 7 cards. Higher wins. The hand type is Math.floor(score / 2 ** 20): 0 high card … 8 straight flush. */
export function score(cs) {
  rc.fill(0); sc.fill(0); sm.fill(0);
  let mask = 0;
  for (const c of cs) { const r = c >> 2, s = c & 3; rc[r]++; sc[s]++; sm[s] |= 1 << r; mask |= 1 << r; }
  const top = (m, n) => { let v = 0; for (let r = 12; r >= 0 && n; r--) if (m >> r & 1) { v = v * 16 + r; n--; } while (n-- > 0) v *= 16; return v; };
  const mk = (t, v) => t * 1048576 + v;
  let fl = -1;
  for (let s = 0; s < 4; s++) if (sc[s] >= 5) fl = s;
  if (fl >= 0) { const st = straight(sm[fl]); if (st >= 0) return mk(8, st); }
  let q = -1, t = -1, t2 = -1, p = -1, p2 = -1;
  for (let r = 12; r >= 0; r--) {
    if (rc[r] === 4 && q < 0) q = r;
    else if (rc[r] === 3) { if (t < 0) t = r; else if (t2 < 0) t2 = r; }
    else if (rc[r] === 2) { if (p < 0) p = r; else if (p2 < 0) p2 = r; }
  }
  if (q >= 0) return mk(7, q * 16 + top(mask & ~(1 << q), 1));
  if (t >= 0 && (t2 >= 0 || p >= 0)) return mk(6, t * 16 + Math.max(t2, p));
  if (fl >= 0) return mk(5, top(sm[fl], 5));
  const st = straight(mask);
  if (st >= 0) return mk(4, st);
  if (t >= 0) return mk(3, t * 256 + top(mask & ~(1 << t), 2));
  if (p2 >= 0) return mk(2, p * 256 + p2 * 16 + top(mask & ~(1 << p) & ~(1 << p2), 1));
  if (p >= 0) return mk(1, p * 4096 + top(mask & ~(1 << p), 3));
  return mk(0, top(mask, 5));
}
export const kind = (cs) => Math.floor(score(cs) / 1048576);

/** What your own two cards add: 0 nothing, 1 one pair, 2 two pair with both cards, 3 or more: better. */
export function strength(hole, board) {
  const b = board.map(toInt), k = kind([...hole.map(toInt), ...b]);
  const bk = kind(b);
  if (k === bk) return 0;
  if (k === 1 || (k === 2 && bk === 1)) return 1;
  return k === 2 ? 2 : k;
}
/** Cards still to come that finish a straight or flush using your hand. */
export function drawOuts(hole, board) {
  if (board.length > 4) return [];
  const h = hole.map(toInt), b = board.map(toInt), dead = new Set([...h, ...b]), now = kind([...h, ...b]), out = [];
  for (let c = 0; c < 52; c++) {
    if (dead.has(c)) continue;
    const k = kind([...h, ...b, c]);
    if (k >= 4 && k !== 6 && k !== 7 && k > now && (b.length + 1 < 5 || kind([...b, c]) !== k)) out.push(c);
  }
  return out;
}
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Average share of each pot for player 0. pots: [{amt, who: Set of player indexes}]. Exact from the flop on, sampled before it. */
export function potShares(hands, board, pots, seed = 7) {
  const hs = hands.map((h) => h.map(toInt)), b = board.map(toInt), dead = new Set([...hs.flat(), ...b]);
  const deck = []; for (let c = 0; c < 52; c++) if (!dead.has(c)) deck.push(c);
  const need = 5 - b.length, share = pots.map(() => 0); let n = 0;
  const run = (ex) => {
    const bb = b.concat(ex), s = hs.map((h) => score(h.concat(bb))); n++;
    pots.forEach((p, i) => {
      if (!p.who.has(0)) return;
      let m = -1, c = 0; for (const j of p.who) { if (s[j] > m) { m = s[j]; c = 1; } else if (s[j] === m) c++; }
      if (s[0] === m) share[i] += 1 / c;
    });
  };
  if (need === 0) run([]);
  else if (need === 1) deck.forEach((c) => run([c]));
  else if (need === 2) for (let i = 0; i < deck.length; i++) for (let j = i + 1; j < deck.length; j++) run([deck[i], deck[j]]);
  else {
    const r = rng(seed);
    for (let k = 0; k < 12000; k++) {
      for (let i = 0; i < need; i++) { const j = i + Math.floor(r() * (deck.length - i)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      run(deck.slice(0, need));
    }
  }
  return share.map((x) => x / n);
}
/** 169-hand name, such as AKs, T9o or 77. */
export function handName([a, b]) {
  if (RANKS.indexOf(a[0]) < RANKS.indexOf(b[0])) [a, b] = [b, a];
  return a[0] === b[0] ? a[0] + b[0] : a[0] + b[0] + (a[1] === b[1] ? 's' : 'o');
}
const WORD = { A: 'ace', K: 'king', Q: 'queen', J: 'jack', T: '10', 9: '9', 8: '8', 7: '7', 6: '6', 5: '5', 4: '4', 3: '3', 2: '2' };
/** What you hold, in words. group is used by the "What do you have?" drill. */
export function describe(hole, board) {
  const h = hole.map(toInt), b = board.map(toInt), k = kind([...h, ...b]), bk = kind(b), hr = h.map((c) => c >> 2).sort((a, x) => x - a), br = [...new Set(b.map((c) => c >> 2))].sort((a, x) => x - a);
  const outs = drawOuts(hole, board), suits = [...h, ...b].reduce((m, c) => { m[c & 3] = (m[c & 3] || 0) + 1; return m; }, {});
  const fd = board.length < 5 && Object.entries(suits).some(([s, n]) => n === 4 && h.some((c) => (c & 3) === +s)), draw = fd ? 'a flush draw' : outs.length >= 8 ? 'an open-ended straight draw' : outs.length >= 4 ? 'a gutshot' : '';
  const pocket = hr[0] === hr[1], done = (group, text) => ({ group, text: text + (draw && k < 4 ? `, with ${draw}` : ''), draw, outs: outs.length });
  if (k >= 4 && k > bk) return done('strong', { 4: 'a straight', 5: 'a flush', 6: 'a full house', 7: 'four of a kind', 8: 'a straight flush' }[k]);
  if (k === 3 && bk < 3) return done('strong', pocket ? 'a set' : 'trips');
  if (k === 2 && bk === 0) return done('strong', 'two pair');
  if (k > bk && (k === 1 || k === 2)) {
    if (pocket) { const over = br.filter((r) => r > hr[0]).length; return done(over ? (over === 1 ? 'middle' : 'low') : 'overpair', over ? `a pocket pair with ${over === 1 ? 'one card' : over + ' cards'} above it` : 'an overpair'); }
    const p = hr.find((r) => br.includes(r)), at = br.indexOf(p), kick = hr.find((r) => r !== p); return done(at === 0 ? 'top' : at === 1 ? 'middle' : 'low', `${['top', 'second', 'third'][at] || 'bottom'} pair${kick != null ? `, ${WORD[RANKS[kick]]} kicker` : ''}`);
  }
  return done(outs.length >= 4 || fd ? 'draw' : 'nothing', draw ? `no pair, ${WORD[RANKS[hr[0]]]}-high` : `nothing, ${WORD[RANKS[hr[0]]]}-high`);
}
/** Dry, wet or in between, with the reasons. */
export function texture(board) {
  const b = board.map(toInt), r = [...new Set(b.map((c) => c >> 2))].sort((a, x) => a - x), su = [0, 0, 0, 0]; b.forEach((c) => su[c & 3]++);
  const m = Math.max(...su), why = []; let s = 0;
  if (m >= 3) { s += 3; why.push('three of one suit'); } else if (m === 2 && board.length === 3) { s += 1.5; why.push('a flush draw'); } else if (m === 2 && board.length === 4) { s += 1; why.push('a flush draw'); }
  let run = false; for (let i = 0; i + 2 < r.length; i++) if (r[i + 2] - r[i] <= 4) run = true;
  const near = r.some((x, i) => i && x - r[i - 1] === 1);
  if (run) { s += 2; why.push('a straight is already possible'); } if (near) { s += 1; if (!run) why.push('cards next to each other'); }
  if (r.length < b.length) { s -= 1; why.push('a pair on the board'); }
  return { s, word: s <= 0.5 ? 'dry' : s >= 2.5 ? 'wet' : 'in between', why };
}
