/* The Grind: screens and actions. All data stays on this phone. */
import { split, parseHand } from './parse.js';
import { prepare, stats, leaks, downswing, stopTest, groups, slipCount, dayKey, bbOf, worst, SLIPS, TARGETS, SKILLS, skillRate, verdict, per100, trouble, TABLE_SLIPS } from './analyse.js';
import { CHARTS, SPOTS, best, say, cell, combos, families, edgeQuestions, PREV, diff, GROUPS, HOOKS, famCells, SOURCES, raiseSpot, threeSpot } from './charts.js';
import { describe, texture } from './cards.js';
import { LESSONS, ROUND1, nextRound, personalPlan, QUESTIONS, SIZES, PRICES, DRAWS, PLAYERS, TABLES } from './plan.js';
import { COURSE, ALL, ALSO, ASK, SIZING, FOLDS, MEMO_TIPS, MATH, TABLE } from './lessons.js';
import { DRILLS, question, spotPool, mcq } from './train.js';
import * as store from './store.js';

const $ = (s) => document.querySelector(s), app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0), n0 = (x) => Math.round(Math.abs(x)).toLocaleString('en-GB');
const sg = (x) => (Math.round(x) < 0 ? '−' : '+') + n0(x), money = (x, plus = true) => (x < 0 ? '−' : plus ? '+' : '') + '₮' + Math.abs(x).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cls = (x) => x < 0 ? 'neg' : 'pos', pl = (n, w, ws = w + 's') => `${n0(n)} ${n === 1 ? w : ws}`, r1 = (x) => Math.round(x * 10) / 10;
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const G = { s: '♠', h: '♥', d: '♦', c: '♣' }, SN = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' };
const pc = (c, s = '') => `<span class="pc ${s} ${'hd'.includes(c[1]) ? 'r' : ''}" role="img" aria-label="${c[0] === 'T' ? 10 : c[0]} of ${SN[c[1]]}">${c[0] === 'T' ? 10 : c[0]}<i>${G[c[1]]}\uFE0E</i></span>`;
const cards = (a, s) => `<span class="cards">${a.map((c) => pc(c, s)).join('')}</span>`;
const NL = (bb) => 'NL' + Math.round(bb * 100), POS = { UTG: 'first seat', HJ: 'hijack', CO: 'cutoff', BTN: 'button', SB: 'small blind', BB: 'big blind' };
const D0 = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()), iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }, addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmt = (d, o) => d.toLocaleDateString('en-GB', o), short = (d) => fmt(d, { day: 'numeric', month: 'short' }), when = (ms) => fmt(new Date(ms), { day: 'numeric', month: 'short' }) + ', ' + new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/* ---------- state */
const fresh = () => ({ v: 1, theme: 'auto', plan: { stake: 0.1, rounds: [{ start: iso(new Date()), days: ROUND1, hold: {}, log: {} }] }, pre: {}, session: null, sessions: [], lost: { day: 0, n: 0 }, train: { score: {}, days: {}, miss: {}, by: {} }, done: {}, memo: {}, rev: {}, bank: '', filter: { period: 'all', min: 0.1 } });
let S = fresh(), H = [], pool = [], mine = [], saveT = 0;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => store.saveState(S).catch(() => toast("Couldn't save. Your phone may be out of space.")), 120); };
const today = () => dayKey(Date.now()), lostToday = () => S.lost.day === today() ? S.lost.n : 0;
let toastT = 0;
function toast(t, btn) { const e = $('#toast'); e.innerHTML = `<span>${esc(t)}</span>${btn ? `<button data-a="${btn[1]}">${btn[0]}</button>` : ''}`; e.hidden = false; clearTimeout(toastT); if (!btn) toastT = setTimeout(() => { e.hidden = true; }, 3800); }
const theme = () => { if (S.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme; };

/* ---------- you: your hands before and since the plan, and a plan built from them */
const MINBB = 0.1, core = () => { const c = H.filter((h) => h.bb >= MINBB - 1e-9); return c.length >= 200 ? c : H; }; // tiny practice stakes left out when there's enough else
const before = () => core().filter((h) => h.ms < planStart()), since = () => H.filter((h) => h.ms >= planStart());
let own = null; // your leaks before the plan, worked out once per import
const ownLeaks = () => { const k = H.length + ':' + S.plan.rounds[0].start; if (!own || own.k !== k) own = { k, L: leaks(before()), n: before().length }; return own; };
function rebuild() { pool = spotPool(H); mine = trouble(core()); own = null; fitPlan(); }
/** Swaps the standard plan for a personal one, only while nothing has been done yet. */
function fitPlan(force) {
  const R = S.plan.rounds[0]; if (S.plan.rounds.length > 1 || (!force && (S.plan.fit === 'off' || S.plan.fit > 0))) return false;
  if (ownLeaks().n < 300 || (!force && Object.values(R.log).some((l) => l.done))) return false;
  R.days = personalPlan(ownLeaks().L); S.plan.fit = ownLeaks().n; save(); return true;
}
/** Extra lessons for a day. Any the plan would miss are spread over it. */
function alsoOf(R, i) {
  const id = R.days[i], base = (ALSO[id] || []).filter((k) => !R.days.slice(0, i).includes(id)); if (R.days.length < 21) return base;
  const left = ALL.filter((k) => !R.days.includes(k) && !R.days.some((d) => (ALSO[d] || []).includes(k))), slots = R.days.map((d, j) => j).filter((j) => LESSONS[R.days[j]].type !== 'o' && R.days[j] !== 'check').sort((a, b) => (R.days.indexOf(R.days[a]) < a ? 0 : 1) - (R.days.indexOf(R.days[b]) < b ? 0 : 1) || (LESSONS[R.days[a]].type === 'v' ? 0 : 1) - (LESSONS[R.days[b]].type === 'v' ? 0 : 1) || a - b);
  return [...base, ...left.filter((_, j) => slots[j % slots.length] === i)];
}

/* ---------- plan maths */
const round = () => S.plan.rounds[S.plan.rounds.length - 1];
const dayDate = (R, i) => { let k = i; for (const [j, n] of Object.entries(R.hold)) if (+j <= i) k += n; return addD(fromIso(R.start), k); };
const keyOf = (d) => d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
function nowIndex(R = round()) { // today's day, or the first one not reached yet
  const t = today(); for (let i = 0; i < R.days.length; i++) if (keyOf(dayDate(R, i)) >= t) return i; return R.days.length - 1;
}
const handsOn = (R, i) => { const k = keyOf(dayDate(R, i)); return H.filter((h) => dayKey(h.ms) === k && Math.abs(h.bb - S.plan.stake) < 1e-9); };
function dayResult(R, i) {
  const L = LESSONS[R.days[i]], hs = L.type === 'p' ? handsOn(R, i) : [], l = R.log[i] || {};
  if (hs.length) { const s = slipCount(hs, L.kinds || TABLE_SLIPS), lim = L.pass == null ? 10 * hs.length / 100 : L.pass; return { auto: true, n: hs.length, slips: s, net: sum(hs, (h) => h.net), pass: s <= lim, done: true }; }
  return { n: +l.h || 0, slips: +l.s || 0, net: parseFloat(String(l.u || '').replace(',', '.').replace('−', '-')) || 0, pass: !!l.done, done: !!l.done };
}
const planStart = () => fromIso(S.plan.rounds[0].start).getTime() + 6 * 36e5;
function filtered() {
  const f = S.filter, p = planStart();
  return H.filter((h) => h.bb >= f.min - 1e-9 && (f.period === 'all' || (f.period === 'before' ? h.ms < p : f.period === 'since' ? h.ms >= p : h.ms > Date.now() - 30 * 864e5)));
}

/* ---------- pieces */
const top = (t, sub, extra = '', back) => `<header class="top"><div class="bar">${back ? `<a class="ico" style="margin-left:-12px" href="${back}" aria-label="Back"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a>` : `<h1>${t}</h1>`}<a class="ico" style="margin-right:-10px" href="#settings" aria-label="Settings"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/></svg></a></div>${back ? `<h1>${t}</h1>` : ''}${sub ? `<p class="mut">${sub}</p>` : ''}${extra}</header>`;
const chips = (a, list, cur) => `<div class="chips">${list.map(([k, l]) => `<button data-a="${a}:${k}" aria-pressed="${String(k) === String(cur)}">${l}</button>`).join('')}</div>`;
const bars = (b, unit) => { const m = Math.max(1e-9, ...b.map((x) => Math.abs(x[1]))); return `<div class="bars"><span class="mut sm">${unit}</span>${b.map(([l, v, show]) => `<div class="barr"><span>${l}</span><b class="${show != null ? '' : cls(v)}">${show ?? sg(v)}</b><u style="width:${Math.max(1.5, Math.abs(v) / m * 100)}%;background:var(--${v < 0 ? 'red' : 'blue'})"></u></div>`).join('')}</div>`; };
const needHands = (what) => `<section class="sec"><div class="empty"><h2>Import your hands first</h2><p>${what} In CoinPoker, tap your profile picture, then Hand History, and export your cash sessions as text. The file is read on this phone and never uploaded.</p><button class="go" data-a="import">Choose hand history file</button></div></section>`;

function lineSvg(hs) {
  const w = Math.min(860, innerWidth) - 40, h = 240, L = 46, B = 24, T = 14, R = 4, a = [], e = []; let c = 0, d = 0;
  hs.forEach((x) => { c += x.net; d += x.ev ?? x.net; a.push(c); e.push(d); });
  const all = [0, ...a, ...(S.showEv ? e : [])], lo = Math.min(...all), hi = Math.max(...all), sp = (hi - lo) || 1, X = (i) => L + i / Math.max(1, a.length - 1) * (w - L - R), Y = (v) => T + (hi - v) / sp * (h - T - B);
  const step = Math.max(1, Math.floor(a.length / 700)), path = (v, i0, i1) => { let s = ''; for (let i = i0; i <= i1; i += step) s += (s ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v[i]).toFixed(1); return s + (s ? 'L' : 'M') + X(i1).toFixed(1) + ' ' + Y(v[i1]).toFixed(1); };
  const dn = downswing(hs), raw = sp / 4, p10 = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((x) => x * p10).find((x) => x >= raw); let o = '';
  if (dn && dn.from >= 0) o += `<rect x="${X(dn.from)}" y="${T}" width="${X(dn.to) - X(dn.from)}" height="${h - T - B}" fill="#0a1a5a" opacity=".45"/>`;
  for (let g = Math.ceil(lo / st) * st; g <= hi + 1e-9; g += st) o += `<line x1="${L}" x2="${w - R}" y1="${Y(g)}" y2="${Y(g)}" stroke="#fff" stroke-opacity="${Math.abs(g) < 1e-9 ? 0.7 : 0.18}"/><text x="${L - 6}" y="${Y(g) + 4}" text-anchor="end">${g < -1e-9 ? '−' : ''}₮${Math.abs(+g.toFixed(2))}</text>`;
  let last = -99, pd = ''; hs.forEach((x, i) => { const d1 = short(new Date(x.ms)); if (d1 !== pd) { pd = d1; if (X(i) - last > 66 && X(i) < w - 44) { o += `<text x="${X(i)}" y="${h - 5}">${d1}</text>`; last = X(i); } } });
  if (S.showEv) o += `<path d="${path(e, 0, e.length - 1)}" fill="none" stroke="#a9b9f5" stroke-width="2" stroke-dasharray="5 4"/>`;
  o += `<path d="${path(a, 0, a.length - 1)}" fill="none" stroke="#fff" stroke-width="2.2"/>`;
  if (dn && dn.from >= 0) o += `<path d="${path(a, dn.from, dn.to)}" fill="none" stroke="#ff9a8c" stroke-width="2.6"/>`;
  plot = { a, e, X, Y, L, R, w, h, hs }; return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Running result by hand">${o}<g id="cur"></g></svg><div id="tip" hidden></div>`;
}
let plot = null;
function handRow(h, right) {
  const s = worst(h), rv = S.rev[h.id];
  return `<a class="li" href="#hand-${h.id}">${cards(h.hole, 's')}<span class="t"><b>${h.pos} · ${NL(h.bb)}${rv && rv.flag && !rv.done ? ' · to review' : rv && rv.done ? ' · reviewed' : ''}</b><span>${s ? SLIPS[s[0]][0] : when(h.ms)}</span></span><b class="${cls(h.net)}">${right || sg(bbOf(h)) + 'bb'}</b></a>`;
}

/* ---------- Today and the plan */
/* ---------- a day, step by step: study, play, look back. Steps tick themselves where the app can tell. */
const upto = (R, i) => addD(dayDate(R, i), 1).getTime() + 6 * 36e5; // the end of that day, 06:00 the next morning
function hardHands(R, i) { // five hands worth reviewing: your costliest slips since the last review
  let j = i - 1; while (j >= 0 && LESSONS[R.days[j]].type !== 'v') j--;
  const ok = (h) => h.ms < upto(R, i) && worst(h) && !['miss', 'small'].includes(worst(h)[0]), w = H.filter((h) => h.ms >= (j >= 0 ? upto(R, j) : planStart()) && ok(h));
  return [...(w.length >= 5 ? w : core().filter(ok))].sort((x, y) => bbOf(x) - bbOf(y)).slice(0, 5);
}
function steps(R, i) {
  const id = R.days[i], L = LESSONS[id], lg = R.log[i] || {}, k0 = keyOf(dayDate(R, i)), isT = k0 === today(), res = dayResult(R, i), by = S.train.by && S.train.by.d === today() ? S.train.by : {}, seen = (h) => S.rev[h.id] && S.rev[h.id].done;
  const les = (k, m = 4) => ({ t: `Lesson: ${LESSONS[k].title}`, d: 'Read it and answer three questions', m, href: '#lesson-' + k, ok: lessonDone(k), s: S.done[k] ? `${S.done[k].ok} of ${S.done[k].of}` : '' });
  const ex = (x) => { const e = exInfo(x, id), dr = x.startsWith('drill'); return { t: dr ? `Practise: ${e.t}` : e.t, d: e.d, m: dr ? 3 : 6, href: e.href, ok: isT && dr ? e.today : e.ok, s: e.s }; };
  const own = (key, t, d, m) => ({ t, d, m, tick: `${i}:${key}`, ok: !!(lg.t && lg.t[key]) }), note = (t, d) => ({ t, d, m: 2, note: i, ok: !!(lg.note && lg.note.trim()) });
  const also = alsoOf(R, i).filter((k) => ALL.includes(k));
  if (L.type === 'p') {
    const sat = res.auto || S.sessions.some((x) => dayKey(x.start) === k0), hs = handsOn(R, i).filter((h) => h.slips.some(([k]) => (L.kinds || TABLE_SLIPS).includes(k))), look = hs.slice(0, 3), clean = res.auto && !hs.length;
    return { study: [...(ALL.includes(id) ? [les(id, 5)] : []), ...also.map((k) => les(k)), ...(L.ex || ['drill:mine', 'drill:spots', 'drill:mix']).map(ex)],
      play: [own('recall', "Say today's rules from memory", 'Cover them, say them out loud, then check', 2), { t: `Play ${NL(S.plan.stake)} for 90 minutes`, d: 'One table. This app shows only the timer while you play', m: 90, href: '#start', ok: sat, s: res.n ? `${n0(res.n)} hands` : '' }],
      after: [{ t: 'Import your hands', d: 'The app counts your slips and marks the day', m: 1, act: 'import', ok: res.auto }, { t: clean ? "No slips on today's focus" : 'Look at up to three slips', d: clean ? 'Nothing to review' : 'Tomorrow is fine. Not straight after a loss', m: 6, href: hs.length ? `#slips-${id}-${i}` : '#hands', ok: res.auto && look.every(seen), s: look.length ? `${look.filter(seen).length} of ${look.length}` : '' }, note('Write one line for next time', "You'll see it before your next session")] };
  }
  if (L.type === 'o') return { study: [], play: [], after: [] };
  if (id === 'check') return { study: [{ t: 'Import your latest hands', d: 'So the numbers are up to date', m: 1, act: 'import', ok: H.length > 0 && H[H.length - 1].ms > upto(R, Math.max(0, i - 2)) }, own('cmp', 'Compare before and since', 'Go through all eight skills in Progress', 10), ...also.map((k) => les(k))], play: [], after: [own('up', 'Check the move-up list', "It's in All days", 3), note('Write what changed most', 'And what still needs work')] };
  const hard = hardHands(R, i), n = hard.filter(seen).length, due = dueNow().length;
  return { study: [{ t: 'Review five hands', d: 'Answer the four questions, then mark each one reviewed', m: 25, href: '#review-' + i, ok: hard.length > 0 && n === hard.length, s: hard.length ? `${n} of ${hard.length}` : '' }, ...also.map((k) => les(k)), { t: 'Refresh your charts', d: due ? `${pl(due, 'chart')} due to fill in from blank` : 'None due right now', m: due ? 6 * Math.min(2, due) : 0, href: '#memo', ok: !due }, { t: 'Practise: Mixed practice', d: 'Twenty questions', m: 5, href: '#drill-mix', ok: isT && (by.mix || 0) >= 20, s: isT && by.mix ? `${Math.min(20, by.mix)} of 20` : '' }], play: [], after: [note('Write your most common slip, and what sets it off', "You'll see it before your next session")] };
}
let recall = false;
function stepRow(x, n) {
  const mark = `<span class="day ${x.ok ? 'pos' : 'mut'}">${x.ok ? '✓' : n}</span>`, body = `<span class="t"><b>${x.t}</b><span>${x.d}${x.m && x.m < 90 ? `, ${x.m}\u00a0min` : ''}</span></span>`, side = `<b class="mut">${x.s || ''}</b>`;
  if (x.note != null) return `<div class="li" style="align-items:start">${mark}<label class="t" style="font-size:16px;grid-column:2/4"><b>${x.t}</b><span>${x.d}</span><textarea data-log="${x.note}:note" id="daynote" style="margin-top:6px">${esc(round().log[x.note]?.note)}</textarea></label></div>`;
  if (x.tick) return `<label class="li" style="font-size:16px;gap:12px;cursor:pointer">${mark}${body}<input type="checkbox" data-c="step:${x.tick}" ${x.ok ? 'checked' : ''} style="width:24px;height:24px;min-height:0;margin:0;accent-color:var(--felt)"></label>`;
  return x.act ? `<button class="li stepb" data-a="${x.act}">${mark}${body}${side}</button>` : `<a class="li" href="${x.href}">${mark}${body}${side}</a>`;
}
/** What to expect in today's session, from your own hands. */
function expect(id) {
  const sk = SKILLS.find((x) => x.lessons.includes(id)); if (!sk || !H.length || sk.id === 'tilt') return ''; const b = before(), x = skillRate(b, sk); if (x.n < 10) return ''; const per = x.n / b.length * 115;
  return `<p>In a session of about 115 hands, expect ${per < 1.5 ? 'one or two chances to use this, maybe none. Most of today is patience.' : `about ${n0(per)} chances to use this. At your old rate you'd get about ${n0(Math.max(1, per * x.pct / 100))} wrong.`}</p>`;
}
function vToday(sel) {
  const R = round(), ni = nowIndex(R), i = sel ?? ni, id = R.days[i], L = LESSONS[id], T = TABLE[id], d = dayDate(R, i), startsIn = Math.round((dayDate(R, 0) - D0()) / 864e5), res = dayResult(R, i), lost = lostToday(), reps = S.train.days[today()] || 0, play = L.type === 'p', st = steps(R, i);
  const all = [...st.study, ...st.play, ...st.after], n = all.filter((x) => x.ok).length, nx = all.find((x) => !x.ok), sub = i === ni && startsIn > 0 ? (startsIn === 1 ? 'Your plan starts tomorrow.' : `Your plan starts in ${startsIn} days.`) : `${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}, day ${i + 1} of ${R.days.length}`;
  const cta = i !== ni || !nx ? '' : nx.href ? `<a class="btn go wide" href="${nx.href}">Next: ${nx.t.startsWith('Lesson: ') ? `read "${nx.t.slice(8)}"` : nx.t.replace('Practise: ', 'practise ')}</a>` : `<button class="go wide" data-a="${nx.act || 'tostep'}">Next: ${nx.t}</button>`;
  const prevI = [...Array(i).keys()].reverse().find((j) => R.log[j]?.note?.trim()), keep = [...new Set(R.days.slice(0, i))].filter((k) => k !== id && LESSONS[k].type === 'p' && k !== 'full');
  let c = 0; const list = (l) => `<div>${l.map((x) => stepRow(x, ++c)).join('')}</div>`, dur = (l) => { const m = sum(l, (x) => x.m || 0); return m ? `<span class="mut">${m} min</span>` : ''; };
  const head = top(L.title, sub, (sel == null ? chips('nav', [['today', 'Today'], ['plan', 'All days']], 'today') : '') + (all.length ? `<span>${n === all.length ? 'All steps done' : `${n} of ${all.length} steps done`}</span><div class="prog"><i style="width:${n / all.length * 100}%"></i></div>` : '') + cta, sel != null ? '#plan' : null)
    + (lost ? `<section class="sec" style="padding-bottom:0"><div class="rule ${lost > 1 ? 'neg' : ''}" style="${lost > 1 ? 'background:var(--rsoft)' : ''}">${lost > 1 ? "You've lost two stacks today. You're done until tomorrow." : 'One stack lost today. One more and the day is over.'}</div></section>` : '');
  const plan = `<section class="sec"><table class="two2"><tr><td>Studying</td><td class="b">${T.study}</td></tr><tr><td>At the table</td><td class="b">${T.table}</td></tr></table>${whyYou(id)}<p>${L.idea}</p></section>`;
  if (!play) return head + plan + (all.length ? `<section class="sec soft"><div class="split"><h2>1. Study</h2>${dur(st.study)}</div>${list(st.study)}</section><section class="sec"><div class="split"><h2>2. Wrap up</h2>${dur(st.after)}</div>${list(st.after)}</section>` : `<section class="sec soft"><p>${L.study}</p></section>`)
    + `<section class="sec ${all.length ? 'soft' : ''}"><label class="tick"><input type="checkbox" data-c="day:${i}" ${res.done ? 'checked' : ''}><span>Day done</span></label>${id === 'check' ? '<div class="row"><a class="btn" href="#progress">Open Progress</a><a class="btn" href="#plan">Move-up list</a></div>' : ''}</section>`;
  const rules = `<div class="rules">${T.rules.map(([w, x]) => `<div><p><span class="mut">When</span> ${w}</p><p class="b"><span class="mut" style="font-weight:400">Do</span> ${x}</p></div>`).join('')}</div>`;
  return head + (i === ni ? lastCard() : '') + plan
    + `<section class="sec soft"><div class="split"><h2>1. Study</h2>${dur(st.study)}</div>${list(st.study)}</section>`
    + `<section class="sec"><div class="split"><h2>2. Use it in your ${NL(S.plan.stake)} game</h2><span class="mut">90 min</span></div>${prevI != null ? `<div class="rule">You wrote on day ${prevI + 1}: "${esc(R.log[prevI].note.trim())}"</div>` : ''}<h3>Today's rules</h3>${recall ? `<div class="panel soft"><p><b>Say them out loud now.</b> There are ${T.rules.length}, each one "when this, do that".</p><button data-a="recall">Show them and check</button></div>` : `${rules}<button data-a="recall">Hide them and test yourself</button>`}${expect(id)}
      <dl><div><dt>Leave alone today</dt><dd>${T.skip}</dd></div><div><dt>Counts as a slip</dt><dd>${L.slip}</dd></div><div><dt>Pass mark</dt><dd>${L.pass == null ? 'Fewer than 10 slips per 100 hands' : L.pass === 0 ? 'No slips' : `No more than ${pl(L.pass, 'slip')}`}</dd></div></dl>${keep.length ? `<details><summary>Keep doing: ${pl(keep.length, 'habit')} from earlier days</summary><ul style="padding-bottom:12px">${keep.map((k) => `<li>${TABLE[k].table}</li>`).join('')}</ul></details>` : ''}
      <h3>How the 90 minutes go</h3><table><tr><td class="b" style="width:92px">0 to 10</td><td>Settle in. Play only clear hands and spot who calls too much</td></tr><tr><td class="b">10 to 45</td><td>Today's rules, every time the spot comes up</td></tr><tr><td class="b">Halfway</td><td>Five-minute break. The timer reminds you</td></tr><tr><td class="b">50 to 90</td><td>Same rules. You're more tired now, so slow down</td></tr></table>${list(st.play)}</section>`
    + `<section class="sec soft"><div class="split"><h2>3. Look back</h2>${dur(st.after)}</div>${list(st.after)}${res.auto ? `<table><tr><td>Hands</td><td class="b">${n0(res.n)}</td></tr><tr><td>Slips on today's focus</td><td class="b">${res.slips}</td></tr><tr><td>Result</td><td class="b ${cls(res.net)}">${money(res.net)}</td></tr></table><p class="b ${res.pass ? 'pos' : 'neg'}">${res.pass ? 'You hit the pass mark. This one moves to "Keep doing".' : 'You missed the pass mark. Do this day again before you move on.'}</p>`
      : `<details><summary>Can't import? Type it in</summary><div style="display:grid;gap:12px;padding-bottom:12px"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px"><label>Hands<input id="lh" inputmode="numeric" data-log="${i}:h" value="${esc(R.log[i]?.h)}"></label><label>Slips<input id="ls" inputmode="numeric" data-log="${i}:s" value="${esc(R.log[i]?.s)}"></label><label>Result, ₮<input id="lu" data-log="${i}:u" value="${esc(R.log[i]?.u)}"></label></div><label class="tick"><input type="checkbox" data-c="day:${i}" ${res.done ? 'checked' : ''}><span>Done, and I hit the pass mark</span></label></div></details>`}<button data-a="again:${i}">Do this day again tomorrow</button></section>`
    + `<section class="sec"><div class="split"><h2>Extra practice</h2><b>${reps} today</b></div>${dueNow().length ? `<a class="li" href="#memo"><span class="day">${dueNow().length}</span><span class="t"><b>${dueNow().length === 1 ? 'Chart' : 'Charts'} due for a refresh</b><span>Fill ${dueNow().length === 1 ? 'it' : 'them'} in from blank before ${dueNow().length === 1 ? 'it fades' : 'they fade'}</span></span><span></span></a>` : ''}<p class="mut">${streak() > 1 ? `${streak()} days in a row. ` : ''}Only if you have time. The steps above come first.</p><a class="btn" href="#drill-mix">Mixed practice</a></section>`;
}
const streak = () => { let n = 0, d = D0(); if ((S.train.days[keyOf(d)] || 0) < 20) d = addD(d, -1); while ((S.train.days[keyOf(d)] || 0) >= 20) { n++; d = addD(d, -1); } return n; };
function vPlan() {
  const R = round(), ni = nowIndex(R), rs = R.days.map((_, i) => dayResult(R, i)), done = rs.filter((x) => x.done).length, played = rs.filter((x, i) => LESSONS[R.days[i]].type === 'p' && x.n), n = sum(played, (x) => x.n), sl = sum(played, (x) => x.slips), net = sum(played, (x) => x.net);
  const wk = []; for (let i = 0; i < R.days.length; i += 7) wk.push(R.days.slice(i, i + 7).map((id, j) => { const k = i + j, L = LESSONS[id], d = dayDate(R, k); return `<a href="#day-${k}" class="${L.type === 'p' ? '' : 'rest'} ${rs[k].done && rs[k].pass ? 'ok' : ''} ${k === ni ? 'now' : ''}" aria-label="Day ${k + 1}, ${short(d)}: ${L.title}">${fmt(d, { weekday: 'short' })}<b>${k + 1}</b></a>`; }));
  const all = S.plan.rounds.flatMap((r) => r.days.map((_, i) => dayResult(r, i))), up = moveUp();
  return top(S.plan.rounds.length > 1 ? `Round ${S.plan.rounds.length}` : 'Your plan', `${done} of ${R.days.length} days done at ${NL(S.plan.stake)}`, `${chips('nav', [['today', 'Today'], ['plan', 'All days']], 'plan')}<div class="prog"><i style="width:${done / R.days.length * 100}%"></i></div>`)
    + `<section class="sec">${wk.map((w, i) => `<div><p class="b" style="margin-bottom:6px">Week ${i + 1}</p><div class="wk">${w.join('')}</div></div>`).join('')}<p>${n ? `${n0(n)} hands played, ${pl(sl, 'slip')} on the day's focus, ${money(net)}.` : 'Your hands, slips and results add up here.'}</p>${S.plan.rounds.length === 1 && S.plan.fit > 0 ? `<div class="panel"><h3>Built from your own hands</h3><p>The days are ordered by what cost you most over ${n0(S.plan.fit)} hands. Your two costliest leaks come back in week 3.</p><button data-a="fit:off">Use the standard plan instead</button></div>` : S.plan.rounds.length === 1 && ownLeaks().n >= 300 && !done ? `<div class="panel"><h3>Make it yours</h3><p>Order the days by what your own hands show costs you most.</p><button class="go" data-a="fit:on">Build my plan from my hands</button></div>` : ''}</section>`
    + `<section class="sec soft"><h2>Every day</h2><div>${R.days.map((id, i) => { const L = LESSONS[id], r = rs[i]; return `<a class="li" href="#day-${i}"><span class="day">${i + 1}</span><span class="t"><b>${L.title}</b><span>${short(dayDate(R, i))}${r.n ? `, ${n0(r.n)} hands, ${pl(r.slips, 'slip')}` : ''}</span>${L.type === 'o' ? '' : `<span>Study: ${TABLE[id].study}</span><span>Table: ${TABLE[id].table}</span>`}</span><b class="${r.done && !r.pass ? 'neg' : 'pos'}">${r.done ? (r.pass ? 'Done' : 'Again') : ''}</b></a>`; }).join('')}</div></section>`
    + `<section class="sec"><h2>Ready to move up?</h2><p>All four need to be true before ${up.next}.</p><div>${up.list.map(([ok, t, s]) => `<div class="li"><span class="day ${ok ? 'pos' : 'mut'}">${ok ? '✓' : '–'}</span><span class="t"><b>${t}</b><span>${s}</span></span><span></span></div>`).join('')}</div><label>Money set aside for poker only, in ₮<input id="bank" inputmode="decimal" value="${esc(S.bank)}" data-f="bank"></label><p class="mut">${bankText()}</p><p class="mut">When you do move up, take three buy-ins. If you lose them, come back down and rebuild.</p></section>`
    + `<section class="sec soft"><h2>Change the plan</h2><label>Day 1 is<input type="date" id="pstart" value="${R.start}" data-f="start"></label><label>Stake<select data-f="stake" id="pstake">${[0.02, 0.05, 0.1, 0.25, 0.5].map((b) => `<option value="${b}" ${b === S.plan.stake ? 'selected' : ''}>${NL(b)}</option>`).join('')}</select></label>${done >= R.days.length - 2 || ni === R.days.length - 1 ? `<button class="go" data-a="nextround">Start the next round</button><p class="mut">A week on your two costliest leaks.</p>` : ''}</section>`;
}
const bankText = () => { const m = parseFloat(String(S.bank).replace(',', '.')) || 0, s = [0.5, 0.25, 0.1, 0.05, 0.02].find((b) => m >= b * 4000); return !m ? `The plan uses 40 buy-ins: ₮400 for NL10, ₮1,000 for NL25.` : s ? `That covers ${NL(s)} or lower with 40 buy-ins.` : 'Under ₮80, play NL2 for practice.'; };
function moveUp() {
  const st = S.plan.stake, next = { 0.02: 0.05, 0.05: 0.1, 0.1: 0.25, 0.25: 0.5, 0.5: 1 }[st] || st * 2, hs = H.filter((h) => Math.abs(h.bb - st) < 1e-9 && h.ms >= planStart()), s = stats(hs), sl = per100(hs), m = parseFloat(String(S.bank).replace(',', '.')) || 0;
  const t = TARGETS.filter(([k, , , , c, mn]) => s[c] >= mn), hit = t.filter(([k, , lo, hi]) => s[k] >= lo && s[k] <= hi).length;
  return { next: NL(next), list: [[hs.length >= 2000, `2,000 hands at ${NL(st)}`, `${n0(hs.length)} imported since the plan began`], [hs.length >= 300 && sl < 10, 'Fewer than 10 slips per 100 hands', hs.length ? `${r1(sl)} so far` : H.length ? `You were at ${Math.round(per100(before()))} before the plan` : 'Import hands to see yours'], [t.length >= 5 && hit >= 5, 'At least 5 of 7 stats in range', t.length ? `${hit} of ${t.length} with enough hands` : 'Needs more hands'], [m >= next * 4000, `₮${n0(next * 4000)} set aside`, 'That\'s 40 buy-ins']] };
}

/* ---------- sessions: nothing about strategy is shown while one runs */
const PRE = ["I'm rested and not chasing a loss", "I've picked one stake and I won't change it today", "I've studied, and my charts are closed"];
function vStart() {
  const lost = lostToday(), ok = PRE.every((_, i) => S.pre[i]);
  if (lost > 1) return top('Done for today', 'You lost two stacks', '', '#today') + `<section class="sec"><p>That's the rule you set while you were calm. The tables will be there tomorrow.</p><a class="btn go" href="#today">Back to Today</a></section>`;
  return top('Before you sit down', 'Tick all three', '', '#today') + `<section class="sec"><div>${PRE.map((t, i) => `<label class="tick"><input type="checkbox" data-c="pre:${i}" ${S.pre[i] ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><h3>How long?</h3>${chips('len', [[45, '45 min'], [60, '60 min'], [90, '90 min']], S.len || 90)}<div class="rule">CoinPoker bans charts, solvers and training apps while its app is open. During a session this app shows only the timer and your stop rule.</div><button class="go" data-a="go" ${ok ? '' : 'disabled'}>Start the clock</button></section>`;
}
function vSession() {
  const s = S.session, now = Date.now(), lost = lostToday();
  if (lost > 1) return `<div class="sess stop"><h1>Stop now</h1><div class="ctr" style="display:grid;gap:18px"><div class="breathe">Breathe</div><p style="font-size:19px">That's two stacks. Close the table and don't open another today. You'll play better tomorrow.</p></div><button class="go wide" data-a="end">I've closed the table</button></div>`;
  if (s.cool && s.cool > now) return `<div class="sess"><h1>Sit out</h1><div class="ctr" style="display:grid;gap:22px"><div class="breathe">Breathe</div><div class="clock" id="clock"></div><p style="font-size:18px">In as the circle grows, out as it shrinks. Get some water. Leave the phone here.</p></div><div style="display:grid;gap:10px"><button data-a="end">End the session instead</button></div></div>`;
  return `<div class="sess"><div><p>Session running</p><h1>${s.cool ? 'Welcome back' : 'Play your game'}</h1></div><div class="ctr" style="display:grid;gap:10px"><div class="clock" id="clock"></div><p id="cl2"></p><p>${lost ? 'One stack lost. One more ends the day.' : 'No stacks lost today.'}</p></div><div style="display:grid;gap:10px">${s.half === 1 ? '<p class="ctr b">Halfway. Finish this hand, then take five minutes.</p><button class="go wide" data-a="half">Take the break</button>' : ''}<button class="wide" data-a="stack">I lost a stack</button><button class="wide" data-a="calm">I feel tilted</button><button class="go wide" data-a="end">End session</button><p class="sm ctr">Charts, lessons and practice stay locked until you end it.</p></div></div>`;
}
function vEnd() {
  const s = S.sessions[S.sessions.length - 1]; if (!s) return vToday();
  return top('Session over', `${Math.round((s.end - s.start) / 6e4)} minutes, ${pl(s.lost, 'stack')} lost`, '') + `<section class="sec"><h2>How well did you play?</h2><p>Your decisions, not your result.</p>${chips('mood', [[1, 'Badly'], [2, 'Below par'], [3, 'OK'], [4, 'Well'], [5, 'My best']], s.mood)}<label>One thing to remember<textarea data-f="snote" id="snote">${esc(s.note)}</textarea></label><p class="mut">Review the hands tomorrow, not now.</p><div class="row"><button data-a="import">Import hands</button><a class="btn go" href="#today">Finish</a></div></section>`;
}
function tick() {
  const s = S.session, c = $('#clock'); if (!s || !c) return; const now = Date.now(), mm = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  if (s.cool && s.cool > now) { c.textContent = mm(s.cool - now); return; }
  if (s.cool && !s.back) { s.back = true; save(); render(); return; }
  if (!s.half && s.len >= 60 && now > s.start + s.len * 3e4) { s.half = 1; save(); render(true); return; }
  const left = s.start + s.len * 6e4 - now; c.textContent = left > 0 ? mm(left) : '0:00'; const n = $('#cl2'); if (n) n.textContent = left > 0 ? `left of ${s.len} minutes` : "Time's up. Finish this hand and leave.";
}
setInterval(tick, 500);

/* ---------- Leaks */
let showAll = {};
const progTabs = (c) => chips('nav', [['progress', 'Progress'], ['leaks', 'Leaks']], c);
function vLeaks() {
  if (!H.length) return top('Leaks', '', progTabs('leaks')) + needHands('The app reads every hand and ranks what costs you most.');
  const hs = filtered(), bbs = [...new Set(H.map((h) => h.bb))].sort((a, b) => a - b), f = S.filter;
  const filt = progTabs('leaks') + chips('period', [['all', 'All time'], ['before', 'Before the plan'], ['since', 'Since the plan'], ['30', 'Last 30 days']], f.period) + (bbs.length > 1 ? chips('min', bbs.map((b, i) => [b, i ? NL(b) + ' and up' : 'All stakes']), bbs.find((b) => b >= f.min - 1e-9) ?? bbs[0]) : '');
  if (hs.length < 2) return top('Leaks', 'No hands match this filter yet', filt);
  const st = stats(hs), dn = downswing(hs), L = leaks(hs), bad = L.filter((x) => x.state === 'leak'), ok = L.filter((x) => x.state === 'ok'), few = L.filter((x) => x.state === 'few'), sharp = dn && dn.over && dn.big.length && dn.rest > 0 && dn.drop > 20 * hs[hs.length - 1].bb;
  const title = sharp ? `${NUM[dn.big.length] || dn.big.length} ${dn.big.length === 1 ? 'pot' : 'pots'} cost you your whole downswing` : bad.length ? bad[0].title : 'No clear leaks here';
  const posT = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'].map((p) => [p, hs.filter((h) => h.pos === p)]).filter((x) => x[1].length), hr = groups(hs, (h) => Math.floor(new Date(h.ms).getHours() / 4)), stop = stopTest(hs, S.stop ?? 2);
  const dnB = dn ? dn.big : [];
  return top(title, sharp ? `The big ones lost ${money(-dn.bigNet, false)}. Your other ${n0(dn.hands - dn.big.length)} hands in that stretch made ${money(dn.rest, false)}.` : `From ${n0(hs.length)} hands`, `${filt}<div id="plot">${lineSvg(hs)}</div><button class="txt" style="color:#fff;justify-self:start" data-a="ev">${S.showEv ? 'Hide' : 'Show'} the line without all-in luck</button><div class="figs"><div><div class="num">${money(st.net)}</div><span>${n0(st.n)} hands</span></div><div><div class="num">${money(st.ev)}</div><span>With all-in luck removed</span></div><div><div class="num">${sg(st.rate)}bb</div><span>Per 100 hands, give or take ${n0(st.sd / Math.sqrt(st.n / 100) || 0)}</span></div><div><div class="num">${dn ? money(-dn.drop, true) : '₮0'}</div><span>Biggest downswing${dn ? `, ${n0(dn.hands)} hands` : ''}</span></div></div>`)
    + `<section class="sec"><h2>${bad.length ? `${NUM[bad.length] || bad.length} ${bad.length === 1 ? 'leak' : 'leaks'}, costliest first` : 'Nothing stands out'}</h2><p class="mut">Leaks overlap, so don't add them up.</p><div>${bad.map((x) => `<article class="leak"><h3>${x.title}</h3><p>${x.text}</p>${bars(x.bars.map((b) => x.count ? [b[0], b[1], n0(b[1])] : b), x.unit)}<div class="rule">${x.rule}</div><div class="row"><a class="btn go" href="#lesson-${x.lesson}">Fix it</a><a class="btn" href="#slips-${x.id}">See the hands</a></div></article>`).join('')}</div>${ok.length ? `<details><summary>${pl(ok.length, 'thing')} you're doing well</summary><div>${ok.map((x) => `<article class="leak"><h3>${x.good}</h3><p>${x.text}</p></article>`).join('')}</div></details>` : ''}${few.length ? `<details><summary>${pl(few.length, 'check')} waiting for more hands</summary><ul>${few.map((x) => `<li>${x.title}: ${n0(x.n)} of ${x.min} needed</li>`).join('')}</ul></details>` : ''}</section>`
    + (dnB.length ? `<section class="sec soft"><h2>The big pots in your downswing</h2><div>${(showAll.big ? dnB : dnB.slice(0, 6)).map((h) => handRow(h)).join('')}</div>${dnB.length > 6 && !showAll.big ? `<button data-a="more:big">Show all ${dnB.length}</button>` : ''}</section>` : '')
    + `<section class="sec"><h2>Numbers to hit</h2><table><thead><tr><th>Stat</th><th>Now</th><th>Aim for</th></tr></thead><tbody>${TARGETS.map(([k, l, lo, hi, c, mn]) => { const v = st[k], en = st[c] >= mn, good = v >= lo && v <= hi; return `<tr><td>${l}</td><td class="b ${!en ? 'mut' : good ? 'pos' : 'neg'}">${v == null ? '–' : Math.round(v) + '%'}</td><td>${k === 'wsd' ? '50% or more' : `${lo}–${hi}%`}</td></tr>`; }).join('')}</tbody></table><p class="mut sm">Rules of thumb for a solid 6-max player. Grey means too few hands to judge.</p></section>`
    + `<section class="sec soft"><h2>If you'd stopped after a bad loss</h2><p>Your hands again, with a stop rule. A lost stack is one pot that cost 75bb or more.</p>${chips('stopn', [[1, 'After 1'], [2, 'After 2'], [3, 'After 3'], [0, 'No rule']], S.stop ?? 2)}<div class="num ${cls(stop.bb)}" style="font-size:44px;font-weight:700">${sg(stop.bb)}bb</div><p>${stop.skipped ? `from ${n0(stop.n)} hands. The rule would have skipped ${n0(stop.skipped)}.` : `from all ${n0(stop.n)} hands. This is what happened.`}</p><p class="mut sm">This looks back over a few bad days, so don't expect the same gain in future.</p></section>`
    + `<section class="sec"><h2>Where you win and lose</h2>${bars(posT.map(([p, v]) => [`${POS[p][0].toUpperCase() + POS[p].slice(1)} (${n0(v.length)})`, sum(v, (h) => bbOf(h) - (p === 'SB' || p === 'BB' ? h.ifFold : 0))]), 'bb won or lost by seat, blinds compared with folding')}<h3 style="margin-top:10px">By time of day</h3>${bars([...hr].sort((a, b) => a[0] - b[0]).map(([k, v]) => [`${String(k * 4).padStart(2, '0')}:00 to ${String((k * 4 + 4) % 24).padStart(2, '0')}:00 (${n0(v.length)})`, 100 * sum(v, bbOf) / v.length]), 'bb per 100 hands')}<p class="mut sm">Small groups swing a lot. Look for a pattern that lasts over several imports.</p></section>`;
}

/* ---------- Hands */
let hf = 'loss', lim = 40;
const HF = [['loss', 'Biggest losses', (h) => h.net < 0], ['win', 'Biggest wins', (h) => h.net > 0], ['slip', 'Slips', (h) => h.slips.some(([k]) => k !== 'tilt')], ['todo', 'To review', (h) => S.rev[h.id] && S.rev[h.id].flag && !S.rev[h.id].done], ['multi', 'Multiway', (h) => h.flop && h.fln > 2], ['river', 'River calls', (h) => h.rc], ['three', '3-bet pots', (h) => h.vpip && h.raises >= 2], ['allin', 'All-ins', (h) => h.ev != null], ['new', 'Latest', (h) => h.vpip]];
function vHands(only) {
  if (!H.length) return top('Hands', '') + needHands('Then you can replay any hand and review it step by step.');
  let hs = filtered(), title = 'Hands', back;
  if (only) { title = only.title; hs = only.hs; back = only.back; } else { hs = hs.filter(HF.find((x) => x[0] === hf)[2]); }
  const s = hf === 'new' && !only ? [...hs].reverse() : [...hs].sort((a, b) => (hf === 'win' && !only ? -1 : 1) * (bbOf(a) - bbOf(b)));
  return top(title, pl(s.length, 'hand'), only ? '' : chips('hf', HF, hf), back) + `<section class="sec"><div>${s.slice(0, lim).map((h) => handRow(h)).join('') || `<p>${hf === 'todo' && !only ? 'Nothing to review. Open a hand and tap Flag for review.' : 'No hands here.'}</p>`}</div>${s.length > lim ? `<button data-a="moreh">Show more</button>` : ''}</section>`;
}
function slipList(id, i) {
  if (i != null) { const R = round(), L = LESSONS[id], hs = handsOn(R, +i).filter((h) => h.slips.some(([k]) => !L.kinds || L.kinds.includes(k))); return { title: 'Slips on day ' + (+i + 1), hs, back: '#day-' + i }; }
  const x = leaks(filtered()).find((l) => l.id === id), base = filtered();
  const hs = id === 'tilt' ? base.filter((h) => h.after && h.vpip) : id === 'multi' ? base.filter((h) => h.flop && h.fln > 2 && h.put[h.me] / h.bb >= 15) : base.filter((h) => h.slips.some(([k]) => x.kinds.includes(k)));
  return { title: x.title, hs, back: '#leaks' };
}
let rp = { id: null, i: 0 };
const VERB = { fold: 'folds', check: 'checks', call: 'calls', bet: 'bets', raise: 'raises to', sb: 'small blind', bb: 'big blind', post: 'posts' }, YV = { fold: 'fold', check: 'check', call: 'call', bet: 'bet', raise: 'raise to', sb: 'small blind', bb: 'big blind', post: 'post' };
const actText = (h, a) => { const me = a[1] === h.me; return `${me ? 'You' : h.posOf[a[1]]} ${(me ? YV : VERB)[a[2]]}${['bet', 'raise', 'call'].includes(a[2]) ? ' ' + r1((a[2] === 'call' ? a[3] : a[4]) / h.bb) + 'bb' : ''}${a[7] && a[3] ? ', all in' : ''}`; };
const ST = { P: 'Preflop', F: 'Flop', T: 'Turn', R: 'River' }, BN = { P: 0, F: 3, T: 4, R: 5 };
function table(h, i) { // the table after i actions
  const done = h.acts.slice(0, i), cur = h.acts[i], end = i >= h.acts.length, st = end ? (h.board.length >= 5 ? 'R' : done.length ? done[done.length - 1][0] : 'P') : cur[0];
  const S0 = h.seats.map((x) => x[0]).sort((a, b) => a - b), mi = S0.indexOf(h.me), n = S0.length, out = new Set(done.filter((a) => a[2] === 'fold').map((a) => a[1]));
  const pot = end ? h.pot : cur[5], bd = h.board.slice(0, end ? h.board.length : BN[st]);
  return `<div class="tab"><div class="mid">${bd.length ? cards(bd, 's') : `<span>${ST[st]}</span>`}<span>Pot ${r1(pot / h.bb)}bb</span></div>${S0.map((s, k) => { const a = ((k - mi + n) % n) / n * 2 * Math.PI + Math.PI / 2, x = 50 + 39 * Math.cos(a), y = 50 + 40 * Math.sin(a), la = [...done].reverse().find((z) => z[1] === s && z[0] === st), stk = h.seats.find((z) => z[0] === s)[1], put = sum(done.filter((z) => z[1] === s), (z) => z[3]); const c = s === h.me ? h.hole : end && h.show[s] ? h.show[s] : null;
    return `<div class="seat ${s === h.me ? 'me' : ''} ${out.has(s) ? 'out' : ''} ${!end && cur[1] === s ? 'act' : ''}" style="left:${x}%;top:${y}%">${c ? cards(c, 's') : ''}<span><b>${s === h.me ? 'You, ' : ''}${h.posOf[s]}</b> ${n0(Math.max(0, stk - put) / h.bb)}bb</span>${out.has(s) ? '<span>Folded</span>' : la ? `<span>${{ sb: 'Small blind', bb: 'Big blind', post: 'Posted', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise' }[la[2]]}${la[4] ? ' ' + r1(la[4] / h.bb) : ''}</span>` : ''}</div>`; }).join('')}</div>`;
}
const firstAct = (h) => { const i = h.acts.findIndex((a) => !['sb', 'bb', 'post'].includes(a[2])); return i < 0 ? h.acts.length : i; };
function vHand(id) {
  const h = H.find((x) => x.id === id); if (!h) return top('Hand not found', '', '', '#hands');
  if (rp.id !== id) rp = { id, i: firstAct(h) };
  const rv = S.rev[id] || {}, sl = h.slips.filter(([k]) => k !== 'tilt'), lo = firstAct(h), res = `${sg(bbOf(h))}bb`;
  return top(`${h.name} in the ${POS[h.pos]}`, `${when(h.ms)}, ${NL(h.bb)}, ${res} (${money(h.net)})`, '', '#back')
    + `<section class="sec"><div id="rep">${replay(h)}</div></section>`
    + (sl.length ? `<section class="sec soft"><h2>What went wrong</h2>${sl.map(([k, i]) => `<div class="panel"><h3>${SLIPS[k][0]}</h3><p>${SLIPS[k][1]}</p><button data-a="jump:${i}">Show me the moment</button></div>`).join('')}</section>` : `<section class="sec soft"><h2>No slips found</h2><p>${h.ev != null && h.net < 0 && h.eq > 0.5 ? `You were ${Math.round(h.eq * 100)}% to win when the money went in. That's bad luck.` : 'The app checks preflop charts, multiway pots, river calls and bet sizes. It can\'t judge everything, so use the four questions.'}</p></section>`)
    + `<section class="sec"><h2>Review it</h2>${QUESTIONS.map((q, i) => `<label>${q}<textarea data-rev="${id}:q${i}" id="q${i}">${esc(rv['q' + i])}</textarea></label>`).join('')}<div class="row"><button data-a="flag:${id}">${rv.flag && !rv.done ? 'Remove flag' : 'Flag for review'}</button><button class="go" data-a="rdone:${id}">${rv.done ? 'Reviewed ✓' : 'Mark as reviewed'}</button></div></section>`;
}
function replay(h) {
  const i = rp.i, lo = firstAct(h), a = h.acts[i - 1], end = i >= h.acts.length;
  return `${table(h, i)}<p class="b ctr" style="min-height:48px;padding-top:12px" aria-live="polite">${end ? (h.won > 0 ? `You win ${r1(h.won / h.bb)}bb` : h.sd ? 'You lose at showdown' : 'The hand is over') : i <= lo ? 'Cards are dealt' : actText(h, a)}</p><input type="range" min="${lo}" max="${h.acts.length}" value="${i}" data-r="step" aria-label="Move through the hand" style="border:0;padding:0;background:none"><div class="row"><button data-a="step:-1" ${i <= lo ? 'disabled' : ''}>Back</button><button class="go" data-a="step:1" ${end ? 'disabled' : ''}>Next</button></div>${!end && h.acts[i][1] === h.me && !['sb', 'bb', 'post'].includes(h.acts[i][2]) ? think(h, i) : ''}`;
}

/* ---------- Train */
let run = null;
function vTrain() {
  const sc = S.train.score, t = Object.values(sc).reduce((a, x) => [a[0] + x.ok, a[1] + x.n], [0, 0]), reps = S.train.days[today()] || 0;
  return top('Train', t[1] ? `${Math.round(100 * t[0] / t[1])}% right over ${n0(t[1])} questions` : 'Five minutes a day beats an hour on Sunday', `<div class="split"><span>Today</span><b>${reps} of 20</b></div><div class="prog"><i style="width:${Math.min(100, reps * 5)}%"></i></div>`)
    + `<section class="sec"><div><a class="li" href="#memo"><span></span><span class="t"><b style="font-size:18px">Memorise the charts</b><span>${dueNow().length ? pl(dueNow().length, 'chart') + ' due today' : 'Learn them, then fill them in from blank'}</span></span><b class="pos">${known()} of ${SPOTS.length}</b></a></div>${['', 'Before the flop', 'After the flop', 'The maths'].map((g) => `${g ? `<h2 style="margin-top:10px">${g}</h2>` : ''}<div>${DRILLS.filter((x) => x[3] === g).map(([k, l, d]) => { const s = sc[k], off = (k === 'spots' && !pool.length) || (k === 'mine' && !mine.length); return `<a class="li" href="${off ? '#settings' : '#drill-' + k}"><span></span><span class="t"><b style="font-size:18px">${l}</b><span>${off ? 'Import hands to use this' : d}</span></span><b class="${s && s.n >= 10 ? (s.ok / s.n >= 0.8 ? 'pos' : 'neg') : 'mut'}">${s && s.n ? Math.round(100 * s.ok / s.n) + '%' : ''}</b></a>`; }).join('')}</div>`).join('')}</section><section class="sec soft"><p>Hands you miss come back until you get them right. Close CoinPoker before you practise: its rules ban training apps while it's open.</p></section>`;
}
function vDrill(kind, from) {
  if (!run || run.kind !== kind) { run = { kind, kinds: from && LESSONS[from] ? LESSONS[from].kinds : null, ok: 0, n: 0, recent: [], q: null, pick: null }; nextQ(); }
  const q = run.q, d = DRILLS.find((x) => x[0] === kind.split('|')[0]), done = run.pick != null, one = kind.includes('|') ? SPOTS.find((x) => x[0] === kind)[1] : '';
  let body;
  if (q.h) { const h = q.h, a = h.acts[q.i], left = h.seats.find((z) => z[0] === h.me)[1] - h.ante - sum(h.acts.slice(0, q.i).filter((z) => z[1] === h.me), (z) => z[3]), eff = Math.min(a[6], left), tc = r1(eff / h.bb), pot = r1((a[5] - (a[6] - eff)) / h.bb), L = ['P', 'F', 'T', 'R'].map((s) => { const x = h.acts.slice(0, q.i).filter((z) => z[0] === s && !['sb', 'bb', 'post'].includes(z[2]) && !(s === 'P' && z[2] === 'fold')); return x.length ? `<div><b>${ST[s]}:</b> ${x.map((z) => actText(h, z)).join(', ')}</div>` : ''; }).join('');
    body = `<h3>You're in the ${POS[h.pos]}, ${NL(h.bb)}, ${h.n} players</h3><div class="row" style="align-items:end;gap:18px"><div style="flex:none"><p class="sm mut">Your hand</p>${cards(h.hole)}</div>${BN[a[0]] ? `<div style="flex:none"><p class="sm mut">Board</p>${cards(h.board.slice(0, BN[a[0]]))}</div>` : ''}</div><div class="log">${L || 'Everyone folded to you.'}</div><p><b>Pot ${pot}bb.</b> ${tc ? `${tc}bb to call${a[0] === 'P' && !h.acts.slice(0, q.i).some((z) => z[2] === 'raise') ? '' : `, so you need ${Math.round(100 * tc / (pot + tc))}%`}.` : 'Nothing to call.'}</p>`; }
  else body = `<h3>${q.title}</h3><p>${q.text}</p>${q.cards ? `<div class="row" style="gap:18px"><div style="flex:none">${cards(q.cards)}</div>${q.board ? `<div style="flex:none">${cards(q.board)}</div>` : ''}</div>` : ''}${q.grid ? `<div style="max-width:250px">${thumb(q.grid)}</div>` : ''}`;
  return top(one || d[1], run.n ? `${run.ok} right out of ${run.n}` : d[2], '', '#back') + `<section class="sec"><div class="felt">${body}</div><div class="opts">${q.opts.map((o, i) => `<button data-a="ans:${i}" ${done ? 'disabled' : ''} class="${!done ? '' : i === q.best ? 'best' : i === run.pick ? 'miss' : ''}"><span>${o}</span><span class="sm">${done && i === q.best ? '✓ best' : done && i === run.pick ? 'your answer' : ''}</span></button>`).join('')}</div>${done ? `<div class="panel soft" aria-live="polite"><h3>${run.pick === q.best ? 'Right' : 'Not this one'}</h3><p>${q.why}${q.note ? ` You've played it here ${q.note === 1 ? 'once' : q.note + ' times'}.` : ''}</p>${q.h ? `<p>You ${YV[q.h.acts[q.i][2]] === 'raise to' ? 'raised' : { fold: 'folded', call: 'called', check: 'checked', bet: 'bet' }[q.h.acts[q.i][2]]} and the hand ended ${sg(bbOf(q.h))}bb.</p><a href="#hand-${q.h.id}" class="btn">Replay the hand</a>` : q.spot ? `<a href="#charts-${q.spot.replace('|', '_')}-${q.hand}" class="btn">See the chart</a>` : ''}</div><button class="go" data-a="nextq">Next</button>` : ''}</section>`;
}
function nextQ() { run.q = question(run.kind, { pool, mine, kinds: run.kinds, recent: run.recent, miss: S.train.miss, score: S.train.score }); run.pick = null; const id = run.q.h ? run.q.h.id : run.q.rid; if (id) run.recent = [id, ...run.recent].slice(0, 25); }
function answer(i) {
  const q = run.q, ok = i === q.best, T = S.train; run.pick = i; run.n++; if (ok) run.ok++;
  for (const k of new Set([q.type, ...(run.kind === 'mix' ? ['mix'] : [])])) { const s = T.score[k] = T.score[k] || { n: 0, ok: 0 }; s.n++; if (ok) s.ok++; if (s.n > 200) { s.n /= 2; s.ok /= 2; } }
  if (q.spot && (!ok || T.miss[q.key])) mark(q.key, ok);
  T.hist = T.hist || {}; const hd = T.hist[today()] = T.hist[today()] || { n: 0, ok: 0 }; hd.n++; if (ok) hd.ok++;
  T.by = T.by && T.by.d === today() ? T.by : { d: today() }; T.by[q.type] = (T.by[q.type] || 0) + 1; if (run.kind !== q.type) T.by[run.kind] = (T.by[run.kind] || 0) + 1;
  T.days[today()] = (T.days[today()] || 0) + 1; if (T.days[today()] === 20) toast('Twenty done. That\'s today\'s practice finished.'); save(); render(true);
}

/* ---------- Learn */
let ch = { spot: 'open|UTG', hand: 'A9o' };
/* ---------- progress */
const SK = { good: ['pos', '✓'], mid: ['mut', '–'], bad: ['neg', '!'], work: ['neg', '!'], wait: ['mut', '·'] };
/** What you know, from lessons, charts and drills, out of 100. */
function knows(sk) { const p = [sk.lessons.reduce((t, k) => t + (S.done[k] ? S.done[k].ok / S.done[k].of : 0), 0) / sk.lessons.length]; if (sk.charts.length) p.push(sk.charts.reduce((t, k) => t + (S.memo[k] ? S.memo[k].pct / 100 : 0), 0) / sk.charts.length); sk.drills.forEach((k) => { const s = S.train.score[k]; p.push(s && s.n ? Math.min(1, s.n / 10) * s.ok / s.n : 0); }); return Math.round(100 * p.reduce((a, b) => a + b, 0) / p.length); }
function whyYou(id) { // the reason a day matters, from your own hands
  const L = LESSONS[id]; if (!H.length || !L) return ''; const sk = SKILLS.find((x) => x.lessons.includes(id)); if (!sk) return ''; const b = skillRate(before(), sk), a = skillRate(since(), sk); if (b.n < 5) return '';
  const one = sk.id === 'tilt' ? `You played ${n0(b.bad)} hands after losing two stacks in a day.` : `${n0(b.bad)} of your ${n0(b.n)} chances went wrong here: ${sk.what}.`;
  return `<div class="panel soft"><p><b>For you:</b> ${one}${a.n >= sk.min ? ` Since the plan began it's ${Math.round(a.pct)}%, from ${Math.round(b.pct)}%.` : ''}</p></div>`;
}
function lastSet() { const s = since(), c = s.length ? s : []; if (!c.length) return null; const k = dayKey(c[c.length - 1].ms); return { k, hs: c.filter((h) => dayKey(h.ms) === k) }; }
function lastCard(link = true) {
  const l = lastSet(); if (!l || l.hs.length < 20) return ''; const p = per100(l.hs), b = per100(before()), n = {}; l.hs.forEach((h) => h.slips.forEach(([k]) => { if (k !== 'tilt') n[k] = (n[k] || 0) + 1; })); const w = Object.entries(n).sort((x, y) => y[1] - x[1])[0];
  return `<section class="sec soft"><h2>Your last session</h2><p><b>${r1(p)} slips per 100 hands</b> over ${n0(l.hs.length)} hands${b ? `, against ${r1(b)} before the plan` : ''}.${w ? ` Most common: ${SLIPS[w[0]][0].toLowerCase()} (${w[1]}).` : ' No slips at all.'}</p>${link ? '<a class="btn" href="#progress">See your progress</a>' : ''}</section>`;
}
function vProgress() {
  if (!H.length) return top('Progress', '', progTabs('progress')) + needHands('Your hands so far become your starting point, and every import after that shows what changed.');
  const B = before(), A = since(), pb = per100(B), pa = per100(A), enough = A.length >= 100, rows = SKILLS.map((sk) => { const b = skillRate(B, sk), a = skillRate(A, sk); return { sk, b, a, v: verdict(b, a, sk), k: knows(sk) }; });
  const good = rows.filter((x) => x.v.s === 'good'), bad = rows.filter((x) => x.v.s === 'bad'), ch = B.length ? (pa - pb) / pb * 100 : 0;
  const title = !A.length ? 'Your starting point' : !enough ? 'A first look' : ch <= -15 ? 'You\'re improving' : ch >= 15 ? 'You\'re slipping' : 'Holding steady';
  const sub = !A.length ? `Measured over ${n0(B.length)} hands. Play day 1, import, and this page shows what changed.` : !enough ? `${n0(A.length)} hands since the plan began. 100 makes a fair first look.` : `${n0(Math.abs(ch))}% ${ch <= 0 ? 'fewer' : 'more'} slips than before the plan${good.length ? `, and ${good.length === 1 ? 'one skill is' : (NUM[good.length] || good.length).toLowerCase() + ' skills are'} on track` : ''}.`;
  // blocks of hands, oldest first, split where the plan starts
  const cut = (hs, n) => { const o = []; for (let i = 0; i < hs.length; i += n) o.push(hs.slice(i, i + n)); if (o.length > 1 && o[o.length - 1].length < n / 2) o[o.length - 2] = [...o[o.length - 2], ...o.pop()]; return o; };
  const blocks = [...cut(B, 200).slice(-8).map((h) => [h, 0]), ...cut(A, 100).slice(-10).map((h) => [h, 1])], mx = Math.max(12, ...blocks.map(([h]) => per100(h)));
  const gap = rows.filter((x) => x.k >= 60 && (x.a.n >= x.sk.min ? x.a : x.b).pct > x.sk.aim * 1.5 + 5).sort((x, y) => y.k - x.k)[0], learn = rows.filter((x) => x.k < 60 && x.sk.id !== 'tilt' && (x.a.n >= x.sk.min ? x.a : x.b).pct > x.sk.aim).sort((x, y) => x.b.bb - y.b.bb)[0];
  const tr = mine.slice(0, 8), wk = groups([...H].filter((h) => h.bb >= MINBB - 1e-9), (h) => { const d = new Date(h.ms - 6 * 36e5); return keyOf(addD(D0(d), -((d.getDay() + 6) % 7))); }), sb = stats(B), sa = stats(A), hist = Object.entries(S.train.hist || {}).sort((x, y) => x[0] - y[0]), h7 = hist.slice(-7), h0 = hist.slice(-14, -7), acc = (l) => { const n = sum(l, (x) => x[1].n); return n ? Math.round(100 * sum(l, (x) => x[1].ok) / n) : null; };
  const kd = (k) => new Date(Math.floor(k / 1e4), Math.floor(k / 100) % 100 - 1, k % 100);
  return top(title, sub, `${progTabs('progress')}<div class="figs"><div><div class="num">${r1(pb)}</div><span>Slips per 100 hands, before</span></div><div><div class="num">${A.length ? r1(pa) : '–'}</div><span>Since the plan. Aim for under 10</span></div></div>`)
    + lastCard(false)
    + `<section class="sec"><h2>Slips over time</h2><div class="cols" role="img" aria-label="Slips per 100 hands in blocks, oldest first: ${blocks.map(([h]) => Math.round(per100(h))).join(', ')}"><i class="aim" style="bottom:${10 / mx * 100}%"></i>${blocks.map(([h, n]) => `<div><b>${Math.round(per100(h))}</b><u class="${n ? 'new' : ''}" style="height:${Math.max(2, per100(h) / mx * 100)}%"></u></div>`).join('')}</div><div class="key"><span><i style="background:var(--call)"></i>Before the plan, every 200 hands</span>${A.length ? '<span><i style="background:var(--felt)"></i>Since, every 100 hands</span>' : ''}<span><i style="border-top:2.5px dashed var(--red);height:0;border-radius:0;vertical-align:4px"></i>Your target, 10</span></div></section>`
    + `<section class="sec soft"><h2>Skill by skill</h2><p class="mut">How often you get it wrong when the spot comes up.</p>${gap ? `<div class="rule">You know ${gap.sk.name.toLowerCase()} but don't do it at the table yet. Slow down in that spot.</div>` : learn ? `<div class="rule">Learn this next: ${learn.sk.name.toLowerCase()}. It's costing you the most of what you haven't studied.</div>` : ''}<div>${rows.map(({ sk, b, a, v, k }) => `<article class="leak"><div class="split"><h3>${sk.name}</h3><b class="${SK[v.s][0]}" style="white-space:normal;text-align:right">${v.t}</b></div><table class="ba"><tr><td>Before</td><td>Now</td><td>Aim for</td></tr><tr><td class="num">${b.pct == null ? '–' : Math.round(b.pct) + '%'}</td><td class="num ${a.n >= sk.min ? (a.pct <= sk.aim ? 'pos' : a.pct < b.pct ? '' : 'neg') : 'mut'}">${a.pct == null ? '–' : Math.round(a.pct) + '%'}</td><td class="num">${sk.aim ? sk.aim + '%' : '0%'}</td></tr></table><p class="sm mut">${sk.what[0].toUpperCase() + sk.what.slice(1)}: ${n0(b.bad)} of ${n0(b.n)} before${a.n ? `, ${n0(a.bad)} of ${n0(a.n)} since` : ''}.</p><div class="bars"><div class="barr"><span>What you know, from lessons and drills</span><b>${k}%</b><u style="width:${Math.max(1.5, k)}%;background:var(--blue)"></u></div></div><a class="btn" href="#lesson-${sk.lessons.find((x) => !lessonDone(x)) || sk.lessons[0]}">Work on it</a></article>`).join('')}</div></section>`
    + (tr.length ? `<section class="sec"><h2>Your trouble hands</h2><p>The ones you keep playing where the chart folds them.</p><table><thead><tr><th>Hand</th><th>Where</th><th>Times</th><th>bb</th></tr></thead><tbody>${tr.map((x) => `<tr><td class="b">${x.hand}</td><td>${SPOTS.find((s) => s[0] === x.spot)[1]}</td><td>${x.n}</td><td class="${cls(x.bb)}">${sg(x.bb)}</td></tr>`).join('')}</tbody></table><p class="mut sm">bb is compared with folding. A hand that won so far is still a fold: a few tries prove little.</p><a class="btn go" href="#drill-mine">Practise these</a></section>` : '')
    + `<section class="sec soft"><h2>Week by week</h2><table><thead><tr><th>Week of</th><th>Hands</th><th>Slips per 100</th></tr></thead><tbody>${[...wk].slice(-8).reverse().map(([k, v]) => `<tr><td>${short(kd(k))}</td><td>${n0(v.length)}</td><td class="b">${v.length >= 30 ? r1(per100(v)) : 'Too few'}</td></tr>`).join('')}</tbody></table></section>`
    + `<section class="sec"><h2>Practice</h2><table><tr><td>Lessons finished</td><td class="b">${ALL.filter(lessonDone).length} of ${ALL.length}</td></tr><tr><td>Charts learned</td><td class="b">${known()} of ${SPOTS.length}</td></tr><tr><td>Right answers, last 7 days of practice</td><td class="b">${acc(h7) == null ? '–' : acc(h7) + '%'}</td></tr>${acc(h0) != null ? `<tr><td>The 7 before that</td><td class="b">${acc(h0)}%</td></tr>` : ''}<tr><td>Days in a row</td><td class="b">${streak()}</td></tr></table></section>`
    + `<section class="sec soft"><h2>And the money?</h2><table><thead><tr><th></th><th>Before</th><th>Since</th></tr></thead><tbody><tr><td>bb per 100 hands</td><td class="b">${sg(sb.rate)}</td><td class="b">${A.length ? sg(sa.rate) : '–'}</td></tr><tr><td>With all-in luck removed</td><td class="b">${sg(sb.evRate)}</td><td class="b">${A.length ? sg(sa.evRate) : '–'}</td></tr><tr><td>Give or take</td><td>${n0(sb.sd / Math.sqrt(sb.n / 100) || 0)}</td><td>${A.length > 50 ? n0(sa.sd / Math.sqrt(sa.n / 100)) : '–'}</td></tr></tbody></table><p>Look here last. Even after 2,000 hands, luck can move this by dozens of bb. Fewer slips is the sign you can trust.</p></section>`;
}
const learnTabs = (c) => chips('learn', [['learn', 'Course'], ['sizes', 'Bet sizes'], ['folds', 'When to fold'], ['maths', 'Maths'], ['ask', 'Questions'], ['cheat', 'Quick sheet']], c);
const lessonDone = (id) => S.done[id] && S.done[id].ok === S.done[id].of;
const nextLesson = () => { const lk = H.length ? ownLeaks().L.filter((x) => x.state === 'leak').map((x) => x.lesson) : []; const day = LESSONS[round().days[nowIndex()]]; return [round().days[nowIndex()], ...lk, ...ALL].find((id) => ALL.includes(id) && !lessonDone(id)) || null; };
function vLearn() {
  const n = ALL.filter(lessonDone).length, nx = nextLesson();
  return top('Learn', n === ALL.length ? 'You\'ve finished the course. Redo any check to keep it fresh.' : `${n} of ${ALL.length} lessons done`, `<div class="prog"><i style="width:${n / ALL.length * 100}%"></i></div>${nx ? `<a class="btn go wide" href="#lesson-${nx}">Next: ${LESSONS[nx].title}</a>` : ''}${learnTabs('learn')}`)
    + COURSE.map(([t, ids], k) => `<section class="sec ${k % 2 ? 'soft' : ''}"><div class="split"><h2>${t}</h2><span class="mut">${ids.filter(lessonDone).length} of ${ids.length}</span></div><div>${ids.map((id) => `<a class="li" href="#lesson-${id}"><span class="day ${lessonDone(id) ? 'pos' : 'mut'}">${lessonDone(id) ? '✓' : S.done[id] ? '•' : '–'}</span><span class="t"><b>${LESSONS[id].title}</b><span>${LESSONS[id].rule}</span></span><span></span></a>`).join('')}</div></section>`).join('');
}
/* exercises: memo:spot or drill:kind */
function exInfo(x, from) {
  const [k, v] = x.split(':'); if (k === 'memo') { const m = S.memo[v], n = SPOTS.find((s) => s[0] === v)[1]; return { href: '#memo-' + v.replace('|', '_'), t: `Memorise: ${n}`, d: 'Fill it in from blank, 90% or better', s: m ? m.pct + '%' : '', ok: m && m.pct >= 90, today: m && m.d === today() && m.pct >= 90 }; }
  const d = DRILLS.find((y) => y[0] === v), sc = S.train.score[v], by = S.train.by && S.train.by.d === today() ? S.train.by[v] || 0 : 0; return { href: '#drill-' + v + (v === 'spots' && from && LESSONS[from].kinds ? '-' + from : ''), t: d[1], d: 'Ten questions', s: by ? `${Math.min(10, by)} of 10` : sc && sc.n ? Math.round(100 * sc.ok / sc.n) + '%' : '', ok: sc && sc.n >= 10 && sc.ok / sc.n >= 0.75, today: by >= 10 };
}
const exRow = (e, ok) => `<a class="li" href="${e.href}"><span class="day ${ok ? 'pos' : 'mut'}">${ok ? '✓' : '–'}</span><span class="t"><b>${e.t}</b><span>${e.d}</span></span><b class="mut">${e.s}</b></a>`;
let cq = null;
function check(id) {
  const L = LESSONS[id]; if (!L.check) return ''; if (!cq || cq.id !== id) cq = { id, i: 0, ok: 0, qs: L.check.map(([q, ...o]) => ({ q, ...mcq(o), pick: null })) };
  if (cq.i >= cq.qs.length) return `<section class="sec soft"><h2>${cq.ok === cq.qs.length ? 'Lesson done' : `${cq.ok} of ${cq.qs.length} right`}</h2><p>${cq.ok === cq.qs.length ? 'All right. Now use it in the exercises.' : 'Read it once more, then try again.'}</p>${cq.ok === cq.qs.length ? '' : '<button class="go" data-a="chkr">Try again</button>'}</section>`;
  const q = cq.qs[cq.i], done = q.pick != null;
  return `<section class="sec soft"><div class="split"><h2>Quick check</h2><span class="mut">${cq.i + 1} of ${cq.qs.length}</span></div><p class="b">${q.q}</p><div class="opts">${q.opts.map((o, i) => `<button data-a="chk:${i}" ${done ? 'disabled' : ''} class="${!done ? '' : i === q.best ? 'best' : i === q.pick ? 'miss' : ''}"><span>${o}</span><span class="sm">${done && i === q.best ? '✓' : ''}</span></button>`).join('')}</div>${done ? `<button class="go" data-a="chkn">${cq.i === cq.qs.length - 1 ? 'Finish' : 'Next question'}</button>` : ''}</section>`;
}
const mathCard = (k, practise = true) => { const [t, m, sy, eg, dr] = MATH[k]; return `<div class="panel"><h3>${t}</h3><div class="fm">${m}</div><table>${sy.map(([s, d]) => `<tr><td class="b" style="width:56px;font-style:italic">${s}</td><td>${d}</td></tr>`).join('')}</table><p><b>Example.</b> ${eg}</p>${dr && practise ? `<a class="btn" href="#drill-${dr}">Practise it</a>` : ''}</div>`; };
function vLesson(id) {
  const L = LESSONS[id]; if (!L) return vLearn(); const mine = H.length && L.leak ? ownLeaks().L.find((x) => x.id === L.leak) : null, i = ALL.indexOf(id);
  return top(L.title, '', '', '#back') + `<section class="sec"><p style="font-size:18px">${L.idea}</p>${L.how ? `<h2>How</h2><ul>${L.how.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}${L.math ? L.math.map((k) => mathCard(k, false)).join('') : ''}${L.rule ? `<div class="rule">${L.rule}</div>` : ''}</section>${L.example ? `<section class="sec soft"><h2>For example</h2><p>${L.example}</p></section>` : ''}${mine && mine.state !== 'few' ? `<section class="sec"><h2>In your hands</h2><p>${mine.text}</p>${bars(mine.bars.map((b) => mine.count ? [b[0], b[1], n0(b[1])] : b), mine.unit)}<a class="btn" href="#slips-${mine.id}">See the hands</a></section>` : ''}${check(id)}${L.ex ? `<section class="sec"><h2>Exercises</h2><div>${L.ex.map((x) => { const e = exInfo(x, id); return exRow(e, e.ok); }).join('')}</div>${L.spots && L.spots.length ? `<a class="btn" href="#charts-${L.spots[0].replace('|', '_')}">Open the chart</a>` : ''}</section>` : ''}${i >= 0 && i < ALL.length - 1 ? `<section class="sec soft"><a class="btn go" href="#lesson-${ALL[i + 1]}">Next: ${LESSONS[ALL[i + 1]].title}</a></section>` : ''}`;
}

/* ---------- memorising charts */
const GAP = [1, 1, 3, 7, 14, 30];
const dueNow = () => SPOTS.filter(([k]) => S.memo[k] && S.memo[k].due <= today()), known = () => SPOTS.filter(([k]) => S.memo[k] && S.memo[k].pct >= 90).length;
let mm = null;
const dueText = (m) => { const d = Math.round((new Date(Math.floor(m.due / 1e4), Math.floor(m.due / 100) % 100 - 1, m.due % 100) - D0()) / 864e5); return d <= 0 ? 'Due now' : d === 1 ? 'Due tomorrow' : `Due in ${d} days`; };
const chartTabs = (c) => chips('nav', [['memo', 'Memorise'], ['charts', 'Look up'], ['compare', 'Compare'], ['speed', 'Speed round'], ['exam', 'Full test']], c);
const SHUT = 'Study only. Close CoinPoker first';
/** A small picture of a chart. */
function thumb(spot) {
  let r = '', c = '', f = ''; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const b = best(spot, cell(i, j)), p = `M${j * 10 + 0.6} ${i * 10 + 0.6}h8.8v8.8h-8.8z`; if (b === 'R') r += p; else if (b === 'C') c += p; else f += p; }
  return `<svg class="thumb" viewBox="0 0 130 130" aria-hidden="true"><path d="${f}" fill="var(--fold)"/><path d="${c}" fill="var(--call)"/><path d="${r}" fill="var(--feltt)"/></svg>`;
}
const dots = (m) => { const n = m && m.pct >= 90 ? Math.max(1, m.lvl) : 0; return `<span class="dots" role="img" aria-label="Level ${n} of 5">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`; };
const missKeys = () => Object.keys(S.train.miss).filter((k) => S.train.miss[k] > 0);
/** The next chart to learn: today's in the plan first, then in order. */
function nextChart() { const R = round(), want = (LESSONS[R.days[nowIndex(R)]].ex || []).filter((x) => x.startsWith('memo:')).map((x) => x.slice(5)); return [...want, ...SPOTS.map((x) => x[0])].find((k) => !(S.memo[k] && S.memo[k].pct >= 90) && !(S.memo[k] && S.memo[k].due <= today())) || null; }
function chartSteps() { // about ten minutes a day
  const nm = (k) => SPOTS.find((x) => x[0] === k)[1], go = (k) => '#memo-' + k.replace('|', '_'), did = SPOTS.map((x) => x[0]).filter((k) => S.memo[k] && S.memo[k].d === today() && S.memo[k].pct >= 90), due = dueNow().map((x) => x[0]).filter((k) => !did.includes(k)), fresh1 = did.some((k) => S.memo[k].first === today()), nx = fresh1 ? null : nextChart(), by = S.train.by && S.train.by.d === today() ? S.train.by : {}, m = missKeys().length;
  return [...did.map((k) => ({ t: nm(k), d: `Filled in at ${S.memo[k].pct}%`, href: go(k), ok: true })), ...due.slice(0, 3).map((k) => ({ t: `Fill in: ${nm(k)}`, d: 'Due today', m: 3, href: go(k) + '-fill' })), ...(nx ? [{ t: `Learn: ${nm(nx)}`, d: 'Build it, find the edges, fill it in', m: 6, href: go(nx) }] : []), m ? { t: 'Quiz: hands you forget', d: `${pl(m, 'hand')} to get right`, m: 2, href: '#drill-forgot', ok: (by.forgot || 0) >= 10, s: by.forgot ? `${Math.min(10, by.forgot)} of 10` : '' } : { t: 'One speed round', d: '60 seconds, as many as you can', m: 1, href: '#speed', ok: !!(S.speed && S.speed.d === today()) }];
}
function vMemoList() {
  const st = chartSteps(), n = st.filter((x) => x.ok).length, lv = SPOTS.reduce((t, [k]) => t + (S.memo[k] && S.memo[k].pct >= 90 ? Math.max(1, S.memo[k].lvl) : 0), 0); let c = 0;
  return top('Preflop charts', `${known()} of ${SPOTS.length} learned. ${SHUT}`, `<div class="prog"><i style="width:${lv / (SPOTS.length * 5) * 100}%"></i></div>${chartTabs('memo')}`)
    + (S.chnote ? `<section class="sec"><div class="rule"><b>The charts were corrected.</b> They were checked against published charts, and the ones that were off are fixed. Changed charts are back to "Not started", so learn those again.</div><div class="row"><a class="btn" href="#source">See what changed</a><button data-a="chnote">Got it</button></div></section>` : '')
    + `<section class="sec"><div class="split"><h2>Today's charts</h2><span class="mut">${n} of ${st.length} done</span></div><div>${st.map((x) => stepRow(x, ++c)).join('')}</div></section>`
    + GROUPS.map(([g, t, d], i) => { const l = SPOTS.filter(([k]) => k.startsWith(g + '|')); return `<section class="sec ${i % 2 ? '' : 'soft'}"><div class="split"><h2>${t}</h2><span class="mut">${l.filter(([k]) => S.memo[k] && S.memo[k].pct >= 90).length} of ${l.length}</span></div><p class="mut">${d}</p><div class="chartc">${l.map(([k, nm]) => { const m = S.memo[k]; return `<a href="#memo-${k.replace('|', '_')}">${thumb(k)}<b>${nm.replace(/^Open, |, got 3-bet$/g, '').replace(/^./, (x) => x.toUpperCase())}</b><span class="sm mut">${m ? `${m.pct}%. ${dueText(m)}` : 'Not started'}</span>${dots(m)}</a>`; }).join('')}</div><a class="btn" href="#drill-${g}">Quiz all ${l.length}</a></section>`; }).join('')
    + `<section class="sec"><h2>More ways to test yourself</h2><div>${[['#drill-seat', 'From which seat?', 'The earliest seat that opens a hand'], ['#drill-name', 'Name the chart', 'See the shape, say the spot'], ['#drill-forgot', 'Hands you forget', missKeys().length ? `${pl(missKeys().length, 'hand')} waiting` : 'None right now'], ['#drill-mine', 'Your trouble hands', mine.length ? 'The ones you misplay at the table' : 'Import hands to use this']].map(([h, t, d]) => `<a class="li" href="${h}"><span></span><span class="t"><b>${t}</b><span>${d}</span></span><span></span></a>`).join('')}</div></section>`
    + `<section class="sec soft"><h2>How to make them stick</h2><ul>${MEMO_TIPS.map((x) => `<li>${x}</li>`).join('')}</ul><p>The five dots fill up as you get a chart right after 1, 3, 7, 14 and 30 days.</p><a class="btn" href="#source">Where the charts come from</a></section>`;
}
/* where the charts come from */
function vSource() {
  return top('Where the charts come from', 'Built by comparing published charts', '', '#back') + `<section class="sec">${SOURCES.how.map(([t, d]) => `<h2>${t}</h2><p>${d}</p>`).join('')}</section><section class="sec soft"><h2>How far to trust them</h2><p>${SOURCES.limits}</p></section><section class="sec"><h2>Check them yourself</h2><div>${SOURCES.links.map(([n, d, u]) => `<a class="li" href="${u}" target="_blank" rel="noopener"><span></span><span class="t"><b>${n}</b><span>${d}</span></span><span></span></a>`).join('')}</div></section><section class="sec soft"><h2>What changed in version 1.5.0</h2><ul>${SOURCES.changed.map((x) => `<li>${x}</li>`).join('')}</ul></section>`;
}
/* build a chart one group at a time */
const startBuild = () => { mm.fs = famCells(mm.spot); mm.fi = 0; mm.g = {}; mm.brush = 'R'; mm.res = null; mm.fres = null; mm.bad = 0; mm.fam = new Set(mm.fs[0].cells); };
function vBuild(head, spot) {
  const c = CHARTS[spot], rw = say(spot, 'R');
  if (mm.fi >= mm.fs.length) return head + `<section class="sec"><h2>${mm.bad ? `Built, with ${pl(mm.bad, 'hand')} to fix` : 'Built with no mistakes'}</h2><p>That's the whole chart. Everything grey folds.</p><div class="gridx">${grid((h) => best(spot, h), 'tabindex="-1" disabled')}</div><div class="row"><button data-a="mstep:build">Build it again</button><button class="go" data-a="mstep:edge">Find the edges</button></div></section>`;
  const f = mm.fs[mm.fi], done = new Set(mm.fs.slice(0, mm.fi).flatMap((x) => x.cells)), r = mm.fres, fam = families(spot).find((x) => x.n === f.n);
  return head + `<section class="sec"><div class="split"><span class="mut">Group ${mm.fi + 1} of ${mm.fs.length}</span></div><h2>${f.n}</h2>${r ? `<p><b class="${r.length ? 'neg' : 'pos'}">${r.length ? `${pl(r.length, 'hand')} different.` : 'Right.'}</b> ${[fam.r.length ? `${rw} ${fam.r.join(', ')}` : '', fam.c.length ? `Call ${fam.c.join(', ')}` : ''].filter(Boolean).join('. ')}.</p>` : `<p>Paint the ones you play. Leave the rest.</p><div class="row">${[['R', rw], ...(c.c.size ? [['C', 'Call']] : []), ['F', 'Rub out']].map(([k, l]) => `<button data-a="brush:${k}" aria-pressed="${k === mm.brush}">${l}</button>`).join('')}</div>`}<div class="gridx ${r ? '' : 'paint'}" id="fill">${grid((h) => done.has(h) ? best(spot, h) : mm.fam.has(h) ? (r ? `${best(spot, h)}${r.includes(h) ? ' off' : ''}` : `${mm.g[h] || ''} cur`) : 'dim')}</div>${r ? '<button class="go" data-a="bnext">Next group</button>' : '<button class="go" data-a="bcheck">Check this group</button>'}</section>`;
}
/* compare two charts */
let cp = { a: 'open|UTG', b: 'open|BTN' };
function vCompare() {
  const pa = (h) => best(cp.a, h) !== 'F', pb = (h) => best(cp.b, h) !== 'F', na = SPOTS.find((x) => x[0] === cp.a)[1], nb = SPOTS.find((x) => x[0] === cp.b)[1], d = diff(cp.b, cp.a), sel = (k) => `<label>${k === 'a' ? 'This chart' : 'Against this one'}<select data-f="cp${k}" id="cp${k}">${SPOTS.map(([v, l]) => `<option value="${v}" ${v === cp[k] ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  return top('Compare', 'Learn what changes, not every hand twice', chartTabs('compare')) + `<section class="sec">${sel('a')}${sel('b')}<div class="gridx">${grid((h) => pa(h) && pb(h) ? 'both' : pa(h) ? 'onlya' : pb(h) ? 'onlyb' : '', 'tabindex="-1" disabled')}</div><div class="key"><span><i style="background:var(--felt)"></i>Play in both</span><span><i style="background:var(--red)"></i>Only in the first</span><span><i style="background:var(--call)"></i>Only in the second</span></div><p><b>Only in "${nb}":</b> ${d.add.join(', ') || 'nothing'}</p><p><b>Only in "${na}":</b> ${d.drop.join(', ') || 'nothing'}</p><p class="mut sm">This counts any hand you play, whether you raise or call.</p></section>`;
}
/* 60 seconds */
let sr = null;
const SG = [['all', 'Everything'], ...GROUPS.map(([k, l]) => [k, l])], quick = (g) => question(g === 'all' ? ['open', 'raise', 'three'][Math.floor(Math.random() * 3)] : g, { pool: [], mine: [], miss: {}, score: {}, recent: [] });
function vSpeed() {
  const g = S.sg || 'all', b = (S.speed && S.speed.best) || {};
  if (!sr) return top('Speed round', '60 seconds, as many right as you can', chartTabs('speed')) + `<section class="sec">${chips('sg', SG, g)}<p>${b[g] ? `Your best here is ${b[g]} right.` : 'No score here yet.'} A wrong answer costs you three seconds.</p><button class="go" data-a="srgo">Start</button><p class="mut">Speed matters because you get a few seconds at the table. Aim for 25 with every chart in play.</p></section>`;
  if (sr.over) return top(`${sr.ok} right`, `${sr.n} answered in 60 seconds${sr.rec ? '. A new best' : b[g] ? `. Your best is ${b[g]}` : ''}`, chartTabs('speed')) + `<section class="sec">${sr.bad.length ? `<h2>The ones you missed</h2><div>${sr.bad.map((q) => `<a class="li" href="#charts-${q.spot.replace('|', '_')}-${q.hand}"><span></span><span class="t"><b>${q.hand}: ${q.opts[q.best].toLowerCase()}</b><span>${SPOTS.find((x) => x[0] === q.spot)[1]}</span></span><span></span></a>`).join('')}</div>` : '<h2>No mistakes</h2>'}<div class="row"><button class="go" data-a="srgo">Go again</button>${sr.bad.length ? '<a class="btn" href="#drill-forgot">Practise the misses</a>' : ''}</div></section>`;
  const q = sr.q; return top(`<span id="srt">${Math.max(0, Math.ceil((sr.end - Date.now()) / 1000))}</span> seconds`, `${sr.ok} right`) + `<section class="sec"><div class="felt"><h3>${q.title}</h3>${cards(q.cards)}</div><div class="opts">${q.opts.map((o, i) => `<button data-a="sra:${i}">${o}</button>`).join('')}</div><p class="mut" style="min-height:24px" aria-live="polite">${sr.last || ''}</p></section>`;
}
setInterval(() => { if (!sr || sr.over) return; const l = Math.ceil((sr.end - Date.now()) / 1000), t = $('#srt'); if (t) t.textContent = Math.max(0, l); if (l <= 0) { sr.over = true; const g = S.sg || 'all'; S.speed = S.speed || {}; S.speed.best = S.speed.best || {}; S.speed.d = today(); if (sr.ok > (S.speed.best[g] || 0)) { S.speed.best[g] = sr.ok; sr.rec = true; } save(); render(true); scrollTo(0, 0); } }, 250);
/* every chart, no help until the end */
let ex = null; const EN = SPOTS.length * 4, EP = Math.ceil(EN * 0.9);
function startExam() {
  const qs = []; for (const [k] of SPOTS) { const used = new Set(); let g = 0; while (used.size < 4 && g++ < 200) { const q = question(k, { pool: [], mine: [], miss: {}, score: {}, recent: [] }); if (!used.has(q.key)) { used.add(q.key); qs.push(q); } } }
  for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; } ex = { qs, i: 0, a: [] };
}
function vExam() {
  const hs = S.exams || [];
  if (!ex) return top('Full test', `${EN} hands, four from every chart`, chartTabs('exam')) + `<section class="sec"><p>You see how you did only at the end. ${EP} or more means you're ready to use the charts without thinking.</p><button class="go" data-a="exgo">Start the test</button>${hs.length ? `<h2 style="margin-top:10px">Your scores</h2><table>${[...hs].reverse().slice(0, 8).map((x) => `<tr><td>${when(x.at)}</td><td class="b ${x.ok >= 0.9 * (x.of || 40) ? 'pos' : ''}">${x.ok} of ${x.of || 40}</td></tr>`).join('')}</table>` : ''}</section>`;
  if (ex.i >= ex.qs.length) { const ok = ex.a.filter((x, i) => x === ex.qs[i].best).length, by = SPOTS.map(([k, l]) => { const ix = ex.qs.map((q, i) => i).filter((i) => ex.qs[i].spot === k); return [k, l, ix.filter((i) => ex.a[i] === ex.qs[i].best).length]; }), bad = ex.qs.filter((q, i) => ex.a[i] !== q.best);
    return top(`${ok} of ${EN}`, ok >= EP ? 'You know your charts' : ok >= EN * 0.75 ? 'Nearly there' : 'Good to know where you stand', chartTabs('exam')) + `<section class="sec"><h2>Chart by chart</h2><div>${by.map(([k, l, n]) => `<a class="li" href="#memo-${k.replace('|', '_')}"><span></span><span class="t"><b>${l}</b><span>${n === 4 ? 'Solid' : 'Go over this one'}</span></span><b class="${n === 4 ? 'pos' : 'neg'}">${n} of 4</b></a>`).join('')}</div></section>${bad.length ? `<section class="sec soft"><h2>Your misses</h2><ul>${bad.map((q) => `<li><b>${q.hand}</b>: ${q.opts[q.best].toLowerCase()} (${SPOTS.find((x) => x[0] === q.spot)[1].toLowerCase()})</li>`).join('')}</ul><a class="btn go" href="#drill-forgot">Practise them</a></section>` : ''}`; }
  const q = ex.qs[ex.i]; return top(`Hand ${ex.i + 1} of ${EN}`, 'Answers at the end', `<div class="prog"><i style="width:${ex.i / EN * 100}%"></i></div>`) + `<section class="sec"><div class="felt"><h3>${q.title}</h3><p>${q.text}</p>${cards(q.cards)}</div><div class="opts">${q.opts.map((o, i) => `<button data-a="exa:${i}">${o}</button>`).join('')}</div><button class="txt" data-a="exq">Stop the test</button></section>`;
}
/** Remembers a chart hand you got wrong until you've got it right twice. */
function mark(key, ok) { const T = S.train; if (ok) { if (T.miss[key] > 1) T.miss[key]--; else delete T.miss[key]; } else T.miss[key] = 2; }
const startEdge = () => { mm.edges = edgeQuestions(mm.spot); mm.ei = 0; mm.ok = 0; mm.pick = null; }, startFill = () => { mm.g = {}; mm.brush = 'R'; mm.res = null; mm.fam = null; };
const grid = (cls, extra) => { let o = ''; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const h = cell(i, j); o += `<button class="${cls(h)}" data-h="${h}" ${extra || ''} aria-label="${h}">${h.slice(0, 2)}</button>`; } return o; };
function vMemo(spot, jump) {
  const info = SPOTS.find((x) => x[0] === spot); if (!info) return vMemoList(); if (!mm || mm.spot !== spot) mm = { spot, step: jump ? 'fill' : 'read' };
  if (mm.step === 'build') { if (!mm.fs) startBuild(); }
  const c = CHARTS[spot], m = S.memo[spot], rw = say(spot, 'R'), share = Math.round(sum([...c.r, ...c.c], combos) / 13.26);
  const head = top(info[1], m ? `Best ${m.best}%. ${dueText(m)}` : `You play ${share}% of hands here`, chips('mstep', [['read', '1. Read'], ['build', '2. Build'], ['edge', '3. Edges'], ['fill', '4. Fill in'], ['flash', '5. Quiz']], mm.step), '#memo');
  if (mm.step === 'build') return vBuild(head, spot);
  if (mm.step === 'read') {
    const pv = PREV[spot], d = pv ? diff(spot, pv) : null, pn = pv ? SPOTS.find((x) => x[0] === pv)[1].toLowerCase() : '';
    const hk = HOOKS[spot], tb = mine.filter((x) => x.spot === spot).slice(0, 6);
    return head + `<section class="sec"><h2>Remember it like this</h2><ol>${hk.say.map((x) => `<li>${x}</li>`).join('')}</ol>${'speechSynthesis' in window ? '<button data-a="speak">Read it to me</button>' : ''}<p class="mut">${hk.why}</p><div class="gridx" aria-hidden="true">${grid((h) => best(spot, h), 'tabindex="-1" disabled')}</div><div class="key"><span><i style="background:var(--felt)"></i>${rw}</span>${c.c.size ? '<span><i style="background:var(--call)"></i>Call</span>' : ''}<span><i style="background:var(--fold)"></i>Fold</span></div>${tb.length ? `<div class="rule">You keep playing these here, and they\'re folds: ${tb.map((x) => x.hand).join(', ')}.</div>` : ''}<button class="go" data-a="mstep:build">Now build it yourself</button></section><section class="sec soft">${d ? `<div class="panel soft"><h3>What changes from "${pn}"</h3>${d.add.length ? `<p><b>Add:</b> ${d.add.join(', ')}</p>` : ''}${d.drop.length ? `<p><b>Drop:</b> ${d.drop.join(', ')}</p>` : ''}</div>` : ''}<h2>Group by group</h2><table>${families(spot).map((f) => `<tr><td>${f.n}</td><td class="b">${f.r.length ? `${c.c.size ? rw + ' ' : ''}${f.r.join(', ')}` : ''}${f.r.length && f.c.length ? '<br>' : ''}${f.c.length ? `Call ${f.c.join(', ')}` : ''}${f.r.length || f.c.length ? '' : '<span class="mut" style="font-weight:500">Fold them all</span>'}</td></tr>`).join('')}</table><p class="mut sm">K9s+ means K9 suited and every better suited king. s is suited, o is offsuit.</p></section>`;
  }
  if (mm.step === 'edge') {
    if (!mm.edges) startEdge(); if (mm.ei >= mm.edges.length) return head + `<section class="sec"><h2>${mm.ok} of ${mm.edges.length} edges right</h2><p>${mm.ok === mm.edges.length ? 'You have the outline. Now fill it in from blank.' : 'Read the chart once more, or go again while it\'s fresh.'}</p><div class="row"><button data-a="mstep:edge">Go again</button><button class="go" data-a="mstep:fill">Fill it in</button></div></section>`;
    const q = mm.edges[mm.ei], done = mm.pick != null;
    return head + `<section class="sec"><div class="split"><span class="mut">Edge ${mm.ei + 1} of ${mm.edges.length}</span><b>${mm.ok} right</b></div><h2>${q.n}: what's the weakest you play?</h2><div class="opts">${q.opts.map((o, i) => `<button data-a="edge:${i}" ${done ? 'disabled' : ''} class="${!done ? '' : o === q.right ? 'best' : i === mm.pick ? 'miss' : ''}"><span>${o}</span><span class="sm">${done && o === q.right ? '✓' : ''}</span></button>`).join('')}</div>${done ? '<button class="go" data-a="edgen">Next</button>' : ''}</section>`;
  }
  if (mm.step === 'fill') {
    if (!mm.g) startFill(); const r = mm.res, br = [['R', rw], ...(c.c.size ? [['C', 'Call']] : []), ['F', 'Rub out']];
    return head + `<section class="sec">${r ? `<h2>${r.pct}%</h2><p>${r.pct >= 90 ? `Learned. Fill it in again ${r.gap === 1 ? 'tomorrow' : `in ${r.gap} days`}.` : r.pct >= 70 ? 'Close. The red outlines are the ones to fix.' : 'Read it once more, then try again.'}</p>` : `<p>Paint every hand you play. Slide your finger to paint several.</p><div class="row">${br.map(([k, l]) => `<button data-a="brush:${k}" aria-pressed="${k === mm.brush}">${l}</button>`).join('')}</div>`}<div class="gridx ${r ? '' : 'paint'}" id="fill">${grid((h) => r ? `${best(spot, h)}${best(spot, h) !== (mm.g[h] || 'F') ? ' off' : ''}` : mm.g[h] || '')}</div>${r ? `<p class="mut sm">This is the right chart. Red outlines are where yours was different: ${r.miss.length} missed, ${r.extra.length} too many${r.wrong ? `, ${r.wrong} in the wrong colour` : ''}.</p><div class="row"><button data-a="mstep:read">Read it again</button><button class="go" data-a="fclear">Try again</button></div>` : `<div class="row"><button data-a="fclear">Clear</button><button class="go" data-a="fcheck">Check it</button></div>`}</section>`;
  }
  return head + `<section class="sec"><h2>Quick quiz on this chart</h2><p>Single hands, mostly near the edges. Any you miss come back.</p><a class="btn go" href="#drill-${spot.replace('|', '_')}">Start the quiz</a></section>`;
}
function checkFill() {
  const s = mm.spot, all = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) all.push(cell(i, j)); const got = (h) => mm.g[h] || 'F', u = all.filter((h) => best(s, h) !== 'F' || got(h) !== 'F'), ok = u.filter((h) => best(s, h) === got(h)).length, pct = Math.round(100 * ok / u.length);
  u.forEach((h) => { const k = s + '|' + h, y = best(s, h) === got(h); if (!y || S.train.miss[k]) mark(k, y); }); const m = S.memo[s] || { lvl: 0, best: 0 }, early = m.due > today() && m.pct >= 90; if (pct >= 90) { if (!early) m.lvl = Math.min(5, m.lvl + 1); } else m.lvl = 0; // practising early doesn't stretch the gap
  const gap = GAP[m.lvl]; if (!(pct >= 90 && early)) m.due = keyOf(addD(D0(), gap)); m.pct = pct; m.best = Math.max(m.best, pct); m.d = today(); if (pct >= 90 && !m.first) m.first = today(); S.memo[s] = m; S.train.days[today()] = (S.train.days[today()] || 0) + 5;
  mm.res = { pct, gap: Math.max(1, Math.round((new Date(Math.floor(m.due / 1e4), Math.floor(m.due / 100) % 100 - 1, m.due % 100) - D0()) / 864e5)), miss: u.filter((h) => got(h) === 'F'), extra: u.filter((h) => best(s, h) === 'F'), wrong: u.filter((h) => got(h) !== 'F' && best(s, h) !== 'F' && got(h) !== best(s, h)).length }; save(); render(true); scrollTo(0, 0);
}
let painting = false;
const paintAt = (x, y) => { const b = document.elementFromPoint(x, y)?.closest('#fill [data-h]'); if (!b || !mm || mm.res || (mm.step === 'build' && (mm.fres || !mm.fam.has(b.dataset.h)))) return; if (mm.brush === 'F') delete mm.g[b.dataset.h]; else mm.g[b.dataset.h] = mm.brush; b.className = (mm.g[b.dataset.h] || '') + (mm.step === 'build' ? ' cur' : ''); };
document.addEventListener('pointerdown', (e) => { if (e.target.closest('#fill.paint')) { painting = true; paintAt(e.clientX, e.clientY); } });
document.addEventListener('pointermove', (e) => { if (painting) paintAt(e.clientX, e.clientY); });
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { painting = false; });
document.addEventListener('keydown', (e) => { const b = e.target.closest?.('#fill.paint [data-h]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const q = b.getBoundingClientRect(); paintAt(q.x + q.width / 2, q.y + q.height / 2); } });

/* ---------- reference pages */
const vMaths = () => top('Maths', 'Learn these by heart. You can\'t look them up while you play', learnTabs('maths')) + `<section class="sec"><h2>Try the numbers</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px"><label>Pot, bb<input id="kp" data-k="1" inputmode="decimal" value="20"></label><label>Bet, bb<input id="kb" data-k="1" inputmode="decimal" value="10"></label><label>Outs<input id="ko" data-k="1" inputmode="numeric" value="9"></label></div><div id="kout"></div></section><section class="sec soft">${['price', 'outs', 'ev', 'bluff'].map((k) => mathCard(k)).join('')}</section><section class="sec">${['spr', 'sets', 'combos', 'swing'].map((k) => mathCard(k)).join('')}${H.length > 200 ? `<p>Your own swing is about ${n0(stats(filtered()).sd)}bb per 100 hands.</p>` : ''}</section>`;
function calc() {
  const o = $('#kout'); if (!o) return; const v = (i) => parseFloat($(i).value.replace(',', '.')) || 0, P = v('#kp'), B = v('#kb'), N = Math.min(20, v('#ko')); if (!(P > 0 && B > 0)) { o.innerHTML = '<p class="mut">Type a pot and a bet.</p>'; return; }
  const need = 100 * B / (P + 2 * B), one = 100 * N / 46, two = 100 * (1 - (47 - N) * (46 - N) / (47 * 46)), ev = one / 100 * (P + B) - (1 - one / 100) * B;
  o.innerHTML = `<table><tr><td>If he bets this, you need to win</td><td class="b">${r1(need)}%</td></tr><tr><td>If you bluff this, he must fold</td><td class="b">${r1(100 * B / (P + B))}%</td></tr>${N ? `<tr><td>You hit on the river</td><td class="b">${r1(one)}%</td></tr><tr><td>You hit by the river, all in on the flop</td><td class="b">${r1(two)}%</td></tr>` : ''}</table>${N ? `<p style="margin-top:12px" class="b ${ev >= 0 ? 'pos' : 'neg'}">${ev >= 0 ? 'On the turn, calling makes' : 'On the turn, calling loses'} ${r1(Math.abs(ev))}bb on average, with nothing left behind.</p>` : ''}`;
}
const vSizes = () => top('Bet sizes', 'One size for each job, so you never guess', learnTabs('sizes')) + SIZING.map(([t, rows], i) => `<section class="sec ${i % 2 ? 'soft' : ''}"><h2>${t}</h2><div>${rows.map(([a, b, c]) => `<div class="li" style="grid-template-columns:1fr auto"><span class="t"><b>${a}</b><span>${c}</span></span><b style="text-align:right;max-width:150px">${b}</b></div>`).join('')}</div></section>`).join('') + `<section class="sec"><a class="btn go" href="#drill-size">Practise sizes</a><a class="btn" href="#drill-board">Practise reading boards</a></section>`;
const vFolds = () => top('When to fold', 'You don\'t need to be sure you\'re beaten', learnTabs('folds')) + FOLDS.map(([t, l], i) => `<section class="sec ${i === FOLDS.length - 1 ? '' : i % 2 ? 'soft' : ''}"><h2>${t}</h2><ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul></section>`).join('') + `<section class="sec soft"><a class="btn go" href="#drill-fold">Practise fold, call or bet</a><a class="btn" href="#lesson-fold">The lesson</a></section>`;
const vAsk = () => top('Questions', 'The same few, every time, in the same order', learnTabs('ask')) + ASK.map(([t, l], i) => `<section class="sec ${i % 2 ? 'soft' : ''}"><h2>${t}</h2><ol>${l.map((x) => `<li>${x}</li>`).join('')}</ol></section>`).join('') + `<section class="sec soft"><p>To practise, open any hand, step to one of your decisions and tap "Think it through".</p><a class="btn go" href="#hands">Open your hands</a></section>`;

/* ---------- the questions, answered for one of your own decisions */
let thinkOpen = false;
function think(h, i) {
  const a = h.acts[i], st = a[0], b = h.bb, out = new Set(h.acts.slice(0, i).filter((x) => x[2] === 'fold').map((x) => x[1])), live = h.seats.map((x) => x[0]).filter((s) => !out.has(s)), put = (s) => sum(h.acts.slice(0, i).filter((z) => z[1] === s), (z) => z[3]) + h.ante, left = (s) => h.seats.find((z) => z[0] === s)[1] - put(s);
  const eff = Math.min(a[6], left(h.me)), pot = a[5] - (a[6] - eff), Q = [], add = (q, t) => Q.push([q, t]);
  const order = h.n === 2 ? ['BB', 'SB'] : ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'], last = [...live].sort((x, y) => order.indexOf(h.posOf[y]) - order.indexOf(h.posOf[x]))[0] === h.me;
  if (st === 'P') {
    const p = h.pf.find((x) => x.i === i), f = h.pf[0]; let spot = null;
    if (p && p === f && !p.raises && !p.limps && h.pos !== 'BB') spot = 'open|' + h.pos; else if (p && p === f && p.raises === 1) spot = raiseSpot(h.pos, h.posOf[p.raiser]); else if (p && f.k === 'raise' && !f.raises && p.raises === 2 && h.pf[1] === p) spot = threeSpot(h.pos);
    add('What seat am I in?', `The ${POS[h.pos]}.`); if (spot) add('Is this hand on the chart?', `The chart says ${say(spot, best(spot, h.name)).toLowerCase()} with ${h.name}.`); else add('Is this hand on the chart?', 'No chart covers this exact spot. Lean towards folding anything you\'re unsure of.');
    if (eff > 0 && p && p.raises) add("What's the price?", `${r1(eff / b)}bb to win ${r1(pot / b)}bb, so you need ${Math.round(100 * eff / (pot + eff))}%.`); add('How much do I have behind?', `${n0(left(h.me) / b)}bb. ${h.name.length === 2 && 'TJQKA'.indexOf(h.name[0]) < 0 && eff > 0 ? `Calling for a set wants about ${n0(15 * eff / b)}bb behind.` : ''}`); add('If I raise and get raised back, what then?', 'Decide this now, not after it happens.');
  } else {
    const bd = h.board.slice(0, BN[st]), d = describe(h.hole, bd), t = texture(bd), others = live.filter((s) => s !== h.me), es = Math.min(left(h.me), Math.max(...others.map(left)));
    add('What do I have?', `You have ${d.text}.`); add('How many players are in?', `${live.length}, including you. ${live.length > 2 ? 'Multiway, so no bluffs, and one pair is worth one bet.' : 'Heads-up.'}`); add('Do I act last?', last ? 'Yes.' : 'No, so keep the pot smaller when you\'re unsure.');
    if (st === 'F') add('Is the board dry or wet?', `${t.word[0].toUpperCase() + t.word.slice(1)}${t.why.length ? ': ' + t.why.join(', ') : ''}.`); else add('What did this card change?', `The ${st === 'T' ? 'turn' : 'river'} is ${bd[bd.length - 1][0] === 'T' ? 10 : bd[bd.length - 1][0]} of ${SN[bd[bd.length - 1][1]]}. Before it you had ${describe(h.hole, bd.slice(0, -1)).text}.`);
    if (st !== 'R' && d.outs) add('How many outs?', `${d.outs} cards make you a straight or better. About ${Math.round(100 * d.outs / (st === 'F' ? 47 : 46))}% on the next card.`);
    if (eff > 0) add("What's the price?", `${r1(eff / b)}bb to win ${r1(pot / b)}bb, so you need ${Math.round(100 * eff / (pot + eff))}%.`); if (es > 0 && st !== 'R') add("What's the stack to pot ratio?", `About ${r1(es / pot)}. ${es / pot < 3 ? 'Low, so one good pair can be enough heads-up.' : es / pot <= 7 ? 'Medium, so one pair bets twice and slows down.' : 'High, so you want two pair or better for a whole stack.'}`);
    add(eff > 0 ? 'What beats me, and which bluffs can he have?' : 'Which worse hands call, or which better hands fold?', eff > 0 ? 'Name them out loud. If you can\'t find three bluffs against a big bet, fold one pair.' : 'Name one. If you can\'t, check.');
  }
  return `<button data-a="think" aria-expanded="${thinkOpen}">${thinkOpen ? 'Hide the questions' : 'Think it through'}</button>${thinkOpen ? `<div class="panel soft"><p class="sm mut">Answer each one yourself, then tap to check. Your next move is on the Next button.</p>${Q.map(([q, t]) => `<details><summary>${q}</summary><p style="padding-bottom:8px">${t}</p></details>`).join('')}</div>` : ''}`;
}
function vCharts() {
  const c = CHARTS[ch.spot], g = {}, info = SPOTS.find((x) => x[0] === ch.spot);
  filtered().forEach((h) => { if (h.spot && h.spot[0] === ch.spot && h.spot[2] !== 'F') { const x = g[h.name] = g[h.name] || { n: 0, bb: 0 }; x.n++; x.bb += bbOf(h); } else if (h.v3 && ch.spot.startsWith('open') && h.pf[0].k === 'raise' && 'open|' + h.pos === ch.spot) { const x = g[h.name] = g[h.name] || { n: 0, bb: 0 }; x.n++; x.bb += bbOf(h); } });
  const share = Math.round(sum([...c.r, ...c.c], combos) / 13.26), off = Object.entries(g).filter(([h]) => best(ch.spot, h) === 'F'), q = g[ch.hand]; let o = '';
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const h = cell(i, j), b = best(ch.spot, h), x = b === 'F' && g[h]; o += `<button class="${b}${x ? ' off' : ''}" data-a="cell:${h}" aria-pressed="${h === ch.hand}" aria-label="${h}: ${say(ch.spot, b)}">${h.slice(0, 2)}</button>`; }
  return top('Look up', SHUT, chartTabs('charts')) + `<section class="sec"><label>Where are you?<select data-f="spot" id="spot">${SPOTS.map(([k, l]) => `<option value="${k}" ${k === ch.spot ? 'selected' : ''}>${l}</option>`).join('')}</select></label><p>${info[2]} You play ${share}% of hands.</p><div id="grid">${o}</div><div class="key"><span><i style="background:var(--felt)"></i>${say(ch.spot, 'R')}</span>${c.c.size ? '<span><i style="background:var(--call)"></i>Call</span>' : ''}<span><i style="background:var(--fold)"></i>Fold</span>${off.length ? '<span><i style="box-shadow:inset 0 0 0 2.5px var(--red)"></i>You played it anyway</span>' : ''}</div><div class="panel soft"><h3>${ch.hand}: ${say(ch.spot, best(ch.spot, ch.hand)).toLowerCase()}</h3><p>${q ? `You played it here ${q.n === 1 ? 'once' : q.n + ' times'}, for ${sg(q.bb)}bb.` : H.length ? "You haven't played it here." : 'Import hands to see your own results.'}</p>${off.length ? `<p class="mut sm">${sum(off, (x) => x[1].n)} hands you played here were outside the chart, for ${sg(sum(off, (x) => x[1].bb))}bb.</p>` : ''}</div><h2>${ch.hand} in every spot</h2><table>${SPOTS.map(([k, l]) => { const b = best(k, ch.hand); return `<tr><td>${l}</td><td class="b ${b === 'F' ? 'mut' : 'pos'}">${say(k, b)}</td></tr>`; }).join('')}</table><a class="btn go" href="#memo-${ch.spot.replace('|', '_')}">Memorise this chart</a><p class="mut sm">Suited hands sit top right, offsuit bottom left. <a href="#source">Where the charts come from</a></p></section>`;
}
const tbl = (rows, head) => `<table>${head ? `<thead><tr>${head.map((x) => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map((r) => `<tr>${r.map((x, i) => `<td class="${i ? 'b' : ''}">${x}${typeof x === 'number' ? '%' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const vCheat = () => top('Quick sheet', 'Study only. Close CoinPoker first', learnTabs('cheat')) + `<section class="sec"><h2>Bet sizes</h2>${tbl(SIZES)}</section><section class="sec soft"><h2>The price of a call</h2><p>How often you need to win to call each bet.</p>${tbl(PRICES)}</section><section class="sec"><h2>How often draws get there</h2>${tbl(DRAWS, ['Draw', 'One card', 'Two cards'])}<p class="mut sm">Use "two cards" only when you're calling all in on the flop.</p></section><section class="sec soft"><h2>Who you're up against</h2><dl>${PLAYERS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section><section class="sec"><h2>Pick better tables</h2><ul>${TABLES.map((x) => `<li>${x}</li>`).join('')}</ul></section><section class="sec soft"><h2>Review a hand</h2><ol>${QUESTIONS.map((x) => `<li>${x}</li>`).join('')}</ol><p>Do it the next day, not after a loss.</p></section>`;

/* ---------- Settings */
function vSettings() {
  const ses = [...S.sessions].reverse().slice(0, 12);
  return top('Settings', H.length ? `${n0(H.length)} hands, ${short(new Date(H[0].ms))} to ${short(new Date(H[H.length - 1].ms))}` : 'No hands imported yet', '', '#back')
    + `<section class="sec"><h2>Hands</h2><p>Import a CoinPoker text export. Add new files any time: hands already here are skipped.</p><button class="go" data-a="import">Import hand history</button></section>`
    + `<section class="sec soft"><h2>Backup</h2><p>Everything lives in this app on this phone. Deleting the Home Screen icon deletes it, so save a backup now and then.</p><div class="row"><button data-a="backup">Save a backup</button><button data-a="restore">Restore one</button></div></section>`
    + `<section class="sec"><h2>Appearance</h2>${chips('theme', [['auto', 'Match phone'], ['light', 'Light'], ['dark', 'Dark']], S.theme)}</section>`
    + (ses.length ? `<section class="sec soft"><h2>Your sessions</h2><div>${ses.map((s) => `<div class="li"><span></span><span class="t"><b>${when(s.start)}</b><span>${Math.round((s.end - s.start) / 6e4)} min${s.lost ? `, ${pl(s.lost, 'stack')} lost` : ''}${s.note ? '. ' + esc(s.note) : ''}</span></span><b>${s.mood ? s.mood + ' of 5' : ''}</b></div>`).join('')}</div></section>` : '')
    + `<section class="sec"><h2>CoinPoker's rules</h2><p>Since June 2026 CoinPoker bans charts, solvers and training apps while its app is open. Use this app before and after you play. During a session it shows only a timer and your stop rule.</p></section><section class="sec soft"><h2>Good to know</h2><p>Results over a few thousand hands are mostly noise. Trust how often you fold, call and raise before you trust the money.</p><p>If playing stops being fun, or you catch yourself trying to win money back, take a proper break. BeGambleAware.org has free, confidential help.</p></section><section class="sec"><h2>Start over</h2><div class="row"><button data-a="wipe:hands">Delete all hands</button><button data-a="wipe:plan">Reset plan and practice</button></div><p class="mut sm">Version 1.5.0</p></section>`;
}

/* ---------- moving around */
const TABS = [['today', 'Today', 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4'], ['memo', 'Charts', 'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16'], ['progress', 'Progress', 'M4 20V10M10 20V5M16 20v-8M22 20H2'], ['hands', 'Hands', 'M4 7l8-2 3 13-8 2zM14 5l6 2-3 12'], ['train', 'Train', 'M12 4a8 8 0 108 8M12 8a4 4 0 104 4M12 12l8-8M16 4h4v4'], ['learn', 'Learn', 'M12 6c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.500 12 6zM12 6v13.500']];
const OWN = { plan: 'today', day: 'today', start: 'today', end: 'today', leaks: 'progress', slips: 'progress', hand: 'hands', review: 'today', drill: 'train', lesson: 'learn', charts: 'memo', compare: 'memo', speed: 'memo', exam: 'memo', source: 'memo', cheat: 'learn', maths: 'learn', sizes: 'learn', folds: 'learn', ask: 'learn' };
let lastRoute = '', scrolls = {};
function render(keep) {
  const on = !!S.session, r = on ? 'session' : (location.hash.slice(1) || 'today'), [v, a, b] = r.split('-');
  if (!keep && lastRoute !== r) { recall = false; scrolls[lastRoute] = scrollY; if (v !== 'hands') lim = 40; if (v === 'drill') run = null; if (v === 'memo') mm = null; if (v !== 'speed') sr = null; if (v !== 'exam') ex = null; if (window.speechSynthesis) speechSynthesis.cancel(); if (v === 'lesson') cq = null; }
  let html;
  if (on) html = vSession();
  else switch (v) {
    case 'plan': html = vPlan(); break; case 'day': html = vToday(+a); break; case 'start': html = vStart(); break; case 'end': html = vEnd(); break;
    case 'leaks': html = vLeaks(); break; case 'hands': html = vHands(); break; case 'slips': html = vHands(slipList(a, b)); break; case 'hand': html = vHand(a); break;
    case 'train': html = vTrain(); break; case 'drill': html = vDrill(a.replace('_', '|'), b); break; case 'progress': html = vProgress(); break; case 'review': html = vHands({ title: 'Five hands to review', hs: hardHands(round(), +a), back: '#day-' + a }); break; case 'memo': html = a ? vMemo(a.replace('_', '|'), b === 'fill') : vMemoList(); break; case 'maths': html = vMaths(); break; case 'sizes': html = vSizes(); break; case 'folds': html = vFolds(); break; case 'ask': html = vAsk(); break; case 'learn': html = vLearn(); break; case 'lesson': html = vLesson(a); break;
    case 'compare': html = vCompare(); break; case 'speed': html = vSpeed(); break; case 'exam': html = vExam(); break; case 'source': html = vSource(); break; case 'charts': if (a && !keep && lastRoute !== r) { ch.spot = a.replace('_', '|'); if (b) ch.hand = b; } html = vCharts(); break;
    case 'cheat': html = vCheat(); break; case 'settings': html = vSettings(); break; default: html = vToday();
  }
  const chipX = [...app.querySelectorAll('.chips')].map((c) => c.scrollLeft);
  app.innerHTML = html;
  if (lastRoute === r) app.querySelectorAll('.chips').forEach((c, i) => { c.scrollLeft = chipX[i] || 0; });
  else app.querySelectorAll('.chips [aria-pressed=true]').forEach((c) => { c.parentNode.scrollLeft = Math.max(0, c.offsetLeft - 60); });
  $('#tabs').hidden = on; $('#tabs').style.display = on ? 'none' : '';
  $('#tabs').innerHTML = TABS.map(([k, l, p]) => `<a href="#${k}" ${(OWN[v] || v) === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>${l}</a>`).join('');
  if (!keep && lastRoute !== r) { scrollTo(0, ['hands', 'slips', 'leaks', 'plan', 'progress', 'today', 'day'].includes(v) ? scrolls[r] || 0 : 0); }
  lastRoute = r; tick(); calc();
}
const hist = [];
addEventListener('hashchange', () => {
  if (location.hash === '#back') { hist.pop(); const to = hist.pop() || '#today'; location.replace(to); return; }
  if (hist[hist.length - 1] !== location.hash) hist.push(location.hash); if (hist.length > 60) hist.shift(); render();
});

/* ---------- actions */
const act = {
  bcheck: () => { mm.fres = mm.fs[mm.fi].cells.filter((h) => best(mm.spot, h) !== (mm.g[h] || 'F')); mm.bad += mm.fres.length; mm.fres.forEach((h) => mark(mm.spot + '|' + h, false)); save(); render(true); }, bnext: () => { mm.fi++; mm.fres = null; if (mm.fi < mm.fs.length) mm.fam = new Set(mm.fs[mm.fi].cells); render(true); },
  speak: () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(HOOKS[mm.spot].say.join(' ')); u.lang = 'en-GB'; u.rate = 0.92; speechSynthesis.speak(u); } catch (e) { toast("Your phone can't read this aloud."); } },
  sg: (k) => { S.sg = k; save(); render(true); }, srgo: () => { sr = { end: Date.now() + 6e4, ok: 0, n: 0, bad: [], q: quick(S.sg || 'all') }; render(true); scrollTo(0, 0); },
  sra: (i) => { if (!sr || sr.over) return; const q = sr.q, ok = +i === q.best; sr.n++; if (ok) sr.ok++; else { sr.bad.push(q); sr.end -= 3000; } if (!ok || S.train.miss[q.key]) mark(q.key, ok); S.train.days[today()] = (S.train.days[today()] || 0) + 1; sr.last = ok ? '' : `${q.hand} was a ${q.opts[q.best].toLowerCase()}.`; sr.q = quick(S.sg || 'all'); save(); render(true); },
  chnote: () => { delete S.chnote; save(); render(true); },
  exgo: () => { startExam(); render(true); scrollTo(0, 0); }, exq: () => { ex = null; render(true); }, exa: (i) => { const q = ex.qs[ex.i], ok = +i === q.best; ex.a.push(+i); ex.i++; if (!ok || S.train.miss[q.key]) mark(q.key, ok); if (ex.i === ex.qs.length) { const n = ex.a.filter((x, k) => x === ex.qs[k].best).length; S.exams = [...(S.exams || []), { at: Date.now(), ok: n, of: EN }].slice(-30); S.train.days[today()] = (S.train.days[today()] || 0) + EN; } save(); render(true); scrollTo(0, 0); },
  recall: () => { recall = !recall; render(true); }, tostep: () => { const e = app.querySelector('[data-c^="step:"]:not(:checked)') || $('#daynote'); e?.scrollIntoView({ block: 'center', behavior: 'smooth' }); e?.focus({ preventScroll: true }); }, half: () => { S.session.cool = Date.now() + 5 * 6e4; S.session.back = false; S.session.half = 2; save(); render(true); },
  nav: (k) => { location.hash = k; }, fit: (k) => { if (k === 'on') { S.plan.fit = 0; if (fitPlan(true)) toast('Your plan now follows your own leaks.'); } else { S.plan.rounds[0].days = ROUND1; S.plan.fit = 'off'; save(); } render(true); },
  import: () => $('#file').click(), restore: () => $('#restore').click(), backup,
  period: (k) => { S.filter.period = k; save(); render(true); }, min: (k) => { S.filter.min = +k; save(); render(true); }, ev: () => { S.showEv = !S.showEv; save(); render(true); }, stopn: (k) => { S.stop = +k; save(); render(true); },
  more: (k) => { showAll[k] = true; render(true); }, moreh: () => { lim += 60; render(true); }, hf: (k) => { hf = k; lim = 40; render(true); },
  learn: (k) => { location.hash = k; }, cell: (h) => { ch.hand = h; render(true); }, theme: (k) => { S.theme = k; theme(); save(); render(true); },
  len: (k) => { S.len = +k; save(); render(true); }, go: () => { S.session = { start: Date.now(), len: S.len || 90, lost: 0 }; S.pre = {}; save(); render(); wake(); },
  stack: () => { S.lost = { day: today(), n: lostToday() + 1 }; S.session.lost++; S.session.cool = Date.now() + 15 * 6e4; S.session.back = false; save(); render(true); },
  calm: () => { S.session.cool = Date.now() + 5 * 6e4; S.session.back = false; save(); render(true); },
  end: () => { const s = S.session; S.sessions.push({ start: s.start, end: Date.now(), lost: s.lost }); S.session = null; save(); location.hash = 'end'; render(); }, mood: (k) => { S.sessions[S.sessions.length - 1].mood = +k; save(); render(true); },
  again: (i) => { const R = round(); R.hold[+i + 1] = (R.hold[+i + 1] || 0) + 1; R.days = [...R.days.slice(0, +i + 1), R.days[+i], ...R.days.slice(+i + 1)]; delete R.hold[+i + 1]; const L = {}; Object.entries(R.log).forEach(([k, v]) => { L[+k > +i ? +k + 1 : k] = v; }); R.log = L; save(); toast('Added this day again tomorrow. The rest moves back by one.'); render(true); },
  nextround: () => { const id = leaks(since().length >= 300 ? since() : core()).filter((x) => x.state === 'leak').map((x) => x.lesson), a = id[0] || 'openE', b = id[1] || 'riv1'; S.plan.rounds.push({ start: iso(addD(new Date(), 1)), days: nextRound(a, b), hold: {}, log: {} }); save(); location.hash = 'plan'; render(); toast('Your next round starts tomorrow.'); },
  step: (d) => { rp.i += +d; paintReplay(); }, jump: (i) => { rp.i = +i; paintReplay(); scrollTo({ top: 0, behavior: 'smooth' }); },
  mstep: (k) => { mm.step = k; if (k === 'edge') startEdge(); if (k === 'fill') startFill(); if (k === 'build') startBuild(); render(true); scrollTo(0, 0); }, edge: (i) => { mm.pick = +i; if (mm.edges[mm.ei].opts[+i] === mm.edges[mm.ei].right) mm.ok++; render(true); }, edgen: () => { mm.ei++; mm.pick = null; render(true); }, brush: (k) => { mm.brush = k; render(true); }, fcheck: () => checkFill(), fclear: () => { startFill(); render(true); }, chk: (i) => { const q = cq.qs[cq.i]; if (q.pick != null) return; q.pick = +i; if (+i === q.best) cq.ok++; render(true); }, chkn: () => { cq.i++; if (cq.i >= cq.qs.length) { S.done[cq.id] = { ok: cq.ok, of: cq.qs.length, at: Date.now() }; save(); } render(true); }, chkr: () => { cq = null; render(true); }, think: () => { thinkOpen = !thinkOpen; paintReplay(); },
  flag: (id) => { const r = S.rev[id] = S.rev[id] || {}; if (r.flag && !r.done) r.flag = false; else { r.flag = true; r.done = false; } save(); render(true); }, rdone: (id) => { const r = S.rev[id] = S.rev[id] || {}; r.done = !r.done; save(); render(true); },
  ans: (i) => answer(+i), nextq: () => { nextQ(); render(true); scrollTo(0, 0); }, reload: () => location.reload(),
  wipe: async (k) => { const e = document.activeElement; if (!e.dataset.sure) { e.dataset.sure = 1; e.textContent = 'Tap again to delete'; e.classList.add('warn'); return; } if (k === 'hands') { await store.clearHands(); H = []; pool = []; mine = []; own = null; S.plan.fit = 0; save(); } else { const f = fresh(); own = null; S.plan = f.plan; S.train = f.train; S.pre = {}; save(); } render(true); toast('Deleted.'); },
};
function paintReplay() { const h = H.find((x) => x.id === rp.id); rp.i = Math.max(firstAct(h), Math.min(h.acts.length, rp.i)); const f = document.activeElement?.dataset?.a; $('#rep').innerHTML = replay(h); if (f) $(`#rep [data-a="${f}"]:not(:disabled)`)?.focus({ preventScroll: true }); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [k, ...v] = b.dataset.a.split(':'), arg = v.join(':'); act[k]?.(arg); if (b.isConnected) return; const n = app.querySelector(`[data-a="${CSS.escape ? b.dataset.a.replace(/"/g, '') : b.dataset.a}"]`); if (n) n.focus({ preventScroll: true }); });
document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset;
  if (d.log) { const [i, k] = d.log.split(':'), R = round(); (R.log[i] = R.log[i] || {})[k] = t.value; save(); }
  else if (d.rev) { const [id, k] = d.rev.split(':'); (S.rev[id] = S.rev[id] || {})[k] = t.value; save(); }
  else if (d.r === 'step') { const h = H.find((x) => x.id === rp.id); rp.i = +t.value; const box = $('#rep .tab'); box.outerHTML = table(h, rp.i); }
  else if (d.k) calc(); else if (d.f === 'bank') { S.bank = t.value; save(); } else if (d.f === 'snote') { S.sessions[S.sessions.length - 1].note = t.value; save(); }
});
document.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset;
  if (d.c) { const [k, i] = d.c.split(':'); if (k === 'pre') { S.pre[i] = t.checked; save(); render(true); } else if (k === 'step') { const key = d.c.split(':')[2], R = round(), l = R.log[i] = R.log[i] || {}; (l.t = l.t || {})[key] = t.checked; save(); render(true); } else { const R = round(); (R.log[i] = R.log[i] || {}).done = t.checked; save(); } }
  else if (d.f === 'cpa' || d.f === 'cpb') { cp[d.f[2]] = t.value; render(true); } else if (d.f === 'spot') { ch.spot = t.value; render(true); } else if (d.f === 'start') { if (t.value) { round().start = t.value; round().hold = {}; save(); render(true); } } else if (d.f === 'stake') { S.plan.stake = +t.value; save(); render(true); } else if (d.f === 'bank') render(true); else if (d.r === 'step') paintReplay();
  else if (t.id === 'file') { importFiles([...t.files]); t.value = ''; } else if (t.id === 'restore') { restoreFile(t.files[0]); t.value = ''; }
});
document.addEventListener('pointermove', (e) => {
  const p = e.target.closest?.('#plot'); if (!p || !plot) return; const b = p.querySelector('svg').getBoundingClientRect(), i = Math.max(0, Math.min(plot.a.length - 1, Math.round((e.clientX - b.left - plot.L) / (b.width - plot.L - plot.R) * (plot.a.length - 1)))), x = plot.X(i), y = plot.Y(plot.a[i]), tip = $('#tip');
  p.querySelector('#cur').innerHTML = `<line x1="${x}" x2="${x}" y1="14" y2="${plot.h - 24}" stroke="#fff" stroke-opacity=".6"/><circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`; tip.hidden = false; tip.innerHTML = `<b>${money(plot.a[i])}</b><br>Hand ${n0(i + 1)}, ${short(new Date(plot.hs[i].ms))}`; tip.style.left = Math.max(0, Math.min(b.width - tip.offsetWidth, x + (x > b.width / 2 ? -tip.offsetWidth - 10 : 10))) + 'px';
});
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (location.hash === '#leaks' && Math.min(860, innerWidth) - 40 !== plot?.w) render(true); }, 200); });
let lock = null; async function wake() { try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* not available */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.session) { wake(); render(true); } });

