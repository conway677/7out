// Chiptune sound: square and noise blips made on the fly, plus the retro win jingles and the casino ambience file.
var SFX = (() => {
  let ac = null, on = true, amb = 0, ambSrc = null, ambG = null; const bufs = {};
  try { on = localStorage.getItem('so-sound') !== '0'; amb = +(localStorage.getItem('so-amb') || 0) } catch (e) { }
  const ctx = () => { if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' } catch (e) { } ac = new (window.AudioContext || window.webkitAudioContext)() } if (ac.state !== 'running') ac.resume().catch(() => { }); return ac };
  document.addEventListener('pointerdown', () => { if (ac && ac.state !== 'running') ac.resume().catch(() => { }) }, true);
  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend().catch(() => { }) : ac.resume().catch(() => { }) });
  function tone(f, at, len, vol = .08, type = 'square', to) {
    if (!on) return; try { const c = ctx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .02) } catch (e) { }
  }
  function noise(at, len, vol = .08, hp = 1000) {
    if (!on) return; try { const c = ctx(), n = Math.max(1, c.sampleRate * len | 0), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v * (1 - i / n) } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + at) } catch (e) { }
  }
  const load = name => bufs[name] = bufs[name] || fetch(name).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => new Promise((y, n) => ctx().decodeAudioData(a, y, n))).catch(() => { delete bufs[name]; return null });
  async function file(name, vol = .5) { if (!on) return; const b = await load(name); if (!b || !on) return; const c = ctx(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g).connect(c.destination); s.start() }
  const S = {
    get on() { return on }, set on(v) { on = v; try { localStorage.setItem('so-sound', v ? '1' : '0') } catch (e) { } if (!v) ambStop(); else ambSet(amb) },
    get amb() { return amb },
    blip: () => tone(880, 0, .05, .05),
    chip: () => { tone(1320, 0, .03, .05); tone(1760, .035, .03, .04) },
    take: () => tone(660, 0, .06, .05, 'square', 330),
    rattle: len => { for (let t = 0; t < len; t += .07 + Math.random() * .05) noise(t, .03, .05 + Math.random() * .04, 2000 + Math.random() * 2000) },
    land: () => { noise(0, .06, .12, 600); noise(.09, .05, .08, 900) },
    win: big => { if (big) return file('retro-bigwin.mp3', .45); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .07, .09, .06)) },
    lose: () => { tone(330, 0, .12, .06, 'square', 220); tone(220, .12, .2, .06, 'square', 110) },
    paid: () => file('retro-win.mp3', .4),
    sting: () => { [196, 185, 175, 147].forEach((f, i) => tone(f, i * .14, .16, .07, 'sawtooth')) },
    coin: () => { tone(988, 0, .06, .05); tone(1319, .06, .14, .05) },
    buy: () => { tone(784, 0, .05, .05); tone(1047, .05, .05, .05); tone(1568, .1, .1, .05) },
    magic: () => { for (let i = 0; i < 6; i++) tone(600 + i * 180, i * .04, .06, .04, 'triangle') },
    curse: () => { tone(140, 0, .5, .07, 'sawtooth', 70); noise(.05, .3, .04, 300) },
    step: () => tone(440, 0, .04, .03)
  };
  // casino ambience under everything: 0 off, 1 low, 2 medium
  function ambStop() { if (ambSrc) { try { ambG.gain.setTargetAtTime(0, ac.currentTime, .3); const s = ambSrc; setTimeout(() => { try { s.stop() } catch (e) { } }, 1500) } catch (e) { } ambSrc = null } }
  async function ambSet(v) {
    amb = v; try { localStorage.setItem('so-amb', String(v)) } catch (e) { } if (!v || !on) return ambStop();
    if (ambSrc) { ambG.gain.setTargetAtTime([0, .011, .042][v], ac.currentTime, .3); return }
    const b = await load('casino-amb.mp3'); if (!b || ambSrc || !amb || !on) return; const c = ctx(); ambSrc = c.createBufferSource(); ambG = c.createGain(); ambSrc.buffer = b; ambSrc.loop = true; ambG.gain.value = 0; ambG.gain.setTargetAtTime([0, .011, .042][v], c.currentTime, 1); ambSrc.connect(ambG).connect(c.destination); ambSrc.start(0, Math.random() * 70);
  }
  S.ambSet = ambSet; S.wake = () => { ctx(); if (amb && on && !ambSrc) ambSet(amb) };
  return S;
})();
