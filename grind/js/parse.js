/* Reads CoinPoker text exports. Only No Limit Hold'em cash hands are kept. Files never leave the phone. */
import { potShares } from './cards.js';
const amt = (s) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
const r2 = (x) => Math.round(x * 100) / 100;
const CARD = /[2-9TJQKA][shdc]/g;

export function split(text) {
  return text.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split(/\n(?=CoinPoker Hand #)/).map((b) => b.trim()).filter((b) => b.startsWith('CoinPoker Hand #'));
}
/** One hand as a small record, or null (another game, a tournament, or a hand you weren't dealt in). */
export function parseHand(b) {
  const h = b.match(/^CoinPoker Hand #(\d+):\s*NLH\s*\(([^)]*)\)\s+(\d{4})\/(\d{1,2})\/(\d{1,2}) (\d{1,2}):(\d{2}):(\d{2})/);
  if (!h) return null;
  const lines = b.split('\n'), dealtLine = b.match(/^Dealt to (.+?) \[([^\]]+)\]/m);
  if (!dealtLine) return null;
  const hero = dealtLine[1], hole = dealtLine[2].match(CARD);
  if (!hole || hole.length !== 2) return null;
  const [sb, bb, ante = 0] = h[2].split('/').map(amt);
  const seat = new Map(), stack = {};
  for (const l of lines) { if (l.startsWith('***')) break; const m = l.match(/^Seat (\d+): (.+) \((\S+) in chips\)/); if (m) { seat.set(m[2], +m[1]); stack[m[1]] = amt(m[3]); } }
  const dealt = lines.map((l) => l.match(/^Dealt to (.+?)(?: \[.*\])?$/)).filter(Boolean).map((m) => seat.get(m[1])).filter((s) => s != null);
  const me = seat.get(hero); if (me == null) return null;
  const put = {}, got = {}, acts = [], show = {}, left = { ...stack }; let cur = {}, max = 0, st = 'P', splash = 0, dead = 0;
  const total = () => Object.values(put).reduce((a, x) => a + x, 0);
  const board = [[], []];
  let summary = false, pot = 0, rake = 0;
  for (const l of lines) {
    let m;
    if (l.startsWith('*** ')) {
      if (/SUMMARY/.test(l)) summary = true;
      else if ((m = l.match(/^\*\*\* (?:(FIRST|SECOND) )?(FLOP|TURN|RIVER) \*\*\*/))) {
        if (m[1] !== 'SECOND') { st = m[2][0]; cur = {}; max = 0; }
        board[m[1] === 'SECOND' ? 1 : 0] = l.match(CARD) || [];
      }
      continue;
    }
    if (summary) { if ((m = l.match(/^Total pot (\S+) \| Rake (\S+)(?: \| Splash Fee (\S+))?/))) { pot = amt(m[1]); rake = amt(m[2]) + (m[3] ? amt(m[3]) : 0); } continue; }
    if ((m = l.match(/SPLASH dropped (\S+)/i))) { splash += amt(m[1]); continue; }
    if ((m = l.match(/^(.+) collected (\S+) from/)) || (m = l.match(/^(.+) cashed out the hand for (\S+)/))) { const s = seat.get(m[1]); if (s != null) got[s] = (got[s] || 0) + amt(m[2]); continue; }
    const k = l.indexOf(': '); if (k < 0) continue;
    const s = seat.get(l.slice(0, k)); if (s == null) continue;
    const a = l.slice(k + 2);
    const pay = (v) => { put[s] = (put[s] || 0) + v; left[s] -= v; };
    if ((m = a.match(/^shows \[([^\]]+)\]/))) { show[s] = m[1].match(CARD); continue; }
    if ((m = a.match(/^posts ante (\S+)/)) || (m = a.match(/^AUTOBB\s+(\S+)/i))) { pay(amt(m[1])); if (s === me) dead += amt(m[1]); continue; }
    if ((m = a.match(/^RETURN (\S+)/))) { pay(-amt(m[1])); continue; }
    const before = r2(total() + splash), tc = r2(Math.max(0, max - (cur[s] || 0)));
    const act = (kind, v) => { pay(v); cur[s] = r2((cur[s] || 0) + v); max = Math.max(max, cur[s]); acts.push([st, s, kind, r2(v), cur[s], before, tc, left[s] < 0.005 ? 1 : 0]); };
    if ((m = a.match(/^posts (.+?) (\S+)$/))) act(/small/.test(m[1]) ? 'sb' : /auto/.test(m[1]) ? 'post' : 'bb', amt(m[2]));
    else if ((m = a.match(/^STRADDLE (\S+)/))) act('post', amt(m[1]));
    else if (/^folds/.test(a)) act('fold', 0);
    else if (/^checks/.test(a)) act('check', 0);
    else if ((m = a.match(/^calls (\S+)/))) act('call', amt(m[1]));
    else if ((m = a.match(/^bets (\S+)/))) act('bet', amt(m[1]));
    else if ((m = a.match(/^raises \S+ to (\S+)/))) act('raise', amt(m[1]) - (cur[s] || 0));
    else if ((m = a.match(/^ALLIN (\S+)/))) { const v = amt(m[1]); act(v <= tc + 1e-9 ? 'call' : max === 0 ? 'bet' : 'raise', v); }
  }
  // a splash goes to whoever wins the pot, but the "collected" lines leave it out
  const all = Object.values(got).reduce((a, x) => a + x, 0);
  const net = r2((got[me] || 0) + (splash && all ? splash * (got[me] || 0) / all : 0) - (put[me] || 0));
  const rec = {
    id: h[1], ms: new Date(+h[3], h[4] - 1, +h[5], +h[6], +h[7], +h[8]).getTime(), sb, bb, ante, me, hole, seats: dealt.map((s) => [s, stack[s]]), acts, show, board: board[0], board2: board[1],
    put: Object.fromEntries(Object.entries(put).map(([s, v]) => [s, r2(v)])), won: got[me] || 0, pot, rake, splash, net, dead: r2(dead), ok: Math.abs(r2(total() + splash) - pot) < 0.03,
  };
  rec.ev = evOf(rec, left);
  return rec;
}
/** Your average result when the hand went all in with cards still to come and every hand was shown. Otherwise null. */
function evOf(h, left) {
  const out = new Set(h.acts.filter((a) => a[2] === 'fold').map((a) => a[1]));
  const live = h.seats.map((x) => x[0]).filter((s) => !out.has(s)), last = h.acts.length ? h.acts[h.acts.length - 1][0] : 'P';
  if (!live.includes(h.me) || live.length < 2 || last === 'R' || h.board.length < 5) return null;
  if (live.filter((s) => left[s] > 0.005).length > 1) return null;
  h.show[h.me] = h.show[h.me] || h.hole;
  if (!live.every((s) => h.show[s] && h.show[s].length === 2)) return null;
  const who = [h.me, ...live.filter((s) => s !== h.me)], lv = [...new Set(who.map((s) => h.put[s]))].sort((a, b) => a - b); let lo = 0;
  const pots = lv.map((v) => { const p = { amt: Object.values(h.put).reduce((a, x) => a + Math.min(x, v) - Math.min(x, lo), 0), who: new Set(who.map((s, i) => h.put[s] >= v - 1e-6 ? i : -1).filter((i) => i >= 0)) }; lo = v; return p; });
  pots[0].amt += h.splash;
  const sh = potShares(who.map((s) => h.show[s]), h.board.slice(0, { P: 0, F: 3, T: 4 }[last]), pots, Number(h.id.slice(-8)));
  h.eq = Math.round(sh[0] * 1000) / 1000; h.aiSt = last;
  return r2(sh.reduce((a, x, i) => a + x * pots[i].amt, 0) * (1 - h.rake / h.pot) - h.put[h.me]);
}
