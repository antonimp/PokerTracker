# Stacked – poker tracker

A poker results tracker that runs as a Home Screen app on your iPhone. It works offline,
and your sessions are stored only on your phone.

## What it does

- Log IRL and online sessions, either live as you play or after the game: cash games, tournaments and sit & gos, with buy-ins, rebuys and cash-outs
- Live session timer with rebuys, a session loss limit and break reminders
- Your sites and venues (Home game, CoinPoker, Unibet to start) with their own stakes, so you can filter and compare results site by site
- Graphs, stats, IRL vs online comparison, results calendar and a luck-or-skill check
- A main game (No-Limit Hold'em to start): Stacked opens on it, and its profit, graphs, stats, goals and milestones count it. Other games, or all of them together, are a tap away on the game button, and Settings → Main game changes it
- A focus rating for each session, a leak finder that spots what costs you money, and a variance simulator. With imported hands, the leak finder also reads your own play: river bluffs that don't get enough folds for your bet sizes, river calls that don't win often enough for the price, strong hands you check on the river, bets with no pair and no draw on the flop and turn, open limps, opens against the chart and calls of raises with weak hands. Each finding shows the hands behind it and can be tracked as a leak
- A study log that sits next to your results month by month
- A quick review after each session (best decision, biggest mistake, what tilted you), searchable and collected in Improve › Review
- A move-up planner that uses your buy-in rule to say when to take a shot at the next stake and when to drop back
- Milestones: gold badges for sessions, hours, profit, streaks, study and more, dated when you got there
- Poker expenses (training, coaching, travel and so on), with your profit after them
- Your bankroll split between cash and each site, with rakeback and moves between sites
- Log any amount in pounds, dollars or euros; totals stay in pounds, using the European Central Bank's daily rate from the day you played (fetched from the free Frankfurter API)
- Import your own results from CoinPoker and Unibet hand history files: one session per sitting, with hands, buy-ins and times, and duplicates skipped (files are read on your phone and never uploaded). Topping up by 20 big blinds or more shows as its own rebuy
- Hand stats (in Stats › Hands): your win rate month by month with the range it's probably in, 3-bet, c-bet, fold to 3-bet and showdown stats next to a usual range, showdown lines, how you play after a big loss, and the rake you pay
- Your opens next to a common 6-max opening chart, seat by seat: a 13 by 13 grid of where you both open, where you fold what the chart opens and where you open what it folds, with the hands behind each square
- A review list: flag a hand in the replayer, write what to look at, then mark it reviewed
- A leak tracker: note a leak you're working on, link it to a hand stat (a Track button appears next to any stat outside its usual range), and see that stat before you added it and since
- River play (Stats › Hands › Your play): how many of your river bets are bluffs, how often you bet top pair or better, how often your river calls win, and how often you fold to river bets
- More hand stats: steals and what you do in the blinds against them, your usual open, 3-bet and c-bet sizes and how each size does, where you win and lose (by how far each hand went), your win rate by stack depth, and your win rate at each stake with the range it's probably in
- Search your hands by your cards (AK, QQ+, T9s), seat, result, showdown or all in, and pot size; tap one to replay it
- Facing a raise: what you did when one player raised first and nobody called (3-bet, call or fold), next to a common 6-max chart, seat by seat
- Tilt breaker: set a rule while you're calm, like "if I lose 50 big blinds in a pot, I sit out for 10 minutes; twice and I'm done for the day". Tap "I just lost a big pot" on Home, in the + menu or in a live session for a timer, a breathing guide and a check before you go back. Improve › Leaks shows whether each big lost pot was a mistake or bad luck, and what playing on afterwards has cost. It can't see your tables or stop you playing
- Costliest decisions (Improve › Review): after each import, the clearest mistakes from your session by what they cost on average in big blinds, whatever happened next. Replay them, see the numbers, or play them again as a quiz
- This week (Improve › Leaks): one leak, one drill, five of your hands and one rule for the table. After seven days it compares the number behind the leak with how it was before
- Daily training (Improve › Today): one session a day, 5 to 30 minutes, that mixes every drill and leans on what you get wrong. Stop halfway and carry on later. Anything you miss comes back after 1, 3, 7, 14 and 30 days. It counts your days in a row and shows how strong each skill is
- Time on Improve (Improve › Today): counted by itself, by day, week and type, and added to your study totals. It pauses when you leave the app, switch tab or don't touch the screen for two minutes
- Lessons (Improve › Study): 18 short ones in three courses, before the flop, after the flop and learning to bluff, each with one idea and three questions
- Facing a 3-bet and Betting the flop (Improve › Practise): fold, call or 4-bet, and check, bet small or bet big. The answers are guides for 100 big blinds at low stakes, not a solver
- Balance trainer (Improve › Practise): see a river and the hands you could have, choose which to bet, and get your bluffs and good hands in the right mix for the size. With imports it shows your real river mix too. Hands are judged against an estimate of a typical player, not a solver
- Lines to know (Improve › Study): the common bluffs, how to get paid with good hands, and what opponents' lines usually mean at low stakes. Each bluff has an example hand, when to use it and when not to, how often it needs to work, and your own record with it from imported hands. There's a quiz too, under Practise
- Your own hands (Improve › Practise): real spots from your imports, stopped at your decision. Choose, then see the price of a call, how often you'd win against a typical player's likely hands, what you did and how it ended. Spots behind your leaks come up most, and only clear ones are marked right or wrong
- Range trainer (Improve › Practise): see a hand, a board and how your opponent bet, and guess how often you win. It shows what they're likely to hold, whether a call pays, and whether you lean too high or too low. Likely hands are an estimate of a typical low-stakes player, not a solver
- Practise, under Improve › Practise: a preflop trainer and a facing-a-raise trainer against the charts, an odds calculator for up to four hands (exact once the flop is out), and pot odds drills. Hands you miss come back more often
- One text file of pasted Unibet hands works too: put an empty line between hands and keep adding to the same file. Hands cut off while copying are left out and listed so you can copy them again
- Copied hands: the Unibet phone app only copies one hand at a time, so one tap adds each copied hand to a pile that's kept until you import it in one go
- Online results against EV (Home): a second graph of what your imported hands won next to what they'd pay with average luck in every Hold'em all-in, including side pots and all-ins with several players. It shows how far above or below you are, how big a gap is normal, and each all-in behind it. It can't grade your other bets and folds
- Imported hands are kept for your own analysis: results by seat with VPIP and PFR, a starting-hand grid, your biggest hands, and a hand replayer. Other players appear only as seats, never by name
- Hand notes with a card picker, bankroll tracking, goals, backups and a shareable graph image
- Emerald club look: near-black green, ivory and champagne, with black and gold as an option in Settings → Appearance. Clear Manrope figures and Bodoni headings, plus a light version under Settings → Appearance, with hands played on a felt table
- Animations that answer what you do: cards turn over, bets slide to the pot, graphs draw, numbers roll, and sheets pull down to close. They follow your phone's Reduce Motion setting and can be turned off in Settings → Appearance

## Finding your way around

- **Home**: your profit graph and key numbers, a To do list (hands to review, leaks you're working on), then every session as a list or a calendar
- **Stats**: Results (Overview, Breakdown, Luck, Records) and Hands (Win rate, Showdowns, Your play, Preflop, Hands), one short page at a time
- **The chip button**: start or log a session, import hand histories, add a copied hand, log study time, save a hand or log an expense
- **Improve**: Today (your training, skills and time), Leaks (the ones you're fixing, the leak finder, how you play after a big loss), Review (flagged hands, saved hands, session reviews), Practise and Study
- **Bankroll**: your bankroll, where your money is, the move-up planner, money in and out, and expenses
- **Settings**: the gear at the top of every tab

## The Grind

A second app in the `grind/` folder: a leak finder, trainer and day-by-day plan for No Limit Hold'em.
It has its own Home Screen icon and its own data, at `https://YOUR-USERNAME.github.io/PokerTracker/grind/`.
See [grind/README.md](grind/README.md). If you upload a newer `sw.js` for Stacked, keep the line that skips `grind/`.

## Put it on your iPhone

1. On github.com, create a new **public** repository (for example `poker-tracker`).
2. Unzip the download in the Files app (tap the zip). In the repository, tap
   **Add file → Upload files**, choose every file from the unzipped folder, and commit.
   If you can't see Upload files, tap **aA → Request Desktop Website** in Safari.
3. Go to **Settings → Pages**. Under Build and deployment, set Source to
   **Deploy from a branch**, pick **main** and **/(root)**, then **Save**.
4. After a minute or two, open `https://YOUR-USERNAME.github.io/poker-tracker/` in Safari.
   Tap the three dots by the address bar, then **Share → Add to Home Screen**.
5. From then on, open Stacked from its Home Screen icon.

## Your data

- Sessions are saved on the phone, inside the Home Screen app. A Safari tab keeps a separate copy.
- Deleting the Home Screen icon deletes the data, so use **Settings → Back up now** every so often
  and keep the file in Files or iCloud Drive. **Restore from a backup** brings it back.
- Imported hands are kept on the phone as well, and backups include them.
- The repository being public only shows the app's code, not your results.

## Updating

Upload the new files over the old ones. The app picks up the new version the next time it opens online.

## Fonts

Manrope and Bodoni Moda are built into the app under the SIL Open Font License (see MANROPE-OFL.txt and BODONI-OFL.txt).
