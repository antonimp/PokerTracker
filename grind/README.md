# The Grind

Find your No Limit Hold'em leaks, train them one at a time and stick to a plan. It runs as a Home Screen
app, works offline, and keeps everything on your phone.

## What it does

- **Today**: the day's one focus, a checklist of lessons and exercises, the rule to follow, what counts as a slip, and a pass mark
- **Plan**: a 21-day plan, then week-long rounds on your two costliest leaks, with a checklist for moving up in stakes
- **Leaks**: reads your CoinPoker hands and ranks what costs you most, with your downswing, results by seat and time of day, stats next to a usual range, and a test of stopping after a bad loss
- **Hands**: every hand with a replayer, what went wrong, and four review questions. "Think it through" stops at each of your decisions and asks what you should be asking: seat, chart, players, what you have, the board, outs, price and stack to pot
- **Train**: 17 kinds of practice: your own decisions, the charts, fold/call/bet spots, reading boards, bet sizes, pot odds, outs, bluff maths, combinations, stack to pot and small pairs. Hands you miss come back
- **Learn**: a 32-lesson course with a check after each, 10 charts, and pages for bet sizes, when to fold, the maths and the questions to ask on every street
- **Memorise**: learn each chart in four steps (read it, find the edges, fill it in from blank, quiz) and get it back after 1, 3, 7, 14 and 30 days
- **Sessions**: a pre-session check, a timer, a 15-minute sit-out after a lost stack, and a full stop after two

## CoinPoker's rules

Since June 2026 CoinPoker bans charts, solvers and training apps while its app is open. Use this before and
after you play. While a session is running, the app shows only the timer and your stop rule.

## Put it on your iPhone

Open the `grind/` address in Safari, then tap **Share → Add to Home Screen**. Open it from the icon before you
import anything, because the Home Screen app and Safari keep separate data.

## Your data

- Hands and progress are saved on the phone and never uploaded. This repository holds only the app's code.
- Deleting the icon deletes the data. **Settings → Save a backup** makes a file you can restore from.

## How it's built

Plain HTML, CSS and JavaScript modules, with no build step.

| File | What's in it |
|---|---|
| `js/parse.js` | Reads CoinPoker text exports |
| `js/cards.js` | Hand ranking and all-in equity |
| `js/analyse.js` | Positions, stats, slips and leaks |
| `js/charts.js` | Starting-hand charts |
| `js/plan.js` | The 21-day plan and its lessons |
| `js/lessons.js` | The rest of the course, maths, sizes, folds and practice spots |
| `js/train.js` | Practice questions |
| `js/store.js` | Saving on the phone |
| `js/app.js` | Screens and actions |

After changing any file, change `VERSION` in `sw.js` so phones fetch the new one.

The charts and targets are simple guides for 100 big blinds at low stakes, not solver output.
Fonts: Zilla Slab and Inter, under the SIL Open Font License (in `fonts/`).
