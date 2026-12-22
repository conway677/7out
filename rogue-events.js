// Seven Out: ? rooms. Each event offers choices that trade one kind of power for another: cash,
// relics, charms, curses, reputation (which raises quotas), rolls at the next table, quota debt.
// An event: { id, scene, title, text, when(run, meta), choices: [{ label, desc, can(run), go(run) -> result text }] }
(function () {
  const RC = typeof module !== 'undefined' ? require('./rogue-core.js') : window.RC;
  const any = RC.any, MAXOF = run => RC.unitOf(run, run.act), money = RC.money; // event money follows your bankroll, like the shop
  const cash = (run, m) => { const v = Math.round(m * MAXOF(run) / 100) * 100; run.bank = Math.max(0, run.bank + v); return v };
  const relic = run => { const pool = RC.ALL_RELICS.filter(k => !run.relics.includes(k) && !(run.locked || []).includes(k)); if (!pool.length) return null; const k = any(pool); run.relics.push(k); return RC.RELICS[k].name };
  const charm = (run, k) => { if (run.charms.length >= RC.slots(run)) return null; k = k || any(Object.keys(RC.CHARMS).filter(x => !(run.locked || []).includes(x) && !['advance', 'iou'].includes(x))); run.charms.push(k); return RC.CHARMS[k].name };
  const BAD = ['audit', 'heat', 'cold', 'jinx', 'shakes', 'greedy'];
  const curse = (run, k) => { k = k || any(BAD.filter(c => !run.curses.includes(c))); if (!k || run.curses.includes(k)) return null; run.curses.push(k); return RC.CURSES[k].name };
  const lift = (run, all) => { const n = run.curses.length, liftable = run.curses.filter(c => c !== 'package'); if (all) run.curses = run.curses.filter(c => c === 'package'); else if (liftable.length) run.curses.splice(run.curses.indexOf(liftable.includes('marked') ? 'marked' : liftable[liftable.length - 1]), 1); return n - run.curses.length };
  const loseRelic = run => { const mine = run.relics.filter(k => k !== 'ring' && k !== 'photo'); if (!mine.length) return null; const k = any(mine); run.relics.splice(run.relics.indexOf(k), 1); return RC.RELICS[k].name };
  const R = Math.random, pct = m => money(Math.round(m * 100) / 100);
  const can = m => run => run.bank >= m * MAXOF(run) || 'Not enough cash.';
  const passLine = () => { const d = () => 1 + Math.floor(R() * 6); let t = d() + d(); if (t === 7 || t === 11) return true; if (t === 2 || t === 3 || t === 12) return false; const p = t; for (;;) { t = d() + d(); if (t === p) return true; if (t === 7) return false } };

  const EVENTS = [
    { id: 'attendant', scene: 'floor', title: 'The Bathroom Attendant', text: 'An old man in a bow tie hands you a warm towel. "Rough night, kid? Funny. You had that same look an hour ago."',
      choices: [
        { label: 'Tip him', cost: .5, desc: run => `Pay ${money(.5 * MAXOF(run))}. He might know something.`, can: can(.5), go: run => { cash(run, -.5); if (R() < .6) { const c = charm(run); return c ? `"Table four's been running hot." You get a charm: ${c}.` : '"Table four\'s been running hot." (Your charm slots are full.)' } return 'He just smiles and folds the towel.' } },
        { label: 'Ask about 9:14', desc: () => 'Lift a curse. People will talk: reputation +1.', can: run => run.curses.length > 0 || 'You have no curses.', go: run => { lift(run); run.rep = (run.rep || 0) + 1; return '"Forty years I\'ve handed out towels at 9:14." He presses something into your hand. A curse lifts.' } },
        { label: 'Leave', desc: () => 'Nothing happens.', go: () => 'You dry your hands and go.' }] },
    { id: 'wallet', scene: 'floor', title: 'A Lost Wallet', text: 'A fat wallet under a stool by the cage. Somebody had a good night.',
      choices: [
        { label: 'Keep it', desc: run => `+${money(2 * MAXOF(run))}. Somebody saw: curse Heat (table max 25% lower).`, go: run => { cash(run, 2); curse(run, 'heat'); return 'You pocket it. Across the floor, a pit boss writes something down.' } },
        { label: 'Turn it in', desc: () => 'The cage might reward you: a Comp Card, or cash if you have one.', go: run => { if (!run.relics.includes('comp')) { run.relics.push('comp'); return 'The cashier slides you a Comp Card. "Honest people get the good rate."' } const v = cash(run, 1); return `A reward: ${money(v)}.` } },
        { label: 'Leave it', desc: () => 'Nothing happens.', go: () => 'Not your business.' }] },
    { id: 'poker', scene: 'diner', title: 'The Card Room', text: 'A private game behind a bead curtain. Five old men, a pot of coffee, and an empty seat. Buy-in is 2 table maxes.',
      choices: [
        { label: 'Sit in', desc: run => `Pay ${money(2 * MAXOF(run))}. About 45%: win ${money(5 * MAXOF(run))}.`, can: can(2), go: run => { cash(run, -2); if (R() < .45) { const v = cash(run, 5); return `Kings full. You rake in ${money(v)}.` } return 'Second-best hand. The old men nod politely.' } },
        { label: 'Watch and learn', desc: () => 'Gain Peek and Loaded Die. Your next table has 2 fewer rolls.', go: run => { const a = charm(run, 'peek'), b = charm(run, 'loaded'); run.next.rolls = (run.next.rolls || 0) - 2; return `You learn to read the dice. ${[a, b].filter(Boolean).join(' and ') || 'Your charm slots are full, though.'} You lose track of time.` } },
        { label: 'Leave', desc: () => 'Nothing happens.', go: () => 'You let the curtain fall.' }] },
    { id: 'pawn', scene: 'street', title: 'Pawnshop on Fremont', text: 'Behind the glass: guitars, watches, a saxophone, a whole case of wedding rings. The owner doesn\'t look up.',
      choices: [
        { label: 'Pawn a relic', desc: run => 'Lose a random relic. Get 2.5 table maxes for it.', can: run => run.relics.some(k => k !== 'ring' && k !== 'photo') || 'Nothing to pawn.', go: run => { const r = loseRelic(run); const v = cash(run, 2.5); return `${r} goes behind the glass. ${money(v)} in your pocket.` } },
        { label: 'Mystery box', desc: run => `Pay ${money(1.5 * MAXOF(run))} for a random relic.`, can: can(1.5), go: run => { cash(run, -1.5); const r = relic(run); return r ? `Inside: ${r}.` : 'The box is empty. Of course it is.' } },
        { label: 'Pawn the ring', desc: run => `Lose your Wedding Ring (it covers a missed quota). +${money(3 * MAXOF(run))}.`, can: run => run.relics.includes('ring') || 'You already lost the ring.', go: run => { run.relics.splice(run.relics.indexOf('ring'), 1); const v = cash(run, 3); return `He weighs it twice. ${money(v)}. You don't look at your hand.` } },
        { label: 'Walk out', desc: () => 'Nothing happens.', go: () => 'The bell over the door rings behind you.' }] },
    { id: 'nephew', scene: 'diner', title: "Lenny's Nephew", text: 'Vito, Lenny\'s nephew, slides into your booth. "Uncle says you\'re good for it. Need a little float?"',
      choices: [
        { label: 'Take the float', desc: run => `+${money(4 * MAXOF(run))} now. Your next quota is ${money(5 * MAXOF(run))} bigger.`, go: run => { const v = cash(run, 4); run.extra += 5 * MAXOF(run); return `${money(v)}, counted twice. "Pay it back with the next one, yeah?"` } },
        { label: 'Do him a favor', desc: () => 'Lift every curse. Word gets around: reputation +2.', can: run => run.curses.length > 0 || 'You have no curses.', go: run => { lift(run, true); run.rep = (run.rep || 0) + 2; return 'You drive a package across town. Don\'t ask what was in it. Your slate comes back clean.' } },
        { label: 'No thanks', desc: () => 'Nothing happens.', go: () => '"Suit yourself."' }] },
    { id: 'chapel', scene: 'chapel', title: 'The Chapel Next Door', text: 'Father Ray is sweeping up. He\'s heard every confession on this strip. "Sit, son."',
      choices: [
        { label: 'Confess', desc: () => 'Lift every curse, even Marked. Lose a quarter of your bank.', can: run => run.curses.length > 0 || 'Nothing to confess.', go: run => { lift(run, true); const v = Math.round(run.bank * .25); run.bank -= v; return `You tell him everything. He doesn\'t blink. You leave ${money(v)} in the box and feel lighter.` } },
        { label: 'Light a candle', desc: run => `Pay ${money(.5 * MAXOF(run))} for a random charm.`, can: can(.5), go: run => { cash(run, -.5); const c = charm(run); return c ? `The candle catches. You find ${c} in your pocket.` : 'The candle catches. (Your charm slots are full.)' } },
        { label: 'Pray for June', desc: () => 'Reputation -1. Things cool off.', go: run => { run.rep = Math.max(0, (run.rep || 0) - 1); return 'For a while nobody looks for you. It\'s quiet.' } }] },
    { id: 'magician', scene: 'casino', title: 'The Great Zamboni', text: 'In the lounge, a magician in a cape asks for a volunteer. He points at you.',
      choices: [
        { label: 'Volunteer', desc: () => '70%: a random relic appears. 30%: one of yours vanishes.', go: run => { if (R() < .7) { const r = relic(run); return r ? `Ta-da! ${r} from behind your ear.` : 'Ta-da! Nothing. The crowd claps anyway.' } const r = loseRelic(run); return r ? `He makes ${r} disappear. It doesn't come back.` : 'He tries to make something vanish. You have nothing worth taking.' } },
        { label: 'Heckle him', desc: () => 'Gain Second Chance. People notice: reputation +1.', go: run => { const c = charm(run, 'second'); run.rep = (run.rep || 0) + 1; return `The crowd loves it. Zamboni doesn\'t. ${c ? 'You palm his ' + c + '.' : ''}` } },
        { label: 'Just watch', desc: () => 'Nothing happens.', go: () => 'A dove. Another dove. You leave before the third.' }] },
    { id: 'highlimit', scene: 'floor', title: 'The High Limit Room', text: 'Velvet rope, one table, one dealer. "One roll on the pass line, sir. Play to the decision."',
      choices: [
        { label: 'Half your bank', desc: run => `Bet ${money(Math.round(run.bank / 2))} on one pass line decision (about 49%).`, can: run => run.bank >= 1000 || 'Not enough.', go: run => { const b = Math.round(run.bank / 2); if (passLine()) { run.bank += b; return `Winner! +${money(b)}.` } run.bank -= b; return `Seven out. -${money(b)}.` } },
        { label: 'A quarter', desc: run => `Bet ${money(Math.round(run.bank / 4))} on one pass line decision.`, can: run => run.bank >= 1000 || 'Not enough.', go: run => { const b = Math.round(run.bank / 4); if (passLine()) { run.bank += b; return `Winner! +${money(b)}.` } run.bank -= b; return `Seven out. -${money(b)}.` } },
        { label: 'Walk', desc: () => 'Nothing happens.', go: () => 'The velvet rope goes back up.' }] },
    { id: 'stranger', scene: 'floor', title: 'The Man From 409', when: (run, m) => m && m.loop >= 3, text: 'The man at the end of the rail. Same seat every loop. "My daughter\'s in 409. I\'ve been here a long time, friend."',
      choices: [
        { label: 'Trade the ring', desc: () => 'Lose your Wedding Ring. Gain his Lucky Dice.', can: run => (run.relics.includes('ring') && !run.relics.includes('luckydice')) || 'You need your ring (and not already his dice).', go: run => { run.relics.splice(run.relics.indexOf('ring'), 1); run.relics.push('luckydice'); return '"I won\'t need these where I\'m going." He looks at the ring a long time.' } },
        { label: 'Listen', desc: () => 'Your next table has no tricks at all.', go: run => { run.next.fix = 1; return 'He tells you exactly how the next collector cheats. You won\'t fall for any of it.' } },
        { label: 'Walk', desc: () => 'Nothing happens.', go: () => 'He nods and goes back to his bet.' }] },
    { id: 'cigar', scene: 'office', title: 'The Cigar Lounge', text: 'A man with the Counselor\'s ring on his pinky offers you a chair. "Deals. I make deals."',
      choices: [
        { label: 'One deal', desc: () => 'A random relic and a random curse.', go: run => { const r = relic(run), c = curse(run); return `You shake. ${r || 'Nothing'} is yours. So is ${c || 'his goodwill'}.` } },
        { label: 'Two deals', desc: () => 'Two random relics and two random curses.', go: run => { const r = [relic(run), relic(run)].filter(Boolean), c = [curse(run), curse(run)].filter(Boolean); return `You shake twice. ${r.join(' and ') || 'Nothing'}. And ${c.join(' and ') || 'nothing bad, somehow'}.` } },
        { label: 'Refuse', desc: () => 'Nothing happens.', go: () => '"Another time."' }] },
    { id: 'slots', scene: 'floor', title: 'Slot Row', text: 'A row of old reel machines. One is called Golden Mile Deluxe and it is definitely looking at you.',
      choices: [
        { label: 'Pull once', desc: run => `Pay ${money(.5 * MAXOF(run))}. 8%: ${money(6 * MAXOF(run))}. 25%: ${money(MAXOF(run))}.`, can: can(.5), go: run => pulls(run, 1) },
        { label: 'Pull three times', desc: run => `Pay ${money(1.5 * MAXOF(run))} for three pulls.`, can: can(1.5), go: run => pulls(run, 3) },
        { label: 'Walk', desc: () => 'Nothing happens.', go: () => 'The machine sighs.' }] },
    { id: 'call', scene: 'phone', title: 'June Calls', text: 'Your phone buzzes. June. 11:40 PM. The collector at the next table is waiting.',
      choices: [
        { label: 'Pick up', desc: () => 'Lift a curse (Marked first). Your next table has 2 fewer rolls.', go: run => { const n = lift(run); run.next.rolls = (run.next.rolls || 0) - 2; return n ? 'You talk for twenty minutes about nothing. Something heavy comes off you.' : 'You talk for twenty minutes about nothing. You\'re late, and you don\'t care.' } },
        { label: 'Let it ring', desc: run => `Keep working. +${money(MAXOF(run))}.`, go: run => { const v = cash(run, 1); return `You win ${money(v)} in the time it would have taken. It doesn't feel like winning.` } }] },
    { id: 'valet', scene: 'street', title: 'The Valet Stand', text: 'The Don\'s Cadillac sits at the curb with the engine running. The valet is on a smoke break.',
      choices: [
        { label: 'Take it for a spin', desc: () => '50%: a relic from the glovebox. 50%: you get caught (curse The Shakes).', go: run => { if (R() < .5) { const r = relic(run); return r ? `In the glovebox: ${r}. You park it back exactly.` : 'Nice car. Nothing in the glovebox.' } curse(run, 'shakes'); return 'Headlights. Somebody saw. Your hands won\'t stop shaking.' } },
        { label: 'Tip the valet', desc: run => `Pay ${money(.5 * MAXOF(run))}. +1 roll at every table this act.`, can: can(.5), go: run => { cash(run, -.5); run.actRolls = (run.actRolls || 0) + 1; return '"I\'ll keep your car right up front." You save time all night.' } },
        { label: 'Walk', desc: () => 'Nothing happens.', go: () => 'You leave the keys alone.' }] },
    { id: 'smith', scene: 'office', title: 'The Dice Smith', text: 'Upstairs, a jeweler\'s loupe, a drill press, and a thousand dice. "I can make a die do anything. For a price."',
      choices: [
        { label: 'Shave a pair', desc: run => `Pay ${money(MAXOF(run))} for Weighted Pips.`, can: can(1), go: run => { cash(run, -1); const c = charm(run, 'weighted'); return c ? 'Two dice, shaved so thin you can\'t tell. Weighted Pips.' : 'He shaves them, but your charm slots are full. No refunds.' } },
        { label: 'Swap your charms', desc: () => 'Trade every charm you hold for a random new one each.', can: run => run.charms.length > 0 || 'You have no charms.', go: run => { const n = run.charms.length; run.charms = []; const got = []; for (let i = 0; i < n; i++) got.push(charm(run)); return 'He sweeps your charms into a drawer and hands back: ' + got.filter(Boolean).join(', ') + '.' } },
        { label: 'Extra pocket', desc: run => `Pay ${money(3 * MAXOF(run))} for +1 charm slot for the rest of the run.`, can: can(3), go: run => { cash(run, -3); run.slotBonus = (run.slotBonus || 0) + 1; return 'He sews a hidden pocket into your jacket.' } },
        { label: 'Leave', desc: () => 'Nothing happens.', go: () => 'He goes back to his drill press.' }] },
    { id: 'pigeon', scene: 'street', title: 'A Pigeon', text: 'A tourist in a Hawaiian shirt has a pocket full of chips and no idea what a hardway is. "Hey buddy, you know this game?"',
      choices: [
        { label: 'Hustle him', desc: run => `+${money(2 * MAXOF(run))}. Ugly: reputation +1 and curse Jinxed.`, go: run => { cash(run, 2); run.rep = (run.rep || 0) + 1; curse(run, 'jinx'); return 'You teach him the field. He loses everything. You don\'t feel lucky.' } },
        { label: 'Teach him right', desc: () => 'Gain a random charm. Lose nothing.', go: run => { const c = charm(run); return `He buys you a drink and gives you his lucky trinket: ${c || 'a keychain (your slots are full)'}.` } },
        { label: 'Ignore him', desc: () => 'Nothing happens.', go: () => 'Somebody else will find him.' }] }
  ];
  // events you can keep coming back to inside one visit: return { t, stay: true } to keep the choices up
  const ev = (run, id) => (run.ev = run.ev || {}, run.ev[id] = run.ev[id] || { n: 0 });
  EVENTS.push(
    { id: 'claw', scene: 'floor', title: 'The Claw Machine', text: 'Behind the arcade, a claw machine full of plush dice. Under the dice, something glints. A relic, maybe.',
      choices: [
        { label: 'Reach in', desc: run => { const e = ev(run, 'claw'); return `Pay ${money((.5 + .25 * e.n) * MAXOF(run))}. ${Math.round((25 + 12 * e.n))}% to grab it. Each try costs more and gets closer.` }, can: run => run.bank >= (.5 + .25 * ev(run, 'claw').n) * MAXOF(run) || 'Not enough cash.',
          go: run => { const e = ev(run, 'claw'); cash(run, -(.5 + .25 * e.n)); if (R() < .25 + .12 * e.n) { e.n = 0; const r = relic(run); return { t: r ? `The claw closes. ${r}!` : 'The claw closes on... nothing worth having.' } } e.n++; return { t: ['A plush 7. You leave it.', 'It slips at the last second.', 'So close. The glint is right at the edge now.', 'The claw grazes it. One more?'][Math.min(3, e.n - 1)], stay: true } } },
        { label: 'Walk away', desc: () => 'Keep what you have.', go: () => 'The machine plays a sad little song.' }] },
    { id: 'safe', scene: 'office', title: 'The Safe Upstairs', text: "An empty office, an old Mosler safe, and nobody around. Every minute you spend on the dial is a minute you're late to the next table.",
      choices: [
        { label: 'Work the dial', desc: run => { const e = ev(run, 'safe'); return `Your next table gets 1 fewer roll. ${30 + 15 * e.n}% it opens: ${money(4 * MAXOF(run))} and a charm.` }, can: run => (run.next.rolls || 0) > -5 || 'You are already very late.',
          go: run => { const e = ev(run, 'safe'); run.next.rolls = (run.next.rolls || 0) - 1; if (R() < .3 + .15 * e.n) { e.n = 0; const v = cash(run, 4), c = charm(run); return { t: `Click. ${money(v)}${c ? ' and ' + c : ''}.` } } e.n++; return { t: ['Nothing. The tumblers feel stiff.', 'Two of three numbers. You think.', 'You can feel the last tumbler. Almost.'][Math.min(2, e.n - 1)], stay: true } } },
        { label: 'Leave it', desc: () => 'Nothing happens.', go: () => 'Footsteps in the hall. You leave.' }] },
    { id: 'pigeons', scene: 'street', title: 'The Pigeon Man', text: 'An old man on a bench, feeding pigeons. "They remember who feeds them," he says. "Every one of them."',
      choices: [
        { label: 'Feed them', desc: run => { const e = ev(run, 'pigeons'); return `Pay ${money(.3 * MAXOF(run))}. ${e.n >= 2 ? 'The big grey one is watching you.' : `Fed ${e.n} time${e.n === 1 ? '' : 's'}.`}` }, can: run => run.bank >= .3 * MAXOF(run) || 'Not enough cash.',
          go: run => { const e = ev(run, 'pigeons'); cash(run, -.3); e.n++; if (e.n >= 3) { e.n = 0; const r = relic(run); return { t: `The big grey pigeon flies off and comes back with something in its beak: ${r || 'a bottle cap'}.` } } return { t: e.n === 1 ? 'They swarm your shoes.' : 'The big grey one lands on your shoulder.', stay: true } } },
        { label: 'Shoo them', desc: () => 'Nothing happens.', go: () => 'They scatter. The old man frowns.' }] },
    { id: 'package', scene: 'diner', title: "Vito's Package", when: run => run.act < 3, text: 'Vito slides a shoebox across the table, taped shut. "Carry this. Next act, bring it to Uncle\'s back room. Don\'t open it. Don\'t ask."',
      choices: [
        { label: 'Take the job', desc: () => `Curse: Vito's Package (1 fewer roll at every table, nothing lifts it) until you reach Lenny's back room in the next act. Then: a relic and 3 table maxes.`, go: run => { run.curses.push('package'); (run.quests = run.quests || []).push({ id: 'package', act: run.act + 1, name: "Deliver Vito's package", desc: `Reach Lenny's back room in Act ${run.act + 1}.` }); return 'It\'s heavier than a shoebox should be.' } },
        { label: 'Not my business', desc: () => 'Nothing happens.', go: () => '"Your loss."' }] },
    { id: 'marker', scene: 'floor', title: "The High Roller's Marker", text: 'A man in a white suit has been watching your action. "I\'ll make you a bet. Double one of your quotas before this act is out."',
      choices: [
        { label: 'Shake on it', desc: run => `+${money(MAXOF(run))} now. Make 2x the quota at one of your next 2 tables this act: a relic and ${money(2 * MAXOF(run))}. Fail: a random curse.`, go: run => { cash(run, 1); (run.quests = run.quests || []).push({ id: 'marker', act: run.act, left: 2, name: "The high roller's bet", desc: 'Make 2x the quota at one of your next 2 tables this act.' }); return '"Make it interesting." He writes your name on a marker.' } },
        { label: 'Pass', desc: () => 'Nothing happens.', go: () => 'He shrugs and goes back to his drink.' }] }
  );
  function pulls(run, n) { let out = []; cash(run, -.5 * n); for (let i = 0; i < n; i++) { const r = R(); if (r < .08) out.push('JACKPOT ' + money(cash(run, 6))); else if (r < .33) out.push(money(cash(run, 1))); else out.push('nothing') } return 'Pull: ' + out.join(' · ') + '.' }
  // a ? room: an event you haven't seen this run (sometimes it's an ambush)
  function pickEvent(run, meta) { const pool = EVENTS.filter(e => !run.seenEv.includes(e.id) && (!e.when || e.when(run, meta))); if (!pool.length) return null; const e = any(pool); run.seenEv.push(e.id); return e }
  RC.EVENTS = EVENTS; RC.pickEvent = pickEvent;
})();
