/* The lessons, and the plan built from them. type: p = playing day, v = review day, o = day off. */
export const LESSONS = {
  openE: { type: 'p', short: 'Early opens', title: 'Open the right hands from early seats', leak: 'loose', spots: ['open|UTG', 'open|HJ'],
    idea: 'With four or five players still to act, someone behind you often has a real hand. A tight range keeps you out of trouble for the rest of the hand.',
    how: ['Every pair and every suited ace, from both seats.', 'Suited kings from K9. Suited queens and jacks from the ten in the first seat, from the nine in the hijack.', 'Offsuit: AT or better, and KQ. The hijack adds KJ and QJ.'],
    example: 'A9 offsuit looks like a hand in the first seat. When you\'re called you\'re often against a better ace, and when you flop an ace you lose a medium pot. Fold it.',
    study: 'Learn the first seat and hijack charts. Cover them, say them out loud, check.', rule: "If you're first in, raise to 3bb or fold. Never limp.", slip: 'Playing any hand the chart folds', pass: 2, kinds: ['open', 'limp'], drill: 'open' },
  openL: { type: 'p', short: 'Late opens', title: 'Steal from the cutoff, button and small blind', leak: 'steal', spots: ['open|CO', 'open|BTN', 'open|SB'],
    idea: 'With fewer players left, everyone folds more often, and you get to act last after the flop. This is where loose hands belong.',
    how: ['The button opens more than twice as many hands as the first seat.', 'From the small blind, raise or fold. A limp gives the big blind a free flop with position on you.', 'If the blinds never fold, drop the weakest offsuit hands and keep the suited ones.'],
    example: 'K8 offsuit is a clear fold in the first seat and a raise on the button. Same cards, two players left to beat.',
    study: 'Learn the cutoff, button and small blind charts. Notice how much wider the button is.', rule: "Raise every chart hand when it's folded to you, including the ugly ones.", slip: "Folding a chart hand, or playing one that isn't on it", pass: 2, kinds: ['open', 'limp', 'miss'], drill: 'open' },
  facing: { type: 'p', short: 'Facing a raise', title: 'Stop calling raises with weak hands', leak: 'loose', spots: ['raise|early', 'raise|BTNe', 'raise|BTNl', 'raise|SBl', 'raise|BBe', 'raise|BBl'],
    idea: "When you call, you can only win by making the best hand. When you 3-bet, everyone can also fold. So most good hands raise and most bad hands go away.",
    how: ['First ask who raised. The first seat and hijack are strong. The cutoff and button raise far more hands.', 'Hijack, cutoff and small blind: 3-bet or fold. No calls.', 'Button: you act last, so add calls with pairs and good suited hands.', "Big blind: you've already paid 1bb, so call wider, mostly with suited hands. Call less against an early raise."],
    example: 'KJ offsuit on the button against a first-seat raise. It feels strong, but AK, AQ, AJ, KQ and every big pair have it beaten. Fold.',
    study: 'Learn the early raise charts first: one list for most seats, and the button adds a few calls.', rule: 'Who raised, and where am I? Outside the button and big blind, 3-bet or fold.', slip: 'Calling a raise with a hand the chart folds', pass: 2, kinds: ['callr'], drill: 'raise' },
  v3e: { type: 'p', short: '3-bets, early', title: 'Fold to 3-bets from the first two seats', leak: 'v3b', spots: ['three|early'],
    idea: "You raised from an early seat, which looks strong, and someone raised anyway. Their range is tight. Most of the hands you opened are now behind.",
    how: ['Continue with 88 or better, AJs or better, KQs and AK. A5s can 4-bet as a bluff.', 'Folding costs the 3bb you opened. Calling often costs a stack by the river.', 'Small pairs need deep stacks to call for a set. At 100bb there isn\'t enough to win.'],
    example: "You open 44 to 3bb and get 3-bet to 14bb. You'll flop a set about once in 8.5 tries, and you won't win the whole stack each time. Fold.",
    study: "Say the list until it's automatic: 88 or better, AJs or better, KQs, AK, A5s.", rule: "When you're 3-bet, stop and count to three before you act.", slip: 'Continuing with a hand the chart folds', pass: 0, kinds: ['v3b'], drill: 'three' },
  v3l: { type: 'p', short: '3-bets, late', title: 'Fold to 3-bets from the later seats', leak: 'v3b', spots: ['three|late'],
    idea: 'Your late opens are wide, so players 3-bet them more. You defend a little wider too, with suited hands that can flop something strong, but you still fold about two in three.',
    how: ['Add suited broadways, T9s, 98s, 77 and AQ offsuit to the early list.', 'Fold offsuit hands like KJ, QT and A8, even though you opened them.', "Being last to act after the flop is what makes these calls work. From the small blind you don't have that, so fold more."],
    example: 'You open A8 offsuit in the cutoff and the button 3-bets. Hands with an ace that 3-bet you are nearly all better aces. Fold.',
    study: 'Compare the early and late charts and learn only the differences.', rule: 'Same rule from every seat. Folding a hand you opened costs 3bb. That\'s cheap.', slip: 'Continuing with a hand the chart folds', pass: 0, kinds: ['v3b'], drill: 'three' },
  stack: { type: 'p', short: 'All-ins', title: 'Get stacks in preflop only with the top hands', leak: 'stack', spots: ['three|early', 'three|late'],
    idea: 'At 100bb, players at this level rarely put it all in preflop without a big pair or ace-king. Against that range, even good-looking hands are big underdogs.',
    how: ['All in before the flop at 100bb means QQ, KK, AA or AK.', "Don't 4-bet to half your stack. Go to about 2.3 times their 3-bet so you can still fold.", 'Think about their shove before you raise. If you couldn\'t call it, know that now.'],
    example: 'You 3-bet JTs and face a shove for 80bb more. You need about 45% to call. Against big pairs and ace-king you have about 30%. Fold and lose 7bb.',
    study: 'Replay your biggest preflop all-ins in the Hands tab. For each, name the hands that shove there.', rule: "All in preflop at 100bb means QQ or better, or AK. With anything else, fold before you're committed.", slip: 'Putting in 40bb or more preflop with less than QQ or AK', pass: 0, kinds: ['stack'], drill: 'spots' },
  mw1: { type: 'p', short: 'Multiway 1', title: 'Stop bluffing multiway', leak: 'multi', spots: [],
    idea: 'A bluff that works 50% of the time against one player works about 25% of the time against two, because both have to fold.',
    how: ['Three or more players on the flop: bet your good hands and check the rest.', 'Strong draws can still bet, because they win two ways.', 'If everyone checks to you on the turn, one small stab is fine heads-up, not three-way.'],
    example: 'You raise AQ, two players call, and the flop is J-8-4. One of them usually has a piece. Check, and take a free card if they let you.',
    study: 'Open your multiway hands in the Hands tab. For each bet, count how many players had to fold for it to work.', rule: 'Three or more players: bet good hands, check the rest.', slip: 'Betting with no hand and no draw into two or more players', pass: 0, kinds: ['mwbluff'], drill: 'spots' },
  mw2: { type: 'p', short: 'Multiway 2', title: 'Keep multiway pots small with one pair', leak: 'multi', spots: [],
    idea: "Top pair is strong against one player. Against three, someone has two pair, a set or a big draw far more often. The more players, the better your hand needs to be.",
    how: ['One pair gets one bet. After that, check and see.', 'If someone raises you multiway, one pair is nearly always beaten.', 'Two pair and sets are what you want here. Bet those big.'],
    example: 'You hold 99 on A-J-4 with two others in. The first player bets. You have third pair, two outs, and someone still to act. Fold now, not on the turn.',
    study: 'Replay every multiway pot where you put in 25bb or more. Find the first point where you could have stopped.', rule: 'With one pair multiway, put in one bet. If someone raises, fold.', slip: 'Putting in 25bb or more with one pair or less', pass: 1, kinds: ['mwpair'], drill: 'spots' },
  riv1: { type: 'p', short: 'River 1', title: 'Fold to big river bets', leak: 'river', spots: [],
    idea: "Low-stakes players bluff the river much less than they should, especially with big bets. Your pair beats only bluffs, so without bluffs there's nothing to beat.",
    how: ['Before calling a big bet, name three exact hands they\'d bluff with this way.', 'Missed flush and straight draws count. "Maybe he\'s bluffing" doesn\'t.', 'A raise on the river is stronger still. Fold everything but the best hands.'],
    example: "The board is A-J-9-7-4 and you hold T9. He called the turn and now bets more than the pot. You need 36%. Few draws missed, so he has an ace or better. Fold.",
    study: 'Do ten price questions in Train, then look at every big river call in the Hands tab.', rule: "Before calling a big bet, name three bluffs they'd play this way. If you can't, fold.", slip: 'Calling a river bet of half the pot or more with one pair or less', pass: 0, kinds: ['river'], drill: 'price' },
  riv2: { type: 'p', short: 'River 2', title: 'Know when a river call is right', leak: 'river', spots: [],
    idea: 'Folding everything is a leak too. A small bet gives you a good price, and many pairs beat enough of what bets small.',
    how: ['Half the pot needs 25%. A third needs 20%. Small bets are cheap to look at.', 'Call more when draws missed, and less when they got there.', 'Call more against players who bet often. Fold more against players who\'ve been quiet.'],
    example: "A flush draw missed, you hold second pair, and he bets a quarter of the pot. You need about 17%. Call.",
    study: 'Take five river bets from the Hands tab and work out the price for each before you look at the result.', rule: 'Say the price in your head before every river decision.', slip: 'Calling a big river bet with one pair or less', pass: 1, kinds: ['river'], drill: 'price' },
  size3: { type: 'p', short: 'Bigger 3-bets', title: '3-bet more, and make it bigger', leak: 'small', spots: ['raise|BBl', 'raise|SBl', 'raise|early'],
    idea: 'A 3-bet makes money from folds. A small one gives everyone a cheap flop, so you lose the folds and play a bigger pot out of position.',
    how: ['3 times their raise when you\'ll act last.', '4 times their raise from the blinds.', 'Add one more raise size for each caller in between.'],
    example: 'The button raises to 2.5bb and you have AQs in the big blind. Make it 10bb, not 6bb.',
    study: 'Learn the 3-bet hands on the late raise charts and do the sizes drill.', rule: '3 times the raise in position, 4 times from the blinds.', slip: 'Making it smaller, or calling with a hand to 3-bet', pass: 1, kinds: ['small', 'flat'], drill: 'size' },
  bluff: { type: 'p', short: 'Better bluffs', title: 'Pick your bluffs and size them', leak: null, spots: [],
    idea: 'A bluff needs a better hand to fold. Ask which one, and whether the card that just landed gives them a reason to.',
    how: ['Bluff heads-up only.', 'Bet when the new card helps the hand you\'ve been showing: an ace, a king, or a card that completes a draw.', "After you've been raised, stop. After two calls, most players aren't folding a pair.", 'Two thirds of the pot needs to work 40% of the time. All in needs far more.'],
    example: 'You have king-high on 7-4-8-3-2 and he\'s called the flop and turn. The river changes nothing. Whatever he called with before, he\'ll call with again. Check.',
    study: 'Find your all-in bluffs in the Hands tab. For each, name the better hand you wanted to fold.', rule: "Heads-up only, never after you've been raised, and never all in.", slip: 'An all-in bluff, or a bluff multiway', pass: 0, kinds: ['shove', 'mwbluff'], drill: 'spots' },
  value: { type: 'p', short: 'Value', title: "Bet bigger when you're ahead", leak: 'value', spots: [],
    idea: 'Low-stakes players call too much. That makes bluffs worse and good hands worth far more. Most of your profit comes from here.',
    how: ['Top pair with a good kicker or better: two thirds of the pot on the flop and turn.', 'On boards full of draws, bet bigger. They\'ll pay to chase.', 'On the river, bet if worse hands can call. Two pair or better nearly always can.'],
    example: 'You hold AK on K-9-6 with two hearts. A third of the pot gives a flush draw a good price. Bet two thirds.',
    study: 'Pick ten hands you won. Could a bigger bet have been called by something worse?', rule: 'Top pair with a good kicker or better: bet two thirds, and keep betting while worse hands can call.', slip: 'Checking two pair or better on the river when last to act', pass: 0, kinds: ['value'], drill: 'size' },
  full: { type: 'p', short: 'Full game', title: 'Put it all together', leak: null, spots: [],
    idea: "No single focus today. You're testing whether the habits hold without one.",
    how: ['Play your normal game.', 'Leave on time, winning or losing.', 'Import your hands the next day and let the app count the slips.'],
    example: 'A losing session with one slip is better than a winning one with ten. Only one of those repeats.',
    study: 'Skim every lesson you\'ve finished. Read only the bold rule in each.', rule: 'Your normal game. One table, 90 minutes, stop rule on.', slip: 'Any slip', pass: null, kinds: null, drill: 'mix' },
  tilt: { type: 'p', short: 'Tilt', title: 'Protect your next hour', leak: 'tilt', spots: [],
    idea: "Losing a stack makes you want it back now, so you play more hands and call more bets. The cards don't know you're behind. The next hand is a new one.",
    how: ['One lost stack: sit out for 15 minutes, away from the screen.', 'Two lost stacks: finished for the day, even if the table looks good.', 'Never move up in stakes on a losing day.', 'Decide this before you play. You won\'t want to decide it afterwards.'],
    example: "You lose a stack at NL10 and think about one quick session at NL25 to win it back. You'd need to play your best at a harder table, at your worst moment. Close the app.",
    study: 'Read your own big losses in the Hands tab, then the 20 hands after each one.', rule: 'Two lost stacks and the day is over.', slip: 'Playing on after two lost stacks', pass: 0, kinds: ['tilt'], drill: 'spots' },
  review: { type: 'v', short: 'Review', title: 'Review day, no poker', idea: 'You improve on the days you look back, not only the days you play.',
    study: 'Open the Hands tab, filter by "To review", and answer the four questions for five hands. Then do 20 reps in Train.' },
  off: { type: 'o', short: 'Day off', title: 'Day off', idea: 'You play worse when you\'re worn down. Rest is part of the plan.', study: 'If you like, look at your slips for the week. The biggest number is the lesson to reread.' },
  check: { type: 'v', short: 'Final check', title: 'See what changed', idea: 'Compare the numbers, not the money. The money needs many more hands to mean anything.',
    study: 'Import your latest hands. Open Leaks and compare "Before the plan" with "Since the plan". Then check the move-up list below and start the next round.' },
};
export const ROUND1 = ['openE', 'openL', 'facing', 'review', 'v3e', 'v3l', 'off', 'stack', 'mw1', 'mw2', 'review', 'riv1', 'riv2', 'off', 'size3', 'bluff', 'value', 'review', 'full', 'full', 'check'];
/** Three weeks built from your own leaks (costliest first): preflop, then postflop, then your worst two again, then making more money. */
export function personalPlan(leaks) {
  const MAP = { tilt: ['tilt'], v3b: ['v3e', 'v3l'], loose: ['openE', 'facing'], stack: ['stack'], small: ['size3'], steal: ['openL'], multi: ['mw1', 'mw2'], river: ['riv1', 'riv2'], value: ['value'] };
  const bad = leaks.filter((x) => x.state === 'leak' && MAP[x.id]).map((x) => x.id), pre = ['v3b', 'loose', 'stack', 'small', 'steal'], big = bad.filter((x) => x !== 'tilt').slice(0, 2);
  const main = [...new Set([...(bad.includes('tilt') ? ['tilt'] : []), ...bad.filter((x) => pre.includes(x)).flatMap((x) => MAP[x]), ...bad.filter((x) => !pre.includes(x) && x !== 'tilt').flatMap((x) => MAP[x])])];
  const again = big.map((x) => MAP[x][MAP[x].length - 1]), more = ['openE', 'openL', 'facing', 'value', 'bluff', 'size3', 'v3e', 'mw1', 'riv1', 'stack'].filter((x) => !main.includes(x));
  const keep = main.slice(0, 13 - again.length), fill = more.slice(0, Math.max(0, 13 - again.length - keep.length)), play = [...keep, ...again, ...fill, 'full', 'full'];
  let i = 0; return ['p', 'p', 'p', 'review', 'p', 'p', 'off', 'p', 'p', 'p', 'review', 'p', 'p', 'off', 'p', 'p', 'p', 'review', 'p', 'p', 'check'].map((x) => x === 'p' ? play[i++] : x);
}
/** Later rounds: a week on your two costliest leaks. */
export const nextRound = (a, b) => [a, a, 'review', b, b, 'full', 'check'];
export const QUESTIONS = ['Was my hand on the chart for that seat?', 'What did I think they had, and how did each bet change that?', 'What price was I getting, and did I win often enough for it?', 'If I bet: which worse hands call, or which better hands fold?'];
export const SIZES = [['Open raise', '3bb, plus 1bb for each limper'], ['3-bet in position', '3 times their raise'], ['3-bet from the blinds', '4 times their raise'], ['4-bet', 'About 2.3 times their 3-bet'], ['Flop, dry board heads-up', 'One third of the pot'], ['Flop or turn, lots of draws', 'Two thirds of the pot'], ['River with a strong hand', 'Two thirds to full pot']];
export const PRICES = [['One third of the pot', 20], ['Half the pot', 25], ['Two thirds of the pot', 29], ['Full pot', 33], ['Twice the pot', 40]];
export const DRAWS = [['Flush draw', '20%', '35%'], ['Open-ended straight draw', '17%', '32%'], ['Gutshot', '9%', '17%'], ['Pair to a set', '4%', '8%']];
export const PLAYERS = [['Calls everything', 'Never bluff. Bet your good hands bigger, on all three streets.'], ['Folds a lot', 'Raise their blinds and bet most flops when you\'re heads-up.'], ['Raises rarely', 'When they raise the turn or river, fold one pair.'], ['Raises constantly', 'Stay on the chart and let them bluff into your strong hands.']];
export const TABLES = ["Look for several players seeing every flop, and short stacks who don't top up.", 'Sit with the loosest player on your right, so you act after them.', "Leave if everyone folds to raises or you can't spot anyone worse than you.", 'Stay at one table until you make fewer than 10 slips per 100 hands.'];
