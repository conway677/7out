// Seven Out: the run. Pure rules on top of the craps engine (settlePlay, outcomes, onPlay, freshPlay from
// play.js and the engine script). The game page and the balance tools both use this file.
// A run: three acts of three collectors. Each collector gives you a set number of rolls and wants a quota of
// PROFIT made at their table. Hit it and pay up; miss and you are Marked; miss again while Marked and it's over.
var RC = (() => {
  const R = () => Math.random(), any = a => a[Math.floor(R() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
  const r2 = x => Math.round(x * 100) / 100, r500 = x => Math.round(x / 500) * 500;
  const START = 50000, MIN = 500, MAX = [0, 2500, 5000, 10000], PROP_SHARE = .1, QS = +(typeof process !== 'undefined' && process.env.QS || .73); // QS: quota scale, for tuning

  // ---------- the people ----------
  // quota is in table maxes (M) for that act; ev: tricks on roll numbers
  // q: quota in table maxes for that act. tier: 1 easy, 2 hard (harder tables pay better). reward: what paying them earns.
  // tier: easy (your first 3 collectors in an act), hard (after that), elite, boss
  const PEOPLE = {
    // act 1: the street
    sal: { name: 'Sal & Vinnie', rank: 'Associates', act: 1, q: 1.7, rolls: 15, tier: 'easy', face: { hat: 'cap', skin: 2 }, rule: 'No tricks. Just make the money.' },
    nicky: { name: 'Nicky Dimes', rank: 'Loan runner', act: 1, q: 1.1, rolls: 12, tier: 'easy', face: { hat: 'cap', skin: 0, glasses: 1 }, rule: 'Small stakes: the table max is halved, and his quota is small.', maxMul: .5 },
    joey: { name: 'Joey Bagels', rank: 'Numbers runner', act: 1, q: 1.6, rolls: 14, tier: 'easy', face: { skin: 1, hair: 1 }, rule: 'A rare friendly table: the field and props pay 25% more.', hot: .25, rare: .25 },
    mikey: { name: 'Mikey Shoes', rank: 'Shoeshine', act: 1, q: 1.6, rolls: 14, tier: 'easy', face: { skin: 2, hat: 'cap', stache: 1 }, rule: 'Hates the field: no field bets at his table.', noField: 1 },
    paulie: { name: 'Big Paulie', rank: 'Soldier', act: 1, q: 2.5, rolls: 15, tier: 'hard', face: { skin: 1, stache: 1, big: 1 }, rule: 'Shakedown: takes 20% of any roll you win big on (half a table max or more).', shake: .2 },
    tommy: { name: 'Tommy Knuckles', rank: 'Muscle', act: 1, q: 2.4, rolls: 15, tier: 'hard', face: { skin: 2, big: 1, scar: 1 }, rule: 'Cursed dice on rolls 4, 8 and 12.', ev: { 4: 'cursed', 8: 'cursed', 12: 'cursed' } },
    sid: { name: 'Sid the Bookie', rank: 'Bookmaker', act: 1, q: 2.4, rolls: 15, tier: 'hard', face: { glasses: 1, bald: 1, skin: 1 }, rule: 'The vig: he takes 10% of every roll you win.', tax: .1 },
    gino: { name: 'Gino the Mechanic', rank: 'Dice mechanic', act: 1, q: 3.3, rolls: 15, tier: 'elite', face: { hat: 'cap', skin: 0, stache: 2 }, rule: 'The cane on every third roll.', ev: { 3: 'cane', 6: 'cane', 9: 'cane', 12: 'cane', 15: 'cane' } },
    tony: { name: 'Fat Tony', rank: 'Loan king', act: 1, q: 5.8, rolls: 14, tier: 'elite', face: { skin: 1, big: 1, grey: 1, cigar: 1 }, rule: 'Big table: the table max is doubled, and the quota with it. No place bets.', maxMul: 2, noPlace: 1 },
    rocco: { name: 'Rocco Ice', rank: 'Hitman', act: 1, q: 3.3, rolls: 16, tier: 'elite', face: { hat: 'fedora', skin: 0, scar: 1 }, rule: 'Ice cold: every 7 rolled costs you a quarter of the table max.', sevenTax: .25 },
    frankie: { name: 'Frankie Two-Times', rank: 'Capo', act: 1, q: 3.4, rolls: 16, tier: 'boss', face: { hat: 'fedora', skin: 0, stache: 1 }, rule: 'Cursed dice on rolls 5 and 10.', ev: { 5: 'cursed', 10: 'cursed' } },
    // act 2: the house
    lou: { name: 'Lucky Lou', rank: 'Lounge singer', act: 2, q: 2.0, rolls: 15, tier: 'easy', face: { skin: 2, hair: 1 }, rule: 'A rare hot table: the field and props pay 50% more.', hot: .5, rare: .25 },
    dottie: { name: 'Dealer Dottie', rank: 'Stickwoman', act: 2, q: 1.7, rolls: 13, tier: 'easy', face: { skin: 0, hair: 1, glasses: 1 }, rule: 'A fast stick: no tricks, two fewer rolls, a smaller quota.' },
    sam: { name: 'Slot Sam', rank: 'Slot tech', act: 2, q: 2.1, rolls: 15, tier: 'easy', face: { hat: 'cap', skin: 1 }, rule: 'On tilt: the field and props pay 25% less.', hot: -.25 },
    pinch: { name: 'Mr. Pinch', rank: 'Casino accountant', act: 2, q: 3.0, rolls: 15, tier: 'hard', face: { glasses: 1, bald: 1 }, rule: 'Cooked books: odds and lay odds pay even money.', evenOdds: 1 },
    dutch: { name: 'Dutch', rank: 'Pit boss', act: 2, q: 3.0, rolls: 15, tier: 'hard', face: { skin: 1, stache: 2 }, rule: 'The cane on rolls 4, 8 and 12.', ev: { 4: 'cane', 8: 'cane', 12: 'cane' } },
    eye: { name: 'The Eye', rank: 'Surveillance', act: 2, q: 3.0, rolls: 15, tier: 'hard', face: { glasses: 1, skin: 0, grey: 1 }, rule: 'Watching: no props or field, and cursed dice on roll 7.', noProps: 1, ev: { 7: 'cursed' } },
    starla: { name: 'Starla', rank: 'Showgirl', act: 2, q: 3.7, rolls: 16, tier: 'elite', face: { skin: 2, hair: 1 }, rule: 'Showtime: double or nothing on rolls 5 and 12.', ev: { 5: 'double', 12: 'double' } },
    count: { name: 'The Count', rank: 'Card counter', act: 2, q: 3.4, rolls: 15, tier: 'elite', face: { glasses: 1, grey: 1, stache: 1 }, rule: "He counts your chips: no hardways, and every roll you don't win raises the quota by a tenth of the table max.", noHard: 1, creep: .1 },
    crew: { name: 'The Pit Crew', rank: 'Floor team', act: 2, q: 3.6, rolls: 16, tier: 'elite', face: { hat: 'cap', skin: 1, big: 1 }, rule: 'Craters: a number falls through the table (a new one every 4 rolls), and the cane on roll 8.', craters: 1, ev: { 8: 'cane' } },
    vance: { name: 'Ms. Vance', rank: 'Casino manager', act: 2, q: 3.2, rolls: 16, tier: 'boss', face: { skin: 2, glasses: 1, hair: 1 }, rule: 'Craters: two numbers fall through the table, new ones every 4 rolls. And nobody leaves early.', craters: 2, ride: 1 },
    // act 3: the family
    twins: { name: 'The Twins', rank: 'Enforcers', act: 3, q: 2.3, rolls: 15, tier: 'easy', face: { hat: 'cap', skin: 1, stache: 1 }, rule: 'Cursed dice on roll 6, the cane on roll 11.', ev: { 6: 'cursed', 11: 'cane' } },
    rudy: { name: 'Rudy', rank: 'Chauffeur', act: 3, q: 2.1, rolls: 15, tier: 'easy', face: { hat: 'cap', skin: 0, glasses: 1 }, rule: 'No tricks. Just a long drive.' },
    nonna: { name: 'Nonna', rank: "The Don's mother", act: 3, q: 2.2, rolls: 16, tier: 'easy', face: { grey: 1, hair: 1, glasses: 1 }, rule: 'A rare treat. She feeds you: hardways pay 25% more.', hardBoost: .25, rare: .25 },
    counsel: { name: 'The Counselor', rank: 'Consigliere', act: 3, q: 2.8, rolls: 15, tier: 'hard', face: { hat: 'fedora', glasses: 1, grey: 1 }, rule: 'A bargain to start, and double or nothing on roll 8.', bargain: 1, ev: { 8: 'double' } },
    carmine: { name: 'Carmine', rank: 'Underboss', act: 3, q: 2.8, rolls: 15, tier: 'hard', face: { hat: 'fedora', skin: 1, stache: 1, scar: 1 }, rule: 'Short pay: every win pays 25% less.', shortPay: .25 },
    cleaner: { name: 'The Cleaner', rank: 'Fixer', act: 3, q: 2.8, rolls: 15, tier: 'hard', face: { bald: 1, skin: 0 }, rule: 'Wipes the table on rolls 5 and 10: your place bets come down, and he keeps half.', ev: { 5: 'wipe', 10: 'wipe' } },
    sonny: { name: 'Sonny Blue', rank: 'Made man', act: 3, q: 3.5, rolls: 16, tier: 'elite', face: { hat: 'fedora', skin: 2, stache: 1 }, rule: 'Short pay 15%, and cursed dice on rolls 4 and 12.', shortPay: .15, ev: { 4: 'cursed', 12: 'cursed' } },
    widow: { name: 'The Widow', rank: "The Don's sister", act: 3, q: 3.3, rolls: 16, tier: 'elite', face: { hair: 1, grey: 1, skin: 0 }, rule: "In mourning: no props or field, and any roll that wins you less than half a table max pays nothing.", noProps: 1, minWin: .5 },
    feld: { name: 'Mr. Feld', rank: 'Family accountant', act: 3, q: 3.5, rolls: 16, tier: 'elite', face: { glasses: 1, bald: 1, grey: 1 }, rule: 'Audit: odds pay even money, and he takes 10% of every roll you win.', evenOdds: 1, tax: .1 },
    don: { name: 'Don Albanese', rank: 'The Don', act: 3, q: 5.5, rolls: 22, tier: 'boss', face: { hat: 'fedora', grey: 1, stache: 1, cigar: 1 }, rule: 'Everything: cursed dice on roll 5, the cane on 10, double or nothing on 15, a crater all night, and nobody leaves early.', ev: { 5: 'cursed', 10: 'cane', 15: 'double' }, craters: 1, ride: 1 },
    pakhan: { name: 'Pakhan Volkov', rank: 'The Pakhan', act: 3, q: 5.5, rolls: 22, tier: 'boss', fac: 'volkov', rule: 'Russian roulette on rolls 4, 8, 12, 16 and 20: doubles sweep the table, anything else pays 1.5x. Every 7 costs a fifth of the table max. Nobody leaves early.', ev: { 4: 'roulette', 8: 'roulette', 12: 'roulette', 16: 'roulette', 20: 'roulette' }, sevenTax: .2, ride: 1 },
    patron: { name: 'El Patrón', rank: 'Jefe de jefes', act: 3, q: 5.5, rolls: 22, tier: 'boss', fac: 'hermanos', rule: 'Plata o plomo to start. Cursed dice on rolls 6 and 14, the cane on 18, and every win pays 10% less. Nobody leaves early.', ev: { 6: 'cursed', 14: 'cursed', 18: 'cane' }, shortPay: .1, ride: 1 },
    mickey: { name: "Mickey O'Malley", rank: 'King of the Docks', act: 3, q: 5.5, rolls: 22, tier: 'boss', fac: 'omalley', rule: 'Brawls: double or nothing on rolls 4, 9, 14 and 19. Hardways pay 25% more. Nobody leaves early.', ev: { 4: 'double', 9: 'double', 14: 'double', 19: 'double' }, hardBoost: .25, ride: 1 },
    oyabun: { name: 'Oyabun Kurogane', rank: 'The Oyabun', act: 3, q: 5.5, rolls: 22, tier: 'boss', fac: 'kurogane', rule: 'No props. The wipe on rolls 6 and 16, the cane on 11, a crater all night. Bets never come down. Nobody leaves early.', ev: { 6: 'wipe', 11: 'cane', 16: 'wipe' }, noProps: 1, craters: 1, ride: 1 }
  };
  PEOPLE.don.fac = 'albanese';
  for (const k in PEOPLE) { const P = PEOPLE[k]; if (P.tier === 'boss') P.boss = 1 }
  // ---------- the five families: whoever owns the Golden Mile (and June's debt) this loop ----------
  // Each brings a house rule to every elite and boss table, and its own boss on the top floor.
  const FACTIONS = {
    albanese: { name: 'The Albanese Family', short: 'Albanese', boss: 'don', col: '#c01a2a', house: 'The vig', hdesc: 'The family takes 5% of every roll you win.' },
    volkov: { name: 'The Volkov Bratva', short: 'Bratva', boss: 'pakhan', col: '#3a7ad8', house: 'Cold war', hdesc: 'Every 7 rolled costs 15% of the table max.' },
    hermanos: { name: 'Los Hermanos', short: 'Hermanos', boss: 'patron', col: '#d8a01a', house: 'Plata o plomo', hdesc: 'Every table opens with an offer: silver (a table max in cash now, quota up 1.5 table maxes) or lead (one of your relics sits out the table).' },
    omalley: { name: "The O'Malley Crew", short: "O'Malley", boss: 'mickey', col: '#2aa84a', house: 'Brawl', hdesc: 'A fight breaks out on one random roll: double or nothing.' },
    kurogane: { name: 'The Kurogane-gumi', short: 'Kurogane', boss: 'oyabun', col: '#e8e8f0', house: 'Honor', hdesc: 'No paying up early, bets never come down, and a missed quota also costs your best relic.' }
  };
  const FAC_IDS = Object.keys(FACTIONS);
  function house(run, col, N) { // the family's rule, layered onto an elite or boss table
    const f = run.fac; if (!f || (col.tier !== 'elite' && col.tier !== 'boss')) return;
    col.house = f;
    if (f === 'albanese') col.tax = Math.max(col.tax || 0, .05);
    if (f === 'volkov') col.sevenTax = Math.max(col.sevenTax || 0, .15);
    if (f === 'omalley' && !Object.values(col.ev || {}).includes('double')) { col.ev = Object.assign({}, col.ev || {}); const free = []; for (let r = 3; r <= N - 2; r++) if (!col.ev[r]) free.push(r); if (free.length) col.ev[any(free)] = 'double' }
    if (f === 'kurogane') col.ride = 1;
  }
  // what the collectors' tricks do, for the screens
  const TRICKS = {
    cursed: ['Cursed dice', 'The dice are rolled twice and you get whichever result is worse for your bets, whatever side you bet.', 'Worse of two rolls.'],
    cane: ['The cane', 'After the dice land, the stickman knocks one die with his cane so it rolls again. If the new number is worse for your bets, it stands; if not, your roll stands. Take place bets down before a cane roll to limit the damage.', 'A die gets knocked.'],
    double: ['Double or nothing', 'Under 7, the collector sweeps every chip on the table. Over 7, your wins pay double. A 7 plays normally.', 'Under 7 swept, over 7 pays 2x.'],
    ride: ['Nobody leaves early', 'No paying up early: you play every roll. Bets that have been through a roll stay up until they win or lose. Bosses also want a piece of your lead: the table minimum rises to a quarter of your profit at the table (up to 4 table maxes). Bribes, Stall and The Fixer don\'t work on bosses.', 'Every roll is played.'],
    roulette: ['Russian roulette', 'One chamber in six is loaded. If the dice come up doubles, every chip on the table is swept. Anything else, your wins pay 1.5x.', 'Doubles sweep the table.'],
    wipe: ['The wipe', 'Before the dice fly, every place bet comes down. You get half back; the collector keeps the rest.', 'Place bets come down.'],
    craters: ['Craters', 'Numbers fall through the table. They can\'t be rolled or bet, and half of any bets there fall in with them; the other half come back to you.', 'Bets on them lose half.']
  };
  const ACTS = {}; for (const k in PEOPLE) { const P = PEOPLE[k], A = ACTS[P.act] = ACTS[P.act] || { easy: [], hard: [], elite: [] }; if (P.fac && P.fac !== 'albanese') continue; if (P.boss) A.boss = k; else A[P.tier].push(k) }
  // what each kind of table pays when you beat it: a pick, plus cash in table maxes
  const PRIZE = { easy: { pick: 'charm', marks: 2 }, hard: { pick: 'charm', marks: 3 }, elite: { pick: 'relic', marks: 5 }, boss: { pick: 'relic', marks: 8, n: 4 } };

  // ---------- charms: one use, and you can throw one away ----------
  // cost in table maxes for the current act. 'pre' = set up before a roll; 'armed' = waits for its moment
  const CHARMS = {
    peek: { name: 'Peek', cost: 0.2, when: 'pre', desc: 'See the first die of your next roll, then bet. Props and field stay on, under the prop limit.' },
    third: { name: 'Third Die', cost: 1.9, when: 'pre', desc: 'Next roll uses three dice; the best pair for your bets counts. Props and field are off.' },
    loaded: { name: 'Loaded Die', cost: 1.0, when: 'pre', pickFace: 1, desc: 'Pick a face: both dice show it three times as often for 3 rolls.' },
    nudge: { name: 'Nudge', cost: 1.3, when: 'armed', desc: 'If your next roll loses money, one die tips a pip to the best result.' },
    second: { name: 'Second Chance', cost: 0.8, when: 'armed', desc: 'If your next roll loses money, it is rolled again once.' },
    freeze: { name: 'Freeze', cost: 0.3, when: 'pre', desc: "Your next roll doesn't use up one of your rolls." },
    markup: { name: 'Markup', cost: 0.8, when: 'pre', desc: 'Line, odds and place wins on your next roll pay 75% more.' },
    jackpot: { name: 'Jackpot', cost: 0.9, when: 'pre', desc: 'Line, odds and place wins on your next roll pay 1.25x, 1.5x or 2.5x.' },
    mirror: { name: 'Mirror', cost: 1.8, when: 'armed', desc: 'The next time your line bets lose (pass, come, don\'t, and their odds), they come back instead.' },
    bribe: { name: 'Bribe', cost: 0.6, when: 'armed', desc: "Cancels the collector's next trick. Bosses don't take bribes." },
    paint: { name: 'Paint the Felt', cost: 0.45, when: 'pre', pickNum: 1, desc: "Pick a number. Next roll every place bet counts as that number, and a 7 doesn't take them down." },
    weighted: { name: 'Weighted Pips', cost: 1.7, when: 'pre', pickTotal: 1, desc: 'Pick a total. Your next roll lands on it about a third of the time. Props and field are off.' },
    advance: { name: 'Cash Advance', cost: 0, when: 'now', desc: '+2 table maxes in cash now; your next quota goes up by 2.5 table maxes.' },
    // unlocked over loops
    holy: { name: 'Holy Water', cost: 0.6, when: 'now', desc: 'Lifts your newest curse (Marked never lifts).' },
    quick: { name: 'Extra Roll', cost: 0.5, when: 'now', desc: '+2 overtime rolls at this table. Overtime: extra rolls you only get if you are still short of the quota when the regular rolls run out.' },
    hot: { name: 'Hot Hand', cost: 0.9, when: 'pre', desc: 'Your next 3 rolls: line, odds and place wins pay 40% more.' },
    crowd: { name: 'Crowd Pleaser', cost: 0.45, when: 'armed', desc: 'The next point you make also pays you a full table max.' },
    payoff: { name: 'Payoff', cost: 0.4, when: 'now', desc: "This table's quota drops by 20%." },
    hold7: { name: 'Hold the Seven', cost: 1.0, when: 'pre', rig: 1, desc: "Your next roll can't be a 7. Props and field are off." },
    evens: { name: 'Even Steven', cost: 1.6, when: 'pre', rig: 1, desc: 'Your next roll lands on an even total. Props and field are off.' },
    snake: { name: 'Snake Bite', cost: 0.3, when: 'pre', desc: 'If your next roll is 2, 3 or 12, it pays you 3 table maxes.' },
    coldfeet: { name: 'Cold Feet', cost: 0.3, when: 'pre', desc: 'If your next roll is a 7, it pays you 2 table maxes.' },
    iou: { name: 'IOU', cost: 0, when: 'now', desc: '+1 table max in cash now; your next quota goes up by 1.2 table maxes.' },
    stall: { name: 'Stall', cost: 0.3, when: 'now', desc: "The collector's next trick comes 3 rolls later (or not at all, if the table's over by then)." },
    cooler: { name: 'Cooler', cost: 0.5, when: 'pre', desc: "If your next roll is a 7, your place bets stay up." },
    twofer: { name: 'Two-Fer', cost: 0.6, when: 'pre', desc: 'Hardway and prop wins on your next roll pay 50% more.' },
    hush: { name: 'Hush Money', cost: 0.5, when: 'now', desc: 'Reputation -1: every later quota goes back down.' },
    toke: { name: 'Toke the Dealer', cost: 0.2, when: 'now', desc: 'Tip a third of the table max from your bankroll for ◆2 Markers.' },
    smoke: { name: 'Smoke Bomb', cost: 0.3, when: 'now', desc: 'The craters move to numbers you have no bets on.' }
  };

  // ---------- relics: last the run. Most of them reward one way of betting ----------
  const RELICS = {
    // line and odds
    oddsman: { name: 'Odds Man', tag: 'Line', cost: 1.4, desc: 'Odds up to 4x (normally 2x); odds wins pay 25% more.' },
    frontline: { name: 'Front Line', tag: 'Line', cost: 1.4, desc: 'Pass and come naturals (7 or 11) pay 3 to 2.' },
    streak: { name: 'Hot Streak', tag: 'Line', cost: 1.5, desc: 'Pass, come and odds wins pay 20% more, plus 20% more for every point you have made at this table.' },
    // place
    sixeight: { name: 'Six-Eight Special', tag: 'Place', cost: 1.3, desc: 'Place 6 and 8 pay 3 to 2 instead of 7 to 6.' },
    press: { name: 'Pressing Hand', tag: 'Place', cost: 1.4, desc: 'Place bets go up to 2x the table max and pay 10% more, and a winning place bet presses itself up by a quarter of its payout, free.' },
    inside: { name: 'Inside Man', tag: 'Place', cost: 1.1, desc: 'Each place win pays a bonus of 5% of everything you have placed.' },
    // hardways
    rabbit: { name: "Rabbit's Foot", tag: 'Hard', cost: .9, desc: 'Hardways pay 50% more.' },
    charmer: { name: 'Snake Charmer', tag: 'Hard', cost: 1.3, desc: 'Hardways only lose to a 7, not the easy way.' },
    pairup: { name: 'Pair Up', tag: 'Hard', cost: .8, desc: 'Every pair rolled pays 60% of each hardway bet you have up.' },
    // don't side
    contrarian: { name: 'Contrarian', tag: "Don't", cost: 1.3, desc: "Don't pass and don't come wins pay 40% more." },
    laylow: { name: 'Lay Low', tag: "Don't", cost: .9, desc: 'Lay odds pay 25% more.' },
    cold: { name: 'Cold Table', tag: "Don't", cost: 1.2, desc: "Don't wins and lay odds pay 15% more, plus 15% more for every seven-out at this table." },
    // field and props
    grandpa: { name: "Grandpa's Field", tag: 'Field', cost: .8, desc: 'Field pays 3x on 2, 4x on 12 and 2x on 11, and takes bets up to half the table max.' },
    propmaster: { name: 'Prop Master', tag: 'Props', cost: .8, desc: 'Prop and field limit doubled; props pay 40% more.' },
    yo: { name: 'Yo Fever', tag: 'Props', cost: .7, desc: 'Every 11 rolled pays you a full table max.' },
    // everything else
    watch: { name: 'Pocket Watch', tag: 'Any', cost: 0.5, desc: '+2 overtime rolls at every table. Overtime: extra rolls you only get if you are still short of the quota when the regular rolls run out.' },
    tongue: { name: 'Silver Tongue', tag: 'Any', cost: 0.7, desc: 'Every quota is 15% smaller.' },
    comp: { name: 'Comp Card', tag: 'Any', cost: .5, desc: 'The back room is 25% off.' },
    wallet: { name: 'Fat Wallet', tag: 'Any', cost: .6, desc: '+1 charm slot.' },
    coin: { name: 'Lucky Coin', tag: 'Any', cost: 1.3, desc: '1 in 8 winning rolls pay double (line, odds and place bets).' },
    ledger: { name: "Lenny's Ledger", tag: 'Any', cost: .7, desc: 'After each table, earn 5% interest on your bank (up to half a table max).' },
    tally: { name: 'Tally Marks', tag: 'Any', cost: 1.3, desc: 'Every collector you pay adds +4% to all your wins for the rest of the run.' },
    // ---- unlocked over loops ----
    sevens: { name: 'Seven Heaven', tag: 'Line', cost: 0.8, desc: 'A come-out 7 or 11 that wins your pass line also pays you half the table max.' },
    comeback: { name: 'Comeback Kid', tag: 'Line', cost: 1.1, desc: 'Come bets pay 30% more, naturals and points alike.' },
    freeodds: { name: 'Free Odds', tag: 'Line', cost: 1.1, desc: 'The first time your odds lose at each table, you get half of them back.' },
    sweet: { name: 'Sweet Spot', tag: 'Line', cost: 0.8, desc: 'Making a point of 6 or 8 pays you 80% of the table max.' },
    outside: { name: 'Long Shot', tag: 'Line', cost: 0.8, desc: 'Making a point of 4 or 10 pays you a full table max.' },
    across: { name: 'Across the Board', tag: 'Place', cost: 0.9, desc: 'With 4 or more numbers placed, place wins pay 30% more.' },
    trueodds: { name: 'True Odds', tag: 'Place', cost: 0.7, desc: 'Place bets pay true odds: 2 to 1 on 4 and 10, 3 to 2 on 5 and 9, 6 to 5 on 6 and 8.' },
    regress: { name: 'First Blood', tag: 'Place', cost: 1.2, desc: 'The first place win at every table pays double.' },
    insurance: { name: 'Seven Insurance', tag: 'Place', cost: .9, desc: 'When a 7 takes your place bets, a quarter of them comes back.' },
    hardluck: { name: 'Hard Luck', tag: 'Hard', cost: .8, desc: 'Hardways that lose come back half.' },
    hardsell: { name: 'Hard Sell', tag: 'Hard', cost: .7, desc: 'Hardways pay two more: 9 to 1 on 4 and 10, 11 to 1 on 6 and 8.' },
    doubles: { name: 'Double Vision', tag: 'Hard', cost: .8, desc: 'Every pair rolled pays you 20% of the table max.' },
    barnone: { name: 'Bar None', tag: "Don't", cost: 0.6, desc: "A come-out 12 wins your don't pass instead of pushing, and come-out 2s and 3s pay it double." },
    wally: { name: 'Wrong Way Wally', tag: "Don't", cost: 1.1, desc: "Every 7 rolled pays a bonus of 8% of everything on the don't side." },
    snakeeyes: { name: 'Snake Eyes', tag: "Don't", cost: 0.6, desc: "A come-out 2 or 3 pays your don't pass double." },
    fieldday: { name: 'Field Day', tag: 'Field', cost: 0.6, desc: 'The field wins on 5 too.' },
    horn: { name: 'Horn Blower', tag: 'Props', cost: .7, desc: 'Every 2, 3, 11 or 12 rolled pays you 25% of the table max.' },
    redalert: { name: 'Red Alert', tag: 'Props', cost: 0.4, desc: 'Any 7 pays 6 to 1 instead of 4 to 1.' },
    pawn: { name: 'Pawn Ticket', tag: 'Any', cost: .5, desc: 'Lenny buys your charms back at full price.' },
    club: { name: "Players' Club", tag: 'Any', cost: 0.7, desc: "+1 overtime roll at every table, and one more relic in Lenny's back room. Overtime: extra rolls you only get if you are still short of the quota when the regular rolls run out." },
    cushion: { name: 'Cushion', tag: 'Any', cost: 1.0, desc: 'Your first losing roll at every table loses a quarter less.' },
    fixer: { name: 'The Fixer', tag: 'Any', cost: 0.6, desc: "The collector's first trick at every table never happens (not at boss tables)." },
    rainy: { name: 'Rainy Day Fund', tag: 'Any', cost: 0.6, desc: 'After each table, if your bank is under 5 table maxes, you get 1 table max.' },
    glove: { name: 'Golden Glove', tag: 'Any', cost: 1.0, desc: 'Your first roll at every table is rolled twice; the better one counts.' },
    luckydice: { name: 'Lucky Dice', tag: 'Any', cost: 1.3, desc: 'Twice per run, a seven-out is rolled again.' },
    sharp: { name: 'Card Sharp', tag: 'Any', cost: .7, desc: 'Charms cost 30% less, and charm rewards show 4 choices.' },
    rosary: { name: "Grandma's Rosary", tag: 'Any', cost: 0.5, desc: 'Cursed dice and the cane only work half the time.' },
    oldtimer: { name: 'Old Timer', tag: 'Any', cost: .6, desc: 'Relic rewards show 4 choices.' },
    rapport: { name: 'Good Rapport', tag: 'Any', cost: 0.6, desc: "Word gets around slower: reputation raises quotas half as much, and your relics don't raise them at all." },
    highroller: { name: 'High Roller', tag: 'Any', cost: 1.3, desc: 'Table max and prop limit +50%; quotas +10%.' },
    recycler: { name: 'Recycler', tag: 'Any', cost: 1.0, desc: "1 in 3 charms isn't used up." },
    lastcall: { name: 'Last Call', tag: 'Any', cost: .9, desc: 'Your last 4 rolls at every table: wins pay 40% more.' },
    opener: { name: 'Strong Opener', tag: 'Any', cost: .9, desc: 'Your first 3 rolls at every table: wins pay 40% more.' },
    dejavu: { name: 'Déjà Vu', tag: 'Any', cost: 1.3, desc: "Twice per run, a roll that loses you money didn't happen: it's rolled again." },
    // ---- stage 3: new mechanics ----
    railbird: { name: 'Rail Bird', tag: 'Line', cost: 0.9, desc: 'Every point you make pays 15% of the table max and adds an overtime roll (up to 3 per table). Overtime: extra rolls you only get if you are still short of the quota when the regular rolls run out.' },
    chaser: { name: 'Point Chaser', tag: 'Line', cost: 0.8, desc: 'A pass line point made within 3 rolls of being set pays a full table max.' },
    ironcross: { name: 'Iron Cross', tag: 'Field', cost: 0.7, desc: 'With the 5, 6 and 8 all placed, your field bet never loses on a 5, 6 or 8.' },
    cup: { name: 'Loaded Cup', tag: 'Hard', cost: 0.9, desc: 'Pairs come up a little more often: about 1 roll in 5 instead of 1 in 6. Careful at the Russian roulette table.' },
    darkhorse: { name: 'Dark Horse', tag: "Don't", cost: 0.7, desc: "Don't come bets that travel to the 4 or 10 pay double." },
    earlybird: { name: 'Early Bird', tag: 'Any', cost: 0.6, desc: 'Paying up early never gets you talked about: no reputation from leaving early.' },
    pension: { name: 'Pension', tag: 'Any', cost: 0.5, desc: 'Every table you leave clean (no reputation) pays ◆1 extra Marker.' },
    brass: { name: 'Brass Knuckles', tag: 'Any', cost: 0.6, desc: 'Double or nothing and Russian roulette only sweep half the chips on the table; the rest come back to you.' },
    samovar: { name: 'Samovar', tag: 'Any', cost: 0.4, desc: 'Sevens never cost you a tax (Ice Cold, Cold War, the Pakhan).' },
    luckycat: { name: 'Lucky Cat', tag: 'Any', cost: 0.4, desc: "Family rules never take your relics: Kurogane honor costs nothing, and plomo raises the quota instead of benching one." },
    ring: { name: 'Wedding Ring', tag: 'Any', cost: 0, desc: 'Once, it covers a missed quota. Then it is gone.' },
    photo: { name: "June's Photo", tag: 'Any', cost: 0, desc: 'Every point you make pays 20% of the table max.' }
  };
  const ALL_RELICS = Object.keys(RELICS).filter(k => k !== 'ring' && k !== 'photo');
  // rarity: strong things show up less often and cost more. RARITY overrides come from the balance sims.
  const RARITY = {};
  for (const k of ['press', 'tally', 'cold', 'across', 'insurance', 'regress', 'cushion', 'oddsman', 'coin', 'streak', 'inside']) RARITY[k] = 'rare';
  for (const k of ['railbird', 'brass', 'pension', 'chaser', 'earlybird']) RARITY[k] = 'uncommon'; RARITY.cup = 'rare';
  for (const k of ['wally', 'hardluck', 'sixeight', 'luckydice', 'laylow', 'frontline', 'dejavu', 'lastcall', 'contrarian', 'watch', 'freeodds', 'charmer', 'sevens', 'opener', 'highroller', 'wallet', 'glove']) RARITY[k] = 'uncommon';
  for (const k of ['third', 'mirror', 'weighted', 'evens']) RARITY[k] = 'rare';
  for (const k of ['nudge', 'hold7', 'loaded', 'jackpot', 'second', 'markup', 'hot', 'payoff', 'holy']) RARITY[k] = 'uncommon';
  const rarDefault = k => RELICS[k] || CHARMS[k] ? 'common' : 'common';
  const rarOf = k => RARITY[k] || 'common';
  const MK = { relic: { common: 6, uncommon: 9, rare: 13 }, charm: { common: 3, uncommon: 4, rare: 6 } };
  const ODDS = { normal: { common: .6, uncommon: .3, rare: .1 }, elite: { common: .4, uncommon: .4, rare: .2 }, boss: { common: 0, uncommon: .5, rare: .5 }, shop: { common: .5, uncommon: .35, rare: .15 } };
  // n different items from a pool, each one's rarity rolled with these odds
  function draw(pool, n, odds) { pool = pool.slice(); const out = []; while (out.length < n && pool.length) { const by = r => pool.filter(k => rarOf(k) === r); let x = R(), want = 'common'; for (const r of ['common', 'uncommon', 'rare']) { if ((x -= odds[r]) < 0) { want = r; break } } const tier = [want, 'uncommon', 'common', 'rare'].find(r => by(r).length); const k = any(by(tier)); out.push(k); pool.splice(pool.indexOf(k), 1) } return out }
  const markPrice = it => MK[it.type][rarOf(it.k)];
  const open = (run, k) => !(run.locked && run.locked.includes(k)); // locked items stay out of every pool until a loop unlocks them
  const relicPool = run => ALL_RELICS.filter(k => open(run, k) && !has(run, k)), charmPool = (run, skip = []) => Object.keys(CHARMS).filter(k => open(run, k) && !skip.includes(k));

  // ---------- curses ----------
  const CURSES = {
    marked: { name: 'Marked', desc: 'Permanent. Miss another quota and it is over.' },
    audit: { name: 'Audited', desc: '10% of every win goes to the house.' },
    heat: { name: 'Heat', desc: 'Table max is 25% lower.' },
    cold: { name: 'Cold Dice', desc: 'Hardways never hit.' },
    jinx: { name: 'Jinxed', desc: 'Your first roll at every table is cursed: rolled twice, the worse one counts.' },
    shakes: { name: 'The Shakes', desc: 'Two fewer rolls at every table.' },
    greedy: { name: 'Interest Hike', desc: 'Every quota is 15% bigger.' },
    package: { name: "Vito's Package", desc: "Something heavy in your coat: 1 fewer roll at every table. Nothing lifts it. Deliver it to Lenny's back room in the next act." }
  };
  const BAD = ['audit', 'heat', 'cold', 'jinx', 'shakes', 'greedy'];

  // ---------- run ----------
  const has = (run, k) => run.relics.includes(k), cursed = (run, k) => run.curses.includes(k);
  const slots = run => 3 + (has(run, 'wallet') ? 1 : 0) + (run.slotBonus || 0) + ((run.up || {}).pocket || 0);
  function newRun(locked, fac) { const run = { fac: fac || 'albanese', act: 1, map: null, at: null, regs: 0, next: {}, actRolls: 0, seenEv: [], bank: START, marks: 3, up: {}, plus: [], stage: 0, relics: ['ring'], curses: [], charms: ['peek', 'markup'], faced: [], extra: 0, paid: 0, rolls: 0, best: START, over: null, rep: 0, misses: 0, used: 0, locked: locked || [] }; run.map = genMap(1); return run }
  const M = (run, col) => Math.round(MAX[col.act] * (col.maxMul || 1) * (cursed(run, 'heat') ? .75 : 1) * (has(run, 'highroller') ? 1.5 : 1) / MIN) * MIN;
  const tableMax = M, propMax = (run, col) => Math.max(MIN, Math.round(M(run, col) * PROP_SHARE * (has(run, 'propmaster') ? 2 : 1) / 100) * 100);
  // word gets around: paying a collector fast earns a reputation (rep), and a big relic collection is noticed too
  const buildRelics = run => run.relics.filter(k => k !== 'ring' && k !== 'photo').length;
  const heatOf = run => Math.min(1.6, has(run, 'rapport') ? 1 + .04 * (run.rep || 0) : 1 + .08 * (run.rep || 0) + .03 * Math.max(0, buildRelics(run) - 3));
  const quotaOf = (run, col) => r500((col.q * QS * MAX[col.act] * heatOf(run) * (has(run, 'highroller') ? 1.1 : 1) * (has(run, 'tongue') ? .85 : 1) * (cursed(run, 'greedy') ? 1.15 : 1)) + run.extra);
  const rollsOf = (run, col) => col.rolls - (cursed(run, 'shakes') ? 2 : 0) - (cursed(run, 'package') ? 1 : 0);
  const otOf = run => (run.actRolls || 0) + (has(run, 'watch') ? 2 : 0) + (has(run, 'club') ? 1 : 0);
  // a table is over when the regular rolls are gone, unless you're short and still have overtime
  const tableOver = (rd, s) => rd.n >= rd.N && (profit(rd, s) >= rd.quota || rd.n >= rd.N + (rd.ot || 0));
  // ---------- the map: Slay the Spire style. 7 rows of rooms, branching paths, the boss on top ----------
  const ROWS = 7, COLS = 7;
  function genMap(act) {
    const nodes = {}, id = (r, c) => r + '-' + c, edges = [];
    const add = (r, c) => nodes[id(r, c)] = nodes[id(r, c)] || { id: id(r, c), r, c, type: null, next: [] };
    const starts = shuffle([0, 1, 2, 3, 4, 5, 6]);
    for (let p = 0; p < 7; p++) {
      let c = p < 2 ? starts[p] : starts[Math.floor(R() * 7)]; add(0, c);
      for (let r = 0; r < ROWS - 1; r++) {
        const opts = shuffle([-1, 0, 1]).map(d => c + d).filter(x => x >= 0 && x < COLS);
        // no crossing paths: an edge c->x crosses an edge a->b on the same row if they swap sides
        const ok = x => !edges.some(([er, a, b]) => er === r && ((a < c && b > x) || (a > c && b < x)));
        const nx = opts.find(ok); const to = nx === undefined ? c : nx; edges.push([r, c, to]);
        add(r + 1, to); const n = nodes[id(r, c)]; if (!n.next.includes(id(r + 1, to))) n.next.push(id(r + 1, to)); c = to;
      }
    }
    // extra branches: link to a neighbouring room on the next row when it doesn't cross another path
    for (const n of Object.values(nodes)) { if (n.r >= ROWS - 1 || R() > .45) continue; for (const d of shuffle([-1, 1])) { const to = n.c + d, t = nodes[id(n.r + 1, to)]; if (!t || n.next.includes(t.id)) continue;
      if (edges.some(([er, a, b]) => er === n.r && ((a < n.c && b > to) || (a > n.c && b < to)))) continue; n.next.push(t.id); edges.push([n.r, n.c, to]); break } }
    const boss = { id: 'boss', r: ROWS, c: 3, type: 'boss', next: [] }; nodes.boss = boss;
    for (const n of Object.values(nodes)) if (n.r === ROWS - 1) n.next = ['boss'];
    // room types: first row collectors, last row Room 412, elites from row 2, no two of the same special in a row
    const parents = n => Object.values(nodes).filter(p => p.next.includes(n.id));
    const rows = [...Array(ROWS).keys()];
    for (const r of rows) { const seen = {}; for (const n of shuffle(Object.values(nodes).filter(n => n.r === r))) {
      if (r === 0) { n.type = 'fight'; continue } if (r === ROWS - 1) { n.type = 'rest'; continue }
      const bag = []; const w = { fight: 40, event: 24, elite: r >= 2 ? 13 : 0, shop: 16, rest: r >= 2 && r <= ROWS - 3 ? 8 : 0 };
      // spread specials out: each one already in this row makes another one here much less likely
      for (const [t, k] of Object.entries(w)) { const n = Math.round(k * (t === 'fight' ? 1 : Math.pow(.3, seen[t] || 0))); for (let i = 0; i < n; i++) bag.push(t) }
      let t; for (let tries = 0; tries < 20; tries++) { t = any(bag); if (t === 'fight' || t === 'event' || !parents(n).some(p => p.type === t)) break }
      n.type = t; seen[t] = (seen[t] || 0) + 1;
    } }
    const mid = Object.values(nodes).filter(n => n.r >= 2 && n.r <= ROWS - 2);
    for (const [need, k] of [['elite', 1], ['shop', 2]]) while (mid.filter(n => n.type === need).length < k) { const f = mid.filter(n => n.type === 'fight' || n.type === 'event'); if (!f.length) break; any(f).type = need }
    return { act, nodes };
  }
  // where you can go from here
  const choices = run => run.at ? run.map.nodes[run.at].next.map(k => run.map.nodes[k]) : Object.values(run.map.nodes).filter(n => n.r === 0);
  // who sits at a table: easy for your first 3 collectors in an act, hard after that
  function encounter(run, node) {
    const A = ACTS[run.act]; if (node.type === 'boss') return { id: run.act === 3 && run.fac ? FACTIONS[run.fac].boss : A.boss, tier: 'boss' };
    if (node.type === 'elite') { const pool = A.elite.filter(k => !run.faced.includes(k)); return { id: any(pool.length ? pool : A.elite), tier: 'elite' } }
    const tier = run.regs < 3 ? 'easy' : 'hard', pool = A[tier].filter(k => !run.faced.includes(k)), alt = A.hard.filter(k => !run.faced.includes(k));
    const from = pool.length ? pool : alt.length ? alt : A[tier]; let t = R() * from.reduce((a, k) => a + (PEOPLE[k].rare || 1), 0); for (const k of from) if ((t -= PEOPLE[k].rare || 1) < 0) return { id: k, tier }; return { id: from[0], tier };
  }
  function moveTo(run, id) { run.at = id; return run.map.nodes[id] }
  function newRound(run, id, reward) {
    const col = Object.assign({ id }, PEOPLE[id]), N = Math.max(4, rollsOf(run, col) + (run.next.rolls || 0)); house(run, col, N); const rd = { col, reward: reward || col.tier, N, ot: otOf(run), tmin: tableMin(run, col), n: 0, start: run.bank, quota: quotaOf(run, col), fx: {}, loaded: null, events: {}, craters: [], streak: 0, cold: 0, wins: 0, peek: null, log: [] };
    for (const [r, k] of Object.entries(col.ev || {})) if (+r <= N) rd.events[r] = k;
    if (cursed(run, 'jinx') && !rd.events[1]) rd.events[1] = 'cursed';
    if (col.craters) rd.craters = pickCraters(col.craters); rd.craterNew = rd.craters.slice(); if (col.house === 'hermanos') rd.offer = 1;
    if (run.next.fix && col.tier !== 'boss') rd.events = {}; if (col.tier !== 'boss' && col.tier !== 'elite' && !run.faced.includes(id)) run.regs++; run.next = {};
    if (has(run, 'fixer') && col.tier !== 'boss') { const first = Object.keys(rd.events).map(Number).sort((a, b) => a - b)[0]; if (first) { delete rd.events[first]; rd.fixed = first } }
    run.faced.push(id); return rd;
  }
  const pickCraters = n => shuffle([4, 5, 6, 8, 9, 10]).slice(0, n).sort((a, b) => a - b);

  // ---------- dice ----------
  const d6w = w => { let t = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 6; i++) if ((t -= w[i]) < 0) return i + 1; return 6 };
  function natural(rd) { const w = [1, 1, 1, 1, 1, 1]; if (rd.loaded) w[rd.loaded.face - 1] = 3; return [d6w(w), d6w(w)] }
  const SEVENS = [[1, 6], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1]];
  const dry = (s, d) => { const c = JSON.parse(JSON.stringify(s)); return settlePlay(c, d[0], d[1]) }; // what these dice would pay, without paying it
  const variants = d => { const o = []; for (let i = 0; i < 2; i++) for (let v = 1; v <= 6; v++) if (v !== d[i]) { const x = d.slice(); x[i] = v; o.push(x) } return o };
  const nudges = d => { const o = []; for (let i = 0; i < 2; i++) for (const k of [-1, 1]) { const v = d[i] + k; if (v >= 1 && v <= 6) { const x = d.slice(); x[i] = v; o.push(x) } } return o };
  // Decide the next roll. Returns { d, rigged, notes, trick }. Rigged rolls take the props and field off first.
  function pick(run, rd, s) {
    const notes = []; let d, glove = null, rigged = false, trick = rd.events[rd.n + 1] || null;
    if (trick && rd.fx.bribe && rd.col.tier === 'boss') notes.push(rd.col.name + " doesn't take bribes.");
    else if (trick && rd.fx.bribe) { notes.push('The bribe works: no ' + (trick === 'double' ? 'double or nothing' : trick) + ' this time.'); delete rd.fx.bribe; trick = null }
    if (trick === 'wipe') { let back = 0; for (const n in s.place) { back += s.place[n] / 2; delete s.place[n] } if (back) { s.bank = r2(s.bank + back); notes.push('The wipe: your place bets come down. You get ' + money(back) + ' back.') } trick = null }
    if (rd.peek) { d = rd.peek; rd.peek = null }
    else if (rd.fx.hold7 || rd.fx.evens) { const ok = x => rd.fx.hold7 ? x[0] + x[1] !== 7 : (x[0] + x[1]) % 2 === 0; do d = natural(rd); while (!ok(d)); delete rd.fx.hold7; delete rd.fx.evens; rigged = true }
    else if (rd.fx.weighted) { const t = rd.fx.weighted; delete rd.fx.weighted; d = R() < 1 / 3 ? any(combos(t)) : natural(rd); rigged = true }
    else { d = natural(rd); if (has(run, 'cup') && R() < .04) { const v = 1 + Math.floor(R() * 6); d = [v, v] } if (has(run, 'glove') && rd.n === 0 && !trick) { const e = natural(rd); if (dry(s, e) > dry(s, d)) { glove = d.slice(); d = e; notes.push('Golden Glove: the better of two.') } } const g = grace(run, rd, s); if (g && R() < g) { for (let i = run.stage <= 2 ? 4 : g > .5 ? 2 : 1; i--;) { const e = natural(rd); if (dry(s, e) > dry(s, d)) d = e } rd.luck = (rd.luck || 0) + 1 } }
    if (rd.fx.third) { delete rd.fx.third; rigged = true; const c = natural(rd)[0], o = [[d[0], d[1]], [d[0], c], [d[1], c]]; let hi = -1e18; for (const x of o) { const n = dry(strip(s), x); if (n > hi) { hi = n; d = x } } notes.push('Third die: ' + c + '. You keep ' + d.join(' + ') + '.') }
    if ((trick === 'cursed' || trick === 'cane') && has(run, 'rosary') && rd.col.tier !== 'boss' && R() < .5) { notes.push("Grandma's Rosary: the " + (trick === 'cane' ? 'cane misses' : 'curse fails') + '.'); trick = null }
    if (trick === 'cursed') { const e = natural(rd); if (dry(s, e) < dry(s, d)) d = e; notes.push('Cursed dice: rolled twice, the worse one counts.'); rigged = false }
    let cane = null; if (trick === 'cane') { const i = R() < .5 ? 0 : 1, x = d.slice(); x[i] = 1 + Math.floor(R() * 6); if (dry(s, x) < dry(s, d)) { notes.push('The cane knocks a die: ' + d.join(' + ') + ' becomes ' + x.join(' + ') + '.'); cane = { pre: d.slice(), i, to: x.slice() }; d = x } else notes.push('The cane knocks a die, but it lands no worse for you.') }
    if (rd.fx.nudge && dry(rigged ? strip(s) : s, d) < 0) { delete rd.fx.nudge; let hi = dry(rigged ? strip(s) : s, d), b = d; for (const x of nudges(d)) { const n = dry(rigged ? strip(s) : s, x); if (n > hi) { hi = n; b = x } } if (b !== d) notes.push('Nudge: ' + d.join(' + ') + ' tips to ' + b.join(' + ') + '.'); d = b }
    let rr = glove ? { pre: glove, why: 'GOLDEN GLOVE' } : null; const again = why => { if (!rr) rr = { pre: d.slice(), why }; else rr.why = why; d = natural(rd) };
    if (rd.fx.second && dry(rigged ? strip(s) : s, d) < 0) { delete rd.fx.second; notes.push('Second chance: ' + d.join(' + ') + ' is rolled again.'); again('SECOND CHANCE') }
    if (has(run, 'dejavu') && (run.dv || 0) < 2 && dry(rigged ? strip(s) : s, d) < 0) { run.dv = (run.dv || 0) + 1; notes.push('Déjà vu: ' + d.join(' + ') + ' never happened.'); again('DÉJÀ VU') }
    if (has(run, 'luckydice') && (run.lucky || 0) < 2 && s.point && d[0] + d[1] === 7) { run.lucky = (run.lucky || 0) + 1; notes.push('Lucky Dice: the seven-out is rolled again' + (run.lucky >= 2 ? '. That was its last.' : '. Once more left.')); again('LUCKY DICE') }
    if (rd.loaded) { rd.loaded.left--; if (rd.loaded.left <= 0) rd.loaded = null }
    // a cratered number can't be rolled at all
    let guard = 0; while (rd.craters.includes(d[0] + d[1]) && guard++ < 50) d = natural(rd);
    if (cane && (d[0] !== cane.to[0] || d[1] !== cane.to[1])) cane = null;
    if (rr && (cane || (rr.pre[0] === d[0] && rr.pre[1] === d[1]))) rr = null;
    return { d, rigged, notes, trick, cane, reroll: rr };
  }
  // Beginner's luck (hidden): on the first two tables, when you're behind pace, some rolls are quietly
  // taken as the better of two for your bets. The further behind, the more often. Never on trick rolls.
  const GRACE = [1, 1, 1, .7];
  function grace(run, rd, s) {
    const st = run.stage; if (st > 3 || run.act > 1 || (st >= 3 && rd.col.tier !== 'easy') || rd.col.tier === 'boss' || !onPlay(s)) return 0; const left = rd.N - rd.n, need = rd.quota - profit(rd, s); if (need <= 0 || left <= 0) return 0;
    const pace = need / (left * M(run, rd.col));
    if (st <= 2) return left <= 5 ? 1 : Math.min(.97, Math.max(.45, (pace - .01) * 5)); // first two tables: very hard to miss
    return GRACE[st] * Math.min(.9, Math.max(0, (pace - .04) * 2.6));
  }
  function combos(t) { const o = []; for (let a = 1; a <= 6; a++) { const b = t - a; if (b >= 1 && b <= 6) o.push([a, b]) } return o }
  const strip = s => Object.assign(JSON.parse(JSON.stringify(s)), { props: {}, field: 0 });

  // ---------- after the engine pays the roll ----------
  const CAT = k => /^(pass|dp|come|dc|cf\d+|dcp\d+)$/.test(k) ? 'line' : /^(po|co\d+|dpo|dlo\d+)$/.test(k) ? 'odds' : /^pl\d/.test(k) ? 'place' : /^h(4|6|8|10)$/.test(k) ? 'hard' : k === 'field' ? 'field' : /^(small|tall|all)$/.test(k) ? 'ats' : 'prop';
  const DONT = k => /^(dp|dc|dcp\d+)$/.test(k), LAY = k => /^(dpo|dlo\d+)$/.test(k);
  // Relics, charms, curses and the collector's rules, as money on top of (or taken from) what the casino paid.
  // pend: the engine's list of what happened to each bet. Returns { bonus, lines:[{t, amt}] } and changes s.
  function adjust(run, rd, s, a, b, pt, pend, net, trick) {
    const t = a + b, col = rd.col, mm = M(run, col), lines = []; let bonus = 0; const add = (amt, text) => { amt = r2(amt); if (Math.abs(amt) >= .5) { bonus += amt; lines.push({ t: text, amt }) } };
    const win = o => o.kind === 'win' || o.kind === 'won';
    const pointMade = !!pt && t === pt, sevenOut = !!pt && t === 7;
    // multipliers
    let base = 0; const byCat = {}; for (const o of pend) if (win(o)) { const w = o.amt * o.pay, c = CAT(o.key); byCat[c] = (byCat[c] || 0) + w; base += w; o.w = w; o.cat = c }
    const core = o => o.cat === 'line' || o.cat === 'odds' || o.cat === 'place';
    const cp = col.fac ? .5 : 1, boost = x => 1 + (x - 1) * cp; let m = 1; if (rd.fx.markup) m *= boost(1.75); if (rd.fx.hot) m *= boost(1.4); if (has(run, 'lastcall') && rd.n >= rd.N - 4) m *= 1.4; if (has(run, 'opener') && rd.n < 3) m *= 1.4; if (rd.fx.jackpot) m *= boost(rd.fx.jackpot); if (trick === 'double' && t > 7) m *= 2; if (trick === 'roulette' && a !== b) m *= 1.5;
    if (has(run, 'coin') && base > 0 && R() < 1 / 8) { m *= 2; lines.push({ t: 'Lucky Coin!', amt: 0 }) }
    const tally = has(run, 'tally') ? 1 + .04 * run.paid : 1;
    for (const o of pend) { if (!win(o)) continue; let k = core(o) ? m : 1;
      if (has(run, 'oddsman') && o.cat === 'odds' && !LAY(o.key)) k *= 1.25;
      if (has(run, 'streak') && (o.cat === 'line' || o.cat === 'odds') && !DONT(o.key) && !LAY(o.key)) k *= 1.2 + .2 * (rd.made || 0);
      if (has(run, 'contrarian') && DONT(o.key)) k *= 1.4;
      if (has(run, 'laylow') && LAY(o.key)) k *= 1.25;
      if (has(run, 'cold') && (DONT(o.key) || LAY(o.key))) k *= 1.15 + .15 * rd.cold;
      if (has(run, 'rabbit') && o.cat === 'hard') k *= 1.5;
      if (has(run, 'press') && o.cat === 'place') k *= 1.1;
      if (DONT(o.key)) k *= 1 + DONT_BONUS;
      if ((run.up || {}).felt && o.cat === 'line') k *= 1 + .06 * run.up.felt;
      if (has(run, 'comeback') && (o.key === 'come' || /^cf\d/.test(o.key))) k *= 1.3;
      if (has(run, 'across') && o.cat === 'place' && Object.keys(rd.prePlace || {}).filter(n => rd.prePlace[n]).length >= 4) k *= 1.3;
      if (has(run, 'propmaster') && o.cat === 'prop') k *= 1.4;
      if (col.hot && (o.cat === 'prop' || o.cat === 'field')) k *= 1 + col.hot;
      if (col.hardBoost && o.cat === 'hard') k *= 1 + col.hardBoost;
      k *= tally;
      if (k !== 1) add(o.w * (k - 1), label(o.key) + ' x' + (+k.toFixed(2)));
    }
    // payout changes
    for (const o of pend) { if (!win(o)) continue;
      if (has(run, 'sixeight') && (o.key === 'pl6' || o.key === 'pl8') && !col.shortPay) add(o.amt * (1.5 - 7 / 6), 'Six-Eight Special');
      if (has(run, 'frontline') && (o.key === 'pass' || o.key === 'come') && (t === 7 || t === 11) && (o.key === 'come' || !pt)) add(o.amt * .5, 'Front Line');
      if (has(run, 'grandpa') && o.key === 'field' && (t === 2 || t === 12 || t === 11)) add(o.amt, "Grandpa's Field");
      if (col.evenOdds && o.cat === 'odds') add(-(o.w - o.amt), 'Cooked books');
      if (col.shortPay) add(-o.w * col.shortPay, 'Short pay');
      if (has(run, 'press') && o.cat === 'place' && s.place[o.key.slice(2)] !== undefined) { const n = o.key.slice(2), up = Math.min(Math.round(o.w * .25 / 100) * 100, mm * 2 - s.place[n]); if (up > 0) { s.place[n] = r2(s.place[n] + up); lines.push({ t: 'Pressed ' + n + ' +$' + Math.round(up).toLocaleString(), amt: 0 }) } }
      if (has(run, 'trueodds') && o.cat === 'place' && !col.shortPay) { const n = +o.key.slice(2), tp = { 4: 2, 10: 2, 5: 1.5, 9: 1.5, 6: 1.2, 8: 1.2 }[n]; if (tp && tp > PP[n]) add(o.amt * (tp - PP[n]), 'True odds ' + n) }
      if (has(run, 'regress') && o.cat === 'place' && !rd.regress) { rd.regress = 1; add(o.w, 'First Blood') }
      if (has(run, 'hardsell') && o.cat === 'hard') add(o.amt * 2, 'Hard Sell');
      if (has(run, 'sevens') && o.key === 'pass' && !pt && (t === 7 || t === 11)) add(mm * .5, 'Seven Heaven');
      if (has(run, 'snakeeyes') && o.key === 'dp' && !pt && (t === 2 || t === 3)) add(o.amt, 'Snake Eyes');
      if (has(run, 'redalert') && o.key === 'any7') add(o.amt * 2, 'Red Alert');
      if (has(run, 'sweet') && o.key === 'pass' && pointMade && (pt === 6 || pt === 8)) add(mm * .8, 'Sweet Spot');
      if (has(run, 'outside') && o.key === 'pass' && pointMade && (pt === 4 || pt === 10)) add(mm, 'Long Shot');
      if (has(run, 'chaser') && o.key === 'pass' && pointMade && rd.n - (rd.ptAt == null ? -99 : rd.ptAt) <= 3) add(mm, 'Point Chaser');
      if (has(run, 'darkhorse') && /^dcp(4|10)$/.test(o.key)) add(o.w, 'Dark Horse');
      if (rd.fx.twofer && (o.cat === 'hard' || o.cat === 'prop')) add(o.w * .5 * cp, 'Two-Fer');
      if (has(run, 'inside') && o.cat === 'place') { let tot = 0; for (const n in s.place) tot += s.place[n]; add(tot * .05, 'Inside Man') }
    }
    if (rd.fx.paint && pt && rd.prePlace) { // every place bet counts as the painted number; a 7 leaves them alone
      const n = rd.fx.paint;
      if (t === n) for (const k in rd.prePlace) if (+k !== n && rd.prePlace[k]) add(rd.prePlace[k] * PP[k], 'Painted ' + k);
      if (t === 7) { let held = 0; for (const k in rd.prePlace) if (rd.prePlace[k]) { s.place[k] = rd.prePlace[k]; held += rd.prePlace[k] } if (held) lines.push({ t: 'Paint holds ' + money(held) + ' in place bets', amt: 0 }) }
    }
    if (has(run, 'charmer')) for (const o of pend) if (CAT(o.key) === 'hard' && o.kind === 'lose' && t !== 7) { s.props[o.key] = o.amt; lines.push({ t: 'Snake Charmer keeps ' + label(o.key), amt: 0 }) }
    if (cursed(run, 'cold')) for (const o of pend) if (o.cat === 'hard' && win(o)) { add(-o.w, 'Cold dice'); }
    if (has(run, 'pairup') && a === b) { let hb = 0; for (const k of ['h4', 'h6', 'h8', 'h10']) hb += (rd.preHard && rd.preHard[k]) || 0; if (hb) add(hb * .6, 'Pair Up') }
    if (has(run, 'yo') && t === 11) add(mm, 'Yo Fever');
    // the newer relics and charms
    const lost = cat => pend.filter(o => o.kind === 'lose' && CAT(o.key) === cat);
    if (has(run, 'freeodds') && !rd.freeOdds) { const back = lost('odds').filter(o => !LAY(o.key)).reduce((x, o) => x + o.amt, 0); if (back) { rd.freeOdds = 1; add(back * .5, 'Free Odds') } }
    if (has(run, 'insurance') && t === 7) { const back = lost('place').reduce((x, o) => x + o.amt, 0); if (back) add(back * .25, 'Seven Insurance') }
    if (has(run, 'hardluck')) { const back = lost('hard').reduce((x, o) => x + o.amt, 0); if (back) add(back * .5, 'Hard Luck') }
    if (has(run, 'doubles') && a === b) add(mm * .2, 'Double Vision');
    if (has(run, 'barnone') && !pt && rd.preDp && (t === 12 || t === 2 || t === 3)) add(rd.preDp, 'Bar None');
    if (has(run, 'wally') && t === 7 && rd.preDont) add(rd.preDont * .08, 'Wrong Way Wally');
    if (has(run, 'fieldday') && t === 5 && rd.preField) add(rd.preField * 2, 'Field Day');
    if (has(run, 'ironcross') && [5, 6, 8].includes(t) && rd.preField && rd.prePlace && rd.prePlace[5] && rd.prePlace[6] && rd.prePlace[8] && !(has(run, 'fieldday') && t === 5)) add(rd.preField, 'Iron Cross');
    if (rd.fx.cooler && t === 7 && rd.prePlace) { let held = 0; for (const k in rd.prePlace) if (rd.prePlace[k] && !s.place[k]) { s.place[k] = rd.prePlace[k]; held += rd.prePlace[k] } if (held) lines.push({ t: 'Cooler holds ' + money(held) + ' in place bets', amt: 0 }) }
    if (!pt && s.point) rd.ptAt = rd.n;
    if (has(run, 'railbird') && pointMade) { add(mm * .15, 'Rail Bird'); if ((rd.rb || 0) < 3) { rd.rb = (rd.rb || 0) + 1; rd.ot = (rd.ot || 0) + 1 } }
    if (has(run, 'horn') && (t === 2 || t === 3 || t === 11 || t === 12)) add(mm * .25, 'Horn Blower');
    if (rd.fx.crowd && pointMade) { delete rd.fx.crowd; add(mm * cp, 'Crowd Pleaser') }
    if (rd.fx.snake && (t === 2 || t === 3 || t === 12)) add(mm * 3 * cp, 'Snake Bite');
    if (rd.fx.coldfeet && t === 7) add(mm * 2 * cp, 'Cold Feet');
    if (has(run, 'cushion') && !rd.cush && net < 0) { rd.cush = 1; add(-net * .25, 'Cushion') }
    if (has(run, 'photo') && pointMade) add(mm * .2, "June's Photo");
    if (rd.fx.mirror) { let back = 0; for (const o of pend) if (o.kind === 'lose' && (CAT(o.key) === 'line' || CAT(o.key) === 'odds')) back += o.amt; if (back) { delete rd.fx.mirror; add(back, 'Mirror pushes your line') } }
    if (col.yo && t === 11) add(mm * col.yo, col.name + ': jackpot');
    if (col.sevenTax && t === 7 && !has(run, 'samovar')) add(-mm * col.sevenTax, 'Ice cold');
    // the house's cut
    const won = r2(net + bonus); if (cursed(run, 'audit') && won > 0) add(-won * .1, 'Audited');
    if (col.tax && won > 0) add(-won * col.tax, 'The vig');
    if (col.minWin && won > 0 && won < mm * col.minWin) add(-won, 'Too small to count');
    if (col.creep && won <= 0) { rd.quota = r500(rd.quota + mm * col.creep); lines.push({ t: 'Quota up to ' + money(rd.quota), amt: 0 }) }
    if (col.shake && net + bonus >= mm * .5) add(-(net + bonus) * col.shake, 'Shakedown');
    // double or nothing, under 7: everything still on the table goes
    let swept = 0; if ((trick === 'double' && t < 7) || (trick === 'roulette' && a === b)) { swept = onPlay(s); if (swept) { sweep(s); lines.push({ t: (trick === 'roulette' ? 'Bang. ' : '') + col.name + ' sweeps ' + money(swept), amt: 0 }); if (has(run, 'brass')) { s.bank = r2(s.bank + swept / 2); lines.push({ t: 'Brass Knuckles: half comes back', amt: r2(swept / 2) }) } } } // chips on the felt, not your bank
    s.bank = r2(Math.max(0, s.bank + bonus));
    // streaks and counters
    if (pointMade) { rd.streak++; rd.made = (rd.made || 0) + 1 } if (sevenOut) { rd.streak = 0; rd.cold++ }
    return { bonus: r2(bonus), swept, lines };
  }
  const money = n => '$' + Math.round(Math.abs(n)).toLocaleString();
  function sweep(s) { s.pass = s.po = s.dp = s.dpo = s.come = s.dc = s.field = 0; s.place = {}; s.cp = {}; s.dcp = {}; s.dlo = {}; s.props = {}; s.ats = {} }
  const NAMES = { pass: 'Pass', po: 'Odds', dp: "Don't pass", dpo: 'Lay odds', come: 'Come', dc: "Don't come", field: 'Field', any7: 'Any 7', anyc: 'Any craps', p2: 'Aces', p3: 'Ace-deuce', p11: 'Yo', p12: 'Boxcars', small: 'Small', tall: 'Tall', all: 'All' };
  function label(k) { if (NAMES[k]) return NAMES[k]; let m; if ((m = /^pl(\d+)/.exec(k))) return 'Place ' + m[1]; if ((m = /^h(\d+)/.exec(k))) return 'Hard ' + m[1]; if ((m = /^cf(\d+)/.exec(k))) return 'Come ' + m[1]; if ((m = /^co(\d+)/.exec(k))) return 'Come odds ' + m[1]; if ((m = /^dcp(\d+)/.exec(k))) return "Don't come " + m[1]; if ((m = /^dlo(\d+)/.exec(k))) return 'Lay ' + m[1]; return k }
  // before a roll: remember what is up, for relics that care, and take props off a rigged roll
  function before(run, rd, s, rigged) {
    rd.prePlace = Object.assign({}, s.place); rd.preHard = Object.assign({}, s.props); rd.stash = null; rd.preDp = s.dp; rd.preField = rigged ? 0 : s.field;
    rd.preDont = s.dp + s.dpo + s.dc; for (const n in s.dcp) rd.preDont += s.dcp[n]; for (const n in s.dlo) rd.preDont += s.dlo[n];
    if (rigged) { const st = { props: {}, field: s.field }; for (const k in s.props) if (!/^h(4|6|8|10)$/.test(k)) { st.props[k] = s.props[k]; delete s.props[k] } s.field = 0; if (s.field || Object.keys(st.props).length || st.field) rd.stash = st }
  }
  // ---------- final bosses get a second phase once you're halfway to the quota ----------
  const PHASE2 = {
    don: { name: 'Family meeting', line: '"Everybody out. Except you."', desc: 'Cursed dice every 3rd roll from here on, and the table minimum rises by half.', ev: 'cursed', every: 3, min: 1.5 },
    pakhan: { name: 'Empty chambers', line: 'He loads two more rounds and spins.', desc: 'Russian roulette every other roll from here on.', ev: 'roulette', every: 2 },
    patron: { name: 'Last offer', line: '"Now it\'s plomo."', desc: 'Every win pays 25% less, and cursed dice every 4th roll from here on.', ev: 'cursed', every: 4, shortPay: .25 },
    mickey: { name: 'Bar fight', line: 'The whole bar stands up at once.', desc: 'Double or nothing every 3rd roll from here on.', ev: 'double', every: 3 },
    oyabun: { name: 'Final judgment', line: '"Enough."', desc: 'Two more numbers fall through the table, and the wipe every 5th roll from here on.', ev: 'wipe', every: 5, craters: 2 }
  };
  function phase2(run, rd, s) { // returns the phase if it starts on this roll
    const P = rd.col.fac && PHASE2[rd.col.id]; if (!P || rd.phase2 || profit(rd, s) < rd.quota / 2) return null;
    rd.phase2 = rd.col.id; const end = rd.N + (rd.ot || 0);
    for (let r = rd.n + 1; r <= end; r += P.every) if (!rd.events[r]) rd.events[r] = P.ev; // the next roll starts it
    if (P.shortPay) rd.col.shortPay = P.shortPay; if (P.min) rd.minMul = P.min;
    if (P.craters) { const free = shuffle([4, 5, 6, 8, 9, 10].filter(n => !rd.craters.includes(n))).slice(0, P.craters); rd.craters = rd.craters.concat(free); rd.craterNew = free; refundCraters(rd, s) }
    return P;
  }
  function afterRoll(run, rd, s) { // props back on, counters on
    if (rd.stash) { Object.assign(s.props, rd.stash.props); s.field = (s.field || 0) + rd.stash.field; rd.stash = null }
    if (!rd.fx.freeze) rd.n++; delete rd.fx.freeze; delete rd.fx.markup; delete rd.fx.twofer; delete rd.fx.cooler; delete rd.fx.jackpot; delete rd.fx.paint; delete rd.fx.snake; delete rd.fx.coldfeet; if (rd.fx.hot && !--rd.fx.hot) delete rd.fx.hot; delete rd.events[rd.n];
    run.rolls++; if (rd.col.craters && rd.n % 4 === 0 && rd.n < rd.N) { const old = rd.craters; rd.craters = pickCraters(rd.col.craters); rd.craterNew = rd.craters.filter(n => !old.includes(n)); return refundCraters(rd, s) || -1 } return 0;
  }
  function refundCraters(rd, s) { let back = 0; for (const n of rd.craters) {
      if (s.place[n]) { back += s.place[n]; delete s.place[n] } const h = 'h' + n; if (s.props[h]) { back += s.props[h]; delete s.props[h] }
      if (s.cp && s.cp[n]) { back += s.cp[n].f + s.cp[n].o; delete s.cp[n] } if (s.dcp && s.dcp[n]) { back += s.dcp[n]; delete s.dcp[n] } if (s.dlo && s.dlo[n]) { back += s.dlo[n]; delete s.dlo[n] }
      if (s.point === n) { back += s.pass + s.po + s.dp + (s.dpo || 0); s.pass = s.po = s.dp = 0; s.dpo = 0; s.point = 0 } }
    rd.craterLost = r2(back / 2); back = r2(back / 2); s.bank = r2(s.bank + back); return back }
  // can this bet go down right now?
  function gate(run, rd, s, k, n) {
    if (!rd) return 'Sit down at a table first.'; if (tableOver(rd, s)) return 'No rolls left at this table.';
    const num = n || (/^h(\d+)$/.exec(k) || [])[1]; if (num && rd.craters.includes(+num) && (k === 'place' || /^h/.test(k))) return num + ' has fallen through the table.';
    if (rd.col.noPlace && k === 'place') return rd.col.name + ' allows no place bets.';
    if (/^(small|tall|all)$/.test(k)) return 'The All, Tall and Small is closed at the Golden Mile.';
    if (rd.col.noField && k === 'field') return rd.col.name + ' allows no field bets.';
    if (rd.col.noHard && /^h(4|6|8|10)$/.test(k)) return rd.col.name + ' allows no hardways.';
    if (rd.col.noProps && (k === 'field' || isProp(k, { p: !/^h(4|6|8|10)$/.test(k) && !['pass', 'dp', 'come', 'dc', 'place'].includes(k) }))) return rd.col.name + ' allows no props or field.';
    return null;
  }
  const isProp = (k, zn) => !!(zn && (zn.p || zn.a)) && !/^h(4|6|8|10)$/.test(k) || k === 'field';
  // the table's limits: props and field share a lower limit
  const limit = (run, rd, k, zn) => k === 'field' && has(run, 'grandpa') ? { max: Math.max(propMax(run, rd.col), M(run, rd.col) / 2), name: 'field limit' } : isProp(k, zn) ? { max: propMax(run, rd.col), name: 'prop limit' } : /^h(4|6|8|10)$/.test(k) ? { max: Math.max(100, Math.round(M(run, rd.col) / 4 / 100) * 100), name: 'hardway limit' } : k === 'place' && has(run, 'press') ? { max: M(run, rd.col) * 2, name: 'place limit' } : { max: M(run, rd.col), name: 'table max' };
  const profit = (rd, s) => r2(s.bank + onPlay(s) - rd.start);
  const DONT_BONUS = +(typeof process !== 'undefined' && process.env.DB || .12);
  // [share of bankroll, floor and cap in table maxes]
  const TMIN = { easy: [.04, .4, .8], hard: [.05, .5, .9], elite: [.07, .7, 1], boss: [.09, .8, 1] };
  function tableMin(run, col) { const m = M(run, col), [pct, floor, cap] = TMIN[col.tier] || TMIN.easy; return Math.max(MIN, Math.round(Math.min(cap * m, Math.max(floor * m, run.bank * pct)) / 100) * 100) }
  const minRide = (run, rd, s) => { let m = Math.round((rd.tmin || MIN) * (rd.minMul || 1) / 100) * 100; if (rd.col.tier === 'boss') { const p = profit(rd, s); if (p > 0) m = Math.max(m, Math.min(4 * M(run, rd.col), Math.round(p * .25 / 100) * 100)) } return m };

  // ---------- charms ----------
  // an upgraded charm (from Room 412) has a second use: the first use only spends the upgrade
  function spend(run, i) { const k = run.charms[i], j = (run.plus || []).indexOf(k); if (j >= 0) run.plus.splice(j, 1); else run.charms.splice(i, 1) }
  function useCharm(run, rd, s, k, arg) {
    const i = run.charms.indexOf(k); if (i < 0) return null; const c = CHARMS[k];
    if (rd.fx[k] && c.when !== 'now') return c.name + ' is already set.';
    if (k === 'peek') { if (rd.peek) return 'You already peeked.'; rd.peek = natural(rd); spend(run, i); return 'Peek: the first die will be a ' + rd.peek[0] + '.' }
    if (k === 'loaded') rd.loaded = { face: arg, left: 3 };
    else if (k === 'jackpot') rd.fx.jackpot = any([1.25, 1.5, 2.5]);
    else if (k === 'paint') rd.fx.paint = arg;
    else if (k === 'weighted') rd.fx.weighted = arg;
    else if (k === 'hot') rd.fx.hot = 3;
    else if (k === 'quick') { rd.ot = (rd.ot || 0) + 2 }
    else if (k === 'payoff') { rd.quota = r500(rd.quota * .8) }
    else if (k === 'hush') { if (!(run.rep > 0)) return 'Nobody is talking about you yet.'; run.rep--; }
    else if (k === 'toke') { const c = r500(MAX[rd.col.act] / 3); if (s.bank < c) return 'You need ' + money(c) + ' on the rail.'; s.bank = r2(s.bank - c); run.marks = (run.marks || 0) + 2 }
    else if (k === 'holy') { const c = run.curses.filter(x => x !== 'marked' && x !== 'package').pop(); if (!c) return 'No curse for it to lift (it can\'t touch Marked).'; run.curses.splice(run.curses.lastIndexOf(c), 1) }
    else if (k === 'iou') { const m = MAX[rd.col.act]; s.bank = r2(s.bank + m); rd.start = r2(rd.start + m); run.extra += 1.2 * m }
    else if (k === 'stall' && rd.col.tier === 'boss') return rd.col.name + ' won\'t wait. Stall doesn\'t work on bosses.';
    else if (k === 'stall') { const nx = Object.keys(rd.events).map(Number).filter(r => r > rd.n).sort((a, b) => a - b)[0]; if (!nx) return 'No tricks left to stall.'; const v = rd.events[nx]; delete rd.events[nx]; let to = nx + 3; while (rd.events[to]) to++; if (to <= rd.N) rd.events[to] = v }
    else if (k === 'smoke') { if (!rd.craters.length) return 'No craters at this table.'; const bets = new Set(Object.keys(s.place).map(Number).concat(['h4', 'h6', 'h8', 'h10'].filter(h => s.props[h]).map(h => +h.slice(1)))); const free = shuffle([4, 5, 6, 8, 9, 10].filter(n => !bets.has(n))); rd.craters = free.concat(shuffle([4, 5, 6, 8, 9, 10].filter(n => bets.has(n)))).slice(0, rd.craters.length).sort((a, b) => a - b) }
    else if (k === 'advance') { const m = MAX[rd ? rd.col.act : run.act]; s ? s.bank = r2(s.bank + 2 * m) : run.bank += 2 * m; if (rd) rd.start = r2(rd.start + 2 * m); run.extra += 2.5 * m }
    else rd.fx[k] = true;
    run.used = (run.used || 0) + 1; const keep = has(run, 'recycler') && !['advance', 'iou'].includes(k) && R() < 1 / 3; if (!keep) spend(run, i);
    return c.name + (k === 'jackpot' ? ': x' + rd.fx.jackpot + ' on your next roll.' : c.when === 'now' ? ' done.' : ' is set.') + (keep ? ' (Recycler: you keep it.)' : '');
  }
  function discard(run, k) { const i = run.charms.indexOf(k); if (i >= 0) run.charms.splice(i, 1); if (!run.charms.includes(k) && run.plus && run.plus.includes(k)) run.plus.splice(run.plus.indexOf(k), 1) }

  // ---------- end of a table ----------
  function plata(run, rd, take) { // Los Hermanos' offer: silver or lead
    const mm = M(run, rd.col); delete rd.offer;
    if (take === 'plata') { const c = r500(mm); run.bank = r2(run.bank + c); rd.start = r2((rd.start || 0) + c); rd.quota = r500(rd.quota + mm * 1.5); return { cash: c } }
    const mine = run.relics.filter(k => k !== 'ring' && k !== 'photo' && RELICS[k]); if (!mine.length || has(run, 'luckycat')) { rd.quota = r500(rd.quota + mm * .5); return { none: 1 } }
    const k = any(mine); run.relics.splice(run.relics.indexOf(k), 1); rd.plomo = k; return { relic: k };
  }
  function bestRelic(run) { if (has(run, 'luckycat')) return null; const mine = run.relics.filter(k => k !== 'ring' && k !== 'photo' && RELICS[k]); if (!mine.length) return null; const w = { rare: 3, uncommon: 2 }; return mine.sort((a, b) => (w[RARITY[b]] || 1) - (w[RARITY[a]] || 1))[0] }
  // leaving early gets you talked about: with 60%+ of the rolls left, +1 reputation; 80%+, +2
  function repGain(rd, run) { if (run && has(run, 'earlybird')) return 0; const left = (rd.N - rd.n) / rd.N; return left >= .8 ? 2 : left >= .6 ? 1 : 0 }
  const cleanFrom = rd => Math.floor(rd.N * .4 + 1e-9) + 1; // first roll count where leaving costs nothing
  function endRound(run, rd, bank) {
    const q = rd.quota, made = r2(bank - rd.start), out = { quota: q, made };
    if (rd.plomo) { run.relics.push(rd.plomo); out.back = rd.plomo; delete rd.plomo }
    if (rd.col.house === 'kurogane' && made < q && !has(run, 'ring')) { const k = bestRelic(run); if (k) { run.relics.splice(run.relics.indexOf(k), 1); out.finger = k } }
    run.bank = bank;
    if (made >= q) { run.bank = r2(run.bank - q); run.paid++; run.extra = 0; out.paid = true; const gain = repGain(rd, run); if (has(run, 'pension') && !gain) { run.marks = (run.marks || 0) + 1; out.pension = 1 } if (gain) { run.rep = (run.rep || 0) + gain; out.rep = gain } out.bonus = rd.col.fac ? null : made >= 3 * q ? 'relic' : made >= 2 * q ? 'marks' : null }
    else if (has(run, 'ring')) { run.relics.splice(run.relics.indexOf('ring'), 1); run.extra = 0; out.ring = true; out.paid = true }
    else if (cursed(run, 'marked')) { run.over = 'missed'; out.dead = true }
    else { run.curses.push('marked'); run.extra = r500(Math.max(0, q - Math.max(0, made)) * .5); out.missed = true }
    if (!out.paid || out.ring) run.misses = (run.misses || 0) + 1;
    if (has(run, 'rainy') && !out.dead && run.bank < 5 * MAX[rd.col.act]) { run.bank = r2(run.bank + MAX[rd.col.act]); out.rainy = MAX[rd.col.act] }
    if (has(run, 'ledger') && !out.dead) { const m = MAX[rd.col.act], i = Math.min(m * .5, Math.max(0, run.bank) * .05); run.bank = r2(run.bank + i); out.interest = r2(i) }
    for (const q of (run.quests || []).slice()) if (q.id === 'marker' && !out.dead) { const hit = out.paid && !out.ring && made >= 2 * rd.quota; q.left--;
      if (hit) { run.quests.splice(run.quests.indexOf(q), 1); const k = draw(relicPool(run), 1, ODDS.elite)[0]; if (k) run.relics.push(k); run.marks += 4; out.quest = `The high roller pays his marker: ${k ? RELICS[k].name + ' and ' : ''}4 Markers.` }
      else if (q.left <= 0) { run.quests.splice(run.quests.indexOf(q), 1); const c = BAD.find(x => !run.curses.includes(x)); if (c) run.curses.push(c); out.quest = `You lost the high roller's bet. ${c ? 'He leaves you with ' + CURSES[c].name + '.' : ''}` } }
    if (!out.dead) { run.stage++; out.marks = 0; if (out.paid && !out.ring) { out.marks = (PRIZE[rd.col.tier] || PRIZE.easy).marks + (run.up.ledger || 0) + (out.bonus === 'marks' ? 2 : 0); run.marks += out.marks }
      if (rd.col.tier === 'boss') { if (run.act >= 3) run.over = 'won'; else { run.act++; run.map = genMap(run.act); run.at = null; run.regs = 0; run.actRolls = 0; run.rep = Math.max(0, (run.rep || 0) - 1); out.newAct = run.act; run.quests = (run.quests || []).filter(q => q.id !== 'marker') } } }
    if (!run.over && run.bank < MIN) run.over = 'broke';
    run.best = Math.max(run.best, run.bank); return out;
  }

  // ---------- rewards and the back room ----------
  const unitOf = (run, act) => Math.max(MAX[act], (run.bank || 0) * .05);
  // prices are in Markers now
  const priceOf = (run, base, act, charm) => Math.max(1, Math.round(base * (has(run, 'comp') ? .75 : 1) * (charm && has(run, 'sharp') ? .7 : 1)));
  function reward(run, kind, act) {
    if (PRIZE[kind]) { const P = PRIZE[kind]; return P.pick === 'relic' ? draw(relicPool(run), (P.n || 3) + (has(run, 'oldtimer') ? 1 : 0), ODDS[kind] || ODDS.normal).map(k => ({ type: 'relic', k })) : reward(run, 'charm', act) }
    if (kind === 'relic') return draw(relicPool(run), has(run, 'oldtimer') ? 4 : 3, ODDS.normal).map(k => ({ type: 'relic', k }));
    if (kind === 'charm' || kind === 'charms') return draw(charmPool(run, ['advance', 'iou']), has(run, 'sharp') ? 4 : 3, ODDS.normal).map(k => ({ type: 'charm', k }));
    return [{ type: 'cash', amt: MAX[act] * 1.0 }];
  }
  function shop(run) {
    const act = run.act;
    const C = draw(charmPool(run, ['advance']), 4, ODDS.shop).map(k => ({ type: 'charm', k })), Rl = draw(relicPool(run), has(run, 'club') ? 4 : 3, ODDS.shop).map(k => ({ type: 'relic', k }));
    for (const it of C.concat(Rl)) { it.base = markPrice(it); it.rar = rarOf(it.k); it.cost = priceOf(run, it.base, act, it.type === 'charm') }
    return { charms: C, relics: Rl, cleanse: priceOf(run, 6, act), act };
  }
  // selling a charm back to Lenny: half what it costs new, no Comp Card discount
  const sellPrice = (run, k) => has(run, 'pawn') ? MK.charm[rarOf(k)] : Math.floor(MK.charm[rarOf(k)] / 2);
  // walking into a back room: Vito's package gets delivered if this is the act he said
  function deliver(run) { const q = (run.quests || []).find(q => q.id === 'package' && q.act === run.act); if (!q) return null; run.quests.splice(run.quests.indexOf(q), 1); const i = run.curses.indexOf('package'); if (i >= 0) run.curses.splice(i, 1);
    const k = draw(relicPool(run), 1, ODDS.elite)[0]; if (k) run.relics.push(k); run.marks += 6; return `Vito is waiting in the back room. He takes the package, doesn't open it, and hands you 6 Markers${k ? ' and ' + RELICS[k].name : ''}. "Uncle says thanks."` }
  const bargain = run => ({ relic: any(relicPool(run)), curse: any(BAD.filter(k => !cursed(run, k))) });

  return { PHASE2, phase2, house, repGain, cleanFrom, FACTIONS, FAC_IDS, plata, spend, RARITY, rarOf, MK, draw, ALL_RELICS, START, MIN, MAX, TRICKS, PEOPLE, ACTS, CHARMS, RELICS, CURSES, deliver, newRun, genMap, choices, encounter, moveTo, PRIZE, ROWS, COLS, any, shuffle, newRound, pick, before, adjust, afterRoll, gate, limit, profit, useCharm, discard, endRound, reward, shop, bargain, tableMax, propMax, quotaOf, rollsOf, slots, has, cursed, priceOf, sellPrice, heatOf, minRide, unitOf, tableOver, tableMin, otOf, label, sweep, refundCraters, money };
})();
if (typeof module !== 'undefined') module.exports = RC;
