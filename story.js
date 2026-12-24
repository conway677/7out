// Seven Out: story scenes. Animated 160x100 pixel-art backdrops, a dialogue box that types out,
// a speaker nameplate and portrait. STORY.play(host, panels, done, opts) where each panel is
// { s: scene, t: text, who: speaker key or face, name, title }.
var STORY = (() => {
  const W = 160, H = 100;
  // ---------- tiny 3x5 font for signs ----------
  const G = {'A': '25755', 'B': '65656', 'C': '34443', 'D': '65556', 'E': '74647', 'F': '74644', 'G': '34553', 'H': '55755', 'I': '72227', 'J': '11152', 'K': '55655', 'L': '44447', 'M': '57755', 'N': '65555', 'O': '25552', 'P': '65644', 'R': '65655', 'S': '34216', 'T': '72222', 'U': '55557', 'V': '55552', 'W': '55775', 'X': '55255', 'Y': '55222', 'Z': '71247', '0': '75557', '1': '26227', '2': '61247', '3': '61216', '4': '55711', '5': '74616', '6': '34652', '7': '71222', '8': '25252', '9': '25316', '$': '27636', ',': '00024', '.': '00002', ' ': '00000', '!': '22202', '-': '00700', '?': '71202', ':': '02020', '+': '02720', '%': '51245', '/': '11244', 'Q': '25563' };
  function text(g, s, x, y, col, k = 1) {
    g.fillStyle = col; let cx = x;
    for (const ch of s.toUpperCase()) { const c = G[ch] || G[' ']; for (let r = 0; r < 5; r++) { const bits = +c[r]; for (let b = 0; b < 3; b++) if (bits & (4 >> b)) g.fillRect(cx + b * k, y + r * k, k, k) } cx += 4 * k }
    return cx - x;
  }
  const tw = (s, k = 1) => s.length * 4 * k - k;
  // seeded noise so scenes are the same every time
  const hash = n => { n = (n << 13) ^ n; return ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 0x7fffffff };
  const P = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h) };
  function sky(g, top, bot, stars, t) {
    for (let y = 0; y < H; y++) { const k = y / H; g.fillStyle = mix(top, bot, k); g.fillRect(0, y, W, 1) }
    if (stars) for (let i = 0; i < stars; i++) { const x = hash(i) * W | 0, y = hash(i + 99) * 45 | 0, tw = Math.sin(t * 2 + i) > .6; P(g, x, y, 1, 1, tw ? '#ffffff' : '#7a7aa0') }
  }
  function mix(a, b, k) { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',') + ')' }
  function rain(g, t, n = 60, col = '#7a8ac0', x0 = 0, x1 = W, y0 = 0, y1 = H) {
    g.fillStyle = col; for (let i = 0; i < n; i++) { const x = x0 + hash(i * 7) * (x1 - x0), sp = 60 + hash(i * 3) * 40, y = y0 + ((hash(i * 11) * (y1 - y0) + t * sp) % (y1 - y0)); g.fillRect((x - (y - y0) * .15) | 0, y | 0, 1, 3) }
  }
  function bulbs(g, x, y, w, h, t, on = '#ffe27a', off = '#5a3a10') { // chasing marquee lights round a box
    let i = 0; const step = (px, py) => { P(g, px, py, 1, 1, ((i++ + Math.floor(t * 8)) % 3) ? on : off) };
    for (let px = x; px < x + w; px += 2) step(px, y); for (let py = y; py < y + h; py += 2) step(x + w - 1, py); for (let px = x + w - 1; px >= x; px -= 2) step(px, y + h - 1); for (let py = y + h - 1; py >= y; py -= 2) step(x, py);
  }

  // ---------- scenes ----------
  const SCENES = {
    hospital(g, t) { // Room 412 at night: rain on the window, the heart monitor
      P(g, 0, 0, W, H, '#1a2438'); P(g, 0, 70, W, 30, '#22304a'); for (let x = 0; x < W; x += 16) P(g, x, 70, 1, 30, '#1c2840');
      P(g, 92, 12, 54, 40, '#0a1020'); rain(g, t, 40, '#5a6a9a', 93, 145, 13, 51); if ((t % 9) < .12) P(g, 93, 13, 52, 38, '#c0c8ff');
      P(g, 92, 12, 54, 2, '#3a4a6a'); P(g, 92, 50, 54, 3, '#3a4a6a'); P(g, 118, 12, 2, 40, '#3a4a6a'); P(g, 90, 52, 58, 2, '#4a5a7a');
      P(g, 20, 58, 70, 14, '#d0d8e8'); P(g, 20, 72, 70, 4, '#8a96b0'); P(g, 22, 76, 3, 14, '#6a7690'); P(g, 85, 76, 3, 14, '#6a7690'); P(g, 18, 46, 4, 30, '#8a96b0');
      P(g, 24, 54, 16, 8, '#f0f0f8'); P(g, 28, 52, 9, 7, '#f1c79a'); P(g, 26, 50, 13, 4, '#8a2a1a'); P(g, 38, 58, 50, 6, '#9ab0d8'); P(g, 38, 57, 50, 1, '#b8c8e8');
      P(g, 100, 64, 1, 26, '#8a96b0'); P(g, 96, 63, 9, 1, '#8a96b0'); P(g, 97, 64, 6, 9, '#a0d0ff'); P(g, 99, 66, 2, 1, '#d0f0ff');
      P(g, 4, 30, 26, 18, '#2a3448'); P(g, 6, 32, 22, 13, '#04120a'); const ph = t * 24;
      for (let x = 0; x < 22; x++) { const p = (x + ph) % 22, y = p > 9 && p < 11 ? -4 : p >= 11 && p < 12 ? 3 : 0; P(g, 6 + x, 39 + y, 1, 1, x === Math.floor(ph % 22) ? '#ffffff' : '#3aff7a') }
      P(g, 13, 48, 1, 10, '#2a3448'); P(g, 60, 8, 20, 3, '#3a4a6a'); P(g, 62, 11, 16, 1, (Math.sin(t * 13) > .97) ? '#5a6a8a' : '#e8f0ff');
      text(g, '412', 140, 60, '#5a6a8a');
    },
    bills(g, t) { // kitchen table at 3 a.m.
      P(g, 0, 0, W, H, '#140c08'); const r = 70; for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) { const d = Math.hypot(x - 80, (y - 30) * 1.4); if (d < r && hash(x * 131 + y) > d / r * .9) P(g, x, y, 2, 1, '#2a1c10') }
      P(g, 0, 60, W, 40, '#4a2a18'); for (let x = 0; x < W; x += 20) P(g, x, 60, 1, 40, '#3a2010');
      P(g, 74, 4, 12, 6, '#2a4a2a'); P(g, 79, 0, 2, 4, '#1a1a1a'); P(g, 76, 10, 8, 2, '#ffe8a0');
      const env = [[24, 52, 34, 20, 0], [44, 58, 30, 18, 1], [64, 50, 36, 22, 0], [96, 56, 32, 20, 1], [56, 66, 40, 24, 0]];
      for (const [x, y, w, h, red] of env) { P(g, x + 1, y + 1, w, h, '#1a0c06'); P(g, x, y, w, h, '#e8e0cc'); P(g, x + 3, y + 3, w - 10, 1, '#8a8070'); P(g, x + 3, y + 6, w - 14, 1, '#8a8070'); if (red) { P(g, x + w - 16, y + h - 9, 14, 7, '#a01820'); text(g, 'DUE', x + w - 15, y + h - 8, '#ffd0d0') } }
      text(g, 'PAST DUE', 60, 71, '#c02028'); P(g, 58, 69, 35, 1, '#c02028'); P(g, 58, 77, 35, 1, '#c02028');
      P(g, 112, 70, 26, 22, '#2a2a30'); P(g, 114, 72, 22, 7, '#9ab08a'); const blink = Math.floor(t * 2) % 2; text(g, blink ? '212000' : '212000', 114, 73, '#1a2a1a'); for (let i = 0; i < 9; i++) P(g, 115 + (i % 3) * 7, 81 + Math.floor(i / 3) * 4, 5, 2, '#5a5a66');
      P(g, 10, 70, 12, 14, '#d8d8e0'); P(g, 22, 73, 3, 6, '#d8d8e0'); P(g, 11, 71, 10, 3, '#3a2010');
      for (let i = 0; i < 3; i++) { const y = 66 - ((t * 6 + i * 4) % 12); P(g, 14 + Math.sin(t * 2 + i) * 2, y, 1, 2, '#8a8a90') }
    },
    diner(g, t) { // Lenny's booth: neon in the window
      P(g, 0, 0, W, H, '#1a0e1a'); P(g, 0, 0, W, 54, '#0c1020'); rain(g, t, 30, '#2a3a6a', 0, W, 0, 54); for (let x = 0; x < W; x += 40) P(g, x, 0, 3, 54, '#2a1a2a');
      const fl = Math.sin(t * 17) > -.9 && (t % 5) > .2; text(g, 'EAT', 18, 12, fl ? '#ff5aa0' : '#4a1a30', 3); text(g, 'OPEN 24', 98, 18, '#5affff', 2);
      P(g, 0, 54, W, 3, '#c0c0c8'); P(g, 0, 57, W, 43, '#5a1420'); for (let y = 60; y < H; y += 6) P(g, 0, y, W, 1, '#4a0c18');
      P(g, 30, 62, 100, 8, '#d8d0b8'); P(g, 30, 70, 100, 2, '#9a9078'); P(g, 78, 72, 4, 28, '#6a6a72');
      P(g, 46, 56, 8, 7, '#e8e8f0'); P(g, 54, 58, 2, 3, '#e8e8f0'); P(g, 47, 57, 6, 2, '#3a1a08');
      for (let i = 0; i < 3; i++) { const y = 50 - ((t * 5 + i * 3) % 9); P(g, 49 + Math.sin(t * 3 + i) * 1.5, y, 1, 1, '#9a9aa8') }
      P(g, 98, 58, 18, 4, '#f0f0f0'); P(g, 100, 56, 14, 2, '#e8c070'); P(g, 104, 55, 6, 1, '#a02020');
      P(g, 4, 60, 14, 40, '#8a1c2a'); P(g, 142, 60, 14, 40, '#8a1c2a');
    },
    casino(g, t) { // the Golden Mile from the highway
      sky(g, '#05031a', '#3a1040', 40, t); for (let i = 0; i < 14; i++) { const x = i * 12, h = 10 + hash(i * 5) * 22; P(g, x, 70 - h, 11, h, '#0c0818'); for (let k = 0; k < 4; k++) if (hash(i * 31 + k) > .5) P(g, x + 2 + k * 2, 72 - h + 3, 1, 1, '#ffd27a') }
      P(g, 34, 26, 92, 46, '#1a0a28'); bulbs(g, 34, 26, 92, 46, t); P(g, 40, 32, 80, 18, '#2a0a3a');
      const c = Math.floor(t * 3) % 2 ? '#ffd24a' : '#ffe890'; text(g, 'GOLDEN', 44, 34, c, 2); text(g, 'MILE', 56, 46, '#ff4a7a', 2);
      P(g, 40, 56, 80, 10, '#0a0612'); text(g, 'CRAPS 24 HRS', 52, 58, Math.floor(t * 2) % 2 ? '#5affa0' : '#1a5a3a');
      P(g, 78, 72, 4, 8, '#2a2030'); P(g, 0, 80, W, 20, '#14121c'); for (let x = -20; x < W; x += 24) P(g, (x + t * 10) % (W + 20), 89, 12, 1, '#c0b060');
      const cx = (t * 40) % (W + 60) - 30; P(g, cx, 84, 18, 5, '#3a3a4a'); P(g, cx + 3, 81, 10, 3, '#2a2a3a'); P(g, cx + 16, 85, 2, 2, '#ffffc0'); for (let k = 0; k < 14; k++) P(g, cx + 18 + k, 85 + (k >> 2) * 0, 1, 1, 'rgba(255,255,192,' + (.4 - k * .03) + ')');
      for (let x = 0; x < W; x += 2) if (hash(x) > .4) P(g, x, 79, 1, 1, '#ffd24a');
    },
    floor(g, t) { // the casino floor: slots, a craps table, carpet
      P(g, 0, 0, W, H, '#120818'); for (let y = 52; y < H; y += 4) for (let x = (y / 4 % 2) * 4; x < W; x += 8) P(g, x, y, 4, 4, '#3a0c2a'); for (let y = 52; y < H; y += 8) for (let x = 0; x < W; x += 16) P(g, x + 2, y + 2, 2, 2, '#c08a20');
      for (let i = 0; i < 8; i++) { const x = 4 + i * 20; P(g, x, 18, 16, 32, '#2a1a3a'); P(g, x + 2, 22, 12, 10, '#0a0a14'); for (let r = 0; r < 3; r++) P(g, x + 3 + r * 4, 24 + ((Math.floor(t * 6 + i + r * 2)) % 3) * 2, 2, 2, ['#ff4a5a', '#ffd24a', '#5affa0'][(i + r) % 3]); P(g, x, 16, 16, 3, (Math.floor(t * 4) + i) % 2 ? '#ffd24a' : '#ff4a7a'); P(g, x + 6, 36, 4, 2, '#ffd24a') }
      P(g, 0, 0, W, 10, '#1a0c22'); for (let x = 6; x < W; x += 26) { P(g, x, 10, 8, 2, '#ffe8a0'); P(g, x + 2, 12, 4, 1, '#c0a060') }
      P(g, 26, 62, 108, 26, '#6a3a18'); P(g, 30, 64, 100, 22, '#0f5a2a'); P(g, 36, 70, 88, 1, '#f0f0d0'); P(g, 36, 80, 88, 1, '#f0f0d0'); text(g, 'PASS LINE', 62, 81, '#f0f0d0');
      const dx = 70 + Math.sin(t * 2) * 20; P(g, dx, 72, 3, 3, '#ff2a3a'); P(g, dx + 5, 73, 3, 3, '#ff2a3a');
      for (const [x, c] of [[24, '#2a1a10'], [44, '#3a2a4a'], [116, '#1a2a3a'], [132, '#3a1a1a']]) { P(g, x, 50, 10, 14, c); P(g, x + 2, 44, 6, 6, '#c68a58') }
    },
    office(g, t) { // the top floor: city lights, a desk, cigar smoke
      sky(g, '#020214', '#1a1030', 30, t); for (let i = 0; i < 30; i++) { const x = i * 6, h = 8 + hash(i * 3) * 30; P(g, x, 70 - h, 5, h, '#06061a'); if (hash(i + 5) > .3) for (let k = 0; k < 3; k++) if (hash(i * 9 + k + Math.floor(t / 4)) > .5) P(g, x + 1 + (k % 2) * 2, 72 - h + 2 + k * 3, 1, 1, '#ffd27a') }
      for (let x = 0; x < W; x += 40) P(g, x, 0, 3, 70, '#2a1a10'); P(g, 0, 0, W, 4, '#2a1a10');
      P(g, 0, 70, W, 30, '#4a0c14'); for (let y = 72; y < H; y += 5) P(g, 0, y, W, 1, '#3a0810');
      P(g, 30, 64, 100, 8, '#3a1e0c'); P(g, 30, 64, 100, 1, '#6a3a18'); P(g, 34, 72, 16, 22, '#2a160a'); P(g, 110, 72, 16, 22, '#2a160a');
      P(g, 64, 46, 32, 20, '#1a0a0a'); P(g, 70, 36, 20, 12, '#1a0a0a'); P(g, 74, 40, 12, 8, '#0a0404');
      P(g, 100, 58, 8, 6, '#8a6a2a'); P(g, 102, 54, 4, 4, '#c0a040'); P(g, 98, 52, 12, 2, '#ffe8a0');
      P(g, 50, 62, 6, 1, '#6a3a1a'); P(g, 56, 62, 1, 1, Math.sin(t * 5) > 0 ? '#ff7a1a' : '#c04010');
      for (let i = 0; i < 8; i++) { const k = (t * .6 + i / 8) % 1, y = 60 - k * 30, x = 56 + Math.sin(k * 7 + i) * 4 * k; P(g, x, y, 2, 1, 'rgba(180,180,190,' + (1 - k) * .7 + ')') }
    },
    street(g, t) { // wet street under a lamp
      sky(g, '#04040e', '#141028', 0, t); for (let i = 0; i < 10; i++) { const x = i * 17, h = 30 + hash(i * 13) * 30; P(g, x, 64 - h, 16, h, '#0a0a16'); for (let k = 0; k < 6; k++) if (hash(i * 17 + k) > .6) P(g, x + 3 + (k % 3) * 4, 66 - h + 4 + (k >> 1) * 6, 2, 2, '#3a3020') }
      P(g, 0, 64, W, 36, '#16141e'); P(g, 0, 64, W, 2, '#3a3646'); for (let x = 0; x < W; x += 30) P(g, x + 6, 82, 14, 1, '#6a6050');
      P(g, 118, 20, 2, 46, '#2a2a34'); P(g, 112, 18, 12, 3, '#2a2a34'); P(g, 113, 21, 10, 1, '#ffe8a0');
      g.fillStyle = 'rgba(255,232,160,.07)'; g.beginPath(); g.moveTo(113, 22); g.lineTo(123, 22); g.lineTo(140, 66); g.lineTo(96, 66); g.fill();
      for (let i = 0; i < 6; i++) { const x = 98 + i * 7, y = 70 + (i % 3) * 6; P(g, x, y, 6, 1, 'rgba(255,232,160,' + (.15 + .1 * Math.sin(t * 3 + i)) + ')') }
      P(g, 20, 56, 40, 10, '#2a2a3a'); P(g, 26, 50, 24, 7, '#22222e'); P(g, 28, 51, 9, 5, '#0a0a18'); P(g, 39, 51, 9, 5, '#0a0a18'); P(g, 24, 64, 6, 4, '#0a0a0a'); P(g, 48, 64, 6, 4, '#0a0a0a'); P(g, 58, 58, 2, 2, '#ffd0a0');
      rain(g, t, 70, '#4a5a8a');
    },
    phone(g, t) { // a text in the dark
      P(g, 0, 0, W, H, '#08060e'); for (let i = 0; i < 50; i++) P(g, hash(i) * W, hash(i + 7) * H, 1, 1, '#1a1428');
      P(g, 58, 8, 44, 88, '#1a1a22'); P(g, 60, 12, 40, 78, '#e8eef8'); P(g, 76, 9, 8, 1, '#3a3a44'); P(g, 60, 12, 40, 7, '#c8d4e8'); text(g, 'JUNE', 72, 13, '#3a4a6a');
      P(g, 63, 24, 26, 11, '#d0d4dc'); P(g, 65, 26, 20, 1, '#6a6a7a'); P(g, 65, 29, 16, 1, '#6a6a7a'); P(g, 65, 32, 12, 1, '#6a6a7a');
      P(g, 72, 40, 25, 8, '#3a8aff'); P(g, 74, 42, 19, 1, '#d0e4ff'); P(g, 74, 45, 12, 1, '#d0e4ff');
      if (Math.floor(t * 2) % 2) { P(g, 63, 54, 16, 7, '#d0d4dc'); for (let i = 0; i < 3; i++) P(g, 66 + i * 4, 57 - (Math.floor(t * 6 + i) % 2), 2, 2, '#6a6a7a') }
      g.fillStyle = 'rgba(150,180,255,.06)'; g.fillRect(40, 0, 80, H);
    },
    waiting(g, t) { waitRoom(g, t, 14) }, waiting2(g, t) { waitRoom(g, t, 15) },
    garage(g, t) { // 1998: Dad's garage, a bare bulb over a folding table with a square of green felt
      P(g, 0, 0, W, H, '#1a140e'); for (let x = 0; x < W; x += 8) for (let y = 4; y < 54; y += 8) P(g, x + 3, y + 3, 1, 1, '#2e241a');
      P(g, 112, 10, 40, 30, '#3a2c1e'); for (const [x, y, c] of [[116, 14, '#8a8a92'], [126, 12, '#a01a1a'], [136, 16, '#c8a040'], [146, 13, '#5a6a5a']]) P(g, x, y, 2, 12, c);
      P(g, 10, 18, 26, 22, '#2a3a5a'); P(g, 12, 20, 22, 18, '#0a0e18'); text(g, 'FEB', 14, 22, '#5a6a8a'); text(g, '98', 14, 30, '#c8c8d0');
      const sw = Math.sin(t * 1.3) * 3; P(g, 79, 0, 1, 14, '#4a4a4a'); P(g, 77 + sw, 14, 5, 5, '#fff2b0'); for (let r = 1; r < 5; r++) P(g, 79 + sw - r * 6, 19 + r * 2, r * 12, 1, `rgba(255,230,150,${.06})`);
      P(g, 20, 58, 120, 4, '#6a5030'); P(g, 30, 62, 3, 38, '#4a3820'); P(g, 127, 62, 3, 38, '#4a3820'); P(g, 36, 52, 88, 7, '#0f6a3a'); P(g, 36, 52, 88, 1, '#2a8a5a');
      P(g, 62 + Math.round(Math.sin(t * 2) * 2), 53, 4, 4, '#e8e8f0'); P(g, 68, 54, 4, 4, '#e8e8f0'); P(g, 63, 54, 1, 1, '#1a1a1a'); P(g, 69, 55, 1, 1, '#1a1a1a'); P(g, 70, 56, 1, 1, '#1a1a1a');
      for (let i = 0; i < 4; i++) P(g, 96 + i * 3, 54 - i, 6, 1, ['#c01a1a', '#2268b8', '#15803f', '#ece8dc'][i]);
      P(g, 50, 60, 0, 0, '#000'); P(g, 132, 70, 14, 30, '#3a2a1a'); P(g, 134, 62, 10, 10, '#c89a70'); P(g, 133, 61, 12, 3, '#4a3a2a');
      P(g, 6, 74, 10, 26, '#2a4a7a'); P(g, 7, 66, 8, 8, '#c89a70'); P(g, 6, 65, 10, 3, '#1a1010');
    },
    chapel(g, t) {
      P(g, 0, 0, W, H, '#140c10'); P(g, 60, 6, 40, 50, '#0a0408'); const cols = ['#a02030', '#2050a0', '#c0a020', '#208050'];
      for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) P(g, 62 + x * 9, 8 + y * 9, 8, 8, cols[(x + y) % 4]); P(g, 79, 8, 2, 46, '#0a0408'); P(g, 62, 26, 36, 2, '#0a0408');
      g.fillStyle = 'rgba(255,220,160,.05)'; g.beginPath(); g.moveTo(62, 54); g.lineTo(98, 54); g.lineTo(130, 100); g.lineTo(30, 100); g.fill();
      P(g, 0, 70, W, 30, '#2a1a14'); for (let i = 0; i < 9; i++) { const x = 20 + i * 14, h = 4 + (i % 3) * 3; P(g, x, 68 - h, 3, h, '#e8e0c0'); P(g, x + 1, 66 - h + (Math.sin(t * 9 + i) > 0 ? 0 : 1), 1, 2, '#ffc04a') }
    },
    dawn(g, t) { // morning at last
      sky(g, '#3a4a9a', '#ffb070', 0, t); const sy = 62 - Math.min(10, t * 1.5); for (let r = 14; r > 0; r -= 2) { g.fillStyle = r > 10 ? 'rgba(255,220,140,.3)' : '#ffe080'; g.beginPath(); g.arc(80, sy, r, 0, 7); g.fill() }
      P(g, 0, 64, W, 36, '#3a4a2a'); for (let x = 0; x < W; x += 3) P(g, x, 64 - hash(x) * 2, 2, 2, '#4a5a2a');
      P(g, 104, 46, 34, 20, '#d8c8a8'); P(g, 100, 44, 42, 3, '#8a3a2a'); P(g, 104, 38, 34, 6, '#a04a30'); P(g, 116, 54, 8, 12, '#5a3a20'); P(g, 108, 50, 6, 6, '#ffe8a0'); P(g, 128, 50, 6, 6, '#ffe8a0');
      P(g, 0, 78, W, 6, '#8a8070'); for (let i = 0; i < 3; i++) { const x = (t * 12 + i * 40) % (W + 20) - 10, y = 20 + i * 6 + Math.sin(t * 4 + i) * 2; P(g, x, y, 2, 1, '#2a2a3a'); P(g, x + 3, y, 2, 1, '#2a2a3a'); P(g, x + 2, y + 1, 1, 1, '#2a2a3a') }
    }
  };

  function waitRoom(g, t, min) { // the fourth floor waiting room, 9:14 PM
    P(g, 0, 0, W, H, '#2a3a3a'); P(g, 0, 66, W, 34, '#3a4446'); for (let x = 0; x < W; x += 10) for (let y = 66; y < H; y += 10) P(g, x + ((y / 10) % 2) * 5, y, 5, 5, '#424e50');
    P(g, 0, 0, W, 6, '#1e2a2a'); for (let x = 10; x < W; x += 50) { const on = !(x === 60 && Math.sin(t * 23) > .7); P(g, x, 6, 30, 2, on ? '#e8fff0' : '#5a6a6a') }
    P(g, 0, 40, W, 2, '#4a5a5a');
    const cx = 80, cy = 22; g.fillStyle = '#d8d8cc'; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.5; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P(g, cx + Math.sin(a) * 8.5, cy - Math.cos(a) * 8.5, 1, 1, '#1a1a1a') }
    const hand = (ang, len, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ang) * len, cy - Math.cos(ang) * len); g.stroke() };
    hand((9 + min / 60) / 12 * Math.PI * 2, 5, 1.6, '#1a1a1a'); hand(min / 60 * Math.PI * 2, 8, 1, '#1a1a1a'); const sec = min === 14 ? Math.floor(t) % 60 : Math.floor(t * 1.2) % 60; hand(sec / 60 * Math.PI * 2, 8, .6, '#c02020');
    P(g, 74, 33, 13, 1, '#6a3a3a'); text(g, min === 14 ? '9:14' : '9:15', 72, 34, '#1a2020');
    for (let i = 0; i < 5; i++) { const x = 8 + i * 15; P(g, x, 60, 12, 3, '#3a6a8a'); P(g, x, 52, 12, 8, '#2a5a7a'); P(g, x + 1, 63, 1, 7, '#2a2a2a'); P(g, x + 10, 63, 1, 7, '#2a2a2a') }
    P(g, 120, 28, 26, 42, '#8a1a1a'); P(g, 123, 32, 14, 26, '#0a1a2a'); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) P(g, 124 + c * 4, 33 + r * 6, 3, 4, ['#ffd24a', '#5ad0ff', '#ff6a5a', '#8aff8a'][(r + c) % 4]); P(g, 139, 36, 4, 8, '#2a2a2a'); P(g, 124, 62, 12, 4, '#0a0a0a');
    if (Math.floor(t * 1.5) % 2) P(g, 140, 46, 2, 1, '#5aff8a');
    P(g, 96, 56, 14, 10, '#6a5a3a'); P(g, 98, 54, 3, 3, '#d8d8e0'); P(g, 103, 55, 5, 2, '#e8e0c8');
  }
  // ---------- the player ----------
  const css = document.createElement('style'); css.textContent = `
  .sto{display:flex;flex-direction:column;justify-content:center;gap:14px;flex:1;min-height:calc(100vh - 40px);cursor:pointer;-webkit-user-select:none;user-select:none}
  .sto .scn{position:relative;border:3px solid #3a2858;box-shadow:4px 4px 0 #000;background:#000}
  .sto .scn canvas{display:block;width:100%;aspect-ratio:160/100;image-rendering:pixelated}
  .sto .ttl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:34px;color:#ffd24a;text-shadow:3px 3px 0 #6b1f2e,6px 6px 0 #000;background:rgba(0,0,0,.35);animation:stoIn .9s steps(6)}
  @keyframes stoIn{from{opacity:0;transform:scale(1.3)}to{opacity:1;transform:none}}
  .sto .dlg{position:relative;border:3px solid #f2e8d0;background:#0d0716;box-shadow:4px 4px 0 #000;padding:10px 12px 22px;min-height:132px;display:flex;gap:10px}
  .sto .dlg canvas{width:64px;height:64px;image-rendering:pixelated;border:2px solid #3a2858;background:#1e1230;flex:none}
  .sto .np{position:absolute;top:-16px;left:10px;font-size:18px;padding:1px 8px;border:2px solid;background:#0d0716}
  .sto .tx{font-size:22px;line-height:1.2;white-space:pre-wrap}.sto .tx.nar{color:#c8bce0;font-style:italic}
  .sto .nx{position:absolute;right:10px;bottom:4px;color:#ffd24a;font-size:16px;animation:stoB .6s steps(2) infinite}@keyframes stoB{50%{opacity:0}}
  .sto .bar{display:flex;justify-content:space-between;align-items:center;font-size:16px;color:#a89cc0}
  .sto .bar button{font-size:16px!important;padding:3px 10px!important}`;
  document.head.append(css);

  function play(host, panels, done, o) {
    let i = 0, timer = null, raf = 0, typing = false, full = '', shown = 0, sceneName = null, t0 = performance.now(), last = 0;
    const root = document.createElement('div'); root.className = 'sto';
    const bar = document.createElement('div'); bar.className = 'bar'; const cnt = document.createElement('span'); const skip = document.createElement('button'); skip.textContent = 'Skip ▸▸'; bar.append(cnt, skip);
    const scn = document.createElement('div'); scn.className = 'scn'; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; scn.append(cv); const g = cv.getContext('2d');
    const dlg = document.createElement('div'); dlg.className = 'dlg'; const pc = document.createElement('canvas'); pc.width = pc.height = 16; const np = document.createElement('div'); np.className = 'np'; const tx = document.createElement('div'); tx.className = 'tx'; const nx = document.createElement('div'); nx.className = 'nx'; nx.textContent = '▼';
    dlg.append(np, pc, tx, nx); root.append(bar, scn, dlg); host.append(root);
    const frame = now => { if (!root.isConnected) return; raf = requestAnimationFrame(frame); if (now - last < 66) return; last = now; const f = SCENES[sceneName] || SCENES.casino; g.imageSmoothingEnabled = false; f(g, (now - t0) / 1000) };
    raf = requestAnimationFrame(frame);
    const finish = () => { clearInterval(timer); typing = false; tx.textContent = full; nx.hidden = false };
    const finishAll = () => { clearInterval(timer); cancelAnimationFrame(raf); root.remove(); done() };
    function show() {
      if (i >= panels.length) return finishAll(); const p = panels[i++]; cnt.textContent = i + ' / ' + panels.length;
      if (p.s && p.s !== sceneName) { sceneName = p.s; t0 = performance.now() }
      scn.querySelector('.ttl')?.remove(); if (p.title) { const tt = document.createElement('div'); tt.className = 'ttl'; tt.innerHTML = p.title; scn.append(tt) }
      const sp = o.speaker(p.who); pc.hidden = !sp.face; if (sp.face) o.face(pc, sp.face); np.hidden = !sp.name; np.textContent = sp.name || ''; np.style.color = np.style.borderColor = sp.color || '#ffd24a';
      tx.className = 'tx' + (sp.face ? '' : ' nar'); full = p.t; shown = 0; tx.textContent = ''; nx.hidden = true; typing = true; clearInterval(timer);
      timer = setInterval(() => { shown += 2; tx.textContent = full.slice(0, shown); if (shown % 6 === 0 && o.blip) o.blip(); if (shown >= full.length) finish() }, 28);
    }
    root.onclick = e => { if (e.target === skip) return; if (typing) finish(); else { o.step && o.step(); show() } };
    skip.onclick = e => { e.stopPropagation(); finishAll() };
    show();
  }
  // an animated scene on its own, for event rooms
  function mount(host, name) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.style.cssText = 'display:block;width:100%;aspect-ratio:160/100;image-rendering:pixelated'; host.append(cv); const g = cv.getContext('2d'), t0 = performance.now(); let last = 0;
    const f = now => { if (!cv.isConnected) return; requestAnimationFrame(f); if (now - last < 66) return; last = now; g.imageSmoothingEnabled = false; (SCENES[name] || SCENES.casino)(g, (now - t0) / 1000) }; requestAnimationFrame(f); return cv }
  return { play, mount, SCENES, text };
})();
