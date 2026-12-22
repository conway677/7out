# Seven Out (3D) — handoff

Craps roguelike on the 3D retro table from Conway's craps app. Separate artifact: Seven Out (slug ee6db400-64d3-477f-98e5-bfbdafc3d2ac).

## Files
- `index.html`, `play.js`, `retro.js`, `voices.js`, `dicesfx.js`, `slots.js` + audio: copied from the craps app (src/) with save keys renamed `three-point-craps` → `seven-out-3d`, retro forced on, blackjack/tabs/buy-in/look settings hidden.
- `play.js` hooks (all guarded by `window.ROGUE`): `maxBet` → ROGUE.max; chips from `SO_CHIPS` (500/1K/2.5K/5K/25K, retro colours borrowed); throwDice takes dice from `ROGUE.pick(s)`; `bet()` calls `ROGUE.gate` and `ROGUE.limit`; `canThrow` calls `ROGUE.canThrow`; `finish()` adds `ROGUE.settled(...)` to the net; `winFx` is a short blip; `PLAY._.setS/say/chip` exposed.
- `rogue-core.js` (RC): pure rules on the real engine (settlePlay/outcomes). People, acts, charms, relics, curses, quotas, pick (rigging), adjust (relic/charm/collector money on top of what the engine paid), shop, rewards.
- `rogue-ui.js` (ROGUE): run bar over the table, screens (title/story/choose table/reward/hospital/back room/end), sheets, hooks.
- `sfx.js`: chiptune UI sounds from the 2D version.
- `tools/harness.js` loads the engine in Node; `tools/sim.js [runs] [relic] [style]` plays runs (styles line/place/hard/dont/field); `tools/relics.sh` measures every relic; `tools/charms.js` measures every charm per use.

## Rules
- Bank $50K. Act table max $5K / $10K / $25K; props + field share a limit of 20% of it. Min bet $500.
- Each collector: quota = profit made at their table (q x act max x QS 0.75), 12–20 rolls. PAY UP when profit >= quota and no point is on. Miss: Marked, half the shortfall on the next quota; miss while Marked = over. Wedding Ring covers one miss.
- Each act: pick 1 of 2 regular tables twice (reward shown: relic / charm / cash), then the boss.
- Rigged rolls (Weighted Pips, Third Die): props and field are taken off for the roll. Peek keeps them on. Nudge and Second Chance fire automatically only on a losing roll.

## Balance (Dec 22, 2026)
- Bot with items: line 19%, place 20%, hard 19%, don't 18%, field 19% wins; no items 7%.
- Charm prices ~75% of measured value per use in a good spot (point on, pass + 3x odds + place 6/8).
- Relics measured in their style: all within roughly +2 to +9 points of win rate; Pressing Hand nerfed (was +17), Snake Charmer fixed (never fired), Hot Streak and Cold Table buffed.

## Round 3 changes (Dec 22)
- Voice stays quiet whenever a story/menu screen is up (ROGUE.quiet).
- Collectors have EASY/HARD/BOSS tags and fixed rewards: harder tables pay better (Paulie = relic, Sal = charm, Nicky = cash).
- Quotas tied to table max (QS .7 of max x rolls); MAX/PROPS always visible in the run bar.
- Beating quota 2x = bonus charm, 3x = bonus relic (profit bar runs to 3x with marks).
- Curses/charms are side-aware: cursed dice = worse of two rolls *for your bets*; cane flips a die to your worst face; Mirror refunds either side.
- Place bets and come odds work on the come-out (s.pw / s.cow).
- Felt highlights: ROGUE.paint draws gold dashed outlines + labels on boosted spots, red on penalised ones; one label per spot (max 2 tags) to avoid clutter.
- Craters: scorched hole + cracks + embers painted on the place box and hardway cell, with pixel smoke from a #rsmoke overlay.
- Charms cyan, relics gold (collapsed into a RELICS sheet), curses red. Tricks (cursed/cane/double/craters) have (i) buttons with descriptions.
- Retro button override in index.html excludes #rbar/#ro/#rsheet so these colors show.

## Round 4 changes (Dec 22)
- play.js bet(): a chip bigger than the room left under the limit places just the difference ("…, table max").
- Beginner's luck (rogue-core grace()): on the first two tables, when behind pace, a roll is quietly the better of 2 (or of 3 when far behind) for your bets. Never on trick rolls. Act 1 regular quotas lowered (Sal 1.9, Nicky 1.2, Paulie 2.4). First two tables now pay ~85-96% in sims; reaching the first boss ~98%.
- Relic tuning: Front Line 3:2 naturals (1.4), Rabbit +25%, Streak +20%/+20% per point, Press = place limit 2x max + place wins +20% + free press (1.4), Cold Table +15% +15% per seven-out at the table (1.2), Contrarian +40%, Grandpa's field takes half-max bets, Yo Fever half max per 11, Prop Master props +40%, June's Photo 20% of max per point, Odds Man 1.4, Tally 1.3, Ledger .7, Silver Tongue .8, Comp .5. Each relic now adds roughly +3 to +9 points of win rate in its own style.
- Sim bot: odds at the real multiple (pass x s.lim), place bets use the Press limit; sim prints pay% per table; PICK=hard picks the harder collector; G0/G1 env scale beginner's luck.
- story.js (new): STORY.play(host, panels, done, opts). 10 animated 160x100 pixel scenes (hospital, bills, diner, casino, floor, office, street, phone, chapel, dawn), typed dialogue with nameplate and portrait, act title cards, Skip. Content in rogue-ui.js: INTRO, ACTS, HOSPITAL, BETWEEN (after tables 1,2,4,5,7,8), HELLO (each collector when you sit), BYE (quote on the paid screen), endings.

