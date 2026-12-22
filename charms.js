// Expected extra profit from one use of each charm, in table maxes (M), using the real engine.
// Spot: act 1 (M = $5K), point on 6 or 4, pass $2.5K + 3x odds + place 6 and 8 at $3K. Plus a come-out spot.
const { RC, roll } = require('./harness.js'); const T = +process.argv[2] || 40000;
function setup(point) { const run = RC.newRun(); run.relics = []; run.charms = Object.keys(RC.CHARMS); const rd = RC.newRound(run, 'sal', 'cash'); const s = freshPlay(run.bank, 500); s.lim = '3';
  if (point) { s.point = point; s.pass = 2500; s.po = 7500; s.place = { 6: 3000, 8: 3000 }; s.bank -= 16000 } else { s.pass = 2500; s.bank -= 2500 } return { run, rd, s } }
function play(point, charm, arg, rolls) { let tot = 0; for (let i = 0; i < T; i++) { const { run, rd, s } = setup(point), b0 = s.bank + onPlay(s); if (charm) RC.useCharm(run, rd, s, charm, arg); for (let r = 0; r < rolls; r++) { roll(run, rd, s); if (rolls === 30 && !s.point) break } tot += s.bank + onPlay(s) - b0 } return tot / T }
const M = 2500, rows = [];
for (const point of [6, 4, 0]) {
  const one = play(point, null, 0, 1), three = play(point, null, 0, 3);
  for (const [k, arg, n] of [['markup', 0, 1], ['jackpot', 0, 1], ['third', 0, 1], ['nudge', 0, 1], ['second', 0, 1], ['weighted', point || 7, 1], ['paint', point === 4 ? 6 : 8, 1], ['loaded', point ? (point === 4 ? 2 : 3) : 6, 3], ['mirror', 0, 30], ['peek', 0, 1], ['hot', 0, 3], ['crowd', 0, 30], ['hold7', 0, 1], ['evens', 0, 1], ['snake', 0, 1], ['coldfeet', 0, 1]]) {
    if (k === 'paint' && !point) continue; const base = n === 3 ? three : n === 30 ? play(point, null, 0, 30) : one;
    rows.push([point ? 'point ' + point : 'come-out', k, (play(point, k, arg, n) - base) / M, RC.CHARMS[k].cost]);
  }
}
for (const [p, k, v, c] of rows) console.log(p.padEnd(9), k.padEnd(9), ((v >= 0 ? '+' : '') + v.toFixed(2) + 'M').padStart(7), ' price', c + 'M');
