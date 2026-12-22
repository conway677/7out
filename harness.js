// Loads the real craps engine (index.html's engine script + play.js's settle code) and the run rules into Node.
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..');
global.window = global; global.crypto = require('crypto').webcrypto;
const html = fs.readFileSync(D + '/index.html', 'utf8'), eng = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const top = fs.readFileSync(D + '/play.js', 'utf8').split('const PLAY =')[0];
const RC = require(D + '/rogue-core.js'); require(D + '/rogue-events.js');
(0, eval)(eng + '\n' + top + '\nglobal.freshPlay=freshPlay;global.settlePlay=settlePlay;global.outcomes=outcomes;global.onPlay=onPlay;global.PP=PP;global.OP=OP;');
// one roll through the full pipeline; returns the dice and what the run rules added
function roll(run, rd, s) {
  const p = RC.pick(run, rd, s); RC.before(run, rd, s, p.rigged); const pt = s.point, pend = outcomes(s, p.d[0], p.d[1]), net = settlePlay(s, p.d[0], p.d[1]);
  const adj = RC.adjust(run, rd, s, p.d[0], p.d[1], pt, pend, net, p.trick); RC.afterRoll(run, rd, s); return { d: p.d, net, adj };
}
module.exports = { RC, roll };