async function importFiles(files) {
  let add = 0, dup = 0, other = 0, bad = 0; const have = new Set(H.map((h) => h.id)), fresh = [];
  for (const f of files) {
    let blocks; try { blocks = split(await f.text()); } catch (e) { bad++; continue; }
    if (!blocks.length) { bad++; continue; }
    for (let i = 0; i < blocks.length; i++) {
      let h = null; const id = (blocks[i].match(/#(\d+)/) || [])[1];
      if (have.has(id)) { dup++; continue; }
      try { h = parseHand(blocks[i]); } catch (e) { h = null; }
      if (h && h.ok && h.bb > 0) { fresh.push(h); have.add(id); add++; } else other++;
      if (i % 150 === 0) { const e = $('#toast'); e.hidden = false; clearTimeout(toastT); e.textContent = `Reading hands… ${Math.round(100 * i / blocks.length)}%`; await new Promise((r) => setTimeout(r)); }
    }
  }
  if (add) { try { await store.saveHands(fresh.map(store.strip)); } catch (e) { toast("Couldn't save the hands. Your phone may be out of space."); return; } H = prepare([...H.map(store.strip), ...fresh]); rebuild(); }
  toast(add ? `Added ${pl(add, 'hand')}.${dup ? ` ${n0(dup)} were already here.` : ''}${other ? ` Skipped ${n0(other)} that weren't Hold'em cash hands.` : ''}` : dup ? 'Those hands are already here.' : bad ? "That isn't a CoinPoker hand history file." : "No Hold'em cash hands in that file.");
  if (add && location.hash && !['#today', '#plan', '#end'].includes(location.hash) && !location.hash.startsWith('#day')) location.hash = since().length ? 'progress' : 'leaks'; render(true);
}
async function backup() {
  const name = `the-grind-backup-${iso(new Date())}.json`, blob = new Blob([JSON.stringify({ app: 'the-grind', v: 1, state: S, hands: H.map(store.strip) })], { type: 'application/json' }), file = new File([blob], name, { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3);
}
async function restoreFile(f) {
  try {
    const d = JSON.parse(await f.text()); if (d.app !== 'the-grind' || !Array.isArray(d.hands) || !d.state) throw 0;
    const okc = (c) => /^[2-9TJQKA][shdc]$/.test(c), hs = d.hands.filter((h) => /^\d+$/.test(h.id) && [h.ms, h.bb, h.net, h.me].every(Number.isFinite) && h.hole.every(okc) && h.board.every(okc) && Object.values(h.show).flat().every(okc));
    await store.clearHands(); await store.saveHands(hs); H = prepare(hs); S = { ...fresh(), ...d.state }; newCharts(); rebuild(); theme(); save(); render(); toast(`Restored ${pl(H.length, 'hand')}.`);
  } catch (e) { toast("That isn't a backup from this app."); }
}

/** Version 1.2.1: the first plan used to wait two days. If nothing's been done yet, it starts on 26 December instead. */
function startToday() { const R = S.plan.rounds[0]; if (!S.plan.moved && S.plan.rounds.length === 1 && R.start === '2026-12-28' && !Object.values(R.log).some((l) => l.done)) R.start = '2026-12-26'; if (!S.plan.moved) { S.plan.moved = true; save(); } }

/** Version 1.5.0: the opening and "getting raised" charts were corrected, so what was learned from the old ones is cleared. Safe to run again. */
function newCharts() {
  if (S.cv === 2) return; const old = (k) => !k.startsWith('three|'), n = Object.keys(S.memo).filter(old).length;
  for (const k of Object.keys(S.memo)) if (old(k)) delete S.memo[k]; for (const k of Object.keys(S.train.miss)) if (old(k)) delete S.train.miss[k];
  if (n) S.chnote = true; S.cv = 2; save();
}

/* ---------- start */
(async () => {
  try { await store.start(); const [s, h] = await Promise.all([store.loadState(), store.loadHands()]); if (s) S = { ...fresh(), ...s }; if (!s) S.cv = 2; startToday(); newCharts(); H = prepare(h); rebuild(); if (!s) save(); }
  catch (e) { toast("This browser won't let the app save. Turn off private browsing."); }
  theme(); if (location.hash && location.hash !== '#back') hist.push(location.hash); render(); if (S.session) wake();
  if ('serviceWorker' in navigator) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !S.session) toast('A new version is ready.', ['Reload', 'reload']); }); }
})();