## Round 5 changes (Dec 22): the loop
- meta.js (new): persistent loop state in localStorage 'seven-out-meta' (loop, wins, clean wins, true ending, paid, x3, charms used, best bank, deaths/beat/met per collector, unlocked milestones, seen revelations, last run). 13 milestones (UNLOCKS) each open 2-5 items; run.locked = META.lockedItems() keeps them out of every pool. META.wake() builds the start-of-loop story (9:14 PM waiting room, how you died, one new revelation per loop, Lenny). Collectors met 2+ times say AGAIN lines from loop 3. META.ending(): normal win loops back ("AGAIN"); a clean win (no misses) with June's Photo is the true ending (clock reads 9:15). Title shows loop/secrets; "The loop" sheet lists milestones and progress.
- story.js: waiting / waiting2 scenes (clock at 9:14 / 9:15).
- rogue-core: 34 new relics, 12 new charms (all wired in pick/adjust/useCharm/endRound/limits). Charm prices re-based (the old test used a $5K act-1 max; it's $2.5K): each charm ~75-80% of its point-on value. Lucky Dice and Deja Vu work twice per run.
- No early exit (col.ride: Vance, Don): Pay Up hidden, every roll played, bets that went through a roll can't come down (rd.held, ROGUE.ride hook in play.js takeKey/Clear), need half a table max riding to throw.
- Reputation: paying with half the rolls left = +1 rep, a quarter = +2; quotas x(1 + .12 rep + .04 per relic over 3). Good Rapport halves it.
- Rebet button is back (index.html no longer hides #prebet); it respects Seven Out limits, prop limit and craters.
- Back room: prices recomputed on every draw (Comp Card applies right away); sell charms at half price (Pawn Ticket: full).
- Smoke: fewer, smaller, fainter puffs.
- Sim: 'come' style, bot uses new charms, coasts under the ride rule. Win rates with the full pool and a random-relic bot: line ~16%, place ~19%, hard ~16%, don't ~9%.

## Round 6 changes (Dec 22): the map
- Each act is a Slay the Spire style map (RC.genMap): 7 rows x 7 columns, 6 non-crossing paths, boss on top. Row 1 collectors, last row Room 412; elites from row 3, at least one elite and one shop per act. run.act, run.map, run.at, run.path; RC.choices / RC.encounter / RC.moveTo.
- Collectors by tier: your first 3 regular tables in an act are 'easy', after that 'hard'. Elites have gimmicks and pay a relic pick + 1.5 maxes; bosses pay 4 relic choices + 2 maxes. 18 new characters (PEOPLE). New gimmicks: tax, sevenTax, noPlace, noHard, noProps, creep (quota grows on non-winning rolls), minWin, yo, hardBoost, trick 'wipe'.
- rogue-events.js (new): 15 ? events with trade-off choices (RC.EVENTS, RC.pickEvent). 12% of ? rooms are an ambush (a collector). run.next {rolls, fix}, run.actRolls, run.slotBonus are event effects.
- Room 412 is now the rest stop: one choice (lift a curse incl. Marked, lie low: rep -1, pay bills for June's Photo or flowers for a charm). Back room = shop node only.
- UI: mapScreen/enter/preview/eventScreen/restSite in rogue-ui.js; STORY.mount for event scenes. HUD: Session hidden, money shortened ($54.5K). Felt labels larger (one tag + count badge), BOOSTS sheet, and the bet message names the boosts on that spot (ROGUE.note).
- Balance (sim walks random paths; bot picks random relics): win line ~19%, place ~22%, hard ~20%, don't ~12%. Pay rates: act-1 easy ~86-92%, hard ~62%, elite ~55%, boss ~60%. Seeking elites doesn't change win rate (risk = reward).

## Round 7 changes (Dec 22)
- Riding minimum (RC.minRide): 4% of your bankroll (bank + chips on the felt) must be riding to throw, at least the table minimum, at most 3 table maxes; boss "nobody leaves early" tables need at least half a table max. Shown as RIDING in the bar (red when short).
- Money scales with you: RC.unitOf = max(act table max, 5% of bank). Shop prices, sell prices, the grease service, June's Photo (2.5 units) and every ? event's costs and payouts use it.
- Hardways have their own limit (half the table max). Markup, Jackpot, Hot Hand, Lucky Coin and a table's multipliers only apply to line, odds and place wins.
- Heat: new act = reputation -1; Room 412 "Lie low" = -2; back room "Grease the floor men" = -1 (1.2 units, once per visit).
- Map: 7 paths plus extra cross-links (~14 forks per act), shops weighted 16 and at least 2 per act.
- Friendly collectors are rare (PEOPLE.rare weight .25: Joey, Lucky Lou, Nonna). Slot Sam now cuts props/field 25%, Dottie is a short table, new neutral Mikey Shoes (no field bets).
- Events can stay open ({ t, stay }): The Claw Machine, The Safe Upstairs, The Pigeon Man. Quests (run.quests): Vito's Package (curse 'package', -1 roll per table, unliftable; delivered at a back room next act for a relic + 3 maxes via RC.deliver) and The High Roller's Marker (2x a quota within 2 tables this act, or a curse). Every event has a way out.
- QS .73. Sim (random path, random relics): line ~23%, place ~25%, hard ~23%, don't ~17%.
