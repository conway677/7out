// Plays many runs with a sensible bot. node tools/sim.js [runs] [relic to start with] [style]
// style: line (pass + 3x odds + place 6/8), dont (don't pass + lay), place (across), hard (place + hardways)
const { RC, roll } = require('./harness.js');
const N = +process.argv[2] || 2000, GIVE = process.argv[3] && process.argv[3] !== '-' ? process.argv[3].split(',') : [], STYLE = process.argv[4] || 'line', ITEMS = process.argv[5] !== '0';
const r2 = x => Math.round(x * 100) / 100;
function put(s, k, amt, n) { amt = Math.min(amt, Math.floor(s.bank)); if (amt <= 0) return; s.bank = r2(s.bank - amt); if (k === 'place') s.place[n] = (s.place[n] || 0) + amt; else if (k === 'prop') s.props[n] = (s.props[n] || 0) + amt; else s[k] += amt }
function bets(run, rd, s) {
  const M = RC.tableMax(run, rd.col), u = Math.max(500, Math.floor(M * (+process.env.BET || 1) / 500) * 500), u6 = Math.ceil(u / 600) * 600, craters = rd.craters, col = rd.col, next = rd.events[rd.n + 1];
  // a thinking player: take removable bets down before a trick, skip odds when they pay even money, skip place bets on short pay
  const coast = col.ride && RC.profit(rd, s) >= rd.quota * 1.1; // nobody leaves early: once ahead, ride the minimum
  if (coast) { const h = Math.ceil(M / 2 / 500) * 500; if (STYLE === 'dont') { if (!s.point && !s.dp) put(s, 'dp', h) } else if (!s.point && !s.pass) put(s, 'pass', h); if (onPlay(s) < M / 2 && s.point && !s.come && STYLE !== 'dont') put(s, 'come', h); if (onPlay(s) < M / 2 && s.point && !s.dc && STYLE === 'dont') put(s, 'dc', h); return }
  if (!col.ride && (next === 'double' || next === 'cursed' || next === 'cane')) { for (const n in s.place) { s.bank += s.place[n]; delete s.place[n] } if (s.po) { s.bank += s.po; s.po = 0 } for (const k in s.props) { s.bank += s.props[k]; delete s.props[k] } if (next === 'double' && STYLE === 'dont' && s.dpo) { s.bank += s.dpo; s.dpo = 0 } return }
  if (STYLE === 'dont') { // don't pass with full lay odds, plus don't come bets with lay odds once they travel
    if (!s.point && !s.dp) put(s, 'dp', u); if (s.point && s.dp && !s.dpo && !col.evenOdds) put(s, 'dpo', s.dp * 3 * OP[s.point]);
    if (s.point && !s.dc && Object.keys(s.dcp).length < 2) put(s, 'dc', u);
    s.dlo = s.dlo || {}; if (!col.evenOdds) for (const n in s.dcp) if (!s.dlo[n]) { const x = Math.min(s.dcp[n] * 3 * OP[n], Math.floor(s.bank)); if (x > 0) { s.bank -= x; s.dlo[n] = x } }
    return }
  if (!s.point && !s.pass) put(s, 'pass', u);
  if (s.point && s.pass && !s.po && !col.evenOdds) put(s, 'po', s.pass * +s.lim);
  if (s.point && !col.shortPay) { const nums = STYLE === 'place' ? [5, 6, 8, 9] : [6, 8]; const pu = RC.has(run, 'press') ? 2 : 1; for (const n of nums) if (!s.place[n] && !craters.includes(n)) put(s, 'place', Math.ceil((n === 6 || n === 8 ? u6 : u) * pu / 600) * 600, n) }
  if (STYLE === 'come' && s.point && !s.come && Object.keys(s.cp || {}).length < 2) put(s, 'come', u);
  if (STYLE === 'field') { const pm = RC.propMax(run, col), fm = RC.limit(run, rd, 'field', { k: 'field', p: 1 }).max; if (!s.field) put(s, 'field', Math.floor(fm / 500) * 500 || 500); if (!s.props.p11) put(s, 'prop', Math.max(100, Math.floor(pm / 4 / 100) * 100), 'p11'); if (RC.has(run, 'redalert') && !s.props.any7) put(s, 'prop', Math.max(100, Math.floor(pm / 4 / 100) * 100), 'any7') }
  if (STYLE === 'hard' && s.point) for (const h of ['h4', 'h6', 'h8', 'h10']) if (!s.props[h] && !craters.includes(+h.slice(1))) put(s, 'prop', Math.floor(u / (h === 'h6' || h === 'h8' ? 2 : 4) / 100) * 100, h);
}
// keep the table's minimum riding (4% of bankroll): top up with line bets, then odds, then place bets
function ride(run, rd, s) {
  const need = RC.minRide(run, rd, s), M = RC.tableMax(run, rd.col); if (onPlay(s) >= need) return; const dont = STYLE === 'dont';
  if (!s.point) { const k = dont ? 'dp' : 'pass'; put(s, k, Math.min(M - s[k], need - onPlay(s))) }
  else { if (!dont && s.pass && !rd.col.evenOdds) put(s, 'po', Math.min(s.pass * +s.lim - s.po, need - onPlay(s))); for (const n of [6, 8, 5, 9]) if (onPlay(s) < need && !rd.craters.includes(n) && !rd.col.noPlace) put(s, 'place', Math.min(M - (s.place[n] || 0), Math.ceil((need - onPlay(s)) / 600) * 600), n) }
}
function useCharms(run, rd, s) {
  if (!ITEMS) return; const next = rd.events[rd.n + 1], big = onPlay(s) > RC.tableMax(run, rd.col) * 2;
  for (const k of run.charms.slice()) {
    if (k === 'bribe' && next) RC.useCharm(run, rd, s, k);
    else if ((k === 'markup' || k === 'jackpot') && s.point && big) RC.useCharm(run, rd, s, k);
    else if ((k === 'mirror' || k === 'nudge' || k === 'second') && s.point) RC.useCharm(run, rd, s, k);
    else if (k === 'third' && s.point && big) RC.useCharm(run, rd, s, k);
    else if (k === 'weighted' && s.point && big) RC.useCharm(run, rd, s, k, s.point);
    else if (k === 'loaded' && s.point === 4 || k === 'loaded' && s.point === 10) RC.useCharm(run, rd, s, k, s.point / 2);
    else if (k === 'freeze' && rd.n >= rd.N - 2) RC.useCharm(run, rd, s, k);
    else if (k === 'advance' && s.bank < RC.tableMax(run, rd.col) * 2) RC.useCharm(run, rd, s, k);
    else if ((k === 'hot' || k === 'hold7' || k === 'evens') && s.point && big) RC.useCharm(run, rd, s, k);
    else if ((k === 'crowd' || k === 'coldfeet') && s.point) RC.useCharm(run, rd, s, k);
    else if (k === 'snake' && !s.point) RC.useCharm(run, rd, s, k);
    else if (k === 'payoff' || (k === 'holy' && run.curses.some(c => c !== 'marked')) || (k === 'stall' && next) || (k === 'smoke' && rd.craters.length)) RC.useCharm(run, rd, s, k);
    else if (k === 'quick' && rd.n >= rd.N - 1 && RC.profit(rd, s) < rd.quota) RC.useCharm(run, rd, s, k);
    else if (k === 'iou' && s.bank < RC.tableMax(run, rd.col) * 2) RC.useCharm(run, rd, s, k);
  }
}
// walks the map like a player: random path, plays every table, takes events and rests
const reach = [0, 0, 0, 0], why = {}, pay = {}, nt = []; let won = 0, tables = 0, madeSum = 0;
function table(run, id) {
  const rd = RC.newRound(run, id), s = Object.assign(freshPlay(run.bank, RC.MIN), { pw: 1, cow: 1 }); s.lim = RC.has(run, 'oddsman') ? '5' : '3';
  if (rd.col.bargain && ITEMS && Math.random() < .5) { const b = RC.bargain(run); run.relics.push(b.relic); run.curses.push(b.curse) }
  while (rd.n < rd.N) { if (RC.profit(rd, s) >= rd.quota && !s.point && !rd.col.ride) break; bets(run, rd, s); ride(run, rd, s); useCharms(run, rd, s); roll(run, rd, s); if (s.bank + onPlay(s) < RC.MIN) break }
  const bank = r2(s.bank + onPlay(s)), tier = rd.col.tier; tables++; madeSum += (bank - rd.start) / RC.MAX[rd.col.act];
  const P = pay[tier] = pay[tier] || [0, 0]; P[0]++; if (bank - rd.start >= rd.quota) P[1]++; const PA = pay[tier + rd.col.act] = pay[tier + rd.col.act] || [0, 0]; PA[0]++; if (bank - rd.start >= rd.quota) PA[1]++;
  const out = RC.endRound(run, rd, bank);
  if (!run.over && ITEMS && out.paid && !out.ring) for (const kind of [tier, out.bonus].filter(Boolean)) { const p = RC.reward(run, kind, rd.col.act)[0]; if (!p) continue; if (p.type === 'relic') run.relics.push(p.k); else if (run.charms.length < RC.slots(run)) run.charms.push(p.k) }
}
for (let i = 0; i < N; i++) {
  const run = RC.newRun(); for (const g of GIVE) if (!run.relics.includes(g)) run.relics.push(g); if (!ITEMS) run.charms = []; let lastAct = 0;
  while (!run.over) {
    if (run.act !== lastAct) { reach[run.act - 1]++; lastAct = run.act }
    const opts = RC.choices(run); const n = process.env.ELITES ? (opts.find(x => x.type === 'elite') || RC.any(opts)) : RC.any(opts); RC.moveTo(run, n.id);
    if (n.type === 'fight' || n.type === 'elite' || n.type === 'boss') table(run, RC.encounter(run, n).id);
    else if (n.type === 'event') { if (Math.random() < .12) table(run, RC.encounter(run, Object.assign({}, n, { type: 'fight' })).id); else if (ITEMS) { const e = RC.pickEvent(run, { loop: 5 }); if (e) for (let k = 0; k < 6; k++) { const ok = e.choices.filter(c => !c.can || c.can(run) === true); if (!ok.length) break; const r = RC.any(ok).go(run); if (!(r && r.stay)) break } } }
    else if (n.type === 'shop' && ITEMS) { RC.deliver(run); const sh = RC.shop(run); for (const c of sh.charms) if (run.charms.length < RC.slots(run) && run.bank > c.cost + RC.MAX[sh.act] * 4 && c.k !== 'advance') { run.bank -= c.cost; run.charms.push(c.k) } }
    else if (n.type === 'rest') { const lc = run.curses.filter(c => c !== 'package'); if (lc.length) run.curses.splice(run.curses.indexOf(lc.includes('marked') ? 'marked' : lc[0]), 1); else if (run.rep) run.rep = Math.max(0, run.rep - 2) }
    if (!run.over && run.bank < RC.MIN) run.over = 'broke';
  }
  if (run.over === 'won') { won++; reach[3]++ } nt.push(run.stage); const w = run.over + '@act' + run.act; why[w] = (why[w] || 0) + 1;
}
const P = k => pay[k] ? (pay[k][1] / pay[k][0] * 100).toFixed(0) + '%' : '-';
if (process.env.JSON) console.log(JSON.stringify({ style: STYLE, give: GIVE.join(','), won: won / N, made: madeSum / tables }));
else console.log(`style ${STYLE}${GIVE.length ? ' +' + GIVE : ''}: reach act1-3/win ${reach.map(x => (x / N * 100).toFixed(0)).join(' ')} | won ${(won / N * 100).toFixed(1)}% | tables/run ${(nt.reduce((a, b) => a + b, 0) / N).toFixed(1)} | pay easy ${P('easy')} hard ${P('hard')} elite ${P('elite')} boss ${P('boss')} | by act ${['easy','hard','elite','boss'].map(t => t + ' ' + [1,2,3].map(a => P(t + a)).join('/')).join('  ')} | ${JSON.stringify(why)}`);
