// Seven Out on the 3D table: the run bar over the table, the screens between tables, and the hooks play.js calls
// (ROGUE.pick before a throw, ROGUE.settled after the engine pays, plus bet limits and gates).
var ROGUE = (() => {
  const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e };
  const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString(), wait = ms => new Promise(r => setTimeout(r, ms));
  const KEY = 'seven-out-run-2'; let run = null, rd = null, cur = null, ending = false;
  const S = () => PLAY._.s, busy = () => PLAY._.busy;

  // ---------- pixel portraits ----------
  const SKIN = ['#f1c79a', '#c68a58', '#8a5634'];
  function face(c, f) {
    const g = c.getContext('2d'); g.clearRect(0, 0, 16, 16); const P = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h) };
    const sk = SKIN[f.skin || 0], hair = f.grey ? '#b8b8c0' : f.hair ? '#8a2a1a' : '#2a1a12', w0 = f.big ? 3 : 4, w1 = f.big ? 12 : 11;
    P(3, 13, '#1a1a24', 10, 3); P(7, 13, '#f0f0f0', 2, 2); P(7, 14, '#a01020', 2, 2); if (f.hair) P(3, 3, hair, 10, 10);
    P(w0, 4, sk, w1 - w0 + 1, 9); P(w0 + 1, 3, sk, w1 - w0 - 1, 1); P(w0 + 1, 13, sk, w1 - w0 - 1, 1);
    if (!f.bald && !f.hat && !f.hair) P(w0, 3, hair, w1 - w0 + 1, 2); if (f.bald) { P(w0, 5, hair, 1, 3); P(w1, 5, hair, 1, 3) } if (f.hair) P(w0 + 1, 3, hair, w1 - w0 - 1, 2);
    if (f.hat === 'fedora') { P(2, 4, '#1a1418', 12, 1); P(4, 1, '#2a2228', 8, 3); P(4, 3, '#8a1a2a', 8, 1) } if (f.hat === 'cap') { P(4, 2, '#3a4a6a', 8, 2); P(10, 4, '#3a4a6a', 4, 1) }
    P(6, 7, '#101018'); P(9, 7, '#101018'); if (f.glasses) { g.strokeStyle = '#d8d8e8'; g.lineWidth = 1; g.strokeRect(4.5, 6.5, 3, 2); g.strokeRect(8.5, 6.5, 3, 2); P(7, 7, '#d8d8e8') }
    if (f.stache === 1) P(6, 10, hair, 4, 1); if (f.stache === 2) { P(5, 10, hair, 6, 1); P(4, 9, hair); P(11, 9, hair) } P(7, 11, '#7a2a2a', 2, 1);
    if (f.cigar) { P(9, 11, '#6a3a1a', 4, 1); P(13, 11, '#ff7a1a') } if (f.scar) P(10, 6, '#e07070', 1, 4); if (f.smile) { P(6, 11, '#7a2a2a'); P(9, 11, '#7a2a2a') }
  }
  const FACES = { june: { skin: 0, hair: 1, smile: 1 }, lenny: { hat: 'cap', skin: 1, stache: 1 }, you: { skin: 0 } };
  function portrait(f, size = 96) { const c = el('canvas', 'px'); c.width = c.height = 16; c.style.width = c.style.height = size + 'px'; face(c, f); return c }

  // ---------- page parts ----------
  const css = el('style', '', `
  #rbar,#ro,#rsheet,#rtoast,#rfloat{font-family:Pix,monospace}
  #rbar{position:relative;z-index:3;background:#0d0716;border-bottom:3px solid #3a2858;color:#f2e8d0;padding:4px 8px;display:flex;flex-direction:column;gap:3px;font-size:17px;line-height:1.05}
  #rbar .r1{display:flex;align-items:center;gap:6px}#rbar .r1 b{color:#ffd24a;font-weight:normal;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #rbar canvas{width:30px;height:30px;image-rendering:pixelated}#rbar button{font:inherit;font-size:16px;color:#f2e8d0;background:#1e1230;border:2px solid #3a2858;padding:2px 7px;border-radius:0;min-height:30px}
  #rbar .bar{position:relative;height:20px;border:2px solid #3a2858;background:#000}#rbar .bar i{position:absolute;left:0;top:0;bottom:0;background:#5a2a8a}#rbar .bar i.ok{background:#1f7a3a}
  #rbar .bar span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:15px;text-shadow:1px 1px 0 #000}
  #rbar .items{display:flex;gap:4px;flex-wrap:wrap;align-items:center}#rbar .it{font-size:14px;padding:1px 5px;border:2px solid;background:#0a0612;min-height:0}
  #rbar .lim{display:flex;gap:6px;font-size:14px;color:#a89cc0;flex-wrap:wrap}#rbar .lim b{color:#f2e8d0;font-weight:normal}#rbar .lim b.short{color:#ff6a7a}
  #rbar .ev{font-size:14px;background:#4a0f1c!important;border-color:#ff4a5a!important;color:#ff8a8a!important;padding:0 6px!important;min-height:22px!important}
  #rbar .lab{font-size:13px;color:#a89cc0;margin-right:2px}
  #rbar .it.c,#rsheet .it.c{background:#073a4a!important;border-color:#4ae0ff!important;color:#bff4ff!important}
  #rbar .it.rl,#rsheet .it.rl{background:#3a2a00!important;border-color:#ffd24a!important;color:#ffd24a!important}
  #rbar .it.k,#rsheet .it.k{background:#3a0a14!important;border-color:#ff4a5a!important;color:#ff8a8a!important}
  #rbar .bar b{position:absolute;top:0;bottom:0;width:2px;background:#ffd24a99}
  #rsmoke{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;image-rendering:pixelated}
  .it.c{border-color:#4ae0ff!important;color:#4ae0ff!important}.it.rl{border-color:#ffd24a!important;color:#ffd24a!important}.it.k{border-color:#ff4a5a!important;color:#ff4a5a!important}.it.on{background:#0a3a48!important}
  #rpay{background:#4a3a08!important;border-color:#ffd24a!important;color:#ffd24a!important}#rpay[hidden]{display:none}
  #ro{position:fixed;inset:0;z-index:40;background:#120a1e;color:#f2e8d0;overflow-y:auto;padding:14px;padding-top:calc(14px + env(safe-area-inset-top));padding-bottom:calc(14px + env(safe-area-inset-bottom));font-size:20px;line-height:1.15}
  #ro[hidden],#rsheet[hidden],#rveil[hidden],#rtoast[hidden]{display:none}
  #ro .wrap{max-width:460px;margin:0 auto;display:flex;flex-direction:column;min-height:100%}
  #ro h1{font-size:64px;margin:12vh 0 0;color:#ffd24a;text-shadow:4px 4px 0 #6b1f2e,8px 8px 0 #000;text-align:center;font-weight:normal;line-height:.9}
  #ro h2{font-size:30px;margin:6px 0;color:#ffd24a;font-weight:normal}#ro .dim,#rsheet .dim{color:#a89cc0}#ro .center{text-align:center}
  #ro button,#rsheet button{font:inherit;color:#f2e8d0;background:#1e1230;border:3px solid #3a2858;padding:7px 12px;box-shadow:3px 3px 0 #000;border-radius:0;cursor:pointer}
  #ro button:active,#rsheet button:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #000}
  #ro .go,#rsheet .go{background:#6b1f2e;border-color:#ff4a5a;color:#fff}#ro .gold,#rsheet .gold{background:#4a3a08;border-color:#ffd24a;color:#ffd24a}
  .box{background:#1e1230;border:3px solid #3a2858;box-shadow:4px 4px 0 #000;padding:10px;margin:8px 0}.card{display:flex;gap:10px;align-items:flex-start}.card .t{flex:1}
  .lines div{display:flex;justify-content:space-between;gap:8px}.pos{color:#5aff8a}.neg{color:#ff4a5a}.price{color:#ffd24a}
  .opts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.row{display:flex;gap:8px}.grow{flex:1}
  .tag{font-size:14px;border:2px solid #ffd24a;color:#ffd24a;padding:0 4px;margin-right:4px}
  #ro .mapn.pulse{animation:mapP .8s steps(2) infinite}@keyframes mapP{50%{transform:translateY(-3px);box-shadow:0 0 0 3px #ffd24a}}#ro .quote{font-size:21px;color:#f2e8d0;border-color:#ffd24a;margin:8px 0}#ro .story{font-size:24px;line-height:1.2;min-height:150px;margin-top:14px}#ro .art{display:flex;justify-content:center;gap:10px;margin-top:8vh;min-height:120px;align-items:flex-end}
  #ro .tap{margin-top:auto;text-align:center;color:#a89cc0;animation:rblink 1s steps(2) infinite}@keyframes rblink{50%{opacity:0}}
  #rveil{position:fixed;inset:0;z-index:44;background:#0008}
  #rsheet{position:fixed;left:0;right:0;bottom:0;z-index:45;max-height:82%;overflow:auto;background:#1e1230;color:#f2e8d0;border-top:4px solid #ffd24a;padding:12px;padding-bottom:calc(12px + env(safe-area-inset-bottom));font-size:20px;line-height:1.15}
  #rsheet h2{font-size:28px;margin:0 0 6px;color:#ffd24a;font-weight:normal}
  #rtoast{position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:50;background:#000;border:3px solid #ffd24a;padding:8px 12px;font-size:21px;max-width:90%;text-align:center;box-shadow:4px 4px 0 #6b1f2e;color:#f2e8d0}
  #rfloat{position:absolute;right:8px;top:6px;z-index:4;display:flex;flex-direction:column;align-items:flex-end;gap:2px;pointer-events:none;font-size:17px}
  #rfloat div{background:#000c;border:2px solid #ffd24a;padding:1px 6px;color:#ffd24a;animation:rfl 2.6s steps(10) forwards}#rfloat div.bad{border-color:#ff4a5a;color:#ff8a8a}
  @keyframes rfl{0%{opacity:0;transform:translateX(12px)}10%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0}}
  .rule{display:flex;justify-content:space-between;gap:8px;padding:4px 6px;border:2px solid #ffd24a;margin:4px 0;animation:rpop .9s steps(6) backwards}.rule.bad{border-color:#ff4a5a}.rule s{color:#888}
  @keyframes rpop{0%{transform:scale(.6);opacity:0}50%{transform:scale(1.08);opacity:1;background:#ffd24a33}100%{transform:none}}
  canvas.px{image-rendering:pixelated}`);
  document.head.append(css);
  const bar = el('div', '', ''); bar.id = 'rbar'; $('play').insertBefore(bar, $('stage'));
  const fl = el('div'); fl.id = 'rfloat'; $('stage').append(fl);
  const ro = el('div'); ro.id = 'ro'; const veil = el('div'); veil.id = 'rveil'; veil.hidden = true; const sh = el('div'); sh.id = 'rsheet'; sh.hidden = true; const tst = el('div'); tst.id = 'rtoast'; tst.hidden = true;
  document.body.append(ro, veil, sh, tst);
  veil.onclick = () => { if (!sheet.lock) closeSheet() };
  function toast(t, ms = 1800) { tst.textContent = t; tst.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => tst.hidden = true, ms) }
  function sheet(html, fill) { sh.innerHTML = html; sh.hidden = veil.hidden = false; fill && fill(sh); return sh }
  function closeSheet() { sh.hidden = veil.hidden = true }
  const btn = (label, cls, fn) => { const b = el('button', cls || '', label); b.onclick = e => { SFX.blip(); fn(e) }; return b };
  function screen(build) { ro.hidden = false; ro.innerHTML = ''; const w = el('div', 'wrap'); ro.append(w); build(w); ro.scrollTop = 0 }
  const hideScreen = () => { ro.hidden = true };
  function floats(lines) { for (const l of lines.slice(0, 5)) { if (!l.t) continue; const d = el('div', l.amt < 0 ? 'bad' : '', l.t + (l.amt ? ' ' + (l.amt > 0 ? '+' : '') + money(l.amt) : '')); fl.append(d); setTimeout(() => d.remove(), 2700) } }

  // the HUD menu button opens the run menu
  const mb = $('ptab'); if (mb) { mb.removeAttribute('data-menu'); mb.onclick = e => { e.stopPropagation(); runMenu() } }
  { const done = el('button', 'wide', 'Done'); done.style.marginTop = '14px'; done.onclick = () => { $('menu').hidden = true }; $('menu').append(done) }

  // ---------- the run bar ----------
  function render() {
    if (!run || !rd) { bar.hidden = true; return } bar.hidden = false; const s = S(), p = RC.profit(rd, s), q = rd.quota, col = rd.col;
    bar.innerHTML = '';
    const r1 = el('div', 'r1'); const c = el('canvas'); c.width = c.height = 16; face(c, col.face); r1.append(c, el('b', '', col.name));
    r1.append(el('span', '', 'ROLL ' + Math.min(rd.n + 1, rd.N) + '/' + rd.N)); r1.append(btn('?', '', () => rules())); bar.append(r1);
    // profit against the quota, with marks at 2x and 3x (bonus charm, bonus relic)
    const b = el('div', 'bar'), top = q * 3, fill = el('i', p >= q ? 'ok' : ''); fill.style.width = Math.max(0, Math.min(100, p / top * 100)) + '%'; b.append(fill);
    for (const m of [1, 2]) { const t = el('b'); t.style.left = (m / 3 * 100) + '%'; b.append(t) }
    b.append(el('span', '', `PROFIT ${money(p)} / ${money(q)}${p >= 3 * q ? ' · 3x!' : p >= 2 * q ? ' · 2x!' : ''}`)); bar.append(b);
    const lim = el('div', 'lim', `<span>MAX <b>${short(RC.tableMax(run, col))}</b></span><span>PROPS <b>${short(RC.propMax(run, col))}</b></span><span>RIDING <b id="rride">${short(RC.minRide(run, rd, s))}</b></span><span>2x: <b>+charm</b></span><span>3x: <b>+relic</b></span>`);
    const next = Object.entries(rd.events).filter(([r]) => +r > rd.n).sort((a, b) => a[0] - b[0])[0];
    if (next) lim.append(btn(`ROLL ${next[0]}: ${RC.TRICKS[next[1]][0].toUpperCase()} ⓘ`, 'ev', () => trick(next[1])));
    if (rd.craters.length) lim.append(btn(`GONE: ${rd.craters.join(', ')} ⓘ`, 'ev', () => trick('craters')));
    if (col.ride) lim.append(btn('NO EARLY EXIT ⓘ', 'ev', () => trick('ride')));
    bar.append(lim);
    const it = el('div', 'items');
    if (run.charms.length || Object.keys(rd.fx).length || rd.loaded || rd.peek) it.append(el('span', 'lab', 'CHARMS'));
    run.charms.forEach(k => it.append(btn(RC.CHARMS[k].name, 'it c', () => charmSheet(k))));
    for (const [k, v] of Object.entries(rd.fx)) if (RC.CHARMS[k]) it.append(el('span', 'it c on', '✓ ' + RC.CHARMS[k].name + (k === 'jackpot' ? ' x' + v : k === 'paint' || k === 'weighted' ? ' ' + v : '')));
    if (rd.loaded) it.append(el('span', 'it c on', '✓ Loaded ' + rd.loaded.face + ' (' + rd.loaded.left + ')')); if (rd.peek) it.append(el('span', 'it c on', '✓ Peek: ' + rd.peek[0]));
    if (run.relics.length) it.append(btn('RELICS ' + run.relics.length + ' ▸', 'it rl', relicSheet)); if (marks().length) it.append(btn('BOOSTS ▸', 'it rl', boostSheet));
    run.curses.forEach(k => it.append(btn(RC.CURSES[k].name, 'it k', () => sheet(`<h2>${RC.CURSES[k].name}</h2><p>${RC.CURSES[k].desc}</p>`))));
    const pay = btn('PAY UP', '', payUp); pay.id = 'rpay'; pay.hidden = !(p >= q && !s.point && !busy()) || !!col.ride; it.append(pay);
    bar.append(it);
  }
  const short = v => '$' + (v >= 1000 ? +(v / 1000).toFixed(1) + 'K' : v);
  const SPOT = k => ({ pass: 'Pass line', dp: "Don't pass", come: 'Come', dc: "Don't come", field: 'Field', any7: 'Any 7', anyc: 'Any craps', p2: 'Aces (2)', p3: 'Ace-deuce (3)', p11: 'Yo (11)', p12: 'Boxcars (12)' }[k] || (/^p\d+$/.test(k) ? 'Place ' + k.slice(1) : /^h\d+$/.test(k) ? 'Hard ' + k.slice(1) : k));
  function boostSheet() { const G = {}; for (const [k, t, bad, src] of marks()) { const g = G[k] = G[k] || []; if (!g.some(x => x[0] === t && x[2] === src)) g.push([t, bad, src]) }
    sheet('<h2>The felt tonight</h2><p class="dim">Gold spots pay you more; red ones work against you.</p>', sh => { for (const [k, xs] of Object.entries(G)) sh.append(el('div', 'box', `<b style="font-weight:normal;color:${xs.some(x => x[1]) ? '#ff8a8a' : '#ffd24a'}">${SPOT(k)}</b>${xs.map(([t, bad, src]) => `<div class="row"><span class="${bad ? 'neg' : 'price'}">${t}</span><span class="dim grow" style="text-align:right">${src}</span></div>`).join('')}`)) }) }
  function trick(k) { const [n, d] = RC.TRICKS[k]; sheet(`<h2>${n}</h2><p>${d}</p><p class="dim">Bribe cancels the next trick.</p>`) }
  function relicSheet() { sheet('<h2>Your relics</h2>', sh => { for (const k of run.relics) { const r = RC.RELICS[k]; sh.append(el('div', 'box', `<span class="tag">${r.tag}</span><b style="font-weight:normal;color:#ffd24a">${r.name}</b><div class="dim">${r.desc}</div>`)) } sh.append(el('p', 'dim', 'Spots they boost glow gold on the felt; spots working against you glow red.')) }) }
  setInterval(() => { if (rd && !ending) { const s = S(), b = $('rpay'); if (b) b.hidden = !(RC.profit(rd, s) >= rd.quota && !s.point && !busy()) || !!rd.col.ride; const r = $('rride'); if (r) { const need = RC.minRide(run, rd, s); r.textContent = short(need); r.classList.toggle('short', onPlay(s) < need) } } }, 400);
  function rules() {
    const c = rd.col; sheet(`<h2>${c.name}</h2><div class="dim">${c.rank}</div><p>${c.rule}</p><div class="lines box"><div><span>Quota (profit at this table)</span><span>${money(rd.quota)}</span></div><div><span>Rolls</span><span>${rd.N}</span></div><div><span>Table max</span><span>${money(RC.tableMax(run, c))}</span></div><div><span>Prop and field limit</span><span>${money(RC.propMax(run, c))}</span></div></div><div class="dim">Hit the quota and tap PAY UP whenever no point is on, or play out your rolls. Hit 2x the quota for a bonus charm, 3x for a bonus relic. Miss it and you're Marked; miss again and the run is over.</div>${tricksOf(c)}`, s => s.append(tableRules()));
  }
  // explanations for the tricks a collector uses
  function tricksOf(col) { const ks = [...new Set(Object.values(col.ev || {}).concat(col.craters ? ['craters'] : [], col.ride ? ['ride'] : []))]; return ks.map(k => `<div class="box"><b style="font-weight:normal;color:#ff8a8a">${RC.TRICKS[k][0]}</b><div class="dim">${RC.TRICKS[k][1]}</div></div>`).join('') }
  function charmSheet(k) {
    if (busy()) return; const c = RC.CHARMS[k];
    sheet(`<h2>${c.name}</h2><p>${c.desc}</p>`, sh => {
      const go = arg => { const note = RC.useCharm(run, rd, S(), k, arg); closeSheet(); if (note) { SFX.magic(); toast(note, 2200) } if (k === 'peek' && rd.peek) PLAY._.say('Peek: the first die will be a ' + rd.peek[0]); save(); render(); PLAY.refresh() };
      const o = el('div', 'opts');
      if (c.pickFace) { sh.append(el('div', 'dim', 'Pick a face:')); for (let v = 1; v <= 6; v++) o.append(btn(String(v), '', () => go(v))) }
      else if (c.pickNum) { sh.append(el('div', 'dim', 'Pick a number:')); for (const v of [4, 5, 6, 8, 9, 10]) o.append(btn(String(v), '', () => go(v))) }
      else if (c.pickTotal) { sh.append(el('div', 'dim', 'Pick a total:')); for (let v = 2; v <= 12; v++) o.append(btn(String(v), '', () => go(v))) }
      else o.append(btn('Use it', 'go', () => go()));
      o.append(btn('Discard', '', () => { RC.discard(run, k); closeSheet(); SFX.take && SFX.take(); save(); render() })); sh.append(o);
    });
  }

  // payouts the run has changed, shown when you sit down
  function tableRules() {
    const box = el('div'); const col = rd.col, L = [];
    const R = (k, t, from, to, bad) => L.push({ t, from, to, bad });
    if (RC.has(run, 'sixeight') && !col.shortPay) R('', 'Place 6 and 8', '7 to 6', '3 to 2');
    if (RC.has(run, 'frontline')) R('', 'Pass and come naturals', '1 to 1', '3 to 2');
    if (RC.has(run, 'grandpa')) R('', 'Field on 2 / 12 / 11', '2x / 3x / 1x', '3x / 4x / 2x, half-max bets');
    if (RC.has(run, 'rabbit')) R('', 'Hardways', '7 or 9 to 1', '+25%');
    if (RC.has(run, 'charmer')) R('', 'Hardways lose to', 'easy way or 7', '7 only');
    if (RC.has(run, 'oddsman')) R('', 'Odds', '3x, true odds', '5x, +25%');
    if (RC.has(run, 'contrarian')) R('', "Don't pass and don't come", '1 to 1', '+40%');
    if (RC.has(run, 'press')) R('', 'Place bets', 'table max', '2x max, +20%, wins press');
    if (RC.has(run, 'cold')) R('', "Don't wins and lay odds", 'base', '+15%, +15% per seven-out');
    if (RC.has(run, 'yo')) R('', 'Any 11 rolled', 'nothing', '1 table max');
    if (RC.has(run, 'laylow')) R('', 'Lay odds', 'true odds', '+25%');
    if (RC.has(run, 'streak')) R('', 'Pass, come and odds', 'base', '+20%, +20% per point');
    if (RC.has(run, 'propmaster')) R('', 'Prop and field limit', '20% of max', '40%, props +40%');
    if (col.evenOdds) R('', 'Odds and lay odds', 'true odds', 'even money', 1);
    if (col.shortPay) R('', 'Every win', 'full pay', Math.round(col.shortPay * 100) + '% less', 1);
    if (col.hot) R('', 'Field and props', 'normal', '+50%');
    if (col.shake) R('', 'Big wins', 'all yours', '20% to Big Paulie', 1);
    if (RC.cursed(run, 'cold')) R('', 'Hardways', 'pay', 'never hit', 1);
    if (RC.cursed(run, 'audit')) R('', 'Every win', 'all yours', '10% to the house', 1);
    L.forEach((x, i) => { const d = el('div', 'rule' + (x.bad ? ' bad' : ''), `<span>${x.t}</span><span><s>${x.from}</s> ${x.to}</span>`); d.style.animationDelay = (i * .18) + 's'; box.append(d) });
    if (!L.length) box.append(el('div', 'dim', 'Standard payouts at this table.')); return box;
  }

  // ---------- the felt: gold on spots your relics boost, red on spots working against you, and craters ----------
  let craterXY = [];
  function marks() { // [spot, label, bad]
    if (!run || !rd) return []; let src = ''; const h = k => { const y = RC.has(run, k); if (y) src = RC.RELICS[k].name; return y }, col = rd.col, L = [];
    L.push = (...xs) => { for (const x of xs) Array.prototype.push.call(L, [x[0], x[1], x[2] || 0, src]); return L.length }; const P = [4, 5, 6, 8, 9, 10], HW = ['h4', 'h6', 'h8', 'h10'], PR = ['p2', 'p3', 'p11', 'p12', 'any7', 'anyc'];
    if (h('sixeight')) L.push(['p6', '3:2'], ['p8', '3:2']); if (h('press')) P.forEach(n => L.push(['p' + n, '+20% 2xMAX'])); if (h('inside')) P.forEach(n => L.push(['p' + n, '+5%']));
    if (h('frontline')) L.push(['pass', 'NAT 3:2'], ['come', 'NAT 3:2']); if (h('streak')) L.push(['pass', '+20%'], ['come', '+20%']); if (h('oddsman')) L.push(['pass', '5x ODDS']);
    if (h('contrarian')) L.push(['dp', '+40%'], ['dc', '+40%']); if (h('laylow')) L.push(['dp', 'LAY+25%']); if (h('cold')) L.push(['dp', '+15%+'], ['dc', '+15%+']);
    if (h('grandpa')) L.push(['field', '3x·4x ½MAX']); if (h('propmaster')) { PR.forEach(k => L.push([k, '+40%'])); L.push(['field', '2x LIMIT']) } if (h('yo')) L.push(['p11', 'YO+']);
    if (h('rabbit')) HW.forEach(k => L.push([k, '+25%'])); if (h('charmer')) HW.forEach(k => L.push([k, '7 ONLY'])); if (h('pairup')) HW.forEach(k => L.push([k, 'PAIR+']));
    if (h('trueodds')) P.forEach(n => L.push(['p' + n, { 4: '2:1', 10: '2:1', 5: '3:2', 9: '3:2', 6: '6:5', 8: '6:5' }[n]])); if (h('across')) P.forEach(n => L.push(['p' + n, '4+ +30%'])); if (h('regress')) P.forEach(n => L.push(['p' + n, '1ST x2'])); if (h('insurance')) P.forEach(n => L.push(['p' + n, 'INSURED']));
    if (h('hardluck')) HW.forEach(k => L.push([k, '½ BACK'])); if (h('hardsell')) HW.forEach(k => L.push([k, '+1 PAY'])); if (h('comeback')) L.push(['come', '+30%']); if (h('sevens')) L.push(['pass', '7 BONUS']);
    if (h('sweet')) L.push(['pass', '6/8 BONUS']); if (h('outside')) L.push(['pass', '4/10 BONUS']); if (h('freeodds')) L.push(['pass', 'FREE ODDS']);
    if (h('barnone')) L.push(['dp', 'BAR 12 WINS']); if (h('snakeeyes')) L.push(['dp', '2·3 x2']); if (h('wally')) L.push(['dp', '7 +8%'], ['dc', '7 +8%']);
    if (h('fieldday')) L.push(['field', '+5 WINS']); if (h('horn')) ['p2', 'p3', 'p11', 'p12'].forEach(k => L.push([k, 'HORN+'])); if (h('redalert')) L.push(['any7', '6:1']);
    src = col.name; if (col.hot) { const v = (col.hot > 0 ? '+' : '') + Math.round(col.hot * 100) + '%', bad = col.hot < 0 ? 1 : 0; L.push(['field', v, bad]); PR.forEach(k => L.push([k, v, bad])) } if (col.noField) L.push(['field', 'NO BETS', 1]); if (col.hardBoost) HW.forEach(k => L.push([k, '+' + Math.round(col.hardBoost * 100) + '%'])); if (col.yo) L.push(['p11', 'JACKPOT'])
    if (col.evenOdds) L.push(['pass', 'ODDS 1:1', 1], ['dp', 'LAY 1:1', 1]); if (RC.cursed(run, 'cold')) { src = 'Cold Dice (curse)'; HW.forEach(k => L.push([k, 'COLD', 1])) }
    if (col.noPlace) { src = col.name; P.forEach(n => L.push(['p' + n, 'NO BETS', 1])) } if (col.noHard) { src = col.name; HW.forEach(k => L.push([k, 'NO BETS', 1])) } if (col.noProps) { src = col.name; PR.forEach(k => L.push([k, 'NO BETS', 1])); L.push(['field', 'NO BETS', 1]) }
    return L;
  }
  function paint(g, which, geo) {
    if (!run || !rd) { if (which === 'main') craterXY = []; return }
    const rect = k => { if (which === 'main') { const { X0, X1, XD, CW, YR, BX } = geo, m = /^p(\d+)$/.exec(k); if (m && [4, 5, 6, 8, 9, 10].includes(+m[1])) { const i = [4, 5, 6, 8, 9, 10].indexOf(+m[1]); return [BX(i), YR[0], CW, YR[1] - YR[0]] }
        return { come: [XD, YR[1], X1 - XD, YR[2] - YR[1]], dc: [X0, YR[0], XD - X0, YR[1] - YR[0]], field: [X0, YR[2], X1 - X0, YR[3] - YR[2]], dp: [X0, YR[3], X1 - X0, YR[4] - YR[3]], pass: [X0, YR[4], X1 - X0, YR[5] - YR[4]] }[k] }
      const c = geo.CELL.find(c => c[0] === k); if (c) return [20 + c[1] * 240, 14 + c[2] * 136, 240, 136]; return { any7: [20, 286, 480, 124], anyc: [500, 286, 480, 124] }[k] };
    const M = {}; for (const [k, t, bad] of marks()) { const m = M[k] = M[k] || { t: [], bad: 0 }; if (!m.t.includes(t)) m.t.push(t); if (bad) m.bad = 1 }
    for (const [k, m] of Object.entries(M)) { const r = rect(k); if (!r) continue; const [x, y, w, h] = r, col = m.bad ? '#ff4a5a' : '#ffd24a';
      g.save(); g.shadowColor = col; g.shadowBlur = 16; g.strokeStyle = col; g.lineWidth = 9; g.setLineDash([22, 12]); g.strokeRect(x + 9, y + 9, w - 18, h - 18); g.setLineDash([]); g.shadowBlur = 0;
      const wide = w > 400, more = m.t.length - 1, label = m.t[0] + (more && wide ? ' +' + more : ''); let fs = wide ? 56 : 62; g.font = fs + 'px PixC,monospace'; while (g.measureText(label).width > (wide ? w * .45 : w - 18) && fs > 26) { fs -= 2; g.font = fs + 'px PixC,monospace' }
      const tw = g.measureText(label).width + 16, ph = fs + 8, px = wide ? x + w - tw - 22 : x + (w - tw) / 2, py = wide ? y + (h - ph) / 2 : y + h - ph - 14; g.fillStyle = '#000'; g.fillRect(px - 4, py - 4, tw + 8, ph + 8); g.fillStyle = col; g.fillRect(px, py, tw, ph); g.fillStyle = '#140800'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(label, px + 8, py + ph / 2 + 2);
      if (more && !wide) { g.fillStyle = '#000'; g.beginPath(); g.arc(x + w - 26, y + 30, 24, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x + w - 26, y + 30, 20, 0, 7); g.fill(); g.fillStyle = '#140800'; g.font = '34px PixC,monospace'; g.textAlign = 'center'; g.fillText('+' + more, x + w - 26, y + 32) } g.restore() }
    // craters: a scorched hole with cracks and embers where the number used to be
    if (which === 'main') craterXY = craterXY.filter(c => c.which !== 'main'); else craterXY = craterXY.filter(c => c.which !== 'mid');
    for (const n of rd.craters) { const r = which === 'main' ? rect('p' + n) : [4, 6, 8, 10].includes(n) ? rect('h' + n) : null; if (!r) continue;
      const [x, y, w, h] = r, cx = x + w / 2, cy = y + h / 2, Rr = Math.min(w, h) * .42; let seed = n * 97 + (which === 'main' ? 1 : 7); const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = Rr * (.7 + rnd() * .45); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .8]) }
      g.save(); g.shadowBlur = 0; const poly = (k, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([px, py], i) => { const X = cx + (px - cx) * k, Y = cy + (py - cy) * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y) }); g.closePath(); g.fill() };
      poly(1.35, '#3a1a08'); poly(1.15, '#6a2a0a'); poly(1, '#000');
      g.strokeStyle = '#120600'; g.lineWidth = 5; for (let i = 0; i < 7; i++) { const a = rnd() * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * Rr, cy + Math.sin(a) * Rr * .8); g.lineTo(cx + Math.cos(a) * Rr * 1.7, cy + Math.sin(a) * Rr * 1.3); g.stroke() }
      g.fillStyle = '#ff7a1a'; for (let i = 0; i < 12; i++) { const a = rnd() * Math.PI * 2, rr = Rr * (.8 + rnd() * .35); g.fillRect(cx + Math.cos(a) * rr - 4, cy + Math.sin(a) * rr * .8 - 4, 8, 8) }
      g.restore(); craterXY.push({ which, x: (cx - 500) / 100, z: which === 'main' ? 2.7 + cy / 100 : cy / 100 - 2.7 });
    }
  }
  // smoke rising out of the craters, drawn over the table in screen space
  const sm = el('canvas'); sm.id = 'rsmoke'; $('stage').append(sm); const puffs = []; let lastT = 0;
  function smoke(now) {
    requestAnimationFrame(smoke); if (now - lastT < 50) return; lastT = now; const on = rd && rd.craters.length && craterXY.length && ro.hidden && PLAY._.ready && !document.hidden;
    const W = sm.clientWidth >> 1, H = sm.clientHeight >> 1; if (sm.width !== W || sm.height !== H) { sm.width = W; sm.height = H } const g = sm.getContext('2d'); g.clearRect(0, 0, W, H); if (!on) { puffs.length = 0; return }
    const box = $('stage').getBoundingClientRect();
    for (const c of craterXY) if (Math.random() < .22) { const p = PLAY._.scr(c.x, c.z); if (!p) continue; puffs.push({ x: (p[0] - box.left) / 2 + (Math.random() - .5) * 10, y: (p[1] - box.top) / 2, vy: -.35 - Math.random() * .35, vx: (Math.random() - .5) * .25, r: 1 + Math.random() * 1.2, a: .38, life: 0 }) }
    for (const p of puffs) { p.x += p.vx; p.y += p.vy; p.r += .06; p.a -= .016; p.life++ } while (puffs.length && puffs[0].a <= 0) puffs.shift(); if (puffs.length > 70) puffs.splice(0, puffs.length - 70);
    for (const p of puffs) { if (p.a <= 0) continue; g.fillStyle = `rgba(${p.life < 5 ? '255,140,60' : '140,140,150'},${p.a})`; const z = Math.max(2, Math.round(p.r * 2)); g.fillRect(Math.round(p.x - z / 2), Math.round(p.y - z / 2), z, z) }
  }
  requestAnimationFrame(smoke);

  // ---------- hooks for play.js ----------
  const api = {
    quiet: () => !ro.hidden, paint,
    note: (k, n) => { const key = k === 'place' ? 'p' + n : k; const xs = marks().filter(m => m[0] === key); return xs.length ? ' · ' + [...new Set(xs.map(m => m[1] + ' (' + m[3] + ')'))].join(', ') : '' },
    max: s => rd ? RC.tableMax(run, rd.col) : 25000,
    limit: (s, k, zn) => rd ? RC.limit(run, rd, k, zn) : { max: 25000, name: 'table max' },
    gate: (s, k, n, zn) => { if (!ro.hidden) return 'Finish up off the table first.'; if (ending) return 'This table is done.'; return RC.gate(run, rd, s, k, n) },
    canThrow: s => { if (!rd || !ro.hidden || ending) return false; if (rd.n >= rd.N) { PLAY._.say('No rolls left at this table'); return false }
      const need = RC.minRide(run, rd, s); if (onPlay(s) < need && s.bank >= need - onPlay(s)) { PLAY._.say((rd.col.ride ? rd.col.name + ' wants' : 'The table needs') + ' at least ' + money(need) + ' riding to throw (4% of your bankroll)'); return false } return true },
    // nobody leaves early: bets that went through a roll stay up
    ride: (s, k) => { if (!rd || !rd.col.ride || !rd.held) return null; if (k === '*' ? Object.values(rd.held).some(v => v > 0) : rd.held[k] > 0) return rd.col.name + " doesn't let you take bets down"; return null },
    pick: s => { if (!rd) return null; cur = RC.pick(run, rd, s); RC.before(run, rd, s, cur.rigged); if (cur.rigged) PLAY._.say('Rigged roll: props and field are off'); return cur.d },
    settled: (s, a, b, pt, pend, net) => {
      if (!rd || !cur) return 0; const adj = RC.adjust(run, rd, s, a, b, pt, pend, net, cur.trick), back = RC.afterRoll(run, rd, s); const notes = cur.notes; cur = null;
      if (rd.col.ride) { const h = { pass: s.pass, dp: s.dp, po: s.po, dpo: s.dpo, field: s.field }; for (const n in s.place) h['pl' + n] = s.place[n]; for (const n in s.cp) h['co' + n] = s.cp[n].o; for (const n in s.dcp) h['dcp' + n] = s.dcp[n]; for (const n in s.dlo) h['dlo' + n] = s.dlo[n]; for (const k in s.props) h[k] = s.props[k]; rd.held = h }
      setTimeout(() => { floats(adj.lines); notes.forEach((n, i) => setTimeout(() => toast(n, 1800), i * 1000)); if (back || (rd && rd.col.craters && rd.n % 4 === 0)) { PLAY._.redress(); toast('The floor gives way: ' + rd.craters.join(' and ') + ' are gone.' + (back ? ' ' + money(back) + ' comes back to you.' : ''), 2600); SFX.curse() } render() }, 900);
      save(); if (rd.n >= rd.N || s.bank + onPlay(s) < RC.MIN) { ending = true; setTimeout(finishTable, 2600) }
      return adj.bonus - (adj.swept || 0);
    }
  };

  // ---------- flow ----------
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ run, rd: rd ? Object.assign({}, rd, { col: null, colId: rd.col.id }) : null, s: rd ? S() : null })) } catch (e) { } }
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && o.run && !o.run.over && o.run.map ? o : null } catch (e) { return null } }
  // ---------- the story ----------
  const N = (s, t, who, title) => ({ s, t, who, title });
  const INTRO = [
    N('hospital', "Room 412, St. Rose Dominican. June's been here six weeks."),
    N('hospital', '"The nurse says I\'m her favorite. Don\'t tell the guy in 410."', 'june'),
    N('bills', 'The doctors say she\'ll pull through. The bills say otherwise: $212,000. The insurance stopped answering in March.'),
    N('diner', '"Fifty grand, tonight. Don\'t worry about the interest, kid. Just keep up."', 'lenny'),
    N('diner', '"And if I can\'t?"', 'you'),
    N('diner', '"Everybody can. You play at the Golden Mile. My friends work the tables. They take their cut, you keep the rest."', 'lenny'),
    N('casino', 'The Golden Mile. Thirty years of neon off the Boulder Highway. Nobody here asks where your money came from.'),
    N('casino', "Every collector wants a cut of what I win at their table. Make their number and pay up. Miss once and I'm Marked. Miss twice and it's over.", 'you'),
    N('casino', 'Lenny\'s friends are waiting.', null, 'ACT I<br>THE STREET')
  ];
  const ACTS = {
    2: [N('floor', '"The street guys were the easy part. Turns out the Golden Mile is family business. You\'re working the house now."', 'lenny'), N('floor', 'The pit bosses have been watching you for a while.', null, 'ACT II<br>THE HOUSE')],
    3: [N('office', "You're noticed now. The family upstairs wants a word."), N('office', 'Lenny won\'t meet your eyes. "Just... be polite, kid."', 'lenny'), N('office', 'The elevator only goes up.', null, 'ACT III<br>THE FAMILY')]
  };
  const HOSPITAL = {
    2: [N('hospital', 'June\'s awake, sitting up for the first time. "You look terrible. Where\'s all this money coming from?"', 'june'), N('hospital', '"Extra shifts. Overtime. Don\'t worry about it."', 'you'), N('hospital', '"You were always a bad liar. Come here."', 'june')],
    5: [N('hospital', 'She found a casino chip in your coat. Golden Mile, $500.'), N('hospital', "She doesn't say anything. She holds your hand a long time.", 'june'), N('hospital', '"Just come back. That\'s all. Come back."', 'june')]
  };
  // between tables, after you get paid
  const BETWEEN = {
    0: [N('phone', 'A text from June: "they let me have pudding!! are you eating? eat something real"', 'june'), N('phone', '"Eating like a king. Working late again. Love you."', 'you')],
    1: [N('street', 'Lenny\'s leaning on your car. "Two for two. See? I knew you had it. Frankie wants to meet you."', 'lenny')],
    3: [N('street', 'Someone\'s been in your car. Nothing taken. Your hospital parking stub is on the dash, face up.'), N('street', '"They know where she is."', 'you')],
    4: [N('phone', 'June calls at 2 a.m. "Couldn\'t sleep. Tell me about your day. Tell me something boring."', 'june'), N('phone', 'You tell her about the weather. You don\'t tell her about the cane.', 'you')],
    6: [N('diner', 'Lenny doesn\'t touch his coffee. "Whatever happens upstairs, I never said you\'d make it this far. Nobody did."', 'lenny')],
    7: [N('office', 'The top floor has one door. A man in a grey suit holds it open.'), N('office', 'One more table. For June.', 'you')]
  };
  // what each collector says when you sit down, and when you pay them
  const HELLO = {
    mikey: ['street', '"Shine? No? Then sit. And stay off my field, I just waxed it."'],
    joey: ['street', '"Lenny\'s guy! Sit, sit. Field\'s been friendly tonight. Don\'t tell nobody."'],
    tommy: ['street', '"They call me Knuckles. Guess why." He cracks them, one at a time.'],
    sid: ['diner', '"Every bet\'s a bet, kid. And every bet pays the house a little something."'],
    gino: ['floor', 'Gino rolls a die across his knuckles without looking. "You ever seen a man throw a 7 on purpose? Watch the stick."'],
    tony: ['office', '"Big man, big table. Place bets are for little people."'],
    rocco: ['street', 'Rocco doesn\'t say anything. He just sets a 7 on the rail, pip side up.'],
    dottie: ['floor', '"Hi, hon! New stick on tonight, so you get a couple extra rolls. Don\'t tell the pit."'],
    sam: ['floor', '"Every time that 11 hits, a slot somewhere pays out. Don\'t ask me how it works."'],
    eye: ['office', 'A voice from a speaker in the ceiling. "We see everything. No props. No field. No tricks of your own."'],
    starla: ['floor', '"Darling, I don\'t do small. Double or nothing, twice a night."'],
    count: ['floor', '"Every roll you don\'t win, I add to the number. It\'s only fair."'],
    crew: ['floor', 'Three men in hard hats. "Floor\'s got a soft spot. Mind your bets."'],
    rudy: ['street', '"Long drive to the top floor, pal. Make it count."'],
    nonna: ['office', '"So skinny! Mangia. And play the hard way, like my Sal used to."'],
    cleaner: ['office', 'He pulls on latex gloves. "I like a clean table."'],
    sonny: ['office', '"Made man. Means I don\'t pay full price for nothing. Neither do you."'],
    widow: ['chapel', '"My brother likes you. I don\'t. Nothing small at my table."'],
    feld: ['office', 'Mr. Feld opens a ledger the size of a tombstone. "Let\'s see what you\'re worth."'],
    sal: ['floor', '"Lenny\'s new guy! Vinnie, look at him, he\'s got the hands of a dentist." "Just make the number, pal. We got a dinner reservation."'],
    nicky: ['floor', '"I\'m only here for the small stuff. Don\'t take it personal if I count it twice."'],
    paulie: ['floor', '"You know what I like about craps? Everybody yells when you win. Then I take my piece."'],
    frankie: ['floor', '"Frankie Two-Times. They call me that \'cause I say everything twice. Don\'t make me say it twice."'],
    lou: ['floor', '"Lucky Lou, ten years in the lounge. This table runs hot, baby. Ride it while it lasts."'],
    pinch: ['floor', '"Mr. Pinch. I keep the books. At my table the odds are... let\'s say, simplified."'],
    dutch: ['floor', '"Thirty years in the pit. I\'ve seen every trick. Now you see mine." He taps a cane against the rail.'],
    vance: ['floor', '"Ms. Vance, casino manager. The floor here is old. Careful where you stand. Numbers have a way of disappearing."'],
    twins: ['street', '"We heard about you." "We heard about June, too."'],
    counsel: ['office', '"Every arrangement can be improved. Let me offer you one."'],
    carmine: ['office', '"Everybody pays retail at my table. Everybody but me."'],
    don: ['office', '"Sit. Lenny tells me you never miss. Lenny tells me a lot of things."']
  };
  const BYE = { mikey: '"Come back with dirty shoes."', joey: '"Atta boy."', tommy: '"Next time I won\'t ask nice."', sid: '"Pleasure. Minus the vig."', gino: '"Huh. You read the stick."', tony: '"Big night. Big man."', rocco: 'Rocco puts the 7 back in his pocket.', dottie: '"Bye, hon! Come back!"', sam: '"Jackpot."', eye: 'The speaker clicks off.', starla: '"Darling, you were divine."', count: '"The numbers don\'t lie. Shame."', crew: '"Watch the floor on the way out."', rudy: '"I\'ll bring the car around."', nonna: '"Take a cannoli for the road."', cleaner: 'He peels off the gloves.', sonny: '"Full price. Respect."', widow: '"My brother will be pleased. I am not."', feld: '"The books balance. For now."', sal: '"Pleasure doin\' business. Vinnie, get the car."', nicky: '"Nice and easy. That\'s how I like it."', paulie: '"Huh. You\'re tougher than you look. Not much, but tougher."', frankie: '"Paid. Paid. You might last, kid. You might last."', lou: '"You were on fire, baby! Come see me in the lounge."', pinch: '"The ledger balances. I find that very... satisfying."', dutch: '"Clean hands. I\'ll be watching them."', vance: '"Mind your step on the way out."', twins: '"Say hi to June for us." "We\'ll say hi ourselves."', counsel: '"The Don values people who keep their word."', carmine: '"Full price. Huh. Nobody pays me full price."', don: '"Well."' };
  const SPEAK = { june: ['June', '#ff9ac0'], lenny: ['Lenny Sacco', '#ffb070'], you: ['You', '#8ad0ff'] };
  function speaker(who) {
    if (!who) return {}; if (SPEAK[who]) return { name: SPEAK[who][0], color: SPEAK[who][1], face: FACES[who] };
    const P = RC.PEOPLE[who]; return P ? { name: P.name, color: P.boss ? '#ff6a7a' : '#ffd24a', face: P.face } : {};
  }
  function story(panels, done) { screen(w => STORY.play(w, panels, done, { speaker, face, blip: () => SFX.blip && SFX.blip(), step: () => SFX.step() })) }
  function title() {
    rd = null; render(); const saved = load();
    screen(w => {
      w.append(el('h1', '', 'SEVEN<br>OUT'), el('p', 'center dim', 'a craps roguelike'));
      const m = el('div', ''); m.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin-top:30px';
      m.append(btn(META.m.loop ? 'Wake up' : 'New run', 'go', () => { SFX.wake(); newRun() }));
      if (saved) m.append(btn('Continue', '', () => { SFX.wake(); run = saved.run; if (saved.rd) { rd = Object.assign(saved.rd, { col: Object.assign({ id: saved.rd.colId }, RC.PEOPLE[saved.rd.colId]) }); PLAY._.setS(saved.s); hideScreen(); render() } else mapScreen() }));
      m.append(btn('How to play', '', help)); if (META.m.loop) m.append(btn('The loop', '', loopSheet)); w.append(m);
      let best = null; try { best = JSON.parse(localStorage.getItem('seven-out-best')) } catch (e) { } if (META.m.loop) { const pl = META.pool(); w.append(el('p', 'center dim', `Loop ${META.m.loop} · ${META.m.wins} win${META.m.wins === 1 ? '' : 's'} · ${pl.open} of ${pl.total} secrets found`)); if (META.m.trueEnd) w.append(el('p', 'center price', 'The loop is broken. The tables are still open.')) }
    });
  }
  function newRun() { const L = META.startLoop(); run = RC.newRun(META.lockedItems()); save(); story(L === 1 ? INTRO : META.wake(), choose) }
  // what the loop has opened up, and what's still out there
  function loopSheet() {
    const M = META.m; sheet(`<h2>The loop</h2><p class="dim">Loop ${M.loop}. ${M.wins} win${M.wins === 1 ? '' : 's'}, ${M.paid} collectors paid. Every milestone lets more relics and charms into the Golden Mile.</p>`, sh => {
      for (const u of META.UNLOCKS) { const done = M.unlocked.includes(u.id), pr = u.prog ? u.prog(M) : null;
        const names = u.items.map(k => done ? (RC.RELICS[k] ? `<span class="it rl">${RC.RELICS[k].name}</span>` : `<span class="it c">${RC.CHARMS[k].name}</span>`) : '<span class="it" style="border-color:#4a3a6a;color:#6a5a8a">???</span>').join(' ');
        sh.append(el('div', 'box', `<div class="row"><span class="grow">${done ? '✓ ' : ''}${u.name}</span><span class="dim">${done ? '' : pr ? Math.min(pr[0], pr[1]) + ' / ' + pr[1] : ''}</span></div><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px">${names}</div>`)) } });
  }
  function help() { sheet(`<h2>How to play</h2><p>Each act is a map. Pick a path up to the boss: <b>collectors</b> (your first 3 in an act are easy, then they get hard), <b>elites</b> (nasty gimmicks, but they pay a relic), <b>?</b> rooms (choices with trade-offs), <b>Lenny's back room</b> (the shop) and <b>Room 412</b> (rest: one thing per visit). Beat the boss to move to the next act.</p><p>Each collector gives you a set number of rolls and wants a quota of <b>profit made at their table</b>. Bet on the 3D table as usual: tap the felt to bet, flick the dice to throw. When your profit reaches the quota and no point is on, tap PAY UP.</p><p>Miss a quota and you're Marked. Miss again and the run ends. Your wedding ring covers one miss.</p><p><span class="it c">Charms</span> are one use (or discard them). <span class="it rl">Relics</span> last the run, and most reward one way of betting: line, place, hardways, don't, or field and props. Build around them. <span class="it k">Curses</span> stick until the chapel lifts them.</p><p class="dim">Props and the field have a lower limit than the table max. On a roll you rig with a charm, props and the field are off.</p>`) }
  function runMenu() {
    sheet('<h2>Menu</h2>', s => { const o = el('div', 'opts');
      o.append(btn('Sound and voice settings', '', () => { closeSheet(); $('menu').hidden = false }), btn('How to play', '', help));
      if (rd) o.append(btn('Table rules', '', rules));
      o.append(btn('Give up this run', '', () => { if (!run) return; run.over = 'quit'; record(); try { localStorage.removeItem(KEY) } catch (e) { } closeSheet(); title() }), btn('Title screen', '', () => { save(); closeSheet(); title() })); s.append(o) });
  }
  function card(id, reward, onPick) {
    const P = RC.PEOPLE[id], col = Object.assign({ id }, P), d = el('div', 'box card'); d.append(portrait(P.face, 64));
    const TAG = { boss: ['#ff4a5a', '#ff8a8a', 'BOSS'], elite: ['#ff4a5a', '#ff8a8a', 'ELITE'], hard: ['#ff9a3a', '#ffb070', 'HARD'], easy: ['#5aff8a', '#8affa8', 'EASY'] }[P.tier], diff = `<span class="tag" style="border-color:${TAG[0]};color:${TAG[1]}">${TAG[2]}</span>`, PZ = RC.PRIZE[P.tier];
    const t = el('div', 't', `${diff}<b style="font-weight:normal;color:#ffd24a">${P.name}</b> <span class="dim">· ${P.rank}</span><div style="margin:4px 0">${P.rule}</div>${tricksOf(col).replace(/class="box"/g, 'style="margin:4px 0;font-size:17px"')}<div class="lines"><div><span class="dim">Quota</span><span>${money(RC.quotaOf(run, col))} profit</span></div><div><span class="dim">Rolls</span><span>${RC.rollsOf(run, col)}</span></div><div><span class="dim">Table max</span><span>${money(RC.tableMax(run, col))}</span></div><div><span class="dim">Reward</span><span class="price">${money(PZ.cash * RC.MAX[col.act])} + pick ${PZ.n || 3} ${PZ.pick}s</span></div></div>`);
    d.append(t); if (onPick) t.append(btn('Sit down', 'go', onPick)); return d;
  }
  // ---------- the map ----------
  const ICON = { fight: 'Collector', elite: 'Elite', event: '?', shop: "Lenny's back room", rest: 'Room 412', boss: 'Boss' };
  function nodeIcon(n, size) {
    const c = el('canvas', 'px'); c.width = c.height = 16; c.style.width = c.style.height = size + 'px'; const g = c.getContext('2d');
    if (n.type === 'fight') face(c, { hat: 'cap', skin: 1 }); else if (n.type === 'elite') face(c, { hat: 'fedora', skin: 0, scar: 1, stache: 1 }); else if (n.type === 'boss') face(c, RC.PEOPLE[RC.ACTS[run.act].boss].face);
    else { g.fillStyle = '#0d0716'; g.fillRect(0, 0, 16, 16); const t = { event: ['?', '#ffd24a'], shop: ['$', '#5aff8a'], rest: ['412', '#ff9ac0'] }[n.type]; STORY.text(g, t[0], t[0].length > 1 ? 2 : 5, 5, t[1], t[0].length > 1 ? 1 : 2) }
    return c;
  }
  function mapScreen() {
    rd = null; render(); save(); SFX.sting();
    const map = run.map, nodes = Object.values(map.nodes), can = new Set(RC.choices(run).map(n => n.id)), done = new Set(run.path || []);
    screen(w => {
      w.append(el('div', 'dim center', `ACT ${run.act} · ${['', 'THE STREET', 'THE HOUSE', 'THE FAMILY'][run.act]} · BANK ${money(run.bank)}`), el('h2', 'center', 'Where to?'));
      const heat = RC.heatOf(run); if (heat > 1.001) w.append(el('div', 'neg center', `Word's out about you: quotas +${Math.round((heat - 1) * 100)}%`));
      if (run.extra) w.append(el('div', 'neg center', money(run.extra) + ' goes on top of your next quota.'));
      for (const q of run.quests || []) w.append(el('div', 'box price center', `QUEST: ${q.name}. ${q.desc}${q.left ? ` (${q.left} table${q.left === 1 ? '' : 's'} left)` : ''}`));
      const regs = run.regs; w.append(el('div', 'dim center', regs < 3 ? `Collectors get tougher after 3. Faced this act: ${regs}` : 'The easy collectors are gone. From here on they\'re hard.'));
      const box = el('div'), RH = 84, H = (RC.ROWS + 1) * RH + 40; box.style.cssText = `position:relative;height:${H}px;margin:10px 0;background:radial-gradient(circle at 50% 40%,#1e1232,#0d0716);border:3px solid #3a2858`;
      const X = n => n.id === 'boss' ? 50 : 8 + n.c * (84 / (RC.COLS - 1)), Y = n => H - 50 - n.r * RH;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', '100%'); svg.setAttribute('height', H); svg.style.cssText = 'position:absolute;inset:0;overflow:visible'; box.append(svg);
      const wpx = () => box.clientWidth || 360;
      const drawEdges = () => { svg.innerHTML = ''; for (const n of nodes) for (const k of n.next) { const m = map.nodes[k], ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'), walked = done.has(n.id) && (done.has(k) || run.at === k);
        ln.setAttribute('x1', X(n) / 100 * wpx()); ln.setAttribute('y1', Y(n)); ln.setAttribute('x2', X(m) / 100 * wpx()); ln.setAttribute('y2', Y(m)); ln.setAttribute('stroke', walked ? '#ffd24a' : run.at === n.id ? '#f2e8d0' : '#4a3a6a'); ln.setAttribute('stroke-width', walked || run.at === n.id ? 4 : 3); ln.setAttribute('stroke-dasharray', walked ? '' : '6 6'); svg.append(ln) } };
      for (const n of nodes) {
        const big = n.type === 'boss', sz = big ? 72 : 40, b = el('button', 'mapn'); b.style.cssText = `position:absolute;left:calc(${X(n)}% - ${sz / 2 + 5}px);top:${Y(n) - sz / 2 - 5}px;padding:3px!important;min-height:0!important;line-height:0;border-width:2px!important;border-color:${can.has(n.id) ? '#ffd24a' : n.type === 'elite' || n.type === 'boss' ? '#8a2a3a' : '#3a2858'}!important;background:#0d0716!important;opacity:${done.has(n.id) || can.has(n.id) || run.at === n.id ? 1 : .55}`;
        if (can.has(n.id)) b.classList.add('pulse'); if (run.at === n.id) b.style.boxShadow = '0 0 0 3px #ffd24a';
        b.append(nodeIcon(n, sz)); if (done.has(n.id) && run.at !== n.id) { const x = el('span', '', '✕'); x.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#ffd24a;font-size:30px;line-height:1;text-shadow:2px 2px 0 #000'; b.append(x) }
        b.onclick = () => { if (!can.has(n.id)) return toast(ICON[n.type] + (done.has(n.id) ? ': already been here.' : ': not on your path from here.')); enter(n) };
        box.append(b);
      }
      w.append(box);
      w.append(el('div', 'box', `<div class="dim" style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:16px"><span>Cap: collector, easy then hard</span><span style="color:#ff8a8a">Fedora: elite, tough gimmick, pays a relic</span><span style="color:#ffd24a">? Something happens</span><span style="color:#5aff8a">$ Lenny's back room</span><span style="color:#ff9ac0">412 Rest with June</span></div>`));
      requestAnimationFrame(() => { drawEdges(); const cur = [...can][0]; const n = cur && map.nodes[cur]; ro.scrollTop = n ? Math.max(0, Y(n) - ro.clientHeight / 2 + 200) : ro.scrollHeight }); addEventListener('resize', drawEdges, { once: true });
    });
  }
  function enter(n) {
    RC.moveTo(run, n.id); run.path = (run.path || []).concat(n.id); save(); SFX.step();
    if (n.type === 'fight' || n.type === 'elite' || n.type === 'boss') { const e = RC.encounter(run, n); return preview(e.id) }
    if (n.type === 'shop') return backRoom();
    if (n.type === 'rest') return restSite();
    if (n.type === 'event') { if (Math.random() < .12) { toast('It was a setup. A collector is waiting.', 2600); return preview(RC.encounter(run, Object.assign({}, n, { type: 'fight' })).id) } const e = RC.pickEvent(run, META.m); return e ? eventScreen(e) : mapScreen() }
  }
  function preview(id) {
    const P = RC.PEOPLE[id]; screen(w => { w.append(el('div', 'dim center', `ACT ${run.act} · BANK ${money(run.bank)}`), el('h2', 'center', P.boss ? 'The boss wants to see you' : P.tier === 'elite' ? 'An elite is waiting' : 'A collector is waiting'));
      w.append(card(id, P.tier, () => { const h = HELLO[id]; h ? story([N(h[0], META.hello(id, h[1]), id)], () => sit(id)) : sit(id) })) });
  }
  // a ? room
  function eventScreen(e) {
    const draw = (res) => screen(w => { const stay = res && typeof res === 'object' && res.stay, result = res && typeof res === 'object' ? res.t : res;
      const sc = el('div'); sc.style.cssText = 'border:3px solid #3a2858;box-shadow:4px 4px 0 #000;margin-bottom:10px'; w.append(sc); STORY.mount(sc, e.scene);
      w.append(el('h2', '', e.title), el('p', '', result || e.text));
      if (result && !stay) { w.append(el('div', 'dim', `Bank ${money(run.bank)} · ${run.charms.length} charm${run.charms.length === 1 ? '' : 's'} · ${run.relics.length} relic${run.relics.length === 1 ? '' : 's'}${run.curses.length ? ' · curses: ' + run.curses.map(k => RC.CURSES[k].name).join(', ') : ''}`)); w.append(btn('Continue', 'go', () => { if (run.bank < RC.MIN) { run.over = 'broke'; return end() } mapScreen() })); return }
      if (stay) w.append(el('div', 'dim', `Bank ${money(run.bank)}`));
      for (const c of e.choices) { const ok = c.can ? c.can(run) : true, d = el('div', 'box card'); d.innerHTML = `<div class="t"><b style="font-weight:normal;color:#ffd24a">${c.label}</b><div class="dim" style="margin-top:4px">${c.desc(run)}</div>${ok === true ? '' : `<div class="neg" style="margin-top:4px">${ok}</div>`}</div>`;
        const b = btn('Choose', ok === true ? 'gold' : '', () => { if (ok !== true) return toast(ok); const r = c.go(run); SFX.magic(); save(); draw(r) }); d.append(b); w.append(d) }
      if (!e.choices.some(c => !c.can || c.can(run) === true)) w.append(btn('Leave', 'go', mapScreen));
    }); draw();
  }
  // Room 412: one thing, then back out
  function restSite() {
    const first = !(run.rested || []).includes(run.act); run.rested = (run.rested || []).concat(run.act);
    const show = () => screen(w => {
      w.append(el('h2', '', 'Room 412'), el('p', '', 'Visiting hours end at nine. You have time for one thing.'));
      const opt = (title, desc, ok, go) => { const d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">${title}</b><div class="dim">${desc}</div></div>`); d.append(btn('Do it', ok === true ? 'gold' : '', () => { if (ok !== true) return toast(ok); go(); save(); mapScreen() })); w.append(d) };
      const marked = run.curses.includes('marked');
      const lc = run.curses.filter(c => c !== 'package'); opt('Sit with her', `Lifts a curse${marked ? ' (Marked first)' : ''}.`, lc.length ? true : 'You have no curses she can lift.', () => { const k = marked ? 'marked' : lc[lc.length - 1]; run.curses.splice(run.curses.indexOf(k), 1); SFX.magic(); toast(RC.CURSES[k].name + ' lifted.') });
      opt('Lie low', `Sleep in the chair. Things cool off: reputation -2 (quotas ${Math.round((RC.heatOf(run) - RC.heatOf(Object.assign({}, run, { rep: Math.max(0, (run.rep || 0) - 2) }))) * 100)}% lower).`, (run.rep || 0) > 0 ? true : 'Nobody is talking about you yet.', () => { run.rep = Math.max(0, run.rep - 2); SFX.magic(); toast('Things cool off.') });
      const cost = RC.priceOf(run, 2.5, run.act);
      if (!RC.has(run, 'photo')) opt(`Pay toward her bills (${money(cost)})`, `She gives you a photo for your wallet. <span class="price">June's Photo</span>: ${RC.RELICS.photo.desc}`, run.bank >= cost ? true : "You don't have it.", () => { run.bank -= cost; run.relics.push('photo'); SFX.coin() });
      else opt(`Bring her flowers (${money(cost / 2)})`, 'She tucks a charm in your pocket. A random charm.', run.bank >= cost / 2 && run.charms.length < RC.slots(run) ? true : 'No money or no room for a charm.', () => { run.bank -= cost / 2; const ks = Object.keys(RC.CHARMS).filter(k => !run.locked.includes(k) && k !== 'advance' && k !== 'iou'); const k = ks[Math.floor(Math.random() * ks.length)]; run.charms.push(k); toast('June gives you ' + RC.CHARMS[k].name + '.') });
      w.append(btn('Just go', '', mapScreen));
    });
    if (first && HOSPITAL[run.act === 1 ? 2 : run.act === 2 ? 5 : 0]) story(HOSPITAL[run.act === 1 ? 2 : 5], show); else show();
  }
  const choose = mapScreen;
  function sit(id) {
    rd = RC.newRound(run, id); run.lastCol = id; META.sat(id); ending = false; const s = Object.assign(freshPlay(run.bank, RC.MIN), { pw: 1, cow: 1 }); /* every bet works on the come-out too */ s.lim = RC.has(run, 'oddsman') ? '5' : '3'; PLAY._.setS(s); rd.start = run.bank;
    hideScreen(); save(); render(); PLAY._.redress(); PLAY._.say(`Make ${money(rd.quota)} profit in ${rd.N} rolls`);
    const reveal = () => { const box = tableRules(); if (box.querySelector('.rule')) { SFX.magic(); sheet(`<h2>Tonight's table</h2><div class="dim">${rd.col.name}: ${rd.col.rule}</div>`, s => { s.append(box); s.append(btn("Let's roll", 'go', closeSheet)) }) } };
    if (rd.col.bargain) bargain(reveal); else reveal();
  }
  function bargain(then) {
    const b = RC.bargain(run), R = RC.RELICS[b.relic], C = RC.CURSES[b.curse]; sheet.lock = true;
    sheet(`<h2>A bargain</h2><p>The Counselor slides a box across the felt.</p><div class="box"><span class="price">${R.name}</span>: ${R.desc}</div><p>"A small favour in return."</p><div class="box"><span class="neg">${C.name}</span>: ${C.desc}</div>`, s => {
      const r = el('div', 'row'); r.append(btn('Accept', 'gold grow', () => { run.relics.push(b.relic); run.curses.push(b.curse); SFX.curse(); sheet.lock = false; closeSheet(); save(); render(); then() }), btn('Decline', 'grow', () => { sheet.lock = false; closeSheet(); then() })); s.append(r) });
  }
  function payUp() { const s = S(); if (busy() || s.point || RC.profit(rd, s) < rd.quota || rd.col.ride) return; sheet(`<h2>Pay up?</h2><p>Pay ${rd.col.name} ${money(rd.quota)} and leave the table. Your bets come back to you first.</p>`, sh => { const r = el('div', 'row'); r.append(btn('Pay', 'gold grow', () => { closeSheet(); ending = true; finishTable() }), btn('Keep rolling', 'grow', closeSheet)); sh.append(r) }) }
  function finishTable() {
    if (!rd) return; const s = S(), bank = Math.round((s.bank + onPlay(s)) * 100) / 100, col = rd.col, reward = rd.reward, stage = run.stage, out = RC.endRound(run, rd, bank);
    rd = null; ending = false; if (out.paid && !out.ring) META.paidTable(col.id, out); PLAY._.setS(freshPlay(run.bank, RC.MIN)); render(); save(); PLAY._.redress();
    screen(w => {
      const top = el('div', 'center'); top.style.marginTop = '20px'; top.append(portrait(col.face, 96)); w.append(top); const q = out.dead ? '"That\'s two. The book is closed."' : out.missed ? '"That\'s a mark in the book. Don\'t make it two."' : out.ring ? '"Pretty ring. She won\'t miss it."' : BYE[col.id]; if (q) w.append(el('div', 'box center quote', q));
      if (out.dead) { SFX.sting(); w.append(el('h2', 'center neg', 'Missed again')); w.append(btn('Continue', 'go', end)); return }
      if (out.paid && !out.ring) { SFX.paid(); w.append(el('h2', 'center', 'Paid in full'), el('div', 'box lines', `<div><span>Profit at the table</span><span class="pos">${money(out.made)}</span></div><div><span>${col.name} takes</span><span class="neg">${money(out.quota)}</span></div>${out.interest ? `<div><span>Lenny's Ledger interest</span><span class="pos">${money(out.interest)}</span></div>` : ''}<div><span>Bank</span><span>${money(run.bank)}</span></div>`)) }
      else if (out.ring) { SFX.curse(); w.append(el('h2', 'center', 'The ring'), el('p', '', `You were ${money(out.quota - out.made)} short. You slide your wedding ring across the table instead. ${col.name} pockets it.`)) }
      else if (out.missed) { SFX.curse(); w.append(el('h2', 'center neg', 'Missed'), el('p', '', `${col.name} writes something in a little book. You're Marked. ${money(run.extra)} goes on top of your next quota. Miss again and it's over.`)) }
      if (run.over) return w.append(btn('Continue', 'go', end));
      if (out.rep) w.append(el('div', 'box neg center', out.rep > 1 ? 'You barely broke a sweat. Word gets around: later quotas go up.' : 'Quick work. People are starting to talk: later quotas go up a little.'));
      if (out.quest) w.append(el('div', 'box price center', out.quest));
      if (out.cash) w.append(el('div', 'box center', `<span class="price">+${money(out.cash)}</span> for beating ${col.tier === 'boss' ? 'the boss' : col.tier === 'elite' ? 'an elite' : 'the table'}`));
      if (out.bonus) w.append(el('div', 'box price center', out.bonus === 'relic' ? '3x the quota! A bonus relic on top.' : '2x the quota! A bonus charm on top.'));
      w.append(btn('Continue', 'go', () => out.paid && !out.ring ? rewardScreen(reward, col.act, stage, out.bonus, out.newAct) : afterReward(stage, out.newAct)));
    });
  }
  function itemCard(it, act) {
    const d = el('div', 'box card'); let name, desc, cls, tag = '';
    if (it.type === 'charm') { name = RC.CHARMS[it.k].name; desc = RC.CHARMS[it.k].desc; cls = 'it c' } else if (it.type === 'relic') { name = RC.RELICS[it.k].name; desc = RC.RELICS[it.k].desc; cls = 'it rl'; tag = `<span class="tag">${RC.RELICS[it.k].tag}</span>` } else { name = money(it.amt); desc = 'Cash in hand.'; cls = 'it rl' }
    d.innerHTML = `<div class="t"><span class="${cls}" style="font-size:14px;padding:1px 5px;border:2px solid">${it.type.toUpperCase()}</span> ${tag}<b style="font-weight:normal">${name}</b><div class="dim" style="margin-top:4px">${desc}</div></div>`; if (act) d.append(act); return d;
  }
  function take(it) { if (it.type === 'charm') run.charms.push(it.k); else if (it.type === 'relic') run.relics.push(it.k); else run.bank += it.amt }
  function rewardScreen(kind, act, stage, bonus, newAct) {
    const next = () => bonus ? rewardScreen(bonus, act, stage, null, newAct) : afterReward(stage, newAct);
    const items = RC.reward(run, kind, act);
    screen(w => { const pk = RC.PRIZE[kind] ? RC.PRIZE[kind].pick : kind; w.append(el('h2', '', pk === 'relic' ? 'Pick a relic' : kind === 'cash' ? 'Your cut' : 'Pick a charm'), el('p', 'dim', pk === 'relic' ? 'Relics last the rest of the run.' : kind === 'cash' ? '' : 'Charms are one use.'));
      for (const it of items) { const full = it.type === 'charm' && run.charms.length >= RC.slots(run); w.append(itemCard(it, btn(full ? 'Full' : 'Take', 'gold', () => { if (full) return toast('Your charm slots are full. Discard one at the table first.'); take(it); SFX.coin(); save(); next() }))) }
      w.append(btn('Skip', '', next)) });
  }
  function afterReward(stage, newAct) { const go = () => newAct && ACTS[newAct] ? story(ACTS[newAct], mapScreen) : mapScreen(); if (run.over) return end(); if (BETWEEN[stage] && !newAct) story(BETWEEN[stage], go); else go() }
  function hospital(stage) {
    story(HOSPITAL[stage], () => screen(w => {
      w.append(el('h2', '', 'Room 412'), el('p', '', 'Visiting hours end at nine. What do you do?'));
      const act = RC.actOf(stage), cost = RC.MAX[act], marked = run.curses.includes('marked');
      if (run.curses.length) { const d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">Sit with her a while</b><div class="dim">Lifts one curse${marked ? ' (Marked first)' : ''}. Free.</div></div>`); d.append(btn('Stay', 'gold', () => { const k = marked ? 'marked' : run.curses[0]; run.curses.splice(run.curses.indexOf(k), 1); SFX.magic(); toast(RC.CURSES[k].name + ' lifted.'); backRoom() })); w.append(d) }
      if (!RC.has(run, 'photo')) { const d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">Pay toward her bills (${money(cost)})</b><div class="dim">She gives you a photo for your wallet. <span class="price">June's Photo</span>: ${RC.RELICS.photo.desc}</div></div>`); d.append(btn('Pay', 'gold', () => { if (run.bank < cost) return toast("You don't have it."); run.bank -= cost; run.relics.push('photo'); SFX.coin(); backRoom() })); w.append(d) }
      w.append(btn('Kiss her goodnight and go', '', backRoom));
    }));
  }
  function backRoom() {
    const got = RC.deliver(run); if (got) { SFX.paid(); sheet(`<h2>Delivered</h2><p>${got}</p>`) }
    save(); const shp = RC.shop(run), sold = new Set();
    const draw = () => screen(w => {
      w.append(el('h2', '', "Lenny's back room"), el('div', 'row', `<span class="dim grow">"Little something for the road?"</span><span class="price">${money(run.bank)}</span>`));
      for (const it of [...shp.charms, ...shp.relics]) it.cost = RC.priceOf(run, it.base, shp.act); shp.cleanse = RC.priceOf(run, .8, shp.act); // prices follow the Comp Card the moment you buy it
      for (const it of [...shp.charms, ...shp.relics]) { if (sold.has(it)) continue; const full = it.type === 'charm' && it.k !== 'advance' && run.charms.length >= RC.slots(run); w.append(itemCard(it, btn(full ? 'Full' : it.cost ? money(it.cost) : 'Free', 'gold', () => { if (full) return toast('Your charm slots are full.'); if (run.bank < it.cost) return toast("You can't cover it."); run.bank -= it.cost; if (it.k === 'advance') { run.bank += 2 * RC.MAX[shp.act]; run.extra += 2.5 * RC.MAX[shp.act]; toast(money(2 * RC.MAX[shp.act]) + ' now. ' + money(2.5 * RC.MAX[shp.act]) + ' on your next quota.') } else take(it); sold.add(it); SFX.buy(); save(); draw() }))) }
      if ((run.rep || 0) > 0 && !shp.greased) { const c = RC.priceOf(run, 1.2, shp.act), d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">Grease the floor men</b><div class="dim">They stop talking about you: reputation -1 (quotas ${Math.round((RC.heatOf(run) - RC.heatOf(Object.assign({}, run, { rep: run.rep - 1 }))) * 100)}% lower). Once per visit.</div></div>`); d.append(btn(money(c), 'gold', () => { if (run.bank < c) return toast("You can't cover it."); run.bank -= c; run.rep--; shp.greased = 1; SFX.buy(); save(); draw() })); w.append(d) }
      if (run.charms.length) { const d = el('div', 'box', `<b style="font-weight:normal">Sell a charm</b><div class="dim">Lenny buys them back at half price.</div>`), o = el('div', 'opts'); run.charms.forEach((k, i) => { const v = RC.sellPrice(run, k); o.append(btn(`${RC.CHARMS[k].name} · ${v ? money(v) : 'nothing'}`, 'it c', () => { run.charms.splice(i, 1); run.bank += v; SFX.coin(); toast('Sold ' + RC.CHARMS[k].name + (v ? ' for ' + money(v) : '')); save(); draw() })) }); d.append(o); w.append(d) }
      if (run.curses.some(c => c !== 'package')) { const d = el('div', 'box', `<b style="font-weight:normal">The chapel next door</b><div class="dim">Father Ray lifts one curse for ${money(shp.cleanse)}.</div>`); const o = el('div', 'opts'); for (const k of run.curses.filter(c => c !== 'package')) o.append(btn(RC.CURSES[k].name, '', () => { if (run.bank < shp.cleanse) return toast("You can't cover it."); run.bank -= shp.cleanse; run.curses.splice(run.curses.indexOf(k), 1); SFX.magic(); save(); draw() })); d.append(o); w.append(d) }
      w.append(btn('Back to the map', 'go', mapScreen));
    }); draw();
  }
  function record() { let b = {}; try { b = JSON.parse(localStorage.getItem('seven-out-best')) || {} } catch (e) { } b.runs = (b.runs || 0) + 1; if (run.over === 'won') b.wins = (b.wins || 0) + 1; try { localStorage.setItem('seven-out-best', JSON.stringify(b)) } catch (e) { } }
  function end() {
    record(); try { localStorage.removeItem(KEY) } catch (e) { } const won = run.over === 'won', r = META.endRun(run, run.lastCol);
    const panels = META.ending(r) || (run.over === 'broke' ? [N('street', "You're out of chips and out of time. Lenny doesn't come himself."), N('street', '"Nothing personal. Get in the car."', 'paulie')] : run.over === 'quit' ? [N('casino', "You walk out of the Golden Mile. You don't get far.")] : [N('street', '"Two missed quotas. The little book closes."', 'lenny'), N('street', "Lenny says he's sorry, and almost means it.", null, 'SEVEN<br>OUT')]);
    story(panels, () => screen(w => {
      w.append(el('h1', '', r.trueEnd ? 'THE<br>END' : won ? 'PAID<br>IN FULL' : 'SEVEN<br>OUT'), el('div', 'box lines', `<div><span>Loop</span><span>${META.m.loop}</span></div><div><span>Act</span><span>${run.act} / 3</span></div><div><span>Tables</span><span>${run.stage}</span></div><div><span>Collectors paid</span><span>${run.paid}</span></div><div><span>Rolls</span><span>${run.rolls}</span></div><div><span>Biggest bank</span><span>${money(run.best)}</span></div>`));
      if (r.fresh.length) { SFX.magic(); const d = el('div', 'box', '<div class="price" style="margin-bottom:6px">New in the Golden Mile</div>'); for (const u of r.fresh) d.append(el('div', 'dim', '✓ ' + u.name), el('div', '', u.items.map(k => RC.RELICS[k] ? `<span class="it rl">${RC.RELICS[k].name}</span>` : `<span class="it c">${RC.CHARMS[k].name}</span>`).join(' '))); d.querySelectorAll('div:not(.dim)').forEach(x => x.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px'); w.append(d) }
      w.append(btn(r.trueEnd ? 'Come back anyway' : 'Wake up', 'go', newRun), btn('The loop', '', loopSheet), btn('Title screen', '', title)) }));
  }
  // start once the table is built
  addEventListener('load', () => setTimeout(title, 50));
  Object.defineProperties(api, { run: { get: () => run }, rd: { get: () => rd } }); Object.assign(api, { finishTable, sit, choose, mapScreen, title, render });
  return api;
})();
