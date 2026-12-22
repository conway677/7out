// Seven Out: the loop. What carries over between runs: how many times you've woken up at 9:14,
// who got you, who you've beaten, and which relics and charms the loop has let into the pool.
var META = (() => {
  const KEY = 'seven-out-meta';
  const blank = () => ({ loop: 0, wins: 0, clean: 0, trueEnd: 0, paid: 0, x3: 0, used: 0, best: 0, act3: 0, deaths: {}, beat: {}, met: {}, unlocked: [], seen: [], last: null });
  let m = blank(); try { m = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}) } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(m)) } catch (e) { } };

  // ---------- unlocks: milestones across loops open up more of the pool ----------
  const UNLOCKS = [
    { id: 'wake', name: 'Wake up at 9:14 again', test: m => m.loop >= 2, items: ['glove', 'cushion', 'rainy', 'quick', 'holy'] },
    { id: 'five', name: 'Pay 5 collectors', prog: m => [m.paid, 5], test: m => m.paid >= 5, items: ['sevens', 'comeback', 'freeodds', 'crowd'] },
    { id: 'frankie', name: 'Beat Frankie Two-Times', test: m => m.beat.frankie, items: ['sweet', 'outside', 'luckydice', 'snake'] },
    { id: 'triple', name: 'Make 3x a quota at one table', test: m => m.x3 >= 1, items: ['regress', 'lastcall', 'hot'] },
    { id: 'vance', name: 'Beat Ms. Vance', test: m => m.beat.vance, items: ['across', 'trueodds', 'fixer', 'stall', 'smoke'] },
    { id: 'act3', name: 'Reach the top floor', test: m => m.act3, items: ['highroller', 'opener', 'hold7'] },
    { id: 'faces', name: 'Pay 8 different collectors', prog: m => [Object.keys(m.beat).length, 8], test: m => Object.keys(m.beat).length >= 8, items: ['barnone', 'wally', 'snakeeyes'] },
    { id: 'ten', name: 'Ten loops', prog: m => [m.loop, 10], test: m => m.loop >= 10, items: ['rapport', 'sharp', 'oldtimer', 'iou'] },
    { id: 'charms', name: 'Use 30 charms', prog: m => [m.used, 30], test: m => m.used >= 30, items: ['recycler', 'coldfeet'] },
    { id: 'win', name: 'Pay off the Don', test: m => m.wins >= 1, items: ['insurance', 'rosary', 'dejavu', 'evens'] },
    { id: 'bank', name: 'Hold $500,000 at once', test: m => m.best >= 500000, items: ['fieldday', 'horn', 'redalert'] },
    { id: 'quarter', name: 'Pay 25 collectors', prog: m => [m.paid, 25], test: m => m.paid >= 25, items: ['hardluck', 'hardsell', 'doubles'] },
    { id: 'clean', name: 'Pay off the Don without missing a quota', test: m => m.clean >= 1, items: ['pawn', 'club', 'payoff'] }
  ];
  const lockedItems = () => UNLOCKS.filter(u => !m.unlocked.includes(u.id)).flatMap(u => u.items);
  function check() { const fresh = []; for (const u of UNLOCKS) if (!m.unlocked.includes(u.id) && u.test(m)) { m.unlocked.push(u.id); fresh.push(u) } save(); return fresh }

  // ---------- record keeping ----------
  function startLoop() { m.loop++; save(); return m.loop }
  function sat(id) { m.met[id] = (m.met[id] || 0) + 1; if (RC.PEOPLE[id].act === 3) m.act3 = 1; save() }
  function paidTable(id, out) { m.paid++; m.beat[id] = (m.beat[id] || 0) + 1; if (out.bonus === 'relic') m.x3++; save() }
  function endRun(run, lastCol) {
    m.used += run.used || 0; m.best = Math.max(m.best, run.best || 0);
    const won = run.over === 'won', clean = won && !(run.misses || 0), trueEnd = clean && run.relics.includes('photo');
    if (won) m.wins++; if (clean) m.clean++; if (trueEnd) m.trueEnd++;
    if (!won && lastCol) m.deaths[lastCol] = (m.deaths[lastCol] || 0) + 1;
    m.last = { how: run.over, col: lastCol, stage: run.stage, trueEnd };
    save(); return { fresh: check(), won, clean, trueEnd };
  }

  // ---------- the story that remembers ----------
  const N = (s, t, who, title) => ({ s, t, who, title });
  const name = id => RC.PEOPLE[id] ? RC.PEOPLE[id].name : 'somebody';
  function wake() { // panels for the start of a loop after the first
    const L = m.loop, last = m.last || {}, P = [];
    if (m.trueEnd) { P.push(N('waiting', "9:14 PM. The fourth floor waiting room. The clock's ticking normally now. This time you came back on purpose.")); return P }
    P.push(N('waiting', L === 2 ? '9:14 PM. The fourth floor waiting room. The clock above the nurses\' station is the first thing you see.' : L < 6 ? '9:14 PM. The waiting room. The clock. Again.' : `9:14 PM. Loop ${L}. You know the clock's crack by heart.`));
    if (last.how === 'won') P.push(N('waiting', "You paid the Don. You watched the sun come up. You closed your eyes for one second.", 'you'));
    else if (last.how === 'missed') P.push(N('waiting', `The last thing you remember is ${name(last.col)} closing a little book.`));
    else if (last.how === 'broke') P.push(N('waiting', 'The last thing you remember is an empty rail and the back seat of a car.'));
    else if (last.how === 'quit') P.push(N('waiting', 'The last thing you remember is the parking lot. You didn\'t get far.'));
    const r = REVEAL.find(x => !m.seen.includes(x.id) && x.when(m)); if (r) { m.seen.push(r.id); save(); P.push(...r.p) }
    else P.push(N('hospital', ['"The nurse says I\'m her favorite." The same joke. You laugh anyway.', 'June\'s asleep. You fix her blanket and go.', 'You kiss June\'s forehead. "Back soon." You always say that.'][L % 3], L % 3 === 0 ? 'june' : null));
    P.push(N('diner', L < 4 ? '"Fifty grand, tonight. Just keep up." Lenny slides the envelope over, same as before.' : '"You look like you already know what I\'m gonna say, kid." You do.', 'lenny'));
    return P;
  }
  const REVEAL = [
    { id: 'deja', when: m => m.loop >= 2, p: [N('hospital', 'June makes the pudding joke. Word for word. The man in 410 coughs right on cue.'), N('hospital', "\"I've been here before.\"", 'you')] },
    { id: 'june', when: m => m.loop >= 3, p: [N('hospital', '"You look like you haven\'t slept in a hundred years. Sit."', 'june'), N('hospital', 'You tell her everything. She laughs, then stops laughing.'), N('hospital', '"Then don\'t waste it. Learn them. Every single one of them."', 'june')] },
    { id: 'paper', when: m => m.loop >= 4, p: [N('bills', 'This time you read the bills all the way down. The collections agency on the letterhead: Golden Mile Holdings.'), N('bills', 'The casino owns June\'s debt. The casino owns Lenny\'s too.', 'you')] },
    { id: 'rosa', when: m => m.loop >= 6, p: [N('diner', 'Lenny stirs his coffee a long time. "Rosa. My wife. 1994. Room 412. Same fifty grand."', 'lenny'), N('diner', '"I never paid. So now I collect. Every night, the same night."', 'lenny')] },
    { id: 'notmoney', when: m => m.wins >= 1, p: [N('hospital', 'June\'s awake. "You paid them and it still didn\'t end?" She thinks about it.', 'june'), N('hospital', '"Then maybe it was never about paying them. Maybe it\'s about what you pay for."', 'june')] },
    { id: 'clean', when: m => m.wins >= 1 && m.loop >= 4, p: [N('diner', '"Clean hands, kid. That\'s what Rosa told me. I never had \'em."', 'lenny'), N('diner', '"Pay her bills yourself. Don\'t let a single one of them write your name in the book. Then go see the old man."', 'lenny')] },
    { id: 'others', when: m => m.loop >= 9, p: [N('floor', "You notice the man at the end of the rail. Same seat every loop. Same bet. He nods at you like he knows."), N('floor', '"Room 409, my daughter," he says. "Loop three hundred and something. I stopped counting."')] }
  ];
  // collectors who remember you
  const AGAIN = {
    joey: '"Didn\'t I already tell you the field was friendly?"', tommy: '"You flinched at my knuckles before I cracked \'em."', sid: '"You already know about the vig. Who told you?"',
    gino: '"You watch my hands like you\'ve seen the trick before."', tony: '"Have we... no. Sit."', rocco: 'Rocco sets the 7 down. You set it upright for him.',
    dottie: '"Hon, you look like you\'ve been here all week."', sam: '"You hum along to the jackpot bells. Nobody does that."', eye: '"We see everything. We\'ve seen you before."',
    starla: '"Darling, did I already do this number for you?"', count: '"My count is off. You\'re not new."', crew: '"You stepped around the soft spot. How?"',
    rudy: '"Same drive. Same night. Same you."', nonna: '"You came back! Mangia, again."', cleaner: '"I cleaned this table already. I\'m sure of it."', sonny: '"You look at me like you know how this ends."', widow: '"You\'re the one who keeps coming back."', feld: '"Your name is already in the ledger. In my handwriting."',
    sal: '"Lenny\'s new guy." Vinnie squints. "He don\'t look new, Sal. He looks like he\'s been here all week."',
    nicky: '"Funny. I had a dream you won. Then I had a dream you didn\'t."',
    paulie: '"You flinched before I moved. Nobody does that."',
    frankie: '"Two times... no. More than two. Why do I know your face, kid? Why do I know your face?"',
    lou: '"Baby, you\'re humming my set before I sing it. That\'s creepy, you know that?"',
    pinch: '"You already know my odds are cooked. How do you already know?"',
    dutch: '"You watched the cane before I picked it up. Who told you?"',
    vance: '"The floor\'s been falling in since \'94. Every time someone like you comes back through. You\'re not the first one who remembers."',
    twins: '"We\'ve done this before." "We always do this."',
    counsel: '"I have the strangest feeling you\'ve already heard my offer."',
    carmine: '"You count my short pay before I take it. Smart guy."',
    don: '"Lenny tells me you never miss. He tells me every night. Sit."'
  };
  const hello = (id, line) => m.loop >= 3 && (m.met[id] || 0) >= 2 && AGAIN[id] ? AGAIN[id] : line;
  function ending(r) { // panels after a run ends, by how it ended
    if (r.trueEnd) return [N('office', 'Don Albanese counts it twice. Then a third time. "Clean. Nobody\'s ever brought me clean."', 'don'), N('office', 'He opens Lenny\'s ledger and lets you tear out the page. Rosa\'s name is on it. So is yours.'), N('diner', '"Rosa\'d like you, kid."', 'lenny'), N('hospital', 'June goes home on a Tuesday. You walk her past the nurses\' station.', 'june'), N('waiting2', 'The clock says 9:15.', null, 'THE<br>END')];
    if (r.won) return [N('office', 'Don Albanese counts it twice. "Lenny said you had nerve. He didn\'t say you had luck."', 'don'), N('dawn', 'You walk out into the sunrise. The neon looks smaller in daylight. You close your eyes, just for a second.'), N('waiting', '9:14 PM. The waiting room. Paying the Don didn\'t end it.', null, 'AGAIN')];
    return null;
  }
  const pool = () => ({ total: UNLOCKS.reduce((a, u) => a + u.items.length, 0), open: UNLOCKS.filter(u => m.unlocked.includes(u.id)).reduce((a, u) => a + u.items.length, 0) });
  return { get m() { return m }, UNLOCKS, lockedItems, startLoop, sat, paidTable, endRun, wake, hello, ending, pool, reset: () => { m = blank(); save() } };
})();
