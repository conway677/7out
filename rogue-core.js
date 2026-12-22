// Seven Out: the run. Pure rules on top of the craps engine (settlePlay, outcomes, onPlay, freshPlay from
// play.js and the engine script). The game page and the balance tools both use this file.
// A run: three acts of three collectors. Each collector gives you a set number of rolls and wants a quota of
// PROFIT made at their table. Hit it and pay up; miss and you are Marked; miss again while Marked and it's over.
var RC = (() => {
  const R = () => Math.random(), any = a => a[Math.floor(R() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
  const r2 = x => Math.round(x * 100) / 100, r500 = x => Math.round(x / 500) * 500;
  const START = 50000, MIN = 500, MAX = [0, 2500, 5000, 10000], PROP_SHARE = .2, QS = +(typeof process !== 'undefined' && process.env.QS || .7); // QS: quota scale, for tuning

  // ---------- the people ----------
  // quota is in table maxes (M) for that act; ev: tricks on roll numbers
  // q: quota in table maxes for that act. tier: 1 easy, 2 hard (harder tables pay better). reward: what paying them earns.
  const PEOPLE = {
    sal: { name: 'Sal & Vinnie', rank: 'Associates', act: 1, q: 1.9, rolls: 15, tier: 1, reward: 'charm', face: { hat: 'cap', skin: 2 }, rule: 'No tricks. Just make the money.' },
    nicky: { name: 'Nicky Dimes', rank: 'Loan runner', act: 1, q: 1.2, rolls: 12, tier: 1, reward: 'cash', face: { hat: 'cap', skin: 0, glasses: 1 }, rule: 'Small stakes: the table max is halved, and his quota is small.', maxMul: .5 },
    paulie: { name: 'Big Paulie', rank: 'Soldier', act: 1, q: 2.4, rolls: 15, tier: 2, reward: 'relic', face: { skin: 1, stache: 1, big: 1 }, rule: 'Shakedown: takes 20% of any roll you win big on (half a table max or more).', shake: .2 },
    frankie: { name: 'Frankie Two-Times', rank: 'Capo', act: 1, q: 3.4, rolls: 16, boss: 1, reward: 'relic', face: { hat: 'fedora', skin: 0, stache: 1 }, rule: 'Cursed dice on rolls 5 and 10.', ev: { 5: 'cursed', 10: 'cursed' } },
    lou: { name: 'Lucky Lou', rank: 'Lounge singer', act: 2, q: 3.0, rolls: 15, tier: 1, reward: 'charm', face: { skin: 2, hair: 1 }, rule: 'Hot table: the field and props pay 50% more.', hot: .5 },
    pinch: { name: 'Mr. Pinch', rank: 'Casino accountant', act: 2, q: 3.0, rolls: 15, tier: 2, reward: 'relic', face: { glasses: 1, bald: 1 }, rule: 'Cooked books: odds and lay odds pay even money.', evenOdds: 1 },
    dutch: { name: 'Dutch', rank: 'Pit boss', act: 2, q: 3.0, rolls: 15, tier: 2, reward: 'relic', face: { skin: 1, stache: 2 }, rule: 'The cane on rolls 4, 8 and 12.', ev: { 4: 'cane', 8: 'cane', 12: 'cane' } },
    vance: { name: 'Ms. Vance', rank: 'Casino manager', act: 2, q: 3.4, rolls: 16, boss: 1, reward: 'relic', face: { skin: 2, glasses: 1, hair: 1 }, rule: 'Craters: two numbers fall through the table, new ones every 4 rolls.', craters: 2 },
    twins: { name: 'The Twins', rank: 'Enforcers', act: 3, q: 2.8, rolls: 15, tier: 1, reward: 'charm', face: { hat: 'cap', skin: 1, stache: 1 }, rule: 'Cursed dice on roll 6, the cane on roll 11.', ev: { 6: 'cursed', 11: 'cane' } },
    counsel: { name: 'The Counselor', rank: 'Consigliere', act: 3, q: 3.0, rolls: 15, tier: 2, reward: 'relic', face: { hat: 'fedora', glasses: 1, grey: 1 }, rule: 'A bargain to start, and double or nothing on roll 8.', bargain: 1, ev: { 8: 'double' } },
    carmine: { name: 'Carmine', rank: 'Underboss', act: 3, q: 3.0, rolls: 15, tier: 2, reward: 'relic', face: { hat: 'fedora', skin: 1, stache: 1, scar: 1 }, rule: 'Short pay: every win pays 25% less.', shortPay: .25 },
    don: { name: 'Don Albanese', rank: 'The Don', act: 3, q: 3.8, rolls: 20, boss: 1, reward: 'relic', face: { hat: 'fedora', grey: 1, stache: 1, cigar: 1 }, rule: 'Everything: cursed dice on roll 5, the cane on 10, double or nothing on 15, and a crater all night.', ev: { 5: 'cursed', 10: 'cane', 15: 'double' }, craters: 1 }
  };
  // what the collectors' tricks do, for the screens
  const TRICKS = {
    cursed: ['Cursed dice', 'The dice are rolled twice and you get whichever result is worse for your bets, whatever side you bet.'],
    cane: ['The cane', 'After the dice land, the stickman flips one die to whichever face is worst for your bets.'],
    double: ['Double or nothing', 'Under 7, the collector sweeps every chip on the table. Over 7, your wins pay double. A 7 plays normally.'],
    craters: ['Craters', 'Numbers fall through the table. No place bets, hardways or come bets on them, and any bets there come back to you.']
  };
  const ACTS = { 1: { pool: ['sal', 'paulie', 'nicky'], boss: 'frankie' }, 2: { pool: ['lou', 'pinch', 'dutch'], boss: 'vance' }, 3: { pool: ['twins', 'counsel', 'carmine'], boss: 'don' } };

  // ---------- charms: one use, and you can throw one away ----------
  // cost in table maxes for the current act. 'pre' = set up before a roll; 'armed' = waits for its moment
  const CHARMS = {
    peek: { name: 'Peek', cost: 0.2, when: 'pre', desc: 'See the first die of your next roll, then bet. Props and field stay on, under the prop limit.' },
    third: { name: 'Third Die', cost: 1.0, when: 'pre', desc: 'Next roll uses three dice; the best pair for your bets counts. Props and field are off.' },
    loaded: { name: 'Loaded Die', cost: 0.35, when: 'pre', pickFace: 1, desc: 'Pick a face: both dice show it three times as often for 3 rolls.' },
    nudge: { name: 'Nudge', cost: 0.7, when: 'armed', desc: 'If your next roll loses money, one die tips a pip to the best result.' },
    second: { name: 'Second Chance', cost: 0.4, when: 'armed', desc: 'If your next roll loses money, it is rolled again once.' },
    freeze: { name: 'Freeze', cost: 0.15, when: 'pre', desc: "Your next roll doesn't use up one of your rolls." },
    markup: { name: 'Markup', cost: 0.4, when: 'pre', desc: 'Wins on your next roll pay double (not props or field).' },
    jackpot: { name: 'Jackpot', cost: 0.45, when: 'pre', desc: 'Wins on your next roll pay 1.5x, 2x or 3x (not props or field).' },
    mirror: { name: 'Mirror', cost: 1, when: 'armed', desc: 'The next time your line bets lose (pass, come, don\'t, and their odds), they come back instead.' },
    bribe: { name: 'Bribe', cost: 0.4, when: 'armed', desc: "Cancels the collector's next trick." },
    paint: { name: 'Paint the Felt', cost: 0.25, when: 'pre', pickNum: 1, desc: "Pick a number. Next roll every place bet counts as that number, and a 7 doesn't take them down." },
    weighted: { name: 'Weighted Pips', cost: 0.9, when: 'pre', pickTotal: 1, desc: 'Pick a total. Your next roll lands on it about a third of the time. Props and field are off.' },
    advance: { name: 'Cash Advance', cost: 0, when: 'now', desc: '+2 table maxes in cash now; your next quota goes up by 2.5 table maxes.' }
  };

  // ---------- relics: last the run. Most of them reward one way of betting ----------
  const RELICS = {
    // line and odds
    oddsman: { name: 'Odds Man', tag: 'Line', cost: 1.4, desc: 'Odds up to 5x; odds wins pay 25% more.' },
    frontline: { name: 'Front Line', tag: 'Line', cost: 1.4, desc: 'Pass and come naturals (7 or 11) pay 3 to 2.' },
    streak: { name: 'Hot Streak', tag: 'Line', cost: 1.5, desc: 'Pass, come and odds wins pay 20% more, plus 20% more for every point you have made at this table.' },
    // place
    sixeight: { name: 'Six-Eight Special', tag: 'Place', cost: 1.3, desc: 'Place 6 and 8 pay 3 to 2 instead of 7 to 6.' },
    press: { name: 'Pressing Hand', tag: 'Place', cost: 1.4, desc: 'Place bets go up to 2x the table max and pay 20% more, and a winning place bet presses itself up by a quarter of its payout, free.' },
    inside: { name: 'Inside Man', tag: 'Place', cost: 1.1, desc: 'Each place win pays a bonus of 5% of everything you have placed.' },
    // hardways
    rabbit: { name: "Rabbit's Foot", tag: 'Hard', cost: .9, desc: 'Hardways pay 25% more.' },
    charmer: { name: 'Snake Charmer', tag: 'Hard', cost: 1.3, desc: 'Hardways only lose to a 7, not the easy way.' },
    pairup: { name: 'Pair Up', tag: 'Hard', cost: .8, desc: 'Every pair rolled pays 30% of each hardway bet you have up.' },
    // don't side
    contrarian: { name: 'Contrarian', tag: "Don't", cost: 1.3, desc: "Don't pass and don't come wins pay 40% more." },
    laylow: { name: 'Lay Low', tag: "Don't", cost: .9, desc: 'Lay odds pay 25% more.' },
    cold: { name: 'Cold Table', tag: "Don't", cost: 1.2, desc: "Don't wins and lay odds pay 15% more, plus 15% more for every seven-out at this table." },
    // field and props
    grandpa: { name: "Grandpa's Field", tag: 'Field', cost: .8, desc: 'Field pays 3x on 2, 4x on 12 and 2x on 11, and takes bets up to half the table max.' },
    propmaster: { name: 'Prop Master', tag: 'Props', cost: .8, desc: 'Prop and field limit doubled; props pay 40% more.' },
    yo: { name: 'Yo Fever', tag: 'Props', cost: .7, desc: 'Every 11 rolled pays you half the table max.' },
    // everything else
    watch: { name: 'Pocket Watch', tag: 'Any', cost: .7, desc: '+2 rolls at every table.' },
    tongue: { name: 'Silver Tongue', tag: 'Any', cost: .8, desc: 'Every quota is 15% smaller.' },
    comp: { name: 'Comp Card', tag: 'Any', cost: .5, desc: 'The back room is 25% off.' },
    wallet: { name: 'Fat Wallet', tag: 'Any', cost: .6, desc: '+1 charm slot.' },
    coin: { name: 'Lucky Coin', tag: 'Any', cost: 1.3, desc: '1 in 8 winning rolls pay double (not props or field).' },
    ledger: { name: "Lenny's Ledger", tag: 'Any', cost: .7, desc: 'After each table, earn 5% interest on your bank (up to half a table max).' },
    tally: { name: 'Tally Marks', tag: 'Any', cost: 1.3, desc: 'Every collector you pay adds +4% to all your wins for the rest of the run.' },
    ring: { name: 'Wedding Ring', tag: 'Any', cost: 0, desc: 'Once, it covers a missed quota. Then it is gone.' },
    photo: { name: "June's Photo", tag: 'Any', cost: 0, desc: 'Every point you make pays 20% of the table max.' }
  };
  const SHOP_RELICS = Object.keys(RELICS).filter(k => k !== 'ring' && k !== 'photo');

  // ---------- curses ----------
  const CURSES = {
    marked: { name: 'Marked', desc: 'Miss another quota and it is over.' },
    audit: { name: 'Audited', desc: '10% of every win goes to the house.' },
    heat: { name: 'Heat', desc: 'Table max is 25% lower.' },
    cold: { name: 'Cold Dice', desc: 'Hardways never hit.' },
    jinx: { name: 'Jinxed', desc: 'Your first roll at every table is cursed: rolled twice, the worse one counts.' },
    shakes: { name: 'The Shakes', desc: 'Two fewer rolls at every table.' },
    greedy: { name: 'Interest Hike', desc: 'Every quota is 15% bigger.' }
  };
  const BAD = ['audit', 'heat', 'cold', 'jinx', 'shakes', 'greedy'];

  // ---------- run ----------
  const has = (run, k) => run.relics.includes(k), cursed = (run, k) => run.curses.includes(k);
  const slots = run => 3 + (has(run, 'wallet') ? 1 : 0);
  function newRun() { return { bank: START, stage: 0, relics: ['ring'], curses: [], charms: ['peek', 'markup'], faced: [], extra: 0, paid: 0, rolls: 0, best: START, over: null } }
  const actOf = stage => Math.min(3, Math.floor(stage / 3) + 1);
  const isBoss = stage => stage % 3 === 2;
  const M = (run, col) => Math.round(MAX[col.act] * (col.maxMul || 1) * (cursed(run, 'heat') ? .75 : 1) / MIN) * MIN;
  const tableMax = M, propMax = (run, col) => Math.max(MIN, Math.round(M(run, col) * PROP_SHARE * (has(run, 'propmaster') ? 2 : 1) / 100) * 100);
  const quotaOf = (run, col) => r500((col.q * QS * MAX[col.act] * (has(run, 'tongue') ? .85 : 1) * (cursed(run, 'greedy') ? 1.15 : 1)) + run.extra);
  const rollsOf = (run, col) => col.rolls + (has(run, 'watch') ? 2 : 0) - (cursed(run, 'shakes') ? 2 : 0);
  // the next tables on offer: two of the act's regulars, or the boss
  function offers(run) {
    const act = actOf(run.stage); if (isBoss(run.stage)) return [{ id: ACTS[act].boss, reward: 'relic' }];
    const left = ACTS[act].pool.filter(k => !run.faced.includes(k)); const two = shuffle(left).slice(0, 2).sort((a, b) => PEOPLE[a].tier - PEOPLE[b].tier);
    return two.map(k => ({ id: k, reward: PEOPLE[k].reward }));
  }
  function newRound(run, id, reward) {
    const col = Object.assign({ id }, PEOPLE[id]), N = rollsOf(run, col), rd = { col, reward, N, n: 0, start: run.bank, quota: quotaOf(run, col), fx: {}, loaded: null, events: {}, craters: [], streak: 0, cold: 0, wins: 0, peek: null, log: [] };
    for (const [r, k] of Object.entries(col.ev || {})) if (+r <= N) rd.events[r] = k;
    if (cursed(run, 'jinx') && !rd.events[1]) rd.events[1] = 'cursed';
    if (col.craters) rd.craters = pickCraters(col.craters);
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
    const notes = []; let d, rigged = false, trick = rd.events[rd.n + 1] || null;
    if (trick && rd.fx.bribe) { notes.push('The bribe works: no ' + (trick === 'double' ? 'double or nothing' : trick) + ' this time.'); delete rd.fx.bribe; trick = null }
    if (rd.peek) { d = rd.peek; rd.peek = null }
    else if (rd.fx.weighted) { const t = rd.fx.weighted; delete rd.fx.weighted; d = R() < 1 / 3 ? any(combos(t)) : natural(rd); rigged = true }
    else { d = natural(rd); const g = grace(run, rd, s); if (g && R() < g) { for (let i = g > .5 ? 2 : 1; i--;) { const e = natural(rd); if (dry(s, e) > dry(s, d)) d = e } rd.luck = (rd.luck || 0) + 1 } }
    if (rd.fx.third) { delete rd.fx.third; rigged = true; const c = natural(rd)[0], o = [[d[0], d[1]], [d[0], c], [d[1], c]]; let hi = -1e18; for (const x of o) { const n = dry(strip(s), x); if (n > hi) { hi = n; d = x } } notes.push('Third die: ' + c + '. You keep ' + d.join(' + ') + '.') }
    if (trick === 'cursed') { const e = natural(rd); if (dry(s, e) < dry(s, d)) d = e; notes.push('Cursed dice: rolled twice, the worse one counts.'); rigged = false }
    if (trick === 'cane') { let lo = dry(s, d), w = d; for (const x of variants(d)) { const n = dry(s, x); if (n < lo) { lo = n; w = x } } if (w !== d) notes.push('The cane flips a die: ' + d.join(' + ') + ' becomes ' + w.join(' + ') + '.'); d = w }
    if (rd.fx.nudge && dry(rigged ? strip(s) : s, d) < 0) { delete rd.fx.nudge; let hi = dry(rigged ? strip(s) : s, d), b = d; for (const x of nudges(d)) { const n = dry(rigged ? strip(s) : s, x); if (n > hi) { hi = n; b = x } } if (b !== d) notes.push('Nudge: ' + d.join(' + ') + ' tips to ' + b.join(' + ') + '.'); d = b }
    if (rd.fx.second && dry(rigged ? strip(s) : s, d) < 0) { delete rd.fx.second; notes.push('Second chance: ' + d.join(' + ') + ' is rolled again.'); d = natural(rd) }
    if (rd.loaded) { rd.loaded.left--; if (rd.loaded.left <= 0) rd.loaded = null }
    return { d, rigged, notes, trick };
  }
  // Beginner's luck (hidden): on the first two tables, when you're behind pace, some rolls are quietly
  // taken as the better of two for your bets. The further behind, the more often. Never on trick rolls.
  const GRACE = [+(typeof process !== 'undefined' && process.env.G0 || 1), +(typeof process !== 'undefined' && process.env.G1 || .8)];
  function grace(run, rd, s) {
    const st = run.stage; if (st > 1 || !onPlay(s)) return 0; const left = rd.N - rd.n, need = rd.quota - profit(rd, s); if (need <= 0 || left <= 0) return 0;
    const pace = need / (left * M(run, rd.col)); return GRACE[st] * Math.min(.9, Math.max(0, (pace - .04) * 2.6));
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
    const core = o => o.cat !== 'prop' && o.cat !== 'field' && o.cat !== 'ats';
    let m = 1; if (rd.fx.markup) m *= 2; if (rd.fx.jackpot) m *= rd.fx.jackpot; if (trick === 'double' && t > 7) m *= 2;
    if (has(run, 'coin') && base > 0 && R() < 1 / 8) { m *= 2; lines.push({ t: 'Lucky Coin!', amt: 0 }) }
    const tally = has(run, 'tally') ? 1 + .04 * run.paid : 1;
    for (const o of pend) { if (!win(o)) continue; let k = core(o) ? m : 1;
      if (has(run, 'oddsman') && o.cat === 'odds' && !LAY(o.key)) k *= 1.25;
      if (has(run, 'streak') && (o.cat === 'line' || o.cat === 'odds') && !DONT(o.key) && !LAY(o.key)) k *= 1.2 + .2 * (rd.made || 0);
      if (has(run, 'contrarian') && DONT(o.key)) k *= 1.4;
      if (has(run, 'laylow') && LAY(o.key)) k *= 1.25;
      if (has(run, 'cold') && (DONT(o.key) || LAY(o.key))) k *= 1.15 + .15 * rd.cold;
      if (has(run, 'rabbit') && o.cat === 'hard') k *= 1.25;
      if (has(run, 'press') && o.cat === 'place') k *= 1.2;
      if (has(run, 'propmaster') && o.cat === 'prop') k *= 1.4;
      if (col.hot && (o.cat === 'prop' || o.cat === 'field')) k *= 1 + col.hot;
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
      if (has(run, 'inside') && o.cat === 'place') { let tot = 0; for (const n in s.place) tot += s.place[n]; add(tot * .05, 'Inside Man') }
    }
    if (rd.fx.paint && pt && rd.prePlace) { // every place bet counts as the painted number; a 7 leaves them alone
      const n = rd.fx.paint;
      if (t === n) for (const k in rd.prePlace) if (+k !== n && rd.prePlace[k]) add(rd.prePlace[k] * PP[k], 'Painted ' + k);
      if (t === 7) { let held = 0; for (const k in rd.prePlace) if (rd.prePlace[k]) { s.place[k] = rd.prePlace[k]; held += rd.prePlace[k] } if (held) lines.push({ t: 'Paint holds ' + money(held) + ' in place bets', amt: 0 }) }
    }
    if (has(run, 'charmer')) for (const o of pend) if (CAT(o.key) === 'hard' && o.kind === 'lose' && t !== 7) { s.props[o.key] = o.amt; lines.push({ t: 'Snake Charmer keeps ' + label(o.key), amt: 0 }) }
    if (cursed(run, 'cold')) for (const o of pend) if (o.cat === 'hard' && win(o)) { add(-o.w, 'Cold dice'); }
    if (has(run, 'pairup') && a === b) { let hb = 0; for (const k of ['h4', 'h6', 'h8', 'h10']) hb += (rd.preHard && rd.preHard[k]) || 0; if (hb) add(hb * .3, 'Pair Up') }
    if (has(run, 'yo') && t === 11) add(mm * .5, 'Yo Fever');
    if (has(run, 'photo') && pointMade) add(mm * .2, "June's Photo");
    if (rd.fx.mirror) { let back = 0; for (const o of pend) if (o.kind === 'lose' && (CAT(o.key) === 'line' || CAT(o.key) === 'odds')) back += o.amt; if (back) { delete rd.fx.mirror; add(back, 'Mirror pushes your line') } }
    // the house's cut
    const won = r2(net + bonus); if (cursed(run, 'audit') && won > 0) add(-won * .1, 'Audited');
    if (col.shake && net + bonus >= mm * .5) add(-(net + bonus) * col.shake, 'Shakedown');
    // double or nothing, under 7: everything still on the table goes
    let swept = 0; if (trick === 'double' && t < 7) { swept = onPlay(s); if (swept) { sweep(s); lines.push({ t: 'The Counselor sweeps ' + money(swept), amt: 0 }) } } // chips on the felt, not your bank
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
    rd.prePlace = Object.assign({}, s.place); rd.preHard = Object.assign({}, s.props); rd.stash = null;
    if (rigged) { const st = { props: {}, field: s.field }; for (const k in s.props) if (!/^h(4|6|8|10)$/.test(k)) { st.props[k] = s.props[k]; delete s.props[k] } s.field = 0; if (s.field || Object.keys(st.props).length || st.field) rd.stash = st }
  }
  function afterRoll(run, rd, s) { // props back on, counters on
    if (rd.stash) { Object.assign(s.props, rd.stash.props); s.field = (s.field || 0) + rd.stash.field; rd.stash = null }
    if (!rd.fx.freeze) rd.n++; delete rd.fx.freeze; delete rd.fx.markup; delete rd.fx.jackpot; delete rd.fx.paint; delete rd.events[rd.n];
    run.rolls++; if (rd.col.craters && rd.n % 4 === 0 && rd.n < rd.N) { rd.craters = pickCraters(rd.col.craters); return refundCraters(rd, s) } return 0;
  }
  function refundCraters(rd, s) { let back = 0; for (const n of rd.craters) { if (s.place[n]) { back += s.place[n]; delete s.place[n] } const h = 'h' + n; if (s.props[h]) { back += s.props[h]; delete s.props[h] } } s.bank = r2(s.bank + back); return back }
  // can this bet go down right now?
  function gate(run, rd, s, k, n) {
    if (!rd) return 'Sit down at a table first.'; if (rd.n >= rd.N) return 'No rolls left at this table.';
    const num = n || (/^h(\d+)$/.exec(k) || [])[1]; if (num && rd.craters.includes(+num) && (k === 'place' || /^h/.test(k))) return num + ' has fallen through the table.';
    return null;
  }
  const isProp = (k, zn) => !!(zn && (zn.p || zn.a)) && !/^h(4|6|8|10)$/.test(k) || k === 'field';
  // the table's limits: props and field share a lower limit
  const limit = (run, rd, k, zn) => k === 'field' && has(run, 'grandpa') ? { max: Math.max(propMax(run, rd.col), M(run, rd.col) / 2), name: 'field limit' } : isProp(k, zn) ? { max: propMax(run, rd.col), name: 'prop limit' } : k === 'place' && has(run, 'press') ? { max: M(run, rd.col) * 2, name: 'place limit' } : { max: M(run, rd.col), name: 'table max' };
  const profit = (rd, s) => r2(s.bank + onPlay(s) - rd.start);

  // ---------- charms ----------
  function useCharm(run, rd, s, k, arg) {
    const i = run.charms.indexOf(k); if (i < 0) return null; const c = CHARMS[k];
    if (rd.fx[k] && c.when !== 'now') return c.name + ' is already set.';
    if (k === 'peek') { if (rd.peek) return 'You already peeked.'; rd.peek = natural(rd); run.charms.splice(i, 1); return 'Peek: the first die will be a ' + rd.peek[0] + '.' }
    if (k === 'loaded') rd.loaded = { face: arg, left: 3 };
    else if (k === 'jackpot') rd.fx.jackpot = any([1.5, 2, 3]);
    else if (k === 'paint') rd.fx.paint = arg;
    else if (k === 'weighted') rd.fx.weighted = arg;
    else if (k === 'advance') { const m = MAX[rd ? rd.col.act : actOf(run.stage)]; s ? s.bank = r2(s.bank + 2 * m) : run.bank += 2 * m; if (rd) rd.start = r2(rd.start + 2 * m); run.extra += 2.5 * m }
    else rd.fx[k] = true;
    run.charms.splice(i, 1); return c.name + (k === 'jackpot' ? ': x' + rd.fx.jackpot + ' on your next roll.' : ' is set.');
  }
  function discard(run, k) { const i = run.charms.indexOf(k); if (i >= 0) run.charms.splice(i, 1) }

  // ---------- end of a table ----------
  function endRound(run, rd, bank) {
    const q = rd.quota, made = r2(bank - rd.start), out = { quota: q, made };
    run.bank = bank;
    if (made >= q) { run.bank = r2(run.bank - q); run.paid++; run.extra = 0; out.paid = true; out.bonus = made >= 3 * q ? 'relic' : made >= 2 * q ? 'charm' : null }
    else if (has(run, 'ring')) { run.relics.splice(run.relics.indexOf('ring'), 1); run.extra = 0; out.ring = true; out.paid = true }
    else if (cursed(run, 'marked')) { run.over = 'missed'; out.dead = true }
    else { run.curses.push('marked'); run.extra = r500(Math.max(0, q - Math.max(0, made)) * .5); out.missed = true }
    if (has(run, 'ledger') && !out.dead) { const m = MAX[rd.col.act], i = Math.min(m * .5, Math.max(0, run.bank) * .05); run.bank = r2(run.bank + i); out.interest = r2(i) }
    if (!out.dead) { run.stage++; if (run.stage >= 9) run.over = 'won' }
    if (!run.over && run.bank < MIN) run.over = 'broke';
    run.best = Math.max(run.best, run.bank); return out;
  }

  // ---------- rewards and the back room ----------
  const priceOf = (run, cost, act) => Math.round(cost * MAX[act] * (has(run, 'comp') ? .75 : 1) / 500) * 500;
  function reward(run, kind, act) {
    if (kind === 'relic') return shuffle(SHOP_RELICS.filter(k => !has(run, k))).slice(0, 3).map(k => ({ type: 'relic', k }));
    if (kind === 'charm' || kind === 'charms') return shuffle(Object.keys(CHARMS).filter(k => !['advance', 'weighted', 'jackpot'].includes(k))).slice(0, 3).map(k => ({ type: 'charm', k }));
    return [{ type: 'cash', amt: MAX[act] * 1.0 }];
  }
  function shop(run) {
    const act = actOf(run.stage);
    return { charms: shuffle(Object.keys(CHARMS)).slice(0, 4).map(k => ({ type: 'charm', k, cost: priceOf(run, CHARMS[k].cost, act) })),
      relics: shuffle(SHOP_RELICS.filter(k => !has(run, k))).slice(0, 3).map(k => ({ type: 'relic', k, cost: priceOf(run, RELICS[k].cost * 1.6, act) })),
      cleanse: priceOf(run, .8, act), act };
  }
  const bargain = run => ({ relic: any(SHOP_RELICS.filter(k => !has(run, k))), curse: any(BAD.filter(k => !cursed(run, k))) });

  return { START, MIN, MAX, TRICKS, PEOPLE, ACTS, CHARMS, RELICS, CURSES, newRun, actOf, isBoss, offers, newRound, pick, before, adjust, afterRoll, gate, limit, profit, useCharm, discard, endRound, reward, shop, bargain, tableMax, propMax, quotaOf, rollsOf, slots, has, cursed, priceOf, label, sweep, refundCraters, money };
})();
if (typeof module !== 'undefined') module.exports = RC;
