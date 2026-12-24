// Seven Out on the 3D table: the run bar over the table, the screens between tables, and the hooks play.js calls
// (ROGUE.pick before a throw, ROGUE.settled after the engine pays, plus bet limits and gates).
var ROGUE = (() => {
  const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e };
  const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString(), wait = ms => new Promise(r => setTimeout(r, ms));
  const KEY = 'seven-out-run-2'; let run = null, rd = null, cur = null, ending = false;
  const S = () => PLAY._.s, busy = () => PLAY._.busy;

  // ---------- pixel portraits ----------
  const SKIN = ['#f1c79a', '#c68a58', '#8a5634'];
  // portraits (portraits.js): each character's spec plus their tier, which sets the frame
  for (const k in RC.PEOPLE) RC.PEOPLE[k].face = Object.assign({}, PORTRAITS.SPECS[k] || RC.PEOPLE[k].face, { _tier: RC.PEOPLE[k].tier });
  function face(c, f) { PORTRAITS.draw(c, f || {}, f && f._tier) }
  const FACES = { dad: PORTRAITS.SPECS.dad, june: PORTRAITS.SPECS.june, lenny: PORTRAITS.SPECS.lenny, you: PORTRAITS.SPECS.you };
  function portrait(f, size = 96) { const c = el('canvas', 'px'); c.width = c.height = 32; c.style.width = c.style.height = size + 'px'; face(c, f); return c }

  // ---------- page parts ----------
  const css = el('style', '', `
  #rbar,#ro,#rsheet,#rtoast,#rfloat{font-family:Pix,monospace}
  #rbar{position:relative;z-index:3;background:#0d0716;border-bottom:3px solid #3a2858;color:#f2e8d0;padding:4px 8px;display:flex;flex-direction:column;gap:3px;font-size:17px;line-height:1.05}
  #rbar .r1{display:flex;align-items:center;gap:6px}#rbar .r1 b{color:#ffd24a;font-weight:normal;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #rbar canvas{width:30px;height:30px;image-rendering:pixelated}#rbar button{font:inherit;font-size:16px;color:#f2e8d0;background:#1e1230;border:2px solid #3a2858;padding:2px 7px;border-radius:0;min-height:30px}
  #rbar .bar{position:relative;height:18px;border:2px solid #3a2858;background:#000}#rbar .bar i{position:absolute;left:0;top:0;bottom:0;background:#5a2a8a}#rbar .bar i.ok{background:#1f7a3a}
  #rbar .bar span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:15px;text-shadow:1px 1px 0 #000}
  #rbar .items{display:flex;gap:5px;flex-wrap:nowrap;align-items:center;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;margin:0 -8px;padding:0 8px}#rbar .items::-webkit-scrollbar{display:none}#rbar .it{font-size:15px;padding:0 8px;border:2px solid;background:#0a0612;min-height:34px;white-space:nowrap;flex:none}#rbar #rpay{flex:none;min-height:34px}#rbar .it.ev{min-height:34px!important;padding:0 8px!important}#rbar .r1 button{min-width:34px}#rbar .items.more{-webkit-mask-image:linear-gradient(90deg,#000 85%,transparent);mask-image:linear-gradient(90deg,#000 85%,transparent)}
  #rbar .lim{display:flex;gap:8px;font-size:14px;color:#a89cc0;flex-wrap:nowrap;white-space:nowrap;overflow:hidden}#rbar .lim b{color:#f2e8d0;font-weight:normal}#rbar .lim b.short{color:#ff6a7a}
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
  #rsay{position:absolute;left:8px;right:8px;top:8px;z-index:6;display:flex;gap:8px;align-items:center;pointer-events:none;opacity:0;transform:translateY(-8px);transition:opacity .25s,transform .25s}#rsay.on{opacity:1;transform:none}#rsay canvas{width:44px;height:44px;image-rendering:pixelated;flex:none;border:2px solid #000}#rsay div{background:#0d0716ee;border:2px solid #f2e8d0;box-shadow:3px 3px 0 #000;padding:5px 9px;font-size:18px;line-height:1.15;color:#f2e8d0;position:relative}#rsay div:before{content:'';position:absolute;left:-8px;top:12px;border:4px solid transparent;border-right-color:#f2e8d0}
  #rcele{position:fixed;left:0;right:0;top:38%;z-index:31;text-align:center;pointer-events:none;font-size:46px;color:#ffd24a;text-shadow:4px 4px 0 #6b1f2e,7px 7px 0 #000;opacity:0}#rcele.go{animation:cele 1.8s ease-out}@keyframes cele{0%{opacity:0;transform:scale(2.2)}12%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0;transform:translateY(-30px)}}
  #rfx{position:fixed;inset:0;pointer-events:none;z-index:30;opacity:0}#rfx.go{animation:rfx .9s ease-out}@keyframes rfx{0%{opacity:1}100%{opacity:0}}
  .so-shake{animation:soShake .5s}.so-shake1{animation:soShake1 .35s}@keyframes soShake{0%,100%{transform:none}15%{transform:translate(-9px,4px)}30%{transform:translate(8px,-6px)}45%{transform:translate(-7px,3px)}60%{transform:translate(5px,-3px)}80%{transform:translate(-2px,1px)}}@keyframes soShake1{0%,100%{transform:none}25%{transform:translate(-4px,2px)}50%{transform:translate(3px,-2px)}75%{transform:translate(-2px,1px)}}
  #rbar .bar.up i{box-shadow:0 0 12px #5aff8a}#rbar .bar.down{animation:soShake1 .35s}#ro .mapn.pulse{animation:mapP .8s steps(2) infinite}@keyframes mapP{50%{transform:translateY(-3px);box-shadow:0 0 0 3px #ffd24a}}#ro .quote{font-size:21px;color:#f2e8d0;border-color:#ffd24a;margin:8px 0}#ro .story{font-size:24px;line-height:1.2;min-height:150px;margin-top:14px}#ro .art{display:flex;justify-content:center;gap:10px;margin-top:8vh;min-height:120px;align-items:flex-end}
  #ro .tap{margin-top:auto;text-align:center;color:#a89cc0;animation:rblink 1s steps(2) infinite}@keyframes rblink{50%{opacity:0}}
  #rveil{position:fixed;inset:0;z-index:44;background:#0008}
  #rtick{height:22px;font-size:15px;line-height:22px;display:flex;align-items:center;gap:6px;color:#e8dcc0;overflow:hidden;white-space:nowrap}#rtick>span,#rtick>div{overflow:hidden;text-overflow:ellipsis;min-width:0}#rtick canvas{width:20px;height:20px;image-rendering:pixelated;flex:none}#rtick.talk span{color:#ffd24a}#rtick.note{color:#fff;background:#2a1e3a;padding:0 6px}#rtick.warn{color:#fff;background:#3a0a4a;box-shadow:inset 0 0 0 2px #b04aff;padding:0 6px;animation:warnp 1s ease-in-out infinite}@keyframes warnp{50%{box-shadow:inset 0 0 0 2px #ff4a9a}}
  .ico{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 3px;font-weight:normal;color:#fff;font-size:15px;flex:none}
  #rbar .trk{display:flex;gap:2px;align-items:center;cursor:pointer}#rbar .trk i{flex:1;min-width:0;height:16px;background:#2a1e3a;border:1px solid #4a3a62;display:grid;place-items:center;font-style:normal;font-size:12px;color:#fff;position:relative;line-height:1}#rbar .trk i.done{background:#5a4a78;border-color:#5a4a78}#rbar .trk i.now{border:2px solid #ffd24a}#rbar .trk i.ot{border-style:dashed;background:transparent}#rbar .trk i.flag:after{content:'⚑';position:absolute;right:-6px;top:-9px;color:#4aff7a;font-size:13px;text-shadow:1px 1px 0 #000}#rbar .trk .otl{font-size:12px;color:#aaa;margin-left:3px}
  #rbar .lim{font-size:14px!important}#call{display:none!important}#rsay{display:none!important}
  #pthrow.warn{background:var(--wc,#5a1a8a)!important;box-shadow:0 0 0 2px #fff,0 0 14px var(--wc,#b04aff)!important;animation:warnp 1s ease-in-out infinite}#pthrow.warn:after{content:' ' attr(data-w)}
  .rrlab{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) scale(.6);z-index:7;opacity:0;transition:opacity .2s,transform .25s;pointer-events:none;text-align:center;background:#0d0716e8;border:3px solid #4aff9a;box-shadow:4px 4px 0 #000;padding:6px 14px}.rrlab.on{opacity:1;transform:translate(-50%,-50%) scale(1)}.rrlab b{display:block;font-weight:normal;font-size:28px;color:#4aff9a}.rrlab span{font-size:17px;color:#e8dcc0}
  #rtut{position:relative;z-index:4;background:#1a0f26;border-bottom:3px solid #9ad0a0;padding:8px 10px;color:#f2e8d0;font-size:18px;line-height:1.2}#rtut .h{display:flex;align-items:center;gap:8px;margin-bottom:4px}#rtut canvas{width:36px;height:36px;image-rendering:pixelated}#rtut .h b{color:#9ad0a0;font-weight:normal}#rtut .h span{margin-left:auto;font-size:14px}#rtut b{color:#ffd24a;font-weight:normal}#rtut .row{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}#rtut .sk{position:absolute;right:8px;bottom:6px;display:flex;gap:12px}#rtut .lnk{background:none!important;border:none!important;color:#a89cc0!important;font-size:14px!important;padding:4px 0!important;min-height:0!important;text-decoration:underline}#rtut{padding-bottom:30px!important}#rtut .row button{max-width:60%}#rtut .row button{flex:1;padding:4px}#rtut .do{margin-top:6px;color:#4aff9a}#rtut .do b{color:#4aff9a}
  @media (max-height:740px){#rtut{font-size:16px;padding:6px 8px}#rtut canvas{width:28px;height:28px}#rtut .row button{min-height:32px}#rbar{gap:2px;padding:3px 8px}#rbar canvas{width:24px;height:24px}#rbar button{min-height:30px}#rbar .it,#rbar #rpay{min-height:32px}}
  .rule2{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:6px;font-size:15px;align-items:center}.rule2 span{display:flex;gap:3px;align-items:center}.rule2 b{font-weight:normal;margin-right:2px}.rule2 b.w{color:#4aff7a!important}.rule2 b.l{color:#ff6a6a!important}.tn{font-style:normal;min-width:22px;padding:0 3px;height:22px;display:inline-grid;place-items:center;color:#000}.tn.w{background:#4aff7a}.tn.l{background:#ff6a6a}
  .cmp{margin-top:6px;display:grid;gap:4px;font-size:15px}.cmp>div{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:center}.cmp .cl{color:#e8dcc0;min-width:88px}.cmp .cb{position:relative;height:18px;background:#2a1e3a}.cmp .cb i{position:absolute;left:0;top:0;bottom:0}.cmp .cb b{position:relative;padding-left:4px;color:#fff!important;text-shadow:1px 1px 0 #000;font-size:14px}.cmp .cd{grid-column:2;font-size:13px}
  #rpt{position:fixed;inset:0;pointer-events:none;z-index:35}#rpt .ring{position:absolute;left:var(--x1);top:var(--y1);width:64px;height:64px;margin:-32px 0 0 -32px;border:5px solid #4aff9a;border-radius:50%;background:#4aff9a33;box-shadow:0 0 0 3px #000,0 0 18px #4aff9a;animation:ring 1.1s ease-in-out infinite}#rpt .ring:after{content:'TAP';position:absolute;left:50%;top:-30px;transform:translateX(-50%);color:#4aff9a;font-size:18px;text-shadow:2px 2px 0 #000}@keyframes ring{50%{transform:scale(1.18)}}
  #rpt .hand{position:absolute;font-size:34px;font-style:normal;left:0;top:0;animation:hand 1.8s ease-in-out infinite;filter:drop-shadow(2px 2px 0 #000)}@keyframes hand{0%,15%{transform:translate(calc(var(--x0) - 10px),var(--y0))}70%,100%{transform:translate(calc(var(--x1) - 10px),var(--y1))}}
  .nudge{animation:nudge 1s ease-in-out infinite!important;outline:3px solid #4aff9a!important;outline-offset:2px}@keyframes nudge{50%{transform:translateY(-5px)}}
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
  function toast(t, ms = 1800) { if (rd && !bar.hidden && ro.hidden && sh.hidden && typeof ticker === 'function') { const e = el('span', ''); e.textContent = t; ticker('', 'note', Math.max(ms, 2200)); tick.append(e); return } tst.textContent = t; tst.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => tst.hidden = true, ms) }
  function sheet(html, fill) { sh.innerHTML = html; sh.hidden = veil.hidden = false; fill && fill(sh); return sh }
  function closeSheet() { sh.hidden = veil.hidden = true; if (tipQ.length) setTimeout(nextTip, 700) }
  // ---------- first-time explainers: one short card the first time each thing shows up ----------
  const tipQ = [];
  function tip(k, title, text) { const M = META.m; M.tips = M.tips || []; if (M.tips.includes(k) || tipQ.some(t => t[0] === k)) return; tipQ.push([k, title, text]); setTimeout(nextTip, 900) }
  function nextTip() { if (!tipQ.length) return; if (tut || document.querySelector('.sto')) return void setTimeout(nextTip, 1500); if (!sh.hidden) return; const [k, t, x] = tipQ.shift(); META.m.tips.push(k); META.save();
    sheet(`<div class="price" style="font-size:15px;letter-spacing:1px">FIRST TIME</div><h2>${t}</h2><p>${x}</p>`, s => s.append(btn(tipQ.length ? 'Got it ▸' : 'Got it', 'gold', closeSheet))) }
  const TIP = {
    quota: ['Quotas', 'Each collector wants a cut of the <b>profit you make at their table</b>, not your whole bankroll. Make the quota, then pay up when no point is on. Miss it and you\'re Marked; miss again and the run is over.'],
    tablemin: ['Table minimum', 'At least this much has to be riding before every throw. It\'s set from your bankroll when you sit down, and it\'s higher at elites and bosses.'],
    charms: ['Charms', 'One use each. Tap a charm in the CHARMS row to use it on the next roll. Some rig the dice: on a rigged roll, props and the field are off.'],
    relics: ['Relics', 'Relics last the whole run. Most of them reward one style of betting (line, place, hardways, don\'t, or field and props), so build around the ones you have.'],
    markers: ['Markers ◆', 'Markers are Lenny\'s currency. You earn them by beating tables (more for elites and bosses, +2 for doubling a quota) and spend them in his back room. Your bankroll can\'t buy anything there.'],
    overtime: ['Overtime', 'Some relics and charms give extra rolls. You only get them if you\'re still short of the quota when the regular rolls run out.'],
    heat: ['Reputation', 'Paying up with most of your rolls left gets people talking. Every point of reputation raises every later quota. The CLEAN AFTER ROLL tag shows when leaving is free.'],
    shop: ["Lenny's back room", 'Spend Markers on relics and charms, sell charms back, or pay the chapel to lift a curse. Prices go up each act.'],
    rest: ['Room 412', 'One thing per visit: rest, sit with June to lift a curse, lie low to cool your reputation, work on your game, or pay down her bills.'],
    event: ['Something happens', 'Every ? room is a choice with a trade-off. You can always walk away.'],
    map: ['The map', 'Pick a path to the boss. Collectors start easy and get harder, elites have nasty rules but pay relics, ? rooms are gambles, $ is Lenny\'s back room and 412 is a rest.']
  };
  const tipK = k => TIP[k] && tip(k, TIP[k][0], TIP[k][1]);
  const btn = (label, cls, fn) => { const b = el('button', cls || '', label); b.onclick = e => { SFX.blip(); fn(e) }; return b };
  function screen(build, noMap) { ro.hidden = false; ro.innerHTML = ''; const w = el('div', 'wrap'); ro.append(w); build(w); ro.scrollTop = 0;
    if (!noMap && run && run.map && !run.over && !w.querySelector('.mapn') && !w.querySelector('.sto')) { const m = btn('MAP', '', mapView); m.style.cssText = 'position:absolute;top:10px;right:10px;z-index:5;font-size:16px!important;padding:3px 10px!important;min-height:0!important'; ro.append(m) } }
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
    if (rd.n >= rd.N && rd.ot && !RC.tableOver(rd, s)) tipK('overtime'); r1.append(el('span', '', RC.tableOver(rd, s) ? 'DONE' : rd.n >= rd.N ? `OVERTIME ${rd.n - rd.N + 1} of ${rd.ot}` : 'ROLL ' + (rd.n + 1) + '/' + rd.N)); r1.append(btn(auto ? 'STOP' : 'AUTO', auto ? 'gold' : '', () => auto ? stopAuto('Auto-roll stopped.') : startAuto()), btn('MAP', '', mapView), btn('?', '', () => rules())); bar.append(r1);
    // profit against the quota, with marks at 2x and 3x (bonus charm, bonus relic)
    const b = el('div', 'bar'), top = col.fac ? q * 1.05 : q * 3, fill = el('i', p >= q ? 'ok' : ''); fill.style.width = Math.max(0, Math.min(100, p / top * 100)) + '%'; b.append(fill);
    for (const m of col.fac ? [] : [1, 2]) { const t = el('b'); t.style.left = (m / 3 * 100) + '%'; b.append(t) }
    b.append(el('span', '', `PROFIT ${money(p)} / ${money(q)}${p >= 3 * q ? ' · 3x!' : p >= 2 * q ? ' · 2x!' : ''}`)); bar.append(b);
    bar.append(track(s));
    bar.append(tick);
    const lim = el('div', 'lim', `<span>MAX <b>${short(RC.tableMax(run, col))}</b></span><span>PROPS <b>${short(RC.propMax(run, col))}</b></span><span>MIN <b id="rride">${short(RC.minRide(run, rd, s))}</b></span><span>◆<b>${run.marks || 0}</b></span>`);
    bar.append(lim);
    const it = el('div', 'items');
    if (rd.craters.length) it.append(btn(`☄ GONE ${rd.craters.join(' ')}`, 'it ev', () => trick('craters')));
    run.charms.forEach(k => it.append(btn(RC.CHARMS[k].name + ((run.plus || []).includes(k) ? ' +' : ''), 'it c', () => charmSheet(k))));
    for (const [k, v] of Object.entries(rd.fx)) if (RC.CHARMS[k]) it.append(el('span', 'it c on', '✓ ' + RC.CHARMS[k].name + (k === 'jackpot' ? ' x' + v : k === 'paint' || k === 'weighted' ? ' ' + v : '')));
    if (rd.loaded) it.append(el('span', 'it c on', '✓ Loaded ' + rd.loaded.face + ' (' + rd.loaded.left + ')')); if (rd.peek) it.append(el('span', 'it c on', '✓ Peek: ' + rd.peek[0]));
    if (run.relics.length) it.append(btn('RELICS ' + run.relics.length + ' ▸', 'it rl', relicSheet)); if (marks().length) it.append(btn('BOOSTS ▸', 'it rl', boostSheet));
    run.curses.forEach(k => it.append(btn(RC.CURSES[k].name, 'it k', () => sheet(`<h2>${RC.CURSES[k].name}</h2><p>${RC.CURSES[k].desc}</p>`))));
    const pay = btn('PAY UP', '', payUp); pay.id = 'rpay'; exitLabels(pay); pay.hidden = !(p >= q && !s.point && !busy()) || !!col.ride; it.append(pay);
    bar.append(it); requestAnimationFrame(() => it.classList.toggle('more', it.scrollWidth > it.clientWidth + 4)); it.onscroll = () => it.classList.toggle('more', it.scrollLeft + it.clientWidth < it.scrollWidth - 4);
  }
  const short = v => '$' + (v >= 1000 ? +(v / 1000).toFixed(1) + 'K' : v);
  const SPOT = k => ({ pass: 'Pass line', dp: "Don't pass", come: 'Come', dc: "Don't come", field: 'Field', any7: 'Any 7', anyc: 'Any craps', p2: 'Aces (2)', p3: 'Ace-deuce (3)', p11: 'Yo (11)', p12: 'Boxcars (12)' }[k] || (/^p\d+$/.test(k) ? 'Place ' + k.slice(1) : /^h\d+$/.test(k) ? 'Hard ' + k.slice(1) : k));
  function boostSheet() { const G = {}; for (const [k, t, bad, src] of marks()) { const g = G[k] = G[k] || []; if (!g.some(x => x[0] === t && x[2] === src)) g.push([t, bad, src]) }
    sheet('<h2>The felt tonight</h2><p class="dim">Gold spots pay you more; red ones work against you.</p>', sh => { for (const [k, xs] of Object.entries(G)) sh.append(el('div', 'box', `<b style="font-weight:normal;color:${xs.some(x => x[1]) ? '#ff8a8a' : '#ffd24a'}">${SPOT(k)}</b>${xs.map(([t, bad, src]) => `<div class="row"><span class="${bad ? 'neg' : 'price'}">${t}</span><span class="dim grow" style="text-align:right">${src}</span></div>`).join('')}`)) }) }
  // feedback: a vignette flash and a shake for big swings
  const rfx = el('div'); rfx.id = 'rfx'; document.body.append(rfx);
  const cele = el('div'); cele.id = 'rcele'; document.body.append(cele);
  // auto-roll: 5x speed, rebets as needed, until a bet loses, the table minimum can't be met, a trick is next, the quota is made, or the table ends
  let auto = false, autoSpeed = 1, autoIdle = 0;
  function startAuto() { if (!rd) return; const s = S(); if (!onPlay(s) && !PLAY._.hasMem) return toast('Put your bets down first, then AUTO keeps rolling them.'); auto = true; autoSpeed = PLAY._.speed; PLAY._.speed = 5; rd.lastLost = false; autoIdle = 0; render(); toast('Auto-roll on: 5x speed.') }
  function stopAuto(why) { if (!auto) return; auto = false; PLAY._.speed = autoSpeed; render(); if (why) toast(why, 2400) }
  setInterval(() => {
    if (!auto) return; if (!rd || ending) return stopAuto(); if (!ro.hidden || !sh.hidden || PLAY._.busy || caneBusy()) return;
    const s = S();
    if (RC.tableOver(rd, s)) return stopAuto();
    if (rd.lastLost) return stopAuto('Auto-roll stopped: a bet lost.');
    if (rd.events[rd.n + 1]) return stopAuto(`Auto-roll stopped: roll ${rd.n + 1} is a ${RC.TRICKS[rd.events[rd.n + 1]][0].toLowerCase()} roll.`);
    if (rd.cele && !rd.autoMade) { rd.autoMade = 1; return stopAuto('Auto-roll stopped: quota made.') }
    if (onPlay(s) < RC.minRide(run, rd, s) && $('prebet') && !$('prebet').disabled) $('prebet').click();
    if (onPlay(S()) < RC.minRide(run, rd, S())) return stopAuto('Auto-roll stopped: you\'re below the table minimum.');
    if (++autoIdle > 12) return stopAuto('Auto-roll stopped.');
    $('pthrow').click(); if (PLAY._.busy) autoIdle = 0;
  }, 260);
  const caneBusy = () => false;
  function celebrate(level) { const t = rd && rd.col.fac ? 'QUOTA MADE<br><span style="font-size:22px">keep rolling</span>' : ['', 'QUOTA MADE!', '2X QUOTA!<br><span style="font-size:22px">+2 Markers</span>', '3X QUOTA!<br><span style="font-size:22px">bonus relic</span>'][level];
    cele.innerHTML = t; cele.classList.remove('go'); void cele.offsetWidth; cele.classList.add('go'); PLAY._.confetti([0, 90, 140, 220][level]); SFX.paid && SFX.paid() }
  function flash(col, soft) { rfx.style.background = `radial-gradient(ellipse at center, transparent ${soft ? 45 : 30}%, ${col} 100%)`; rfx.classList.remove('go'); void rfx.offsetWidth; rfx.classList.add('go') }
  function shake(big) { const st = $('stage'); if (!st) return; st.classList.remove('so-shake', 'so-shake1'); void st.offsetWidth; st.classList.add(big ? 'so-shake' : 'so-shake1'); if (navigator.vibrate) try { navigator.vibrate(big ? [40, 30, 60] : 25) } catch (e) { } }
  function feel(net) { if (!rd) return; const mx = RC.tableMax(run, rd.col), q = rd.quota;
    if (net <= -Math.max(mx, q * .5)) { shake(true); flash('rgba(220,20,40,.55)') } else if (net <= -mx * .4) { shake(false); flash('rgba(220,20,40,.3)', 1) }
    const b = bar.querySelector('.bar'); if (b) { b.classList.remove('up', 'down'); void b.offsetWidth; if (net > 0) b.classList.add('up'); else if (net < 0) b.classList.add('down') } }
  // collectors talk while you play (dialogue.js): one line at a time, no repeats at a table, a cooldown between lines
  const sayBox = el('div'); sayBox.id = 'rsay'; $('stage').append(sayBox); let sayT = 0;
  function sayLine(col, text) { const c = el('canvas'); c.width = c.height = 16; face(c, col.face); ticker('', 'talk', 3200); tick.append(c, el('span', '', text)) }
  function talk(kind, force) {
    if (!rd || typeof DIALOGUE === 'undefined') return; const col = rd.col, own = DIALOGUE[col.id] || {}, pool = (own[kind] && own[kind].length ? own[kind] : (DIALOGUE['_' + col.tier] || {})[kind]) || []; if (!pool.length) return;
    if (!force && rd.n - (rd.saidAt == null ? -9 : rd.saidAt) < 2) return; rd.said = rd.said || {}; const used = rd.said[kind] = rd.said[kind] || [];
    let opts = pool.map((_, i) => i).filter(i => !used.includes(i)); if (!opts.length) { if (!force) return; opts = pool.map((_, i) => i); used.length = 0 }
    const i = opts[Math.floor(Math.random() * opts.length)]; used.push(i); rd.saidAt = rd.n;
    sayLine(col, pool[i]);
  }
  // the roll track: one box per roll, tricks drawn where they will hit, a flag where leaving gets clean, dashed overtime
  const TICON = { cursed: ['☠', '#9a3ad8'], cane: ['↯', '#c8661a'], double: ['×2', '#c89a10'], wipe: ['✕', '#6a7088'], roulette: ['●', '#d01a1a'], quake: ['☄', '#d86a1a'] };
  function track(s) {
    const t = el('div', 'trk'), tot = rd.N + (rd.ot || 0), from = RC.cleanFrom(rd), ride = rd.col.ride;
    for (let r = 1; r <= tot; r++) {
      const ev = rd.events[r] || (rd.col.craters && r > 1 && (r - 1) % 4 === 0 && r - 1 < rd.N && r - 1 > rd.n ? 'quake' : null), c = el('i', '');
      if (r <= rd.n) c.classList.add('done'); if (r === rd.n + 1) c.classList.add('now'); if (r > rd.N) c.classList.add('ot');
      if (ev && TICON[ev] && r > rd.n) { c.textContent = TICON[ev][0]; c.style.background = TICON[ev][1]; c.classList.add('ev') }
      if (!ride && r === from) c.classList.add('flag');
      t.append(c);
    }
    if (rd.ot) t.append(el('span', 'otl', 'OT'));
    t.onclick = trackSheet; return t;
  }
  function trackSheet() {
    const evs = [...new Set(Object.values(rd.events).concat(rd.col.craters ? ['quake'] : []))].filter(k => TICON[k]);
    const nm = k => k === 'quake' ? ['Craters move', 'Every 4 rolls the craters move.'] : [RC.TRICKS[k][0], RC.TRICKS[k][2] || RC.TRICKS[k][1]];
    sheet(`<h2>The roll track</h2><p class="dim">One box per roll. Tap a trick to read it in full.</p>${evs.map(k => `<div class="box row" data-k="${k}"><b class="ico" style="background:${TICON[k][1]}">${TICON[k][0]}</b><div><b style="font-weight:normal">${nm(k)[0]}</b><div class="dim">${nm(k)[1]}</div></div></div>`).join('')}${rd.col.ride ? '' : '<div class="box row"><b class="ico" style="background:#1a6a3a">⚑</b><div><b style="font-weight:normal">Clean exit</b><div class="dim">After the flag, paying up early costs no reputation.</div></div></div>'}${rd.ot ? '<div class="box row"><b class="ico" style="border:2px dashed #888">OT</b><div><b style="font-weight:normal">Overtime</b><div class="dim">Extra rolls, only if you are still short.</div></div></div>' : ''}`,
      sh => sh.querySelectorAll('[data-k]').forEach(d => d.onclick = () => { const k = d.dataset.k; if (k !== 'quake') trick(k) }));
  }
  // one line in the top bar for everything that happens; nothing floats over the felt any more
  const tick = el('div'); tick.id = 'rtick'; let tickT = 0, tickHold = 0;
  function ticker(html, cls, hold) { if (Date.now() < tickHold && !hold) return; tick.className = cls || ''; tick.innerHTML = html; if (hold) tickHold = Date.now() + hold }
  const callObs = new MutationObserver(() => { const c = $('call'); if (c && c.textContent && c.classList.contains('on')) ticker(c.textContent, '') });
  setTimeout(() => { const c = $('call'); if (c) callObs.observe(c, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] }) }, 0);
  function warnNext() { // the next roll has a trick on it: say so before the throw, loudly
    const th = $('pthrow'); if (!th) return; const k = rd && !tut && rd.events[rd.n + 1], busyNow = busy();
    if (k && TICON[k] && !RC.tableOver(rd, S())) { th.classList.add('warn'); th.dataset.w = TICON[k][0]; th.style.setProperty('--wc', TICON[k][1]); if (!busyNow) { PLAY._.tint && PLAY._.tint(k); tick.onclick = () => trick(k); if (!tick.classList.contains('warn') || tick.dataset.k !== k) { ticker(`<b class="ico" style="background:${TICON[k][1]}">${TICON[k][0]}</b><span>NEXT: ${RC.TRICKS[k][0].toUpperCase()} · ${RC.TRICKS[k][2] || ''} ⓘ</span>`, 'warn', 0); tick.dataset.k = k } } }
    else { th.classList.remove('warn'); tick.onclick = null; if (tick.classList.contains('warn')) { tick.className = ''; tick.dataset.k = ''; tick.innerHTML = '' } if (!busyNow && PLAY._.tint && th.dataset.w) PLAY._.tint(null); th.dataset.w = '' }
  }
  function exitLabels(pay) { // is leaving now free, or will word get around?
    if (!rd) return; const g = RC.repGain(rd, run), from = RC.cleanFrom(rd), ce = null;
    if (ce) { ce.textContent = g ? `CLEAN AFTER ROLL ${from} ⓘ` : 'CLEAN EXIT ✓'; ce.style.color = ce.style.borderColor = g ? '#ffb070' : '#5aff8a' }
    pay = pay || $('rpay'); if (pay) { pay.textContent = g ? `PAY UP · HEAT +${g}` : 'PAY UP ✓'; pay.style.background = g ? '#ff9a3a' : ''; pay.style.color = g ? '#2a1000' : '' }
  }
  function heatText(g) { const now = RC.heatOf(run), then = RC.heatOf(Object.assign({}, run, { rep: (run.rep || 0) + g })); return `+${Math.round((then - now) * 100)}% on every later quota` }
  function exitSheet() { const g = RC.repGain(rd, run), from = RC.cleanFrom(rd); sheet(`<h2>Leaving early</h2><p>Once you've made the quota you can pay up whenever no point is on.</p><p>Leave while ${Math.ceil(rd.N * .6)}+ of the ${rd.N} rolls are still left and people talk: reputation +1 (+2 with ${Math.ceil(rd.N * .8)}+ left). Reputation raises every later quota.</p><p>After roll ${from}, leaving is clean: no reputation.</p><p class="${g ? 'neg' : 'pos'}">${g ? `Right now: heat +${g} (${heatText(g)}).` : 'Right now: clean.'}</p>`) }
  function phaseTwo(P) { // a final boss gets serious once you're halfway there
    SFX.sting(); feel(-1e9); cele.innerHTML = `<div class="t" style="color:#ff5a5a">PHASE 2</div><div class="s">${P.name.toUpperCase()}</div>`; cele.className = 'go bad'; setTimeout(() => cele.className = '', 2600);
    sayLine(rd.col, P.line);
    tip('phase2', 'Phase 2', 'Final bosses change the rules once you are halfway to their quota. Watch the roll track for what is coming.');
    setTimeout(() => toast(P.desc, 3200), 2700); if (rd.craterNew && rd.craterNew.length && P.craters) { rd.hide = rd.craterNew.slice(); syncCraters(); setTimeout(() => meteors(rd.craterNew), 600) } render(); save();
  }
  function trick(k) { const [n, d] = RC.TRICKS[k]; sheet(`<h2>${n}</h2><p>${d}</p><p class="dim">Bribe cancels the next trick.</p>`) }
  function relicSheet() { sheet('<h2>Your relics</h2>', sh => { for (const k of run.relics) { const r = RC.RELICS[k]; sh.append(el('div', 'box', `<span class="tag">${r.tag}</span><b style="font-weight:normal;color:#ffd24a">${r.name}</b><div class="dim">${r.desc}</div>`)) } sh.append(el('p', 'dim', 'Spots they boost glow gold on the felt; spots working against you glow red.')) }) }
  setInterval(() => { if (rd && !ending) { const s = S(), b = $('rpay'); if (b) b.hidden = !(RC.profit(rd, s) >= rd.quota && !s.point && !busy()) || !!rd.col.ride; exitLabels(b); warnNext(); const r = $('rride'); if (r) { const need = RC.minRide(run, rd, s); r.textContent = short(need); r.classList.toggle('short', onPlay(s) < need) } } }, 400);
  function rules() {
    const c = rd.col; sheet(`<h2>${c.name}</h2><div class="dim">${c.rank}</div><p>${c.rule}</p><div class="lines box"><div><span>Quota (profit at this table)</span><span>${money(rd.quota)}</span></div><div><span>Rolls</span><span>${rd.N}</span></div><div><span>Table max</span><span>${money(RC.tableMax(run, c))}</span></div><div><span>Prop and field limit</span><span>${money(RC.propMax(run, c))}</span></div></div><div class="dim">Hit the quota and tap PAY UP whenever no point is on, or play out your rolls. Hit 2x the quota for a bonus charm, 3x for a bonus relic. Miss it and you're Marked for good; miss again and the run is over.</div>${tricksOf(c)}`, s => s.append(tableRules()));
  }
  // explanations for the tricks a collector uses
  function houseBox(tier) { if (!run || !run.fac || (tier !== 'elite' && tier !== 'boss')) return ''; const F = RC.FACTIONS[run.fac]; return `<div class="box"><b style="font-weight:normal;color:${F.col}">House rule · ${F.house}</b><div class="dim">${F.short}: ${F.hdesc}</div></div>` }
  function familySheet() { const F = RC.FACTIONS[run.fac], B = RC.PEOPLE[F.boss], beat = (META.m.dons || {}); sheet(`<h2 style="color:${F.col}">${F.name}</h2><p>They own the Golden Mile tonight, and June's debt with it.</p><div class="box"><b style="font-weight:normal;color:${F.col}">House rule · ${F.house}</b><div class="dim">At every elite and boss table: ${F.hdesc}</div></div><div class="box"><b style="font-weight:normal;color:#ffd24a">On the top floor: ${B.name}</b><div class="dim">${B.rule}</div></div><p class="dim">Families broken: ${RC.FAC_IDS.filter(k => beat[k]).length} / 5. Break all five and the loop ends.</p>`) }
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
  let craterXY = [], smokeUntil = 0, smDirty = false;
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
    if (which === 'mid' && window.ROGUE) { // the All/Tall/Small is closed in Seven Out
      g.save(); g.fillStyle = '#1a0c22'; g.fillRect(20, 406, 960, 124); g.strokeStyle = '#4a3a6a'; g.lineWidth = 4; g.setLineDash([16, 10]); g.strokeRect(24, 410, 952, 116); g.setLineDash([]);
      g.fillStyle = '#6a5a8a'; g.font = '56px PixC,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CLOSED', 500, 470); g.restore() }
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
    // craters live on little decals over the felt (syncCraters), so they never repaint the cloth; just note where the boxes are
    for (const n of [4, 5, 6, 8, 9, 10]) { const r = which === 'main' ? rect('p' + n) : [4, 6, 8, 10].includes(n) ? rect('h' + n) : null; if (r) (CR[which] = CR[which] || {})[n] = r }
  }
  const CR = {}, ART = {}; // where each number's box sits on the main felt and the middle (hardways) felt
  function craterArt(n, which, r) { // a scorched hole with cracks and embers, on its own small canvas
    const [x, y, w, h] = r, Rr = Math.min(w, h) * .42, pad = Math.ceil(Rr * .8), K = 2, c = document.createElement('canvas'); c.width = (w + pad * 2) * K; c.height = (h + pad * 2) * K;
    const g = c.getContext('2d'); g.scale(K, K); g.translate(pad - x, pad - y); const cx = x + w / 2, cy = y + h / 2; let seed = n * 97 + (which === 'main' ? 1 : 7); const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = Rr * (.7 + rnd() * .45); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .8]) }
    const poly = (k, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([px, py], i) => { const X = cx + (px - cx) * k, Y = cy + (py - cy) * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y) }); g.closePath(); g.fill() };
    poly(1.35, '#3a1a08'); poly(1.15, '#6a2a0a'); poly(1, '#000');
    g.strokeStyle = '#120600'; g.lineWidth = 5; for (let i = 0; i < 7; i++) { const a = rnd() * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * Rr, cy + Math.sin(a) * Rr * .8); g.lineTo(cx + Math.cos(a) * Rr * 1.7, cy + Math.sin(a) * Rr * 1.3); g.stroke() }
    g.fillStyle = '#ff7a1a'; for (let i = 0; i < 12; i++) { const a = rnd() * Math.PI * 2, rr = Rr * (.8 + rnd() * .35); g.fillRect(cx + Math.cos(a) * rr - 4, cy + Math.sin(a) * rr * .8 - 4, 8, 8) }
    return { c, x: (cx - 500) / 100, z: which === 'main' ? 2.7 + cy / 100 : cy / 100 - 2.7, w: (w + pad * 2) / 100, h: (h + pad * 2) / 100 };
  }
  function syncCraters() { // show a decal for every crater that has landed
    const L = []; craterXY = [];
    if (rd && run) for (const n of rd.craters) { const show = !(rd.hide || []).includes(n); for (const which of ['main', 'mid']) { const r = CR[which] && CR[which][n]; if (!r) continue; const d = ART[which + n] || (ART[which + n] = craterArt(n, which, r)); L.push(Object.assign({ key: which + n, show }, d)); if (show) craterXY.push({ which, x: d.x, z: d.z }) } }
    if (PLAY._.decals) PLAY._.decals(L);
  }
  // smoke rising out of the craters, drawn over the table in screen space
  const sm = el('canvas'); sm.id = 'rsmoke'; $('stage').append(sm); const puffs = []; let lastT = 0;
  // a tiny meteor for each new crater: falls, hits the number, throws sparks, shakes the table a little
  const rocks = [], sparks = [];
  function meteors(nums, after) {
    if (!nums.length || !PLAY._.ready) { if (rd) rd.hide = []; syncCraters(); if (after) after(); return }
    const box = $('stage').getBoundingClientRect(); let left = nums.length;
    nums.forEach((n, k) => { const i = [4, 5, 6, 8, 9, 10].indexOf(n), x = (214 + 129 * i + 64.5 - 500) / 100, z = 2.7 + 1.53, p = PLAY._.scr(x, z); if (!p) { left--; return }
      rocks.push({ tx: (p[0] - box.left) / 2, ty: (p[1] - box.top) / 2, t0: performance.now() + k * 180, n, done: () => { if (rd) rd.hide = (rd.hide || []).filter(m => m !== n); syncCraters(); smokeUntil = performance.now() + 2500; shake(false); SFX.curse(); for (let s = 0; s < 22; s++) { const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 3; sparks.push({ x: (p[0] - box.left) / 2, y: (p[1] - box.top) / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, a: 1 }) } if (!--left && after) after() } }) });
    if (!left && after) after();
  }
  function smoke(now) {
    requestAnimationFrame(smoke); if (now - lastT < 33) return; lastT = now; const on = now < smokeUntil && rd && rd.craters.length && craterXY.length && ro.hidden && PLAY._.ready && !document.hidden;
    if (!on && !rocks.length && !sparks.length && !puffs.length) { if (smDirty) { sm.getContext('2d').clearRect(0, 0, sm.width, sm.height); smDirty = false } return } smDirty = true;
    const W = sm.clientWidth >> 1, H = sm.clientHeight >> 1; if (sm.width !== W || sm.height !== H) { sm.width = W; sm.height = H } const g = sm.getContext('2d'); g.clearRect(0, 0, W, H);
    for (const r of rocks.slice()) { const u = (now - r.t0) / 520; if (u < 0) continue; if (u >= 1) { rocks.splice(rocks.indexOf(r), 1); r.done(); continue } const x = r.tx + (1 - u) * W * .55, y = r.ty - (1 - u) * H * .7;
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(255,${120 + k * 20},40,${.7 - k * .11})`; const z = 6 - k; g.fillRect(Math.round(x + k * 5), Math.round(y - k * 6), z, z) } g.fillStyle = '#3a2a2a'; g.fillRect(Math.round(x - 3), Math.round(y - 3), 7, 7); g.fillStyle = '#ffd24a'; g.fillRect(Math.round(x - 1), Math.round(y - 1), 3, 3) }
    for (const p of sparks) { p.x += p.vx; p.y += p.vy; p.vy += .25; p.a -= .05 } while (sparks.length && sparks[0].a <= 0) sparks.shift();
    for (const p of sparks) { if (p.a <= 0) continue; g.fillStyle = `rgba(255,${180 + Math.random() * 60 | 0},60,${p.a})`; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2) }
    const box = on ? $('stage').getBoundingClientRect() : null;
    if (on) for (const c of craterXY) if (Math.random() < .22) { const p = PLAY._.scr(c.x, c.z); if (!p) continue; puffs.push({ x: (p[0] - box.left) / 2 + (Math.random() - .5) * 10, y: (p[1] - box.top) / 2, vy: -.35 - Math.random() * .35, vx: (Math.random() - .5) * .25, r: 1 + Math.random() * 1.2, a: .38, life: 0 }) }
    for (const p of puffs) { p.x += p.vx; p.y += p.vy; p.r += .06; p.a -= .016; p.life++ } while (puffs.length && puffs[0].a <= 0) puffs.shift(); if (puffs.length > 70) puffs.splice(0, puffs.length - 70);
    for (const p of puffs) { if (p.a <= 0) continue; g.fillStyle = `rgba(${p.life < 5 ? '255,140,60' : '140,140,150'},${p.a})`; const z = Math.max(2, Math.round(p.r * 2)); g.fillRect(Math.round(p.x - z / 2), Math.round(p.y - z / 2), z, z) }
  }
  requestAnimationFrame(smoke);

  // ---------- hooks for play.js ----------
  const api = {
    look: () => cur && cur.trick || null, cane: () => cur && cur.cane || null, reroll: () => cur && cur.reroll || null,
    quiet: () => !ro.hidden, paint, canBet: () => tut ? !!tut.need : !!rd && ro.hidden && !ending && !RC.tableOver(rd, S()),
    note: (k, n) => { const key = k === 'place' ? 'p' + n : k; const xs = marks().filter(m => m[0] === key); return xs.length ? ' · ' + [...new Set(xs.map(m => m[1] + ' (' + m[3] + ')'))].join(', ') : '' },
    max: s => rd ? RC.tableMax(run, rd.col) : 25000,
    limit: (s, k, zn) => rd ? RC.limit(run, rd, k, zn) : { max: 25000, name: 'table max' },
    gate: (s, k, n, zn) => { if (tut) { const p = tut.need; if (!p) return 'Listen to Dad first.'; return (k === p.k || (p.alias || []).includes(k)) && (p.n == null || +n === p.n) ? null : 'Not there. Tap the glowing spot.' } if (!ro.hidden) return 'Finish up off the table first.'; if (ending) return 'This table is done.'; return RC.gate(run, rd, s, k, n) },
    canThrow: s => { if (tut) { if (!tut.wait) { PLAY._.say('Listen to Dad first'); return false } return true } if (!rd || !ro.hidden || ending) return false; if (RC.tableOver(rd, s)) { PLAY._.say('No rolls left at this table'); return false }
      const need = RC.minRide(run, rd, s); if (onPlay(s) < need && s.bank >= need - onPlay(s)) { PLAY._.say(`The table minimum here is ${money(need)}: that much has to be riding before you throw`); return false } return true },
    // nobody leaves early: bets that went through a roll stay up
    ride: (s, k) => { if (!rd || !rd.col.ride || !rd.held) return null; if (k === '*' ? Object.values(rd.held).some(v => v > 0) : rd.held[k] > 0) return rd.col.name + " doesn't let you take bets down"; return null },
    pick: s => { if (tut) return tut.wait ? tut.wait.slice() : null; if (!rd) return null; cur = RC.pick(run, rd, s); if (cur.trick) talk('trick', true); if (cur.trick) flash({ cursed: 'rgba(120,20,200,.45)', cane: 'rgba(255,90,16,.35)', double: 'rgba(255,200,40,.4)', wipe: 'rgba(120,120,140,.4)', roulette: 'rgba(200,30,30,.45)' }[cur.trick] || 'rgba(120,20,200,.4)', 1); RC.before(run, rd, s, cur.rigged); if (cur.rigged) PLAY._.say('Rigged roll: props and field are off'); return cur.d },
    settled: (s, a, b, pt, pend, net) => { if (tut) { tutRolled(s, a, b, net); return 0 }
      if (!rd || !cur) return 0; const adj = RC.adjust(run, rd, s, a, b, pt, pend, net, cur.trick), back = RC.afterRoll(run, rd, s), ph = RC.phase2(run, rd, s); const notes = cur.notes; cur = null; if (ph) setTimeout(() => phaseTwo(ph), 1900);
      if (rd.col.ride) { const h = { pass: s.pass, dp: s.dp, po: s.po, dpo: s.dpo, field: s.field }; for (const n in s.place) h['pl' + n] = s.place[n]; for (const n in s.cp) h['co' + n] = s.cp[n].o; for (const n in s.dcp) h['dcp' + n] = s.dcp[n]; for (const n in s.dlo) h['dlo' + n] = s.dlo[n]; for (const k in s.props) h[k] = s.props[k]; rd.held = h }
      const rollNet = net + adj.bonus - (adj.swept || 0); setTimeout(() => feel(rollNet), 350);
      { const mx = RC.tableMax(run, rd.col), p = RC.profit(rd, s), lvl = rd.col.fac ? (p >= rd.quota ? 1 : 0) : p >= 3 * rd.quota ? 3 : p >= 2 * rd.quota ? 2 : p >= rd.quota ? 1 : 0, made = lvl >= 1; if (lvl > (rd.cele || 0)) { rd.cele = lvl; setTimeout(() => celebrate(lvl), 700) } rd.lastLost = rollNet < 0 || pend.some(o => o.kind === 'lose');
        if (made && !rd.madeSaid) { rd.madeSaid = 1; setTimeout(() => talk('made', true), 1400) } else if (pt && a + b === 7 && rollNet < 0) setTimeout(() => talk('seven'), 900); else if (rollNet >= mx * .6) setTimeout(() => talk('win'), 900); else if (rollNet <= -mx * .6) setTimeout(() => talk('lose'), 900) }
      setTimeout(() => { floats(adj.lines); notes.forEach((n, i) => setTimeout(() => toast(n, 1800), i * 1000)); if (back) { rd.hide = (rd.craterNew || []).slice(); syncCraters(); meteors(rd.craterNew || [], () => toast('The floor gives way: ' + rd.craters.join(' and ') + ' can\'t be rolled or bet.' + (back > 0 ? ' Half your bets there fell in (' + money(rd.craterLost || back) + '); ' + money(back) + ' comes back.' : ''), 2800)) } render() }, 900);
      save(); if (rd.n === rd.N && rd.ot && !RC.tableOver(rd, s)) toast(`Overtime: you're short, so you get ${rd.ot} more roll${rd.ot === 1 ? '' : 's'}.`, 2600);
      if (RC.tableOver(rd, s) || s.bank + onPlay(s) < RC.MIN) { ending = true; setTimeout(finishTable, 2600) }
      return adj.bonus - (adj.swept || 0);
    }
  };

  // ---------- flow ----------
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ run, rd: rd ? Object.assign({}, rd, { col: null, colId: rd.col.id }) : null, s: rd ? S() : null })) } catch (e) { } }
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && o.run && !o.run.over && o.run.map ? o : null } catch (e) { return null } }
  // ---------- Dad's garage: the craps lesson, on the real table with rigged rolls ----------
  let tut = null;
  // a rule card you can read at a glance: green numbers win, red ones lose
  const num = (n, c) => `<i class="tn ${c}">${n}</i>`;
  const RULE = (win, lose, rest) => `<div class="rule2">${win ? `<span><b class="w">WIN</b>${win.map(n => num(n, 'w')).join('')}</span>` : ''}${lose ? `<span><b class="l">LOSE</b>${lose.map(n => num(n, 'l')).join('')}</span>` : ''}${rest ? `<span class="dim">${rest}</span>` : ''}</div>`;
  const CMP = rows => { const mx = Math.max(1, ...rows.map(r => r[1])); return `<div class="cmp">${rows.map(([t, v, c, d]) => `<div><span class="cl">${t}</span><span class="cb"><i style="width:${Math.max(2, v / mx * 100)}%;background:${c}"></i><b>${v ? '+' + short(v) : '$0'}</b></span><span class="cd dim">${d}</span></div>`).join('')}</div>` };
  const PUT = (k, amt, name, n, alias) => ({ k, n, amt, name, alias, chip: amt >= 25000 ? 25000 : amt >= 5000 ? 5000 : amt >= 2500 ? 2500 : amt >= 1000 ? 1000 : 500 });
  const ON = (s, p) => p.k === 'place' ? (s.place[p.n] || 0) : p.k === 'co' ? ((s.cp[p.n] || {}).o || 0) : p.k === 'h8' || p.k === 'any7' ? (s.props[p.k] || 0) : (s[p.k] || 0);
  const STAYS = { pass: 1, dp: 1, place: 1, po: 1, dpo: 1, co: 1 }; // bets that should still be there before the next throw
  const ODDSPAY = `<div class="rule2"><span><b class="w">ODDS PAY</b></span><span>${num('4·10', 'w')} 2 to 1</span><span>${num('5·9', 'w')} 3 to 2</span><span>${num('6·8', 'w')} 6 to 5</span><span class="dim">harder numbers pay more</span></div>`;
  const NEXT = `<div class="rule2"><span><b class="l">NEXT ROLL ONLY</b></span><span class="dim">that exact number, right now, or it's gone</span></div>`;
  const LESSONS = [
    ['The pass line', [
      { say: 'One person throws the dice: the <b>shooter</b>. Here, that\'s you. A <b>pass line</b> bet wins when the shooter wins.', put: PUT('pass', 1000, 'the PASS LINE') },
      { say: 'A round starts with one throw called the <b>come-out roll</b>.' + RULE([7, 11], [2, 3, 12], 'anything else: sets the point'), roll: [5, 2], after: '<b>7. You win!</b> Paid even money: $1K for $1K.' },
      { say: 'Your bet stays up. Another come-out.' + RULE([7, 11], [2, 3, 12]), roll: [6, 5], after: '<b>11. Win again!</b> 7 and 11 always win on the come-out.' },
      { say: 'Once more.' + RULE([7, 11], [2, 3, 12]), roll: [1, 2], after: '<b>3. Craps.</b> 2, 3 or 12 on the come-out loses. Your chip is gone.' },
      { say: 'Put another $1K on the pass line.', put: PUT('pass', 1000, 'the PASS LINE') },
      { say: 'Come-out.' + RULE([7, 11], [2, 3, 12], 'anything else: sets the point'), roll: [4, 2], after: '<b>6 is now the point.</b> The ON puck sits on the 6. The round keeps going until a 6 comes again (you win) or a 7 (you lose).' + RULE([6], [7], 'anything else: keep rolling') }]],
    ['Odds', [
      { say: 'Casinos pay a little less than most bets are worth. That gap is the <b>house edge</b>: it\'s how they win over time.' },
      { say: '<b>Odds</b> are the exception. Once there\'s a point, you can add money behind your pass bet, and it pays exactly what it\'s worth: no house edge.' + ODDSPAY, put: PUT('po', 1000, 'your PASS LINE bet again (or use the Odds button)', null, ['pass']) },
      { say: 'Roll.' + RULE([6], [7], 'anything else: nothing'), roll: [5, 4], after: '9. Nothing happens. Only 6 or 7 matter now.' },
      { say: 'Again.' + RULE([6], [7]), roll: [4, 2], after: '<b>6 again. You win!</b> The pass line pays even money, and your odds pay 6 to 5.' }]],
    ['Place bets', [
      { say: 'New round. Bet the pass line.', put: PUT('pass', 1000, 'the PASS LINE') },
      { say: 'Come-out.', roll: [5, 3], after: 'Point is 8.' },
      { say: '<b>Place bets</b> pick one number. They win every time it rolls, until a 7. Put $5K on the 6.', put: PUT('place', 5000, 'the 6', 6) },
      { say: 'Roll.' + RULE([6], [7], 'place 6'), roll: [5, 1], after: '<b>6! Place 6 wins</b> and stays up for more.' },
      { say: 'Odds or place? Same $6K riding on a 6:' + CMP([['Odds', 7200, '#4aff7a', 'pays more · only behind a pass bet'], ['Place', 7000, '#ffd24a', 'any number, any time']]) },
      { say: 'Again.', roll: [4, 3], after: '<b>7: seven out.</b> Pass, odds and place bets all lose, and the round is over. Once a point is on, the 7 is your enemy.' }]],
    ["Don't pass", [
      { say: "<b>Don't pass</b> is the pass line backwards: you win when the shooter loses.", put: PUT('dp', 1000, "DON'T PASS") },
      { say: 'Come-out.' + RULE([2, 3], [7, 11], '12 ties'), roll: [1, 2], after: "<b>3. You win!</b> 2 or 3 on the come-out wins don't pass." },
      { say: 'Again.' + RULE([2, 3], [7, 11], '12 ties'), roll: [6, 6], after: '<b>12. A tie.</b> Nobody wins, your bet stays.' },
      { say: 'Again.', roll: [3, 1], after: 'Point is 4. Now you want a <b>7 before a 4</b>.' + RULE([7], [4]) },
      { say: "Odds work backwards here too. You're now the favorite (7s come twice as often as 4s), so you <b>lay odds</b>: risk more to win less. Lay $2K to win $1K on a 4.", put: PUT('dpo', 1000, "your DON'T PASS bet again (or use the Odds button)", null, ['dp']) },
      { say: "<b>Don't come</b> starts a new don't pass round inside this one. Its first roll is its own come-out.", put: PUT('dc', 1000, "DON'T COME") },
      { say: 'Roll.' + RULE([2, 3], [7, 11], "for the don't come · 12 ties"), roll: [1, 1], after: "<b>2. Don't come wins</b> on its very first roll." },
      { say: "Now your don't pass and lay odds want a 7.", roll: [6, 1], after: "<b>7! Don't pass and your lay odds both win.</b> The table groans. You get paid." }]],
    ['Come bets', [
      { say: 'Start with the pass line.', put: PUT('pass', 1000, 'the PASS LINE') },
      { say: 'Come-out.', roll: [3, 2], after: 'Point is 5.' },
      { say: 'A <b>come bet</b> starts a new round inside this round. It is a pass line bet, just started later: its next roll is its own come-out.' + RULE([7, 11], [2, 3, 12], 'other: its own point'), put: PUT('come', 1000, 'COME') },
      { say: 'Roll.', roll: [6, 3], after: "9. That's your come bet's own point, so it <b>moves to the 9 box</b>. It wins if a 9 rolls before a 7." },
      { say: 'Come bets take odds too: tap the <b>top of the 9 box</b>, where your come bet sits.', put: PUT('co', 1000, 'the top of the 9 box', 9) },
      { say: 'Roll.' + RULE([9], [7], 'for the come bet'), roll: [5, 4], after: "<b>9 again: your come bet and its odds win.</b> Don't come is the same idea backwards, with lay odds." }]],
    ['The field', [
      { say: '<b>The field</b> lasts one roll. Win or lose right away.', put: PUT('field', 1000, 'the FIELD') },
      { say: 'Roll.' + RULE([2, 3, 4, 9, 10, 11, 12], [5, 6, 7, 8], '2 pays 2x · 12 pays 3x'), roll: [6, 6], after: '<b>12: triple!</b> $3K.' },
      { say: 'Once more.', put: PUT('field', 1000, 'the FIELD') },
      { say: 'Roll.' + RULE([2, 3, 4, 9, 10, 11, 12], [5, 6, 7, 8]), roll: [4, 2], after: '6. The field loses. It looks generous: more winning numbers. But 5, 6, 7 and 8 come up most often.' }]],
    ['Hardways', [
      { say: '<b>Hard 8</b> means 4 and 4: an 8 made of a pair. Pays 9 to 1. It stays up until any 8 or a 7 rolls.', put: PUT('h8', 500, 'HARD 8') },
      { say: 'Roll.' + RULE(['4+4'], [7, '5+3', '6+2']), roll: [4, 4], after: '<b>4 + 4: hard 8 wins!</b> $4,500.' },
      { say: 'Again.', roll: [5, 3], after: '5 + 3 is an <b>easy 8</b>. The hard 8 loses.' }]],
    ['Racing the clock', [
      { say: 'Pass and odds are the fairest bets. Watch how fast they pay.', put: PUT('pass', 1000, 'the PASS LINE') },
      { say: 'Come-out.', roll: [5, 4], after: 'Point is 9.' },
      { say: 'Back it with odds yourself.', put: PUT('po', 1000, 'your PASS LINE bet again', null, ['pass']) },
      { say: "I'll put my own money on the 5, 6 and 8.", dad: s => { s.place[5] = 5000; s.place[6] = 6000; s.place[8] = 6000 } },
      { say: 'Roll.', roll: [6, 2], after: '8. <b>My place 8 wins.</b> Your pass and odds wait for a 9.' },
      { say: 'Again.', roll: [4, 1], after: '5. <b>My place 5 wins.</b> You wait.' },
      { say: 'Again.', roll: [4, 2], after: '6. <b>Mine again.</b>' + CMP([['Your pass + odds', 0, '#ffd24a', 'fairest bets · still waiting on the 9'], ['My place bets', 21000, '#4aff7a', 'house edge · three wins in three rolls']]) },
      { say: '"Fair bets are slow. If you need money by sunrise, slow loses. More bets means more action. One 7 takes it all, though. That\'s the trade."' }]],
    ['Props', [
      { say: 'The middle of the table holds the <b>props</b>: long shots that last <b>one roll</b>. Any 7 pays 4 to 1.' + NEXT, put: PUT('any7', 500, 'ANY SEVEN') },
      { say: 'Roll.' + RULE([7], [2, 3, 4, 5, 6, 8, 9, 10, 11, 12]), roll: [6, 1], after: '<b>7!</b> $2K. Win or lose, a prop is settled on that one roll.' },
      { say: 'One more.' + NEXT, put: PUT('any7', 500, 'ANY SEVEN') },
      { say: 'Roll.' + RULE([7], [2, 3, 4, 5, 6, 8, 9, 10, 11, 12]), roll: [4, 4], after: '8. Not a 7, so the bet is gone. One roll and done. Big payouts, but the house wins these most of the time.' },
      { say: 'That\'s craps. The game is honest. The people running it never are. Watch their hands, not the dice.' }]]
  ];
  const tb = el('div'); tb.id = 'rtut'; tb.hidden = true; $('play').insertBefore(tb, $('stage'));
  const pt = el('div'); pt.id = 'rpt'; pt.innerHTML = '<i class="ring"></i><i class="hand">👆</i>'; pt.hidden = true; document.body.append(pt);
  function bubble(title, html, btns) {
    tb.innerHTML = ''; tb.hidden = false; const c = el('canvas'); c.width = c.height = 32; face(c, PORTRAITS.SPECS.dad); const head = el('div', 'h'); head.append(c, el('b', '', 'Dad'), el('span', 'dim', title)); tb.append(head, el('div', 't', html));
    const born = Date.now(), at = tut ? tut.L + '.' + tut.i : '', safe = b => { const f = b.onclick; b.onclick = e => { if (Date.now() - born < 600 || (tut && tut.L + '.' + tut.i !== at) || b.disabled) return; f && f(e) }; return b };
    const sk = el('div', 'sk'); sk.append(safe(btn('Skip lesson ›', 'lnk', tutSkip)), safe(btn('Skip all', 'lnk', tutEnd))); tb.append(sk);
    const keep = btns.filter(b => !/^Skip/.test(b.textContent)); if (keep.length) { const r = el('div', 'row'); for (const b of keep) r.append(safe(b)); tb.append(r) }
  }
  function tutSkip() { if (!tut) return; clearInterval(tut.poll); tut.wait = tut.need = null; tut.L++; tut.i = 0; if (!LESSONS[tut.L]) return tutEnd(); tutStep() }
  let ptT = 0;
  function point(target) { // a hand that slides from the chip to the spot (or to the Throw button), and a ring where to tap
    clearInterval(ptT); document.querySelectorAll('.nudge').forEach(e => e.classList.remove('nudge')); if (!target) { pt.hidden = true; return }
    const place = () => { let to, from = null;
      const btnAt = b => { const r = b.getBoundingClientRect(); b.classList.add('nudge'); return [r.left + r.width / 2, r.top + r.height / 2] };
      if (target === 'throw') to = btnAt($('pthrow'));
      else if (target.odds) { document.querySelectorAll('.nudge').forEach(e => e.classList.remove('nudge')); const ob = $('oddsbox'), x2 = ob && !ob.hidden && ob.querySelector('button[data-x="2"]'); to = btnAt(x2 || $('podds')) }
      else { to = PLAY._.spot(target.alias ? target.alias[0] : target.k, target.n); const cb = document.querySelector(`#pchips button[data-v="${target.chip}"]`); if (cb) { cb.classList.add('nudge'); const r = cb.getBoundingClientRect(); from = [r.left + r.width / 2, r.top + r.height / 2] } }
      if (!to) return; pt.hidden = false; pt.style.setProperty('--x1', to[0] + 'px'); pt.style.setProperty('--y1', to[1] + 'px'); pt.style.setProperty('--x0', (from || to)[0] + 'px'); pt.style.setProperty('--y0', (from || [to[0], to[1] + 60])[1] + 'px') };
    place(); ptT = setInterval(place, 400);
  }
  const PICKCHIP = v => { const b = document.querySelector(`#pchips button[data-v="${v}"]`); return b && b.getAttribute('aria-pressed') === 'true' };
  function tutorial(then) {
    story([N('garage', 'February 1998. Dad\'s garage. A square of green felt on a folding table, a bare bulb, and a coffee can full of chips.'), N('garage', '"Pull up a crate. Your mother thinks I\'m teaching you poker."', 'dad'), N('garage', '"This is craps. Learn how it works, and you\'ll see how they cheat it."', 'dad')], () => {
      hideScreen(); rd = null; render(); PLAY._.speed = 1; tut = { L: 0, i: 0, then }; PLAY._.setS(Object.assign(freshPlay(50000, RC.MIN), { pw: 1, cow: 1, lim: '2' })); PLAY._.redress(); syncCraters(); tutStep() });
  }
  function tutTitle() { return `Lesson ${tut.L + 1} of ${LESSONS.length} · ${LESSONS[tut.L][0]}` }
  function tutStep() {
    const [name, steps] = LESSONS[tut.L] || [], st = steps && steps[tut.i]; clearInterval(tut.poll); point(null); (window.__tutlog = window.__tutlog || []).push(tut.L + '.' + tut.i); tb.querySelectorAll('.row button').forEach(b => b.disabled = true);
    if (!st) { if (!LESSONS[tut.L + 1]) return tutEnd(); tut.L++; tut.i = 0; return tutStep() }
    if (tut.i === 0 && tut.L > 0 && name !== 'Odds' && tut.reset !== tut.L) { tut.reset = tut.L; tut.lastPut = null; PLAY._.setS(Object.assign(freshPlay(S().bank + onPlay(S()), RC.MIN), { pw: 1, cow: 1, lim: '2' })) }
    const skip = btn('Skip lesson', '', tutSkip), out = btn('Skip all', '', tutEnd);
    if (st.put) { // you place this one yourself
      const p = st.put, next = () => { clearInterval(tut.poll); tut.need = null; point(null); tut.i++; setTimeout(tutStep, 350) };
      if (ON(S(), p) >= p.amt) { tut.lastPut = p; return next() }
      if (p.chip) { const cb = document.querySelector(`#pchips button[data-v="${p.chip}"]`); if (cb) cb.click() }
      tut.need = p; bubble(tutTitle(), st.say + (p.odds ? '<div class="do">Tap <b>Odds</b>, then <b>2x</b>.</div>' : `<div class="do">Pick the <b>${short(p.chip)}</b> chip, then tap ${p.name}.</div>`), [skip, out]); point(p);
      tut.poll = setInterval(() => { if (tut && ON(S(), p) >= p.amt && !busy()) { tut.lastPut = p; next() } }, 250); return;
    }
    if (st.dad) { const x = S(), before = onPlay(x); st.dad(x); x.bank -= onPlay(x) - before; PLAY.refresh && PLAY.refresh() }
    if (st.roll) { const lp = tut.lastPut;
      if (lp && STAYS[lp.k] && ON(S(), lp) < lp.amt) { // you took it back: put it back before throwing
        tut.need = lp; if (lp.chip) { const cb = document.querySelector(`#pchips button[data-v="${lp.chip}"]`); if (cb) cb.click() }
        bubble(tutTitle(), 'Your bet came off the table. Put it back first.' + (lp.odds ? '<div class="do">Tap <b>Odds</b>, then <b>2x</b>.</div>' : `<div class="do">Pick the <b>${short(lp.chip)}</b> chip, then tap ${lp.name}.</div>`), [skip, out]); point(lp);
        tut.poll = setInterval(() => { if (tut && ON(S(), lp) >= lp.amt && !busy()) { clearInterval(tut.poll); tut.need = null; tutStep() } }, 250); return }
      tut.poll = setInterval(() => { if (tut && tut.wait && lp && STAYS[lp.k] && ON(S(), lp) < lp.amt && !busy()) tutStep() }, 400);
      tut.wait = st.roll; bubble(tutTitle(), st.say + '<div class="do">Tap <b>Throw</b>.</div>', [skip, out]); point('throw') }
    else bubble(tutTitle(), st.say, [btn(LESSONS[tut.L + 1] || steps[tut.i + 1] ? 'Next' : 'Finish', 'gold', () => { tut.i++; tutStep() }), skip, out]);
  }
  function tutRolled(s, a, b, net) {
    const st = LESSONS[tut.L][1][tut.i]; tut.wait = null; point(null);
    setTimeout(() => { if (!tut) return; bubble(tutTitle(), st.after + (net ? `<div class="${net > 0 ? 'pos' : 'neg'}" style="margin-top:4px">${net > 0 ? 'You win' : 'You lose'} ${money(Math.abs(net))}</div>` : ''), [btn('Next', 'gold', () => { tut.i++; tutStep() }), btn('Skip all', '', tutEnd)]) }, 900);
  }
  function tutEnd() {
    if (!tut) return; const then = tut.then; clearInterval(tut.poll); point(null); tut = null; tb.hidden = true; META.m.tutored = 1; META.save();
    PLAY._.setS(freshPlay(START_BANK(), RC.MIN)); story([N('garage', '"Your mother\'s calling. Same time next week?"', 'dad'), N('garage', 'There wasn\'t a next week. You kept the dice.')], then || title);
  }
  const START_BANK = () => RC.START;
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
    N('casino', 'Tonight the Golden Mile belongs to the Albanese family. Old school. They take their vig and they don\'t forget a face.'),
    N('casino', 'Lenny\'s friends are waiting.', null, 'ACT I<br>THE STREET')
  ];
  const ACTS = {
    2: [N('floor', '"The street guys were the easy part. Turns out the Golden Mile is family business. You\'re working the house now."', 'lenny'), N('floor', 'The pit bosses have been watching you for a while.', null, 'ACT II<br>THE HOUSE')],
    3: [N('office', "You're noticed now. The family upstairs wants a word."), N('office', 'Lenny won\'t meet your eyes. "Just... be polite, kid."', 'lenny'), N('office', 'The elevator only goes up.', null, 'ACT III<br>THE FAMILY')]
  };
  const FAM_ACT3 = {
    volkov: [N('office', "The top floor smells like black tea and gun oil. The Volkovs bought the Golden Mile through a shell company in Reno."), N('office', 'Lenny won\'t meet your eyes. "The Russians don\'t yell, kid. That\'s what scares me."', 'lenny'), N('office', 'The elevator only goes up.', null, 'ACT III<br>THE BRATVA')],
    hermanos: [N('office', "Mariachi on the top floor, and two brothers at the door with gold-plated pistols. Los Hermanos run the Golden Mile tonight."), N('office', '"El Patrón is gonna make you an offer. Take it or don\'t, but decide fast."', 'lenny'), N('office', 'The elevator only goes up.', null, 'ACT III<br>LOS HERMANOS')],
    omalley: [N('office', "The top floor is an Irish bar somebody built inside a casino. The O'Malleys came up from the docks and never cleaned their boots."), N('office', '"Mickey likes a fighter. He likes it more when the fighter loses."', 'lenny'), N('office', 'The elevator only goes up.', null, "ACT III<br>THE O'MALLEYS")],
    kurogane: [N('office', "Paper screens. Total silence. The Kurogane-gumi run the Golden Mile like a temple."), N('office', '"They don\'t break legs, kid. They take what matters to you, and you hand it over yourself."', 'lenny'), N('office', 'The elevator only goes up.', null, 'ACT III<br>KUROGANE')]
  };
  const ALLY = { // June after she knows about the loop
    2: [N('hospital', 'June\'s sitting up. "Okay. Which family is it this time?" You tell her.', 'june'), N('hospital', 'She nods like a general reading a map. "Then you already know where they\'ll hurt you. Go around it."', 'june')],
    5: [N('hospital', '"You told me about the loop again tonight. I believed you faster this time."', 'june'), N('hospital', '"Whatever resets, come back to this room first. I want to hear every single one of them."', 'june')]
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
    don: ['office', '"Sit. Lenny tells me you never miss. Lenny tells me a lot of things."'],
    pakhan: ['office', 'He pours two glasses of tea and spins the cylinder of an old revolver without looking at it. "In my country we have a game. Sit."'],
    patron: ['office', '"Mijo. Everybody gets a choice with me. Silver, or lead. Most people choose correctly."'],
    mickey: ['office', 'He cracks his knuckles one at a time. "Rules are simple, lad. You win, you drink. You lose, we dance."'],
    oyabun: ['office', 'He bows exactly as low as you deserve, which is not very low. "A debt is a promise. We will see what your promises are worth."']
  };
  const BYE = { mikey: '"Come back with dirty shoes."', joey: '"Atta boy."', tommy: '"Next time I won\'t ask nice."', sid: '"Pleasure. Minus the vig."', gino: '"Huh. You read the stick."', tony: '"Big night. Big man."', rocco: 'Rocco puts the 7 back in his pocket.', dottie: '"Bye, hon! Come back!"', sam: '"Jackpot."', eye: 'The speaker clicks off.', starla: '"Darling, you were divine."', count: '"The numbers don\'t lie. Shame."', crew: '"Watch the floor on the way out."', rudy: '"I\'ll bring the car around."', nonna: '"Take a cannoli for the road."', cleaner: 'He peels off the gloves.', sonny: '"Full price. Respect."', widow: '"My brother will be pleased. I am not."', feld: '"The books balance. For now."', sal: '"Pleasure doin\' business. Vinnie, get the car."', nicky: '"Nice and easy. That\'s how I like it."', paulie: '"Huh. You\'re tougher than you look. Not much, but tougher."', frankie: '"Paid. Paid. You might last, kid. You might last."', lou: '"You were on fire, baby! Come see me in the lounge."', pinch: '"The ledger balances. I find that very... satisfying."', dutch: '"Clean hands. I\'ll be watching them."', vance: '"Mind your step on the way out."', twins: '"Say hi to June for us." "We\'ll say hi ourselves."', counsel: '"The Don values people who keep their word."', carmine: '"Full price. Huh. Nobody pays me full price."', don: '"Well."', pakhan: 'He empties the cylinder onto the felt. Six blanks. He smiles for the first time.', patron: '"Plata, then. Good choice, mijo."', mickey: '"Ha! Buy this one a drink. Then get him out of my bar."', oyabun: 'He bows a little lower this time.' };
  const SPEAK = { dad: ['Dad', '#9ad0a0'], june: ['June', '#ff9ac0'], lenny: ['Lenny Sacco', '#ffb070'], you: ['You', '#8ad0ff'] };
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
      m.append(btn(META.m.loop ? 'Wake up' : 'New run', 'go', () => { SFX.wake(); if (!META.m.loop && !META.m.tutored) return tutorial(newRun); newRun() }));
      if (saved) m.append(btn('Continue', '', () => { SFX.wake(); run = saved.run; if (saved.rd) { rd = Object.assign(saved.rd, { col: Object.assign({ id: saved.rd.colId }, RC.PEOPLE[saved.rd.colId]) }); RC.house(run, rd.col, rd.N); if (rd.phase2 && RC.PHASE2[rd.phase2].shortPay) rd.col.shortPay = RC.PHASE2[rd.phase2].shortPay; PLAY._.setS(saved.s); hideScreen(); render() } else mapScreen() }));
      m.append(btn("Dad's craps lessons", '', () => tutorial(title)));
      m.append(btn('How to play', '', help)); if (META.m.loop) m.append(btn('The loop', '', loopSheet)); w.append(m);
      let best = null; try { best = JSON.parse(localStorage.getItem('seven-out-best')) } catch (e) { } if (META.m.loop) { const pl = META.pool(); w.append(el('p', 'center dim', `Loop ${META.m.loop} · ${META.m.wins} win${META.m.wins === 1 ? '' : 's'} · ${pl.open} of ${pl.total} secrets found`)); if (META.m.trueEnd) w.append(el('p', 'center price', 'The loop is broken. The tables are still open.')) }
    });
  }
  function newRun() { const L = META.startLoop(); run = RC.newRun(META.lockedItems(), META.nextFac()); save(); story(L === 1 ? INTRO : META.wake(run.fac), choose) }
  // what the loop has opened up, and what's still out there
  function loopSheet() {
    const M = META.m; sheet(`<h2>The loop</h2><p class="dim">Loop ${M.loop}. ${M.wins} win${M.wins === 1 ? '' : 's'}, ${M.paid} collectors paid. Every milestone lets more relics and charms into the Golden Mile.</p>`, sh => {
      for (const u of META.UNLOCKS) { const done = M.unlocked.includes(u.id), pr = u.prog ? u.prog(M) : null;
        const names = u.items.map(k => done ? (RC.RELICS[k] ? `<span class="it rl">${RC.RELICS[k].name}</span>` : `<span class="it c">${RC.CHARMS[k].name}</span>`) : '<span class="it" style="border-color:#4a3a6a;color:#6a5a8a">???</span>').join(' ');
        sh.append(el('div', 'box', `<div class="row"><span class="grow">${done ? '✓ ' : ''}${u.name}</span><span class="dim">${done ? '' : pr ? Math.min(pr[0], pr[1]) + ' / ' + pr[1] : ''}</span></div><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px">${names}</div>`)) } });
  }
  function help() {
    const L = (ic, t, d) => `<div class="box row"><b class="ico" style="background:#3a2858;min-width:28px;height:28px;font-size:18px">${ic}</b><div><b style="font-weight:normal">${t}</b><div class="dim">${d}</div></div></div>`;
    sheet(`<h2>How to play</h2>${L('⌖', 'Pick a path', 'Each act is a map. Climb to the boss.')}${L('$', 'Make the quota', 'Win that much profit in the rolls you get, then PAY UP.')}${L('☠', 'Watch the roll track', 'Tricks show on the roll they hit. Tap it for details.')}${L('⚑', 'Leave clean', 'Paying up before the flag gets you talked about.')}${L('♥', 'Bankroll is your life', 'Go broke and the run ends.')}${L('◆', 'Markers buy your build', 'Earn them at tables. Spend them in Lenny\'s back room.')}${L('✕', 'Two misses and you\'re out', 'Miss a quota: Marked. Miss again: it\'s over.')}`, sh => { if (!rd) sh.append(btn("Dad's craps lessons", 'gold', () => { closeSheet(); tutorial(run && !run.over ? mapScreen : title) })) });
  }
  function runMenu() {
    sheet('<h2>Menu</h2>', s => { const o = el('div', 'opts');
      o.append(btn('Sound and voice settings', '', () => { closeSheet(); $('menu').hidden = false }), btn('How to play', '', help));
      if (rd) o.append(btn('Table rules', '', rules));
      o.append(btn('Give up this run', '', () => { if (!run) return; run.over = 'quit'; record(); try { localStorage.removeItem(KEY) } catch (e) { } closeSheet(); title() }), btn('Title screen', '', () => { save(); closeSheet(); title() })); s.append(o) });
  }
  function card(id, reward, onPick) {
    const P = RC.PEOPLE[id], col = Object.assign({ id }, P), d = el('div', 'box card'); d.append(portrait(P.face, 64));
    const TAG = { boss: ['#ff4a5a', '#ff8a8a', 'BOSS'], elite: ['#ff4a5a', '#ff8a8a', 'ELITE'], hard: ['#ff9a3a', '#ffb070', 'HARD'], easy: ['#5aff8a', '#8affa8', 'EASY'] }[P.tier], diff = `<span class="tag" style="border-color:${TAG[0]};color:${TAG[1]}">${TAG[2]}</span>`, PZ = RC.PRIZE[P.tier];
    const t = el('div', 't', `${diff}<b style="font-weight:normal;color:#ffd24a">${P.name}</b> <span class="dim">· ${P.rank}</span><div style="margin:4px 0">${P.rule}</div>${(tricksOf(col) + houseBox(P.tier)).replace(/class="box"/g, 'style="margin:4px 0;font-size:17px"')}<div class="lines"><div><span class="dim">Quota</span><span>${money(RC.quotaOf(run, col))} profit</span></div><div><span class="dim">Rolls</span><span>${RC.rollsOf(run, col)}</span></div><div><span class="dim">Table max</span><span>${money(RC.tableMax(run, col))}</span></div><div><span class="dim">Reward</span><span class="price">${col.fac ? 'June\'s debt, paid in full' : `◆${PZ.marks} + pick ${PZ.n || 3} ${PZ.pick}s`}</span></div></div>${col.fac && RC.PHASE2[col.id] ? `<div style="margin:4px 0;font-size:17px"><b style="font-weight:normal;color:#ff8a8a">Phase 2 · ${RC.PHASE2[col.id].name}</b><div class="dim">Halfway to the quota: ${RC.PHASE2[col.id].desc}</div></div>` : ''}`);
    d.append(t); if (onPick) t.append(btn('Sit down', 'go', onPick)); return d;
  }
  // ---------- the map ----------
  const ICON = { fight: 'Collector', elite: 'Elite', event: '?', shop: "Lenny's back room", rest: 'Room 412', boss: 'Boss' };
  function nodeIcon(n, size) {
    const c = el('canvas', 'px'); c.width = c.height = 16; c.style.width = c.style.height = size + 'px'; const g = c.getContext('2d');
    if (n.type === 'fight') face(c, Object.assign({ skin: 1, hair: 'buzz', hat: 'flat', hatCol: '#3a3a4a', suit: '#3a3a44', mouth: 'flat' }, { _tier: 'easy' })); else if (n.type === 'elite') face(c, { skin: 0, hair: 'slick', hat: 'fedora', hatCol: '#101014', band: '#a01a2a', glasses: 'shades', scar: 1, suit: '#0c0c10', mouth: 'grim', brows: 'angry', _tier: 'elite' }); else if (n.type === 'boss') face(c, RC.PEOPLE[RC.encounter(run, n).id].face);
    else { g.fillStyle = '#0d0716'; g.fillRect(0, 0, 16, 16); const t = { event: ['?', '#ffd24a'], shop: ['$', '#5aff8a'], rest: ['412', '#ff9ac0'] }[n.type]; STORY.text(g, t[0], t[0].length > 1 ? 2 : 5, 5, t[1], t[0].length > 1 ? 1 : 2) }
    return c;
  }
  // the map itself: used on the map screen (onPick enters a room) and as a read-only view from anywhere
  function mapBox(onPick) {
    const map = run.map, nodes = Object.values(map.nodes), can = new Set(RC.choices(run).map(n => n.id)), done = new Set(run.path || []);
      const box = el('div'), RH = 84, H = (RC.ROWS + 1) * RH + 40; box.style.cssText = `position:relative;height:${H}px;margin:10px 0;background:radial-gradient(circle at 50% 40%,#1e1232,#0d0716);border:3px solid #3a2858`;
      const X = n => n.id === 'boss' ? 50 : 8 + n.c * (84 / (RC.COLS - 1)), Y = n => H - 50 - n.r * RH;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', '100%'); svg.setAttribute('height', H); svg.style.cssText = 'position:absolute;inset:0;overflow:visible'; box.append(svg);
      const wpx = () => box.clientWidth || 360;
      const drawEdges = () => { svg.innerHTML = ''; for (const n of nodes) for (const k of n.next) { const m = map.nodes[k], ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'), walked = done.has(n.id) && (done.has(k) || run.at === k);
        ln.setAttribute('x1', X(n) / 100 * wpx()); ln.setAttribute('y1', Y(n)); ln.setAttribute('x2', X(m) / 100 * wpx()); ln.setAttribute('y2', Y(m)); ln.setAttribute('stroke', walked ? '#ffd24a' : run.at === n.id ? '#f2e8d0' : '#4a3a6a'); ln.setAttribute('stroke-width', walked || run.at === n.id ? 4 : 3); ln.setAttribute('stroke-dasharray', walked ? '' : '6 6'); svg.append(ln) } };
      for (const n of nodes) {
        const big = n.type === 'boss', sz = big ? 72 : 40, b = el('button', 'mapn'); b.style.cssText = `position:absolute;left:calc(${X(n)}% - ${sz / 2 + 5}px);top:${Y(n) - sz / 2 - 5}px;padding:3px!important;min-height:0!important;line-height:0;border-width:2px!important;border-color:${can.has(n.id) ? '#ffd24a' : n.type === 'elite' || n.type === 'boss' ? '#8a2a3a' : '#3a2858'}!important;background:#0d0716!important;opacity:${done.has(n.id) || can.has(n.id) || run.at === n.id ? 1 : .55}`;
        if (can.has(n.id)) b.classList.add('pulse'); if (run.at === n.id) b.style.boxShadow = '0 0 0 3px #ffd24a';
        b.append(nodeIcon(n, sz)); if (done.has(n.id) && run.at !== n.id) b.style.filter = 'grayscale(.7) brightness(.75)';
        b.onclick = () => { if (!onPick || !can.has(n.id)) return toast(ICON[n.type] + (run.at === n.id ? ': you are here.' : done.has(n.id) ? ': already been here.' : can.has(n.id) ? ': one of your next stops.' : ': not on your path from here.')); onPick(n) };
        box.append(b);
      }
    return { box, drawEdges, Y };
  }
  function mapView() {
    sheet(`<h2>Act ${run.act} map</h2><p class="dim">You're at the gold ring. Pulsing rooms are where you can go next.</p>`, sh => { const { box, drawEdges } = mapBox(null); sh.append(box); requestAnimationFrame(drawEdges); setTimeout(drawEdges, 60) });
  }
  function mapScreen() {
    tipK('map');
    rd = null; render(); save(); SFX.sting(); const map = run.map;
    screen(w => {
      w.append(el('div', 'dim center', `ACT ${run.act} · ${['', 'THE STREET', 'THE HOUSE', 'THE FAMILY'][run.act]} · BANK ${money(run.bank)} · <span class="price">◆${run.marks || 0}</span>`), el('h2', 'center', 'Where to?'));
      if (run.fac) { const F = RC.FACTIONS[run.fac]; const fb = el('div', 'center', `<span style="color:${F.col}">TONIGHT: ${F.name.toUpperCase()}</span> <span class="dim">· ${F.house} ⓘ</span>`); fb.style.cursor = 'pointer'; fb.onclick = () => familySheet(); w.append(fb) }
      const heat = RC.heatOf(run); if (heat > 1.001) w.append(el('div', 'neg center', `Word's out about you: quotas +${Math.round((heat - 1) * 100)}%`));
      if (run.extra) w.append(el('div', 'neg center', money(run.extra) + ' goes on top of your next quota.'));
      for (const q of run.quests || []) w.append(el('div', 'box price center', `QUEST: ${q.name}. ${q.desc}${q.left ? ` (${q.left} table${q.left === 1 ? '' : 's'} left)` : ''}`));
      const regs = run.regs; w.append(el('div', 'dim center', regs < 3 ? `Collectors get tougher after 3. Faced this act: ${regs}` : 'The easy collectors are gone. From here on they\'re hard.'));
      const { box, drawEdges, Y } = mapBox(n => enter(n));
      w.append(box);
      w.append(el('div', 'box', `<div class="dim" style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:16px"><span>Cap: collector, easy then hard</span><span style="color:#ff8a8a">Fedora: elite, tough gimmick, pays a relic</span><span style="color:#ffd24a">? Something happens</span><span style="color:#5aff8a">$ Lenny's back room</span><span style="color:#ff9ac0">412 Rest with June</span></div>`));
      requestAnimationFrame(() => { drawEdges(); const can = new Set(RC.choices(run).map(n => n.id)), cur = [...can][0]; const n = cur && map.nodes[cur]; ro.scrollTop = n ? Math.max(0, Y(n) - ro.clientHeight / 2 + 200) : ro.scrollHeight }); addEventListener('resize', drawEdges, { once: true });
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
    tipK('event');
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
  // Room 412: one thing per visit, then back out
  const UPS = { felt: ['Re-felt the line', 'Pass, come and don\'t bets pay 6% more per level.', 3], pocket: ['Sew a pocket', '+1 charm slot.', 1], ledger: ['Keep a ledger', '+1 Marker every time you beat a table, per level.', 2] };
  function restSite() {
    tipK('rest');
    const first = !(run.rested || []).includes(run.act); run.rested = (run.rested || []).concat(run.act);
    const done = msg => { save(); toast(msg, 2400); mapScreen() };
    const show = () => screen(w => {
      w.append(el('h2', '', 'Room 412'), el('p', '', 'Visiting hours end at nine. You have time for one thing.'));
      const opt = (title, desc, ok, go) => { const d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">${title}</b><div class="dim">${desc}</div>${ok === true ? '' : `<div class="neg">${ok}</div>`}</div>`); d.append(btn('Do it', ok === true ? 'gold' : '', () => { if (ok !== true) return toast(ok); go() })); w.append(d) };
      const heal = Math.round(Math.max(RC.MAX[run.act], .3 * Math.max(0, (run.best || run.bank) - run.bank)) / 100) * 100;
      opt('Rest', `Sleep in the chair. Wake up to ${money(heal)} June set aside for you (30% of what you've lost from your best bankroll, at least a table max).`, true, () => { run.bank += heal; SFX.coin(); done(`+${money(heal)}`) });
      const lc = run.curses.filter(c => c !== 'package' && c !== 'marked');
      opt('Sit with her', 'Lifts a curse (Marked never lifts).', lc.length ? true : 'You have no curses she can lift.', () => { const k = lc[lc.length - 1]; run.curses.splice(run.curses.indexOf(k), 1); SFX.magic(); done(RC.CURSES[k].name + ' lifted.') });
      opt('Lie low', `Things cool off: reputation -2 (quotas ${Math.round((RC.heatOf(run) - RC.heatOf(Object.assign({}, run, { rep: Math.max(0, (run.rep || 0) - 2) }))) * 100)}% lower).`, (run.rep || 0) > 0 ? true : 'Nobody is talking about you yet.', () => { run.rep = Math.max(0, run.rep - 2); SFX.magic(); done('Things cool off.') });
      opt('Work on your game', 'Upgrade a charm so it can be used twice, or upgrade the table for the rest of the run.', true, upgrade);
      if (!RC.has(run, 'photo')) { const cost = Math.round(Math.max(4 * RC.MAX[run.act], run.bank * .35) / 100) * 100;
        opt(`Pay toward her bills (${money(cost)})`, `A big piece of your bankroll. She gives you a photo for your wallet. <span class="price">June's Photo</span>: ${RC.RELICS.photo.desc}`, run.bank - cost >= RC.MAX[run.act] ? true : "You can't spare it.", () => { run.bank -= cost; run.relics.push('photo'); SFX.paid(); done('June\'s Photo goes in your wallet.') }) }
      w.append(btn('Just go', '', mapScreen));
    });
    const upgrade = () => sheet('<h2>Work on your game</h2><p class="dim">Pick one.</p>', sh => {
      for (const k of [...new Set(run.charms)].filter(k => !(run.plus || []).includes(k))) { const d = el('div', 'box card', `<div class="t"><span class="it c" style="font-size:14px;padding:1px 5px;border:2px solid">CHARM</span> <b style="font-weight:normal">${RC.CHARMS[k].name}+</b><div class="dim">Can be used twice. ${RC.CHARMS[k].desc}</div></div>`); d.append(btn('Upgrade', 'gold', () => { (run.plus = run.plus || []).push(k); closeSheet(); SFX.magic(); done(RC.CHARMS[k].name + ' upgraded: two uses.') })); sh.append(d) }
      for (const [k, [name, desc, cap]] of Object.entries(UPS)) { const lv = (run.up = run.up || {})[k] || 0; const d = el('div', 'box card', `<div class="t"><span class="it rl" style="font-size:14px;padding:1px 5px;border:2px solid">TABLE</span> <b style="font-weight:normal">${name} ${lv ? '(level ' + lv + ')' : ''}</b><div class="dim">${desc}</div></div>`); d.append(btn(lv >= cap ? 'Maxed' : 'Upgrade', lv >= cap ? '' : 'gold', () => { if (lv >= cap) return toast('Already maxed.'); run.up[k] = lv + 1; closeSheet(); SFX.magic(); done(name + ': level ' + (lv + 1) + '.') })); sh.append(d) }
    });
    const hk = run.act === 1 ? 2 : 5, H = (META.m.seen || []).includes('june') ? ALLY[hk] : HOSPITAL[hk]; if (first && run.act < 3 && H) story(H, show); else show();
  }
  const choose = mapScreen;
  function sit(id) {
    rd = RC.newRound(run, id); run.lastCol = id; META.sat(id); ending = false; const s = Object.assign(freshPlay(run.bank, RC.MIN), { pw: 1, cow: 1 }); /* every bet works on the come-out too */ s.lim = RC.has(run, 'oddsman') ? '4' : '2'; PLAY._.setS(s); rd.start = run.bank;
    hideScreen(); save(); render(); PLAY._.redress(); PLAY._.say(`Make ${money(rd.quota)} profit in ${rd.N} rolls`);
    const reveal = () => { const box = tableRules(); if (box.querySelector('.rule') || houseBox(rd.col.tier)) { SFX.magic(); sheet(`<h2>Tonight's table</h2><div class="dim">${rd.col.name}: ${rd.col.rule}</div>${houseBox(rd.col.tier)}`, s => { s.append(box); s.append(btn("Let's roll", 'go', closeSheet)) }) } };
    rd.hide = rd.craters.slice(); syncCraters(); if (rd.craters.length) setTimeout(() => meteors(rd.craters.slice()), 1200)
    const go = () => rd.col.bargain ? bargain(reveal) : reveal();
    if (rd.offer) offer(go); else go();
    tipK('quota'); tipK('tablemin'); if (run.charms.length) tipK('charms');
    for (const k of new Set(Object.values(rd.col.ev || {}).concat(rd.craters.length ? ['craters'] : [], rd.col.ride ? ['ride'] : []))) if (RC.TRICKS[k]) tip('trick_' + k, RC.TRICKS[k][0], RC.TRICKS[k][1]);
    if (rd.col.house) { const F = RC.FACTIONS[rd.col.house]; tip('house_' + rd.col.house, `House rule: ${F.house}`, `${F.name} own the Golden Mile tonight. At every elite and boss table: ${F.hdesc}`) }
  }
  function offer(then) { // Los Hermanos: plata o plomo
    const mm = RC.tableMax(run, rd.col); sheet.lock = true; SFX.sting();
    sheet(`<h2 style="color:#d8a01a">Plata o plomo</h2><p>${rd.col.name} slides an envelope across the felt. A man behind you clears his throat.</p><div class="box"><b style="font-weight:normal;color:#ffd24a">Plata (silver)</b><div class="dim">Take ${money(mm)} now. Your quota here goes up ${money(Math.round(mm * 1.5 / 500) * 500)}.</div></div><div class="box"><b style="font-weight:normal;color:#ff8a8a">Plomo (lead)</b><div class="dim">Refuse. One of your relics, picked at random, sits out this table. No relics? The quota goes up ${money(Math.round(mm * .5 / 500) * 500)}.</div></div>`, sh => {
      const pick = k => { const r = RC.plata(run, rd, k); sheet.lock = false; closeSheet(); PLAY._.s.bank = run.bank; PLAY.refresh && PLAY.refresh(); render(); save(); PLAY._.say(`Make ${money(rd.quota)} profit in ${rd.N} rolls`); toast(r.cash ? `+${money(r.cash)}. The quota is now ${money(rd.quota)}.` : r.relic ? `${RC.RELICS[r.relic].name} sits this one out.` : `The quota is now ${money(rd.quota)}.`); setTimeout(then, 250) };
      sh.append(btn('Plata', 'gold', () => pick('plata')), btn('Plomo', '', () => pick('plomo'))) });
  }
  function bargain(then) {
    const b = RC.bargain(run), R = RC.RELICS[b.relic], C = RC.CURSES[b.curse]; sheet.lock = true;
    sheet(`<h2>A bargain</h2><p>The Counselor slides a box across the felt.</p><div class="box"><span class="price">${R.name}</span>: ${R.desc}</div><p>"A small favour in return."</p><div class="box"><span class="neg">${C.name}</span>: ${C.desc}</div>`, s => {
      const r = el('div', 'row'); r.append(btn('Accept', 'gold grow', () => { run.relics.push(b.relic); run.curses.push(b.curse); SFX.curse(); sheet.lock = false; closeSheet(); save(); render(); then() }), btn('Decline', 'grow', () => { sheet.lock = false; closeSheet(); then() })); s.append(r) });
  }
  function payUp() { const s = S(); if (busy() || s.point || RC.profit(rd, s) < rd.quota || rd.col.ride) return; sheet(`<h2>Pay up?</h2><p>Pay ${rd.col.name} ${money(rd.quota)} and leave the table. Your bets come back to you first.</p>${RC.repGain(rd, run) ? `<p class="neg">Leaving this early gets you talked about: heat +${RC.repGain(rd, run)} (${heatText(RC.repGain(rd, run))}). Wait until after roll ${RC.cleanFrom(rd)} to leave clean.</p>` : '<p class="pos">Clean exit: no heat.</p>'}`, sh => { const r = el('div', 'row'); r.append(btn('Pay', 'gold grow', () => { closeSheet(); ending = true; finishTable() }), btn('Keep rolling', 'grow', closeSheet)); sh.append(r) }) }
  function finishTable() {
    if (!rd) return; const s = S(), bank = Math.round((s.bank + onPlay(s)) * 100) / 100, col = rd.col, reward = rd.reward, stage = run.stage, out = RC.endRound(run, rd, bank);
    rd = null; ending = false; if (out.paid && !out.ring) META.paidTable(col.id, out); PLAY._.setS(freshPlay(run.bank, RC.MIN)); render(); save(); PLAY._.redress(); syncCraters();
    screen(w => {
      const top = el('div', 'center'); top.style.marginTop = '20px'; top.append(portrait(col.face, 96)); w.append(top); const q = out.dead ? '"That\'s two. The book is closed."' : out.missed ? '"That\'s a mark in the book. Don\'t make it two."' : out.ring ? '"Pretty ring. She won\'t miss it."' : BYE[col.id]; if (q) w.append(el('div', 'box center quote', q));
      if (out.dead) { SFX.sting(); w.append(el('h2', 'center neg', 'Missed again')); w.append(btn('Continue', 'go', end)); return }
      if (out.paid && !out.ring) { SFX.paid(); w.append(el('h2', 'center', 'Paid in full'), el('div', 'box lines', `<div><span>Profit at the table</span><span class="pos">${money(out.made)}</span></div><div><span>${col.name} takes</span><span class="neg">${money(out.quota)}</span></div>${out.interest ? `<div><span>Lenny's Ledger interest</span><span class="pos">${money(out.interest)}</span></div>` : ''}<div><span>Bank</span><span>${money(run.bank)}</span></div>`)) }
      else if (out.ring) { SFX.curse(); w.append(el('h2', 'center', 'The ring'), el('p', '', `You were ${money(out.quota - out.made)} short. You slide your wedding ring across the table instead. ${col.name} pockets it.`)) }
      else if (out.missed) { SFX.curse(); w.append(el('h2', 'center neg', 'Missed'), el('p', '', `${col.name} writes something in a little book. You're Marked, and nothing lifts it. ${money(run.extra)} goes on top of your next quota. Miss again and it's over.`)) }
      if (out.finger) w.append(el('div', 'box neg center', `Kurogane honor: a token of apology. ${col.name} keeps your ${RC.RELICS[out.finger].name}.`));
      if (out.back && !out.paid) w.append(el('div', 'box center', `${RC.RELICS[out.back].name} is back in your pocket.`));
      if (run.over) return w.append(btn('Continue', 'go', end));
      if (out.pension) w.append(el('div', 'box center', '<span class="price">Pension: +◆1</span> for leaving clean.'));
      if (out.rep) tipK('heat'); if (out.marks) tipK('markers');
      if (out.rep) w.append(el('div', 'box neg center', out.rep > 1 ? 'You barely broke a sweat. Word gets around: later quotas go up.' : 'Quick work. People are starting to talk: later quotas go up a little.'));
      if (out.quest) w.append(el('div', 'box price center', out.quest));
      if (out.back && out.paid) w.append(el('div', 'box center', `${RC.RELICS[out.back].name} is back in your pocket.`));
      if (out.marks) w.append(el('div', 'box center', `<span class="price">+◆${out.marks} Markers</span> for beating ${col.tier === 'boss' ? 'the boss' : col.tier === 'elite' ? 'an elite' : 'the table'}${out.bonus === 'marks' ? ' (2 of them for doubling the quota)' : ''}. You have ◆${run.marks}.`));
      if (out.bonus === 'relic') w.append(el('div', 'box price center', '3x the quota! A bonus relic on top.'));
      w.append(btn('Continue', 'go', () => out.paid && !out.ring && !run.over ? rewardScreen(reward, col.act, stage, out.bonus === 'relic' ? 'relic' : null, out.newAct) : afterReward(stage, out.newAct)));
    });
  }
  function itemCard(it, act) {
    const d = el('div', 'box card'); let name, desc, cls, tag = '';
    if (it.type === 'charm') { name = RC.CHARMS[it.k].name; desc = RC.CHARMS[it.k].desc; cls = 'it c' } else if (it.type === 'relic') { name = RC.RELICS[it.k].name; desc = RC.RELICS[it.k].desc; cls = 'it rl'; tag = `<span class="tag">${RC.RELICS[it.k].tag}</span>` } else { name = money(it.amt); desc = 'Cash in hand.'; cls = 'it rl' }
    if (it.k && (RC.RELICS[it.k] || RC.CHARMS[it.k]) && it.k !== 'ring' && it.k !== 'photo') { const r = RC.rarOf(it.k), c = { common: '#a89cc0', uncommon: '#5ad0ff', rare: '#ff9a3a' }[r]; tag += `<span class="tag" style="border-color:${c};color:${c}">${r.toUpperCase()}</span>` }
    d.innerHTML = `<div class="t"><span class="${cls}" style="font-size:14px;padding:1px 5px;border:2px solid">${it.type.toUpperCase()}</span> ${tag}<b style="font-weight:normal">${name}</b><div class="dim" style="margin-top:4px">${desc}</div></div>`; if (act) d.append(act); return d;
  }
  function take(it) { if (it.type === 'charm') run.charms.push(it.k); else if (it.type === 'relic') run.relics.push(it.k); else run.bank += it.amt }
  // slots full: pick one of yours to throw away for the new one
  function makeRoom(it, then) {
    sheet(`<h2>Your charm slots are full</h2><p class="dim">Throw one away to take <span class="it c">${RC.CHARMS[it.k].name}</span>.</p>`, sh => {
      for (const k of run.charms) { const d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">${RC.CHARMS[k].name}${(run.plus || []).includes(k) ? '+' : ''}</b><div class="dim">${RC.CHARMS[k].desc}</div></div>`); d.append(btn('Throw away', '', () => { RC.discard(run, k); closeSheet(); then() })); sh.append(d) }
      sh.append(btn('Keep what I have', 'go', closeSheet));
    });
  }
  function rewardScreen(kind, act, stage, bonus, newAct) {
    { const pk = (RC.PRIZE[kind] || {}).pick || kind; if (pk === 'relic') tipK('relics'); if (pk === 'charm') tipK('charms') }
    const next = () => bonus ? rewardScreen(bonus, act, stage, null, newAct) : afterReward(stage, newAct);
    const items = RC.reward(run, kind, act);
    screen(w => { const pk = RC.PRIZE[kind] ? RC.PRIZE[kind].pick : kind; w.append(el('h2', '', pk === 'relic' ? 'Pick a relic' : kind === 'cash' ? 'Your cut' : 'Pick a charm'), el('p', 'dim', pk === 'relic' ? 'Relics last the rest of the run.' : kind === 'cash' ? '' : 'Charms are one use.'));
      for (const it of items) { const full = it.type === 'charm' && run.charms.length >= RC.slots(run); w.append(itemCard(it, btn(full ? 'Swap' : 'Take', 'gold', () => { const go = () => { take(it); SFX.coin(); save(); next() }; if (full) return makeRoom(it, go); go() }))) }
      w.append(btn('Skip', '', next)) });
  }
  function afterReward(stage, newAct) { const go = () => newAct && ACTS[newAct] ? story(newAct === 3 ? FAM_ACT3[run.fac] || ACTS[3] : ACTS[newAct], mapScreen) : mapScreen(); if (run.over) return end(); if (BETWEEN[stage] && !newAct) story(BETWEEN[stage], go); else go() }
  function hospital(stage) {
    story(((META.m.seen || []).includes('june') && ALLY[stage]) || HOSPITAL[stage], () => screen(w => {
      w.append(el('h2', '', 'Room 412'), el('p', '', 'Visiting hours end at nine. What do you do?'));
      const act = RC.actOf(stage), cost = RC.MAX[act], liftable = run.curses.filter(c => c !== 'marked' && c !== 'package');
      if (liftable.length) { const d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">Sit with her a while</b><div class="dim">Lifts one curse (Marked never lifts). Free.</div></div>`); d.append(btn('Stay', 'gold', () => { const k = liftable[0]; run.curses.splice(run.curses.indexOf(k), 1); SFX.magic(); toast(RC.CURSES[k].name + ' lifted.'); backRoom() })); w.append(d) }
      if (!RC.has(run, 'photo')) { const d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">Pay toward her bills (${money(cost)})</b><div class="dim">She gives you a photo for your wallet. <span class="price">June's Photo</span>: ${RC.RELICS.photo.desc}</div></div>`); d.append(btn('Pay', 'gold', () => { if (run.bank < cost) return toast("You don't have it."); run.bank -= cost; run.relics.push('photo'); SFX.coin(); backRoom() })); w.append(d) }
      w.append(btn('Kiss her goodnight and go', '', backRoom));
    }));
  }
  function backRoom() {
    tipK('shop');
    const got = RC.deliver(run); if (got) { SFX.paid(); sheet(`<h2>Delivered</h2><p>${got}</p>`) }
    save(); const shp = RC.shop(run), sold = new Set(), mk = n => '◆' + n;
    const draw = () => screen(w => {
      w.append(el('h2', '', "Lenny's back room"), el('div', 'row', `<span class="dim grow">"Markers only, kid. Cash is for the tables."</span><span class="price">${mk(run.marks || 0)}</span>`));
      for (const it of [...shp.charms, ...shp.relics]) it.cost = RC.priceOf(run, it.base, shp.act, it.type === 'charm'); shp.cleanse = RC.priceOf(run, 6, shp.act); // prices follow the Comp Card the moment you buy it
      for (const it of [...shp.charms, ...shp.relics]) { if (sold.has(it)) continue; const full = it.type === 'charm' && run.charms.length >= RC.slots(run);
        w.append(itemCard(it, btn(mk(it.cost) + (full ? ' · swap' : ''), (run.marks || 0) >= it.cost ? 'gold' : '', () => { if ((run.marks || 0) < it.cost) return toast(`You need ${mk(it.cost)}. Beat tables to earn Markers.`); const buy = () => { run.marks -= it.cost; if (it.type === 'charm') run.charms.push(it.k); else run.relics.push(it.k); sold.add(it); SFX.buy(); save(); draw() }; if (full) return makeRoom(it, buy); buy() }))) }
      if ((run.rep || 0) > 0 && !shp.greased) { const c = RC.priceOf(run, 4, shp.act), d = el('div', 'box card', `<div class="t"><b style="font-weight:normal">Grease the floor men</b><div class="dim">They stop talking about you: reputation -1 (quotas ${Math.round((RC.heatOf(run) - RC.heatOf(Object.assign({}, run, { rep: run.rep - 1 }))) * 100)}% lower). Once per visit.</div></div>`); d.append(btn(mk(c), (run.marks || 0) >= c ? 'gold' : '', () => { if ((run.marks || 0) < c) return toast(`You need ${mk(c)}.`); run.marks -= c; run.rep--; shp.greased = 1; SFX.buy(); save(); draw() })); w.append(d) }
      if (run.charms.length) { const d = el('div', 'box', `<b style="font-weight:normal">Sell a charm</b><div class="dim">Lenny buys them back at ${RC.has(run, 'pawn') ? 'full' : 'half'} price.</div>`), o = el('div', 'opts'); run.charms.forEach(k => { const v = RC.sellPrice(run, k); o.append(btn(`${RC.CHARMS[k].name} · ${mk(v)}`, 'it c', () => { RC.discard(run, k); run.marks = (run.marks || 0) + v; SFX.coin(); toast('Sold ' + RC.CHARMS[k].name + ' for ' + mk(v)); save(); draw() })) }); d.append(o); w.append(d) }
      if (run.curses.some(c => c !== 'package')) { const d = el('div', 'box', `<b style="font-weight:normal">The chapel next door</b><div class="dim">Father Ray lifts one curse for ${mk(shp.cleanse)}.</div>`); const o = el('div', 'opts'); for (const k of run.curses.filter(c => c !== 'package')) o.append(btn(RC.CURSES[k].name, '', () => { if ((run.marks || 0) < shp.cleanse) return toast(`You need ${mk(shp.cleanse)}.`); run.marks -= shp.cleanse; run.curses.splice(run.curses.indexOf(k), 1); SFX.magic(); save(); draw() })); d.append(o); w.append(d) }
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
  Object.defineProperties(api, { run: { get: () => run }, rd: { get: () => rd } }); Object.assign(api, { finishTable, sit, choose, mapScreen, title, render, backRoom, restSite, rewardScreen, help });
  return api;
})();
