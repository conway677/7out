// Plays many runs with a sensible bot. node tools/sim.js [runs] [relic to start with] [style]
// style: line (pass + 3x odds + place 6/8), dont (don't pass + lay), place (across), hard (place + hardways)
const { RC, roll } = require('./harness.js');
const N = +process.argv[2] || 2000, GIVE = process.argv[3] && process.argv[3] !== '-' ? process.argv[3].split(',') : [], STYLE = process.argv[4] || 'line', ITEMS = process.argv[5] !== '0';
const r2 = x => Math.round(x * 100) / 100;
function put(s, k, amt, n) { amt = Math.min(amt, Math.floor(s.bank)); if (amt <= 0) return; s.bank = r2(s.bank - amt); if (k === 'place') s.place[n] = (s.place[n] || 0) + amt; else if (k === 'prop') s.props[n] = (s.props[n] || 0) + amt; else s[k] += amt }
function bets(run, rd, s) {
  const M = RC.tableMax(run, rd.col), u = Math.max(500, Math.floor(M * (+process.env.BET || 1) / 500) * 500), u6 = Math.ceil(u / 600) * 600, craters = rd.craters, col = rd.col, next = rd.events[rd.n + 1];
  // a thinking player: take removable bets down before a trick, skip odds when they pay even money, skip place bets on short pay
  if (next === 'double' || next === 'cursed' || next === 'cane') { for (const n in s.place) { s.bank += s.place[n]; delete s.place[n] } if (s.po) { s.bank += s.po; s.po = 0 } for (const k in s.props) { s.bank += s.props[k]; delete s.props[k] } if (next === 'double' && STYLE === 'dont' && s.dpo) { s.bank += s.dpo; s.dpo = 0 } return }
  if (STYLE === 'dont') { // don't pass with full lay odds, plus don't come bets with lay odds once they travel
    if (!s.point && !s.dp) put(s, 'dp', u); if (s.point && s.dp && !s.dpo && !col.evenOdds) put(s, 'dpo', s.dp * 3 * OP[s.point]);
    if (s.point && !s.dc && Object.keys(s.dcp).length < 2) put(s, 'dc', u);
    s.dlo = s.dlo || {}; if (!col.evenOdds) for (const n in s.dcp) if (!s.dlo[n]) { const x = Math.min(s.dcp[n] * 3 * OP[n], Math.floor(s.bank)); if (x > 0) { s.bank -= x; s.dlo[n] = x } }
    return }
  if (!s.point && !s.pass) put(s, 'pass', u);
  if (s.point && s.pass && !s.po && !col.evenOdds) put(s, 'po', s.pass * +s.lim);
  if (s.point && !col.shortPay) { const nums = STYLE === 'place' ? [5, 6, 8, 9] : [6, 8]; const pu = RC.has(run, 'press') ? 2 : 1; for (const n of nums) if (!s.place[n] && !craters.includes(n)) put(s, 'place', Math.ceil((n === 6 || n === 8 ? u6 : u) * pu / 600) * 600, n) }
  if (STYLE === 'field') { const pm = RC.propMax(run, col), fm = RC.limit(run, rd, 'field', { k: 'field', p: 1 }).max; if (!s.field) put(s, 'field', Math.floor(fm / 500) * 500 || 500); if (!s.props.p11) put(s, 'prop', Math.max(100, Math.floor(pm / 4 / 100) * 100), 'p11') }
  if (STYLE === 'hard' && s.point) for (const h of ['h4', 'h6', 'h8', 'h10']) if (!s.props[h] && !craters.includes(+h.slice(1))) put(s, 'prop', Math.floor(u / (h === 'h6' || h === 'h8' ? 2 : 4) / 100) * 100, h);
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
  }
}
const reach = Array(10).fill(0), why = {}, payN = Array(10).fill(0), payY = Array(10).fill(0); let won = 0, tables = 0, madeSum = 0;
for (let i = 0; i < N; i++) {
  const run = RC.newRun(); for (const g of GIVE) if (!run.relics.includes(g)) run.relics.push(g); if (!ITEMS) run.charms = [];
  while (!run.over) {
    reach[run.stage]++; const of = RC.offers(run), o = process.env.PICK === 'hard' ? of[of.length - 1] : of[0], rd = RC.newRound(run, o.id, o.reward), s = Object.assign(freshPlay(run.bank, RC.MIN), { pw: 1, cow: 1 }); s.lim = RC.has(run, 'oddsman') ? '5' : '3';
    if (rd.col.bargain && ITEMS && Math.random() < .5) { const b = RC.bargain(run); run.relics.push(b.relic); run.curses.push(b.curse) }
    while (rd.n < rd.N) {
      if (RC.profit(rd, s) >= rd.quota && !s.point) break;
      bets(run, rd, s); useCharms(run, rd, s); roll(run, rd, s); if (s.bank + onPlay(s) < RC.MIN) break;
    }
    const bank = r2(s.bank + onPlay(s)); tables++; madeSum += (bank - rd.start) / RC.MAX[rd.col.act];
    payN[run.stage]++; if (bank - rd.start >= rd.quota) payY[run.stage]++; else if (process.env.DBG && run.stage < 2) console.log(run.stage, rd.col.id, rd.n + "/" + rd.N, "made", ((bank - rd.start) / RC.tableMax(run, rd.col)).toFixed(1), "q", (rd.quota / RC.tableMax(run, rd.col)).toFixed(1), "luck", rd.luck || 0, "bank", bank);
    const out = RC.endRound(run, rd, bank);
    if (!run.over && ITEMS) { const rw = RC.reward(run, o.reward, rd.col.act); const p = rw[0]; if (p.type === 'relic') run.relics.push(p.k); else if (p.type === 'cash') run.bank += p.amt; else if (run.charms.length < RC.slots(run)) run.charms.push(p.k);
      const sh = RC.shop(run); for (const c of sh.charms) if (run.charms.length < RC.slots(run) && run.bank > c.cost + RC.MAX[sh.act] * 4 && c.k !== 'advance') { run.bank -= c.cost; run.charms.push(c.k) } }
  }
  if (run.over === 'won') won++; const w = run.over + '@' + run.stage; why[w] = (why[w] || 0) + 1;
}
if (process.env.JSON) console.log(JSON.stringify({ style: STYLE, give: GIVE.join(','), won: won / N, made: madeSum / tables })); else console.log(`style ${STYLE}${GIVE.length ? ' +' + GIVE : ''}${ITEMS ? '' : ' (no items)'}: reach ${reach.slice(0, 9).map(x => (x / N * 100).toFixed(0)).join(' ')} | won ${(won / N * 100).toFixed(1)}% | avg profit per table ${(madeSum / tables).toFixed(2)} M | pay% ${payY.slice(0, 9).map((y, i) => payN[i] ? (y / payN[i] * 100).toFixed(0) : '-').join(' ')}`);
