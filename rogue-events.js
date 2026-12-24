// Seven Out: ? rooms. Each event offers choices that trade one kind of power for another:
// Markers (the shop currency), bankroll (your life), relics, charms, curses, reputation (which
// raises quotas), rolls at the next table, quota debt.
// An event: { id, scene, title, text, when(run, meta), choices: [{ label, desc(run), can(run), go(run) -> text or { t, stay } }] }
(function () {
  const RC = typeof module !== 'undefined' ? require('./rogue-core.js') : window.RC;
  const any = RC.any, money = RC.money, R = Math.random;
  const UNIT = run => RC.MAX[run.act]; // bankroll stakes are in table maxes
  const bank = (run, m) => { const v = Math.round(m * UNIT(run) / 100) * 100; run.bank = Math.max(0, run.bank + v); return Math.abs(v) };
  const mk = (run, n) => { run.marks = Math.max(0, (run.marks || 0) + n); return n };
  const canMk = n => run => (run.marks || 0) >= n || `You need ${n} Markers.`;
  const canBank = m => run => run.bank >= m * UNIT(run) + RC.MIN || 'Not enough bankroll.';
  const M = n => n + (n === 1 ? ' Marker' : ' Markers');
  const relic = (run, odds) => { const k = RC.draw(RC.ALL_RELICS.filter(k => !run.relics.includes(k) && !(run.locked || []).includes(k)), 1, odds || { common: .6, uncommon: .3, rare: .1 })[0]; if (!k) return null; run.relics.push(k); return RC.RELICS[k].name };
  const charm = (run, k) => { if (run.charms.length >= RC.slots(run)) return null; k = k || RC.draw(Object.keys(RC.CHARMS).filter(x => !(run.locked || []).includes(x) && !['advance', 'iou'].includes(x)), 1, { common: .6, uncommon: .3, rare: .1 })[0]; run.charms.push(k); return RC.CHARMS[k].name };
  const BAD = ['audit', 'heat', 'cold', 'jinx', 'shakes', 'greedy'];
  const curse = (run, k) => { k = k || any(BAD.filter(c => !run.curses.includes(c))); if (!k || run.curses.includes(k)) return null; run.curses.push(k); return RC.CURSES[k].name };
  const lift = (run, all) => { const n = run.curses.length, liftable = run.curses.filter(c => c !== 'package' && c !== 'marked'); if (all) run.curses = run.curses.filter(c => c === 'package' || c === 'marked'); else if (liftable.length) run.curses.splice(run.curses.lastIndexOf(liftable[liftable.length - 1]), 1); return n - run.curses.length };
  const loseRelic = run => { const mine = run.relics.filter(k => k !== 'ring' && k !== 'photo' && RC.RELICS[k]); if (!mine.length) return null; const k = any(mine); run.relics.splice(run.relics.indexOf(k), 1); return RC.RELICS[k].name };
  const passLine = () => { const d = () => 1 + Math.floor(R() * 6); let t = d() + d(); if (t === 7 || t === 11) return true; if (t === 2 || t === 3 || t === 12) return false; const p = t; for (;;) { t = d() + d(); if (t === p) return true; if (t === 7) return false } };
  const leave = (label, t) => ({ label: label || 'Leave', desc: () => 'Nothing happens.', go: () => t || 'You move on.' });
  const ev = (run, id) => (run.ev = run.ev || {}, run.ev[id] = run.ev[id] || { n: 0 });

  const EVENTS = [
    { id: 'attendant', scene: 'floor', title: 'The Bathroom Attendant', text: 'An old man in a bow tie hands you a warm towel. "Rough night, kid? Funny. You had that same look an hour ago."',
      choices: [
        { label: 'Tip him', desc: () => 'Pay 1 Marker. He might know something (60%: a charm).', can: canMk(1), go: run => { mk(run, -1); if (R() < .6) { const c = charm(run); return c ? `"Table four's been running hot." He slips you ${c}.` : '"Table four\'s been running hot." (Your charm slots are full.)' } return 'He just smiles and folds the towel.' } },
        { label: 'Ask about 9:14', desc: () => 'Lift a curse. People will talk: reputation +1.', can: run => run.curses.some(c => c !== 'package') || 'You have no curses.', go: run => { lift(run); run.rep = (run.rep || 0) + 1; return '"Forty years I\'ve handed out towels at 9:14." He presses something into your hand. A curse lifts.' } },
        leave('Leave', 'You dry your hands and go.')] },
    { id: 'wallet', scene: 'floor', title: 'A Lost Wallet', text: 'A fat wallet under a stool by the cage. Somebody had a good night.',
      choices: [
        { label: 'Keep it', desc: run => `+${money(2 * UNIT(run))} bankroll. Somebody saw: curse Heat (table max 25% lower).`, go: run => { bank(run, 2); curse(run, 'heat'); return 'You pocket it. Across the floor, a pit boss writes something down.' } },
        { label: 'Turn it in', desc: () => 'The cage rewards honesty: a Comp Card, or 3 Markers if you have one.', go: run => { if (!run.relics.includes('comp')) { run.relics.push('comp'); return 'The cashier slides you a Comp Card. "Honest people get the good rate."' } mk(run, 3); return 'A reward: 3 Markers.' } },
        leave('Leave it', 'Not your business.')] },
    { id: 'poker', scene: 'diner', title: 'The Card Room', text: 'A private game behind a bead curtain. Five old men, a pot of coffee, and an empty seat. Buy-in is 2 table maxes.',
      choices: [
        { label: 'Sit in', desc: run => `Stake ${money(2 * UNIT(run))} of your bankroll. 45%: win ${money(5 * UNIT(run))}.`, can: canBank(2), go: run => { bank(run, -2); if (R() < .45) { const v = bank(run, 5); return `Kings full. You rake in ${money(v)}.` } return 'Second-best hand. The old men nod politely.' } },
        { label: 'Watch and learn', desc: () => 'Gain Peek and Loaded Die. Your next table has 2 fewer rolls.', go: run => { const a = charm(run, 'peek'), b = charm(run, 'loaded'); run.next.rolls = (run.next.rolls || 0) - 2; return `You learn to read the dice. ${[a, b].filter(Boolean).join(' and ') || 'Your charm slots are full, though.'} You lose track of time.` } },
        leave()] },
    { id: 'pawn', scene: 'street', title: 'Pawnshop on Fremont', text: 'Behind the glass: guitars, watches, a saxophone, a whole case of wedding rings. The owner doesn\'t look up.',
      choices: [
        { label: 'Pawn a relic', desc: () => 'Lose a random relic. Get 5 Markers.', can: run => run.relics.some(k => k !== 'ring' && k !== 'photo') || 'Nothing to pawn.', go: run => { const r = loseRelic(run); mk(run, 5); return `${r} goes behind the glass. 5 Markers in your pocket.` } },
        { label: 'Mystery box', desc: () => 'Pay 6 Markers for a random relic (could be anything).', can: canMk(6), go: run => { mk(run, -6); const r = relic(run, { common: .5, uncommon: .35, rare: .15 }); return r ? `Inside: ${r}.` : 'The box is empty. Of course it is.' } },
        { label: 'Pawn the ring', desc: () => 'Lose your Wedding Ring (it covers a missed quota). +7 Markers.', can: run => run.relics.includes('ring') || 'You already lost the ring.', go: run => { run.relics.splice(run.relics.indexOf('ring'), 1); mk(run, 7); return 'He weighs it twice. 7 Markers. You don\'t look at your hand.' } },
        leave('Walk out', 'The bell over the door rings behind you.')] },
    { id: 'nephew', scene: 'diner', title: "Lenny's Nephew", text: 'Vito, Lenny\'s nephew, slides into your booth. "Uncle says you\'re good for it. Need a little float?"',
      choices: [
        { label: 'Take the float', desc: run => `+5 Markers now. Your next quota is ${money(3 * UNIT(run))} bigger.`, go: run => { mk(run, 5); run.extra += 3 * UNIT(run); return '5 Markers, counted twice. "Pay it back with the next one, yeah?"' } },
        { label: 'Do him a favor', desc: () => 'Lift every curse. Word gets around: reputation +2.', can: run => run.curses.some(c => c !== 'package') || 'You have no curses.', go: run => { lift(run, true); run.rep = (run.rep || 0) + 2; return 'You drive a package across town. Don\'t ask what was in it. Your slate comes back clean.' } },
        leave('No thanks', '"Suit yourself."')] },
    { id: 'chapel', scene: 'chapel', title: 'The Chapel Next Door', text: 'Father Ray is sweeping up. He\'s heard every confession on this strip. "Sit, son."',
      choices: [
        { label: 'Confess', desc: () => 'Lift every curse (not Marked). Lose a quarter of your bankroll.', can: run => run.curses.some(c => c !== 'package' && c !== 'marked') || 'Nothing to confess.', go: run => { lift(run, true); const v = Math.round(run.bank * .25); run.bank -= v; return `You tell him everything. He doesn\'t blink. You leave ${money(v)} in the box and feel lighter.` } },
        { label: 'Light a candle', desc: () => 'Pay 2 Markers for a random charm.', can: canMk(2), go: run => { mk(run, -2); const c = charm(run); return c ? `The candle catches. You find ${c} in your pocket.` : 'The candle catches. (Your charm slots are full.)' } },
        { label: 'Pray for June', desc: () => 'Reputation -1. Things cool off.', go: run => { run.rep = Math.max(0, (run.rep || 0) - 1); return 'For a while nobody looks for you. It\'s quiet.' } }] },
    { id: 'magician', scene: 'casino', title: 'The Great Zamboni', text: 'In the lounge, a magician in a cape asks for a volunteer. He points at you.',
      choices: [
        { label: 'Volunteer', desc: () => '65%: a random relic appears. 35%: one of yours vanishes.', go: run => { if (R() < .65) { const r = relic(run); return r ? `Ta-da! ${r} from behind your ear.` : 'Ta-da! Nothing. The crowd claps anyway.' } const r = loseRelic(run); return r ? `He makes ${r} disappear. It doesn't come back.` : 'He tries to make something vanish. You have nothing worth taking.' } },
        { label: 'Heckle him', desc: () => 'Gain Second Chance. People notice: reputation +1.', go: run => { const c = charm(run, 'second'); run.rep = (run.rep || 0) + 1; return `The crowd loves it. Zamboni doesn\'t. ${c ? 'You palm his ' + c + '.' : ''}` } },
        leave('Just watch', 'A dove. Another dove. You leave before the third.')] },
    { id: 'highlimit', scene: 'floor', title: 'The High Limit Room', text: 'Velvet rope, one table, one dealer. "One decision on the pass line, sir. Markers only."',
      choices: [
        { label: 'Bet your Markers', desc: run => `Bet all ${M(run.marks || 0)} on one pass line decision (about 49%) to double them.`, can: run => (run.marks || 0) >= 2 || 'You need at least 2 Markers.', go: run => { const b = run.marks; if (passLine()) { mk(run, b); return `Winner! You walk out with ${M(run.marks)}.` } run.marks = 0; return 'Seven out. The dealer sweeps your Markers.' } },
        { label: 'Bet half your bankroll', desc: run => `Bet ${money(Math.round(run.bank / 2))} on one pass line decision.`, can: run => run.bank >= 2000 || 'Not enough.', go: run => { const b = Math.round(run.bank / 2); if (passLine()) { run.bank += b; return `Winner! +${money(b)}.` } run.bank -= b; return `Seven out. -${money(b)}.` } },
        leave('Walk', 'The velvet rope goes back up.')] },
    { id: 'stranger', scene: 'floor', title: 'The Man From 409', when: (run, m) => m && m.loop >= 3, text: 'The man at the end of the rail. Same seat every loop. "My daughter\'s in 409. I\'ve been here a long time, friend."',
      choices: [
        { label: 'Trade the ring', desc: () => 'Lose your Wedding Ring. Gain his Lucky Dice.', can: run => (run.relics.includes('ring') && !run.relics.includes('luckydice')) || 'You need your ring (and not already his dice).', go: run => { run.relics.splice(run.relics.indexOf('ring'), 1); run.relics.push('luckydice'); return '"I won\'t need these where I\'m going." He looks at the ring a long time.' } },
        { label: 'Listen', desc: () => 'Your next table has no tricks at all.', go: run => { run.next.fix = 1; return 'He tells you exactly how the next collector cheats. You won\'t fall for any of it.' } },
        leave('Walk', 'He nods and goes back to his bet.')] },
    { id: 'cigar', scene: 'office', title: 'The Cigar Lounge', text: 'A man with the Counselor\'s ring on his pinky offers you a chair. "Deals. I make deals."',
      choices: [
        { label: 'One deal', desc: () => 'A random relic and a random curse.', go: run => { const r = relic(run), c = curse(run); return `You shake. ${r || 'Nothing'} is yours. So is ${c || 'his goodwill'}.` } },
        { label: 'Two deals', desc: () => 'Two random relics and two random curses.', go: run => { const r = [relic(run), relic(run)].filter(Boolean), c = [curse(run), curse(run)].filter(Boolean); return `You shake twice. ${r.join(' and ') || 'Nothing'}. And ${c.join(' and ') || 'nothing bad, somehow'}.` } },
        leave('Refuse', '"Another time."')] },
    { id: 'slots', scene: 'floor', title: 'Slot Row', text: 'A row of old reel machines that take Markers. One is called Golden Mile Deluxe and it is definitely looking at you.',
      choices: [
        { label: 'Pull', desc: () => 'Pay 1 Marker. 8%: 8 Markers. 25%: 2 Markers.', can: canMk(1), go: run => { mk(run, -1); const r = R(); const t = r < .08 ? `JACKPOT! ${M(mk(run, 8))}.` : r < .33 ? `Two cherries: ${M(mk(run, 2))}.` : 'Nothing.'; return { t: t + ` You have ${M(run.marks)}.`, stay: true } } },
        leave('Walk', 'The machine sighs.')] },
    { id: 'call', scene: 'phone', title: 'June Calls', text: 'Your phone buzzes. June. 11:40 PM. The collector at the next table is waiting.',
      choices: [
        { label: 'Pick up', desc: () => 'Lift a curse (not Marked). Your next table has 2 fewer rolls.', go: run => { const n = lift(run); run.next.rolls = (run.next.rolls || 0) - 2; return n ? 'You talk for twenty minutes about nothing. Something heavy comes off you.' : 'You talk for twenty minutes about nothing. You\'re late, and you don\'t care.' } },
        { label: 'Let it ring', desc: () => 'Keep working. +3 Markers.', go: run => { mk(run, 3); return 'You grind out 3 Markers in the time it would have taken. It doesn\'t feel like winning.' } }] },
    { id: 'valet', scene: 'street', title: 'The Valet Stand', text: 'The Don\'s Cadillac sits at the curb with the engine running. The valet is on a smoke break.',
      choices: [
        { label: 'Take it for a spin', desc: () => '50%: a relic from the glovebox. 50%: you get caught (curse The Shakes).', go: run => { if (R() < .5) { const r = relic(run); return r ? `In the glovebox: ${r}. You park it back exactly.` : 'Nice car. Nothing in the glovebox.' } curse(run, 'shakes'); return 'Headlights. Somebody saw. Your hands won\'t stop shaking.' } },
        { label: 'Tip the valet', desc: () => 'Pay 2 Markers. +1 overtime roll at every table this act (only if you\'re short at the end).', can: canMk(2), go: run => { mk(run, -2); run.actRolls = (run.actRolls || 0) + 1; return '"I\'ll keep your car right up front." If you\'re ever short at the end of a table, you\'ll have one more roll.' } },
        leave('Walk', 'You leave the keys alone.')] },
    { id: 'smith', scene: 'office', title: 'The Dice Smith', text: 'Upstairs, a jeweler\'s loupe, a drill press, and a thousand dice. "I can make a die do anything. For a price."',
      choices: [
        { label: 'Shave a pair', desc: () => 'Pay 4 Markers for Weighted Pips.', can: canMk(4), go: run => { mk(run, -4); const c = charm(run, 'weighted'); return c ? 'Two dice, shaved so thin you can\'t tell. Weighted Pips.' : 'He shaves them, but your charm slots are full. No refunds.' } },
        { label: 'Swap your charms', desc: () => 'Trade every charm you hold for a random new one each.', can: run => run.charms.length > 0 || 'You have no charms.', go: run => { const n = run.charms.length; run.charms = []; run.plus = []; const got = []; for (let i = 0; i < n; i++) got.push(charm(run)); return 'He sweeps your charms into a drawer and hands back: ' + got.filter(Boolean).join(', ') + '.' } },
        { label: 'Extra pocket', desc: () => 'Pay 7 Markers for +1 charm slot for the rest of the run.', can: canMk(7), go: run => { mk(run, -7); run.slotBonus = (run.slotBonus || 0) + 1; return 'He sews a hidden pocket into your jacket.' } },
        leave('Leave', 'He goes back to his drill press.')] },
    { id: 'pigeon', scene: 'street', title: 'A Pigeon', text: 'A tourist in a Hawaiian shirt has a pocket full of chips and no idea what a hardway is. "Hey buddy, you know this game?"',
      choices: [
        { label: 'Hustle him', desc: () => '+5 Markers. Ugly: reputation +1 and curse Jinxed.', go: run => { mk(run, 5); run.rep = (run.rep || 0) + 1; curse(run, 'jinx'); return 'You teach him the field. He loses everything. You don\'t feel lucky.' } },
        { label: 'Teach him right', desc: () => 'Gain a random charm.', go: run => { const c = charm(run); return `He buys you a drink and gives you his lucky trinket: ${c || 'a keychain (your slots are full)'}.` } },
        leave('Ignore him', 'Somebody else will find him.')] },
    // events you can keep coming back to inside one visit
    { id: 'claw', scene: 'floor', title: 'The Claw Machine', text: 'Behind the arcade, a claw machine full of plush dice. Under the dice, something glints. A relic, maybe.',
      choices: [
        { label: 'Reach in', desc: run => { const e = ev(run, 'claw'); return `Pay ${M(1 + e.n)}. ${25 + 12 * e.n}% to grab it. Each try costs more and gets closer.` }, can: run => (run.marks || 0) >= 1 + ev(run, 'claw').n || `You need ${M(1 + ev(run, 'claw').n)}.`,
          go: run => { const e = ev(run, 'claw'); mk(run, -(1 + e.n)); if (R() < .25 + .12 * e.n) { e.n = 0; const r = relic(run); return { t: r ? `The claw closes. ${r}!` : 'The claw closes on... nothing worth having.' } } e.n++; return { t: ['A plush 7. You leave it.', 'It slips at the last second.', 'So close. The glint is right at the edge now.', 'The claw grazes it. One more?'][Math.min(3, e.n - 1)], stay: true } } },
        leave('Walk away', 'The machine plays a sad little song.')] },
    { id: 'safe', scene: 'office', title: 'The Safe Upstairs', text: "An empty office, an old Mosler safe, and nobody around. Every minute you spend on the dial is a minute you're late to the next table.",
      choices: [
        { label: 'Work the dial', desc: run => { const e = ev(run, 'safe'); return `Your next table gets 1 fewer roll. ${30 + 15 * e.n}% it opens: 6 Markers and a charm.` }, can: run => (run.next.rolls || 0) > -5 || 'You are already very late.',
          go: run => { const e = ev(run, 'safe'); run.next.rolls = (run.next.rolls || 0) - 1; if (R() < .3 + .15 * e.n) { e.n = 0; mk(run, 6); const c = charm(run); return { t: `Click. 6 Markers${c ? ' and ' + c : ''}.` } } e.n++; return { t: ['Nothing. The tumblers feel stiff.', 'Two of three numbers. You think.', 'You can feel the last tumbler. Almost.'][Math.min(2, e.n - 1)], stay: true } } },
        leave('Leave it', 'Footsteps in the hall. You leave.')] },
    { id: 'pigeons', scene: 'street', title: 'The Pigeon Man', text: 'An old man on a bench, feeding pigeons. "They remember who feeds them," he says. "Every one of them."',
      choices: [
        { label: 'Feed them', desc: run => { const e = ev(run, 'pigeons'); return `Pay 1 Marker. ${e.n >= 2 ? 'The big grey one is watching you.' : `Fed ${e.n} time${e.n === 1 ? '' : 's'}.`}` }, can: canMk(1),
          go: run => { const e = ev(run, 'pigeons'); mk(run, -1); e.n++; if (e.n >= 3) { e.n = 0; const r = relic(run); return { t: `The big grey pigeon flies off and comes back with something in its beak: ${r || 'a bottle cap'}.` } } return { t: e.n === 1 ? 'They swarm your shoes.' : 'The big grey one lands on your shoulder.', stay: true } } },
        leave('Shoo them', 'They scatter. The old man frowns.')] },
    // quests: they follow you, and pay off (or bite) later
    { id: 'package', scene: 'diner', title: "Vito's Package", when: run => run.act < 3, text: 'Vito slides a shoebox across the table, taped shut. "Carry this. Next act, bring it to Uncle\'s back room. Don\'t open it. Don\'t ask."',
      choices: [
        { label: 'Take the job', desc: () => `Curse: Vito's Package (1 fewer roll at every table, nothing lifts it) until you reach Lenny's back room in the next act. Then: a good relic and 6 Markers.`, go: run => { run.curses.push('package'); (run.quests = run.quests || []).push({ id: 'package', act: run.act + 1, name: "Deliver Vito's package", desc: `Reach Lenny's back room in Act ${run.act + 1}.` }); return 'It\'s heavier than a shoebox should be.' } },
        leave('Not my business', '"Your loss."')] },
    { id: 'marker', scene: 'floor', title: "The High Roller's Marker", text: 'A man in a white suit has been watching your action. "I\'ll make you a bet. Double one of your quotas before this act is out."',
      choices: [
        { label: 'Shake on it', desc: () => '+2 Markers now. Make 2x the quota at one of your next 2 tables this act: a good relic and 4 Markers. Fail: a random curse.', go: run => { mk(run, 2); (run.quests = run.quests || []).push({ id: 'marker', act: run.act, left: 2, name: "The high roller's bet", desc: 'Make 2x the quota at one of your next 2 tables this act.' }); return '"Make it interesting." He writes your name on a marker.' } },
        leave('Pass', 'He shrugs and goes back to his drink.')] }
  ];
  function pickEvent(run, meta) { const pool = EVENTS.filter(e => !run.seenEv.includes(e.id) && (!e.when || e.when(run, meta))); if (!pool.length) return null; const e = any(pool); run.seenEv.push(e.id); return e }
  RC.EVENTS = EVENTS; RC.pickEvent = pickEvent;
})();
