// Seven Out: 32x32 pixel portraits. One spec per character; the tier (easy, hard, elite, boss)
// sets the background and frame so you can read how dangerous someone is at a glance.
var PORTRAITS = (() => {
  const SKIN = [['#f1c79a', '#d9a274', '#ffe0bc'], ['#c68a58', '#a06a3c', '#e0a874'], ['#8a5a36', '#6a4222', '#a87048'], ['#f6d8c0', '#dcb498', '#fff0e0']];
  const BG = {
    easy: { a: '#1d3836', b: '#2a4a46', frame: '#5a9a84', inner: '#0e2220' },
    hard: { a: '#3a2216', b: '#4e2e1a', frame: '#c8782a', inner: '#1e1008' },
    elite: { a: '#3a0a14', b: '#561420', frame: '#ff4a5a', inner: '#1a0408', stripes: '#6a1826' },
    boss: { a: '#14081e', b: '#2a1238', frame: '#ffd24a', inner: '#000000', rays: '#4a2a10' },
    none: { a: '#1e1230', b: '#2a1a40', frame: '#4a3a6a', inner: '#0d0716' }
  };
  const SPECS = {
    // act 1
    sal: { skin: 2, hair: 'buzz', hat: 'flat', hatCol: '#5a4a3a', suit: '#5a3e2a', tie: '#c8a040', beard: 'stubble', mouth: 'smile' },
    nicky: { skin: 0, hair: 'buzz', hairCol: '#3a2a1a', glasses: 'round', suit: '#3a5a3a', shirt: '#e8e0c8', tie: '#a02a2a', mouth: 'smirk' },
    mikey: { skin: 2, hair: 'slick', hat: 'flat', hatCol: '#3a3a4a', stache: 1, suit: '#6a5a44', shirt: '#d8d0b8', mouth: 'smile', apron: 1 },
    joey: { friendly: 1, skin: 1, hair: 'curly', suit: '#2a5aa0', shirt: '#2a5aa0', noTie: 1, chain: 1, mouth: 'smile', stripe: '#f0f0f0' },
    paulie: { skin: 1, big: 1, hair: 'bald', stache: 2, suit: '#3a3a46', tie: '#8a1a2a', mouth: 'frown', brows: 'angry' },
    tommy: { skin: 2, big: 1, hair: 'buzz', scar: 1, suit: '#141418', shirt: '#141418', noTie: 1, mouth: 'grim', brows: 'angry', knuckles: 1 },
    sid: { skin: 1, hair: 'bald', hat: 'flat', hatCol: '#4a5a3a', glasses: 'round', suit: '#4a5a3a', tie: '#c8a040', mouth: 'smirk', pencil: 1, plaid: 1 },
    gino: { skin: 0, hair: 'slick', hat: 'cap', hatCol: '#2a2a3a', glasses: 'shades', stache: 2, suit: '#2a2a3a', tie: '#3a3a4a', mouth: 'smirk', toothpick: 1, brows: 'angry' },
    tony: { skin: 1, big: 1, hair: 'slick', hairCol: '#b8b8c0', suit: '#1a1a2a', tie: '#c8a040', chain: 1, cigar: 1, mouth: 'grin', gold: 1, brows: 'angry' },
    rocco: { skin: 0, hair: 'slick', hat: 'fedora', hatCol: '#101014', band: '#3a3a44', glasses: 'shades', scar: 1, suit: '#0c0c10', tie: '#0c0c10', mouth: 'grim', toothpick: 1 },
    frankie: { skin: 0, hair: 'slick', hat: 'fedora', hatCol: '#2a2228', band: '#a01a2a', stache: 1, suit: '#22222e', pin: 1, tie: '#c01a2a', mouth: 'smirk', brows: 'angry', ring: 1 },
    // act 2
    lou: { friendly: 1, skin: 2, hair: 'pomp', hairCol: '#1a1010', suit: '#a02a6a', sparkle: 1, shirt: '#f0f0f0', tie: '#101010', bow: 1, mouth: 'grin', earring: 1 },
    dottie: { friendly: 1, skin: 0, hair: 'long', hairCol: '#a83a1a', hat: 'visor', suit: '#1a1a1a', shirt: '#f0f0f0', bow: 1, tie: '#a01a2a', mouth: 'smile', lips: 1 },
    sam: { skin: 1, hair: 'buzz', hat: 'cap', hatCol: '#c84a1a', suit: '#4a6a8a', shirt: '#4a6a8a', noTie: 1, beard: 'stubble', mouth: 'grim', patch: '#f0f0f0' },
    pinch: { skin: 0, hair: 'bald', glasses: 'round', stache: 1, suit: '#5a5a64', tie: '#3a3a44', mouth: 'frown', brows: 'angry' },
    dutch: { skin: 1, hair: 'slick', hairCol: '#b8b8c0', stache: 2, suit: '#3a2a1a', tie: '#c8a040', mouth: 'grim', brows: 'angry', badge: 1 },
    eye: { skin: 0, hair: 'buzz', glasses: 'shades', headset: 1, suit: '#14141c', tie: '#14141c', mouth: 'grim' },
    starla: { skin: 3, hair: 'long', hairCol: '#ffd27a', feather: 1, suit: '#c02a6a', gown: 1, lips: 1, earring: 1, pearls: 1, mouth: 'smile', lashes: 1 },
    count: { skin: 3, hair: 'slick', hairCol: '#101010', widow: 1, glasses: 'mono', stache: 1, suit: '#2a1a3a', cape: '#8a1a2a', tie: '#f0f0f0', bow: 1, mouth: 'smirk', brows: 'angry' },
    crew: { skin: 1, big: 1, hair: 'buzz', hat: 'hard', hatCol: '#ffc81a', beard: 'stubble', suit: '#e07020', shirt: '#3a3a44', noTie: 1, vest: 1, mouth: 'grim' },
    vance: { skin: 3, hair: 'long', hairCol: '#1a1010', glasses: 'cat', lips: 1, earring: 1, pearls: 1, suit: '#6a0a1a', gown: 1, mouth: 'smirk', lashes: 1, fem: 1 },
    // act 3
    twins: { skin: 1, hair: 'slick', hat: 'cap', hatCol: '#2a2a2a', stache: 1, suit: '#3a3a3a', tie: '#2a2a2a', mouth: 'smirk', twin: 1 },
    rudy: { skin: 0, hair: 'buzz', hat: 'chauffeur', hatCol: '#101014', glasses: 'round', suit: '#101014', tie: '#101014', mouth: 'flat', gloves: 1 },
    nonna: { friendly: 1, skin: 3, hair: 'bun', hairCol: '#d8d8d8', glasses: 'round', suit: '#6a3a5a', shawl: 1, pearls: 1, mouth: 'smile', wrinkles: 1, noTie: 1, shirt: '#6a3a5a' },
    counsel: { skin: 0, hair: 'slick', hairCol: '#b8b8c0', hat: 'fedora', hatCol: '#5a5a64', band: '#2a2a34', glasses: 'round', suit: '#3a3a4a', tie: '#5a2a6a', mouth: 'smirk', wrinkles: 1 },
    carmine: { skin: 1, hair: 'slick', hat: 'fedora', hatCol: '#2a1a1a', band: '#6a1a1a', stache: 1, scar: 1, suit: '#4a1a1a', tie: '#101010', mouth: 'grim', brows: 'angry' },
    cleaner: { skin: 0, hair: 'bald', glasses: 'shades', suit: '#0c0c10', shirt: '#0c0c10', noTie: 1, turtle: 1, mouth: 'flat' },
    sonny: { skin: 2, hair: 'slick', hat: 'fedora', hatCol: '#2a3a6a', band: '#c8a040', stache: 1, suit: '#1a2a5a', tie: '#c8a040', chain: 1, mouth: 'smirk', ring: 1 },
    widow: { skin: 3, hair: 'long', hairCol: '#101010', veil: 1, lips: 1, pearls: 1, suit: '#0c0c10', gown: 1, mouth: 'grim', lashes: 1 },
    feld: { skin: 0, hair: 'bald', hairCol: '#b8b8c0', glasses: 'round', suit: '#3a3a3a', tie: '#2a4a2a', mouth: 'frown', wrinkles: 1, pencil: 1 },
    don: { skin: 1, hair: 'slick', hairCol: '#b8b8c0', hat: 'fedora', hatCol: '#0c0c10', band: '#ffd24a', stache: 1, cigar: 1, suit: '#0c0c14', pin: 1, tie: '#7a0a1a', rose: 1, ring: 1, mouth: 'grim', brows: 'angry', wrinkles: 1 },
    // the other families' bosses
    pakhan: { skin: 0, hair: 'bald', hairCol: '#c8c8d0', hat: 'ushanka', hatCol: '#3a2e26', beard: 'full', beardCol: '#c8c8d0', suit: '#101418', shirt: '#101418', noTie: 1, turtle: 1, mouth: 'grim', brows: 'angry', scar: 1, ring: 1 },
    patron: { skin: 2, hair: 'slick', hairCol: '#101010', hat: 'cowboy', hatCol: '#e8dcc0', band: '#2a1a10', stache: 2, glasses: 'shades', suit: '#f0e8d8', shirt: '#2a1a1a', noTie: 1, chain: 1, gold: 1, mouth: 'smirk', ring: 1 },
    mickey: { skin: 0, hair: 'slick', hairCol: '#c0501a', hat: 'flat', hatCol: '#2a4a2a', beard: 'full', beardCol: '#c0501a', freckles: 1, suit: '#3a3a2a', shirt: '#d8d0b8', noTie: 1, vest: 1, mouth: 'grin', brows: 'angry', scar: 1 },
    oyabun: { skin: 1, hair: 'slick', hairCol: '#9a9aa8', glasses: 'round', suit: '#0c0c10', shirt: '#0c0c10', noTie: 1, kimono: 1, mouth: 'flat', brows: 'angry', wrinkles: 1, tattoo: 1 },
    // the people in your life
    dad: { friendly: 1, skin: 0, hair: 'slick', hairCol: '#5a4a3a', glasses: 'round', stache: 1, suit: '#6a4a2a', shirt: '#d8c8a8', noTie: 1, vest: 1, mouth: 'smile', wrinkles: 1, beard: 'stubble' },
    june: { skin: 0, hair: 'long', hairCol: '#8a2a1a', suit: '#9ab0d8', shirt: '#9ab0d8', noTie: 1, gown: 1, mouth: 'smile', lashes: 1 },
    lenny: { skin: 1, hair: 'slick', hat: 'flat', hatCol: '#4a3a2a', stache: 1, suit: '#5a3a1a', shirt: '#d8c8a8', noTie: 1, mouth: 'smirk', beard: 'stubble' },
    you: { skin: 0, hair: 'slick', hairCol: '#2a1a12', suit: '#3a4a6a', shirt: '#e8e8f0', noTie: 1, mouth: 'flat', beard: 'stubble' },
    paulie_end: null
  };

  function draw(c, f, tier) {
    c.width = c.height = 32; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 32, 32);
    const P = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h) };
    const T = BG[tier] || BG.none, sk = SKIN[f.skin || 0], hairCol = f.hairCol || (f.grey ? '#b8b8c0' : '#2a1a12');
    const men = f.friendly ? 0 : ({ easy: 1, hard: 2, elite: 3, boss: 4 }[tier] || 0);
    if (men && f.mouth === 'smile') f = Object.assign({}, f, { mouth: men >= 3 ? 'sneer' : 'smirk' }); if (men >= 2 && !f.brows && !f.fem) f = Object.assign({}, f, { brows: 'angry' });
    // background by tier
    for (let y = 0; y < 32; y++) P(0, y, y < 16 ? T.a : T.b, 32, 1);
    if (T.stripes) for (let i = -32; i < 32; i += 6) for (let k = 0; k < 32; k++) { const x = i + k; if (x >= 0 && x < 32 && k % 1 === 0) P(x, k, T.stripes) }
    if (T.rays) for (let a = 0; a < 12; a++) { const an = a / 12 * Math.PI * 2; for (let r = 4; r < 22; r++) P(16 + Math.cos(an) * r, 14 + Math.sin(an) * r, T.rays) }
    const W = f.big ? 8 : 9, E = f.big ? 23 : 22; // head left/right edges
    // body: suit, lapels, shirt, tie
    const suit = f.suit || '#2a2a34', dark = shade(suit, -.35), light = shade(suit, .25);
    P(4, 25, suit, 24, 7); P(6, 24, suit, 20, 1); P(4, 25, light, 1, 7); P(27, 25, dark, 1, 7);
    if (f.cape) { P(2, 24, f.cape, 3, 8); P(27, 24, f.cape, 3, 8) }
    if (f.plaid) for (let x = 5; x < 27; x += 3) P(x, 25, dark, 1, 7);
    if (f.pin) for (let x = 6; x < 27; x += 3) for (let y = 25; y < 32; y += 2) P(x, y, light);
    if (f.sparkle) for (let i = 0; i < 9; i++) P(5 + (i * 7) % 22, 25 + (i * 3) % 7, '#ffd0f0');
    if (f.vest) { P(9, 25, '#ffe04a', 2, 7); P(21, 25, '#ffe04a', 2, 7) }
    if (f.apron) P(10, 26, '#e8e0c8', 12, 6);
    if (f.gown) { P(10, 24, sk[0], 12, 2); P(8, 26, suit, 16, 6) }
    else if (f.turtle) P(12, 22, suit, 8, 3);
    else if (f.shawl) { P(5, 24, '#8a5a7a', 22, 3); for (let x = 6; x < 26; x += 2) P(x, 27, '#8a5a7a') }
    else { const sh = f.shirt || '#e8e4dc'; P(13, 24, sh, 6, 8); P(12, 24, dark, 1, 4); P(19, 24, dark, 1, 4); P(11, 25, light, 2, 3); P(19, 25, light, 2, 3);
      if (!f.noTie) { if (f.bow) { P(14, 24, f.tie || '#101010', 4, 2); P(15, 24, shade(f.tie || '#101010', .3), 2, 1) } else { P(15, 24, f.tie || '#8a1a2a', 2, 1); P(15, 25, f.tie || '#8a1a2a', 2, 6); P(15, 26, shade(f.tie || '#8a1a2a', .3), 1, 4) } } }
    if (f.stripe) { P(5, 27, f.stripe, 6, 1); P(21, 27, f.stripe, 6, 1) }
    if (f.patch) P(20, 27, f.patch, 4, 2);
    if (f.badge) { P(8, 27, '#ffd24a', 2, 2) }
    if (f.rose) { P(9, 26, '#d01a2a', 2, 2); P(9, 28, '#2a6a2a') }
    if (f.chain) for (let x = 11; x <= 20; x++) P(x, 24 + (x > 13 && x < 18 ? 1 : 0), '#ffd24a');
    if (f.pearls) for (let x = 11; x <= 20; x += 2) P(x, 23 + (x > 12 && x < 19 ? 1 : 0), '#f8f4ec');
    if (f.knuckles) { P(4, 29, '#c8c8d0', 4, 2); P(24, 29, '#c8c8d0', 4, 2) }
    if (f.gloves) { P(4, 30, '#f0f0f0', 3, 2); P(25, 30, '#f0f0f0', 3, 2) }
    // neck and head with shading
    P(13, 20, sk[1], 6, 4); P(13, 20, sk[0], 4, 3);
    P(W, 8, sk[0], E - W + 1, 12); P(W + 1, 7, sk[0], E - W - 1, 1); P(W + 1, 20, sk[0], E - W - 1, 1); P(W + 2, 21, sk[0], E - W - 3, 1);
    P(E - 1, 9, sk[1], 2, 11); P(E - 2, 18, sk[1], 2, 3); P(W + 1, 15, sk[2], 2, 2); // shadow side, cheek highlight
    P(W - 1, 12, sk[0], 1, 4); P(E + 1, 12, sk[1], 1, 4); P(W - 1, 13, sk[1]); // ears
    if (f.earring) { P(W - 1, 16, '#ffd24a'); P(E + 1, 16, '#ffd24a') }
    if (f.wrinkles) { P(W + 2, 10, sk[1], 3, 1); P(E - 4, 10, sk[1], 3, 1); P(W + 2, 18, sk[1]); P(E - 2, 18, sk[1]) }
    // hair
    const hd = shade(hairCol, -.3);
    if (f.hair === 'slick') { P(W, 5, hairCol, E - W + 1, 4); P(W - 1, 7, hairCol, 1, 5); P(E + 1, 7, hd, 1, 4); P(W + 3, 5, shade(hairCol, .35), 5, 1) }
    else if (f.hair === 'buzz') { P(W, 6, hairCol, E - W + 1, 2); P(W, 8, hairCol, 1, 3); P(E, 8, hd, 1, 3) }
    else if (f.hair === 'bald') { P(W, 10, hairCol, 1, 5); P(E, 10, hd, 1, 5); P(W + 4, 8, sk[2], 4, 1) }
    else if (f.hair === 'curly') { for (let x = W - 1; x <= E + 1; x += 2) { P(x, 4, hairCol, 2, 2); P(x + 1, 6, hd, 1, 2) } P(W - 1, 8, hairCol, 1, 4); P(E + 1, 8, hd, 1, 4) }
    else if (f.hair === 'pomp') { P(W, 3, hairCol, E - W + 1, 5); P(W + 2, 1, hairCol, E - W - 3, 2); P(W + 4, 2, shade(hairCol, .5), 4, 1) }
    else if (f.hair === 'long') { P(W - 2, 5, hairCol, E - W + 5, 4); P(W - 2, 9, hairCol, 2, 15); P(E + 1, 9, hd, 2, 15); P(W, 5, hairCol, E - W + 1, 3); if (f.widow) P(15, 8, hairCol, 2, 1) }
    else if (f.hair === 'bun') { P(W, 5, hairCol, E - W + 1, 4); P(13, 1, hairCol, 6, 4); P(14, 2, shade(hairCol, .3), 2, 1); P(W - 1, 7, hairCol, 1, 5) }
    if (f.widow && f.hair === 'slick') P(15, 9, hairCol, 2, 1);
    // hats
    const hc = f.hatCol || '#2a2228';
    if (f.hat === 'fedora') { P(W - 3, 7, shade(hc, -.2), E - W + 7, 2); P(W, 2, hc, E - W + 1, 5); P(W + 1, 1, hc, E - W - 1, 1); P(15, 1, shade(hc, -.3), 2, 2); P(W, 6, f.band || '#8a1a2a', E - W + 1, 1); P(W + 1, 2, shade(hc, .3), 3, 1) }
    if (f.hat === 'cap') { P(W, 3, hc, E - W + 1, 4); P(W + 1, 2, hc, E - W - 1, 1); P(E - 1, 6, shade(hc, -.3), 6, 2); P(W + 2, 3, shade(hc, .3), 2, 1) }
    if (f.hat === 'flat') { P(W - 1, 4, hc, E - W + 3, 4); P(W, 3, hc, E - W, 1); P(W - 1, 7, shade(hc, -.3), E - W + 4, 1); P(W + 3, 4, shade(hc, .25), 5, 1) }
    if (f.hat === 'hard') { P(W - 2, 6, shade(hc, -.25), E - W + 5, 2); P(W, 2, hc, E - W + 1, 4); P(W + 2, 1, hc, E - W - 3, 1); P(15, 2, shade(hc, .35), 2, 4) }
    if (f.hat === 'visor') { P(W - 1, 6, '#1a8a4a', E - W + 3, 2); P(W - 1, 8, 'rgba(60,220,120,.45)', E - W + 3, 2) }
    if (f.hat === 'ushanka') { P(W - 2, 2, hc, E - W + 5, 6); P(W - 3, 7, shade(hc, .25), 3, 8); P(E + 1, 7, shade(hc, .25), 3, 8); P(W - 1, 6, shade(hc, .3), E - W + 3, 2); P(W + 2, 3, shade(hc, .2), 4, 1) }
    if (f.hat === 'cowboy') { P(W - 5, 7, hc, E - W + 11, 2); P(W - 6, 6, hc, 2, 1); P(E + 5, 6, hc, 2, 1); P(W, 2, hc, E - W + 1, 5); P(15, 2, shade(hc, -.3), 2, 2); P(W, 6, f.band || '#2a1a10', E - W + 1, 1) }
    if (f.hat === 'chauffeur') { P(W - 1, 3, hc, E - W + 3, 4); P(W - 1, 7, '#000', E - W + 3, 1); P(W + 1, 8, '#1a1a1a', E - W - 1, 1); P(15, 4, '#c8a040', 2, 2) }
    if (f.feather) { P(E - 2, 0, '#f0f0f0', 2, 6); P(E, 1, '#ffb0d0', 1, 4) }
    if (f.veil) { for (let y = 5; y < 18; y++) for (let x = W - 1; x <= E + 1; x++) if ((x + y) % 2 === 0) P(x, y, 'rgba(0,0,0,.55)'); P(W - 3, 5, '#0c0c10', E - W + 7, 2) }
    if (f.headset) { P(W - 2, 10, '#2a2a2a', 2, 6); P(W - 2, 16, '#2a2a2a', 1, 4); P(W - 1, 19, '#3a3a3a', 4, 1) }
    // brows, eyes
    const ang = f.brows === 'angry'; const bc = shade(hairCol, -.1);
    if (ang) { P(10, 11, bc, 4, 1); P(13, 12, bc, 2, 1); P(18, 11, bc, 4, 1); P(17, 12, bc, 2, 1); if (men >= 3) { P(10, 10, bc, 3, 1); P(19, 10, bc, 3, 1) } } else { P(11, 11, bc, 3, 1); P(18, 11, bc, 3, 1) }
    if (f.glasses === 'shades') { P(10, 12, '#08080c', 5, 3); P(17, 12, '#08080c', 5, 3); P(15, 13, '#08080c', 2, 1); P(11, 12, '#5a5a7a', 1, 1); P(18, 12, '#5a5a7a', 1, 1) }
    else {
      if (men) { P(10, 12, shade(sk[1], -.25), 5, 1); P(17, 12, shade(sk[1], -.25), 5, 1); P(10, 15, shade(sk[1], -.1), 5, 1); P(17, 15, shade(sk[1], -.1), 5, 1) }
      if (men >= 2) { P(11, 13, '#e8e0d0', 3, 1); P(18, 13, '#e8e0d0', 3, 1); P(12, 13, '#101018', 2, 1); P(19, 13, '#101018', 2, 1); P(11, 14, shade(sk[1], -.2), 3, 1); P(18, 14, shade(sk[1], -.2), 3, 1); if (men >= 4) { P(13, 13, '#ff2a2a'); P(20, 13, '#ff2a2a') } }
      else { P(11, 13, '#f0f0f0', 3, 2); P(18, 13, '#f0f0f0', 3, 2); P(12, 13, '#1a1a24', 2, 2); P(19, 13, '#1a1a24', 2, 2); P(12, 13, '#ffffff'); P(19, 13, '#ffffff') }
      if (f.lashes) { P(10, 12, '#101010', 1, 1); P(21, 12, '#101010', 1, 1) }
      if (f.glasses === 'round') { g.strokeStyle = '#d8d8e8'; g.lineWidth = 1; g.strokeRect(10.5, 11.5, 4, 4); g.strokeRect(17.5, 11.5, 4, 4); P(15, 13, '#d8d8e8', 2, 1) }
      if (f.glasses === 'cat') { P(10, 12, '#a01a2a', 5, 1); P(17, 12, '#a01a2a', 5, 1); P(9, 11, '#a01a2a'); P(22, 11, '#a01a2a'); P(10, 15, '#a01a2a', 5, 1); P(17, 15, '#a01a2a', 5, 1) }
      if (f.glasses === 'mono') { g.strokeStyle = '#ffd24a'; g.lineWidth = 1; g.beginPath(); g.arc(19.5, 13.5, 2.6, 0, 7); g.stroke(); P(22, 15, '#ffd24a', 1, 6) }
    }
    if (f.scar) { P(20, 10, '#e07070', 1, 7); P(19, 12, '#e07070'); P(21, 14, '#e07070') }
    // nose
    P(15, 14, sk[1], 2, 3); P(16, 16, shade(sk[1], -.15), 2, 1); P(15, 14, sk[2]);
    // beard and moustache
    const fh = f.hairCol && f.hair !== 'bald' ? hairCol : '#2a1a12';
    if (f.beard === 'full') { const bc = f.beardCol || hairCol; P(W, 16, bc, E - W + 1, 6); P(W + 1, 22, bc, E - W - 1, 2); P(W + 3, 24, shade(bc, -.3), E - W - 5, 1); P(W + 4, 18, 'rgba(0,0,0,.35)', E - W - 7, 1) }
    if (f.freckles) for (const [x, y] of [[W + 2, 14], [W + 4, 15], [E - 2, 14], [E - 4, 15], [W + 3, 13]]) P(x, y, 'rgba(160,70,30,.75)');
    if (f.tattoo) { P(W - 1, 24, '#1a3a8a', 2, 3); P(E, 24, '#8a1a1a', 2, 3); P(W, 25, '#3a6ad8', 1, 1) }
    if (f.kimono) { P(10, 25, '#e8e8f0', 2, 7); P(20, 25, '#e8e8f0', 2, 7); P(12, 27, '#7a0a1a', 8, 1) }
    if (f.beard === 'stubble') for (let x = W + 2; x <= E - 2; x++) for (let y = 17; y <= 21; y++) if ((x * 3 + y) % 3 === 0) P(x, y, 'rgba(40,24,16,.45)');
    if (f.stache === 1) P(13, 17, fh, 6, 1);
    if (f.stache === 2) { P(12, 17, fh, 8, 1); P(11, 18, fh, 1, 1); P(20, 18, fh, 1, 1); P(13, 18, fh, 1, 1); P(18, 18, fh, 1, 1) }
    // mouth
    const lip = f.lips ? '#c01a3a' : '#7a2a2a';
    const m = f.mouth || 'flat';
    if (m === 'smile') { P(13, 19, lip, 6, 1); P(12, 18, lip); P(19, 18, lip) }
    else if (m === 'grin') { P(12, 19, '#f0f0f0', 8, 1); P(12, 18, lip, 8, 1); P(12, 20, lip, 8, 1); if (f.gold) P(17, 19, '#ffd24a', 1, 1) }
    else if (m === 'smirk') { P(14, 19, lip, 5, 1); P(19, 18, lip) }
    else if (m === 'frown') { P(13, 19, lip, 6, 1); P(12, 20, lip); P(19, 20, lip) }
    else if (m === 'grim') { P(13, 19, shade(lip, -.25), 6, 1) }
    else if (m === 'sneer') { P(13, 19, shade(lip, -.2), 6, 1); P(17, 18, shade(lip, -.2), 2, 1); P(18, 18, '#e8e0d0') }
    else P(14, 19, lip, 4, 1);
    if (f.cigar) { P(18, 19, '#6a3a1a', 6, 2); P(24, 19, '#c0c0c0'); P(24, 20, '#ff7a1a'); P(25, 17, 'rgba(200,200,210,.6)'); P(26, 15, 'rgba(200,200,210,.4)'); P(25, 13, 'rgba(200,200,210,.25)') }
    if (f.toothpick) P(19, 19, '#e8d090', 5, 1);
    if (f.pencil) { P(E + 1, 8, '#ffd24a', 1, 5); P(E + 1, 7, '#f0a0a0') }
    if (f.twin) { P(1, 9, shade(sk[0], -.2), 5, 11); P(1, 6, hc || hairCol, 6, 3); P(2, 13, '#1a1a24'); P(4, 13, '#1a1a24'); P(2, 17, fh, 3, 1) }
    if (men >= 2) { g.fillStyle = `rgba(0,0,0,${.08 * men})`; g.fillRect(W, 7, E - W + 1, 5); g.fillRect(16, 7, E - 15, 15) }
    if (men) { g.fillStyle = 'rgba(0,0,0,.35)'; for (const [x, y] of [[1, 1], [27, 1], [1, 27], [27, 27]]) g.fillRect(x, y, 4, 4); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(1, 1, 30, 2); g.fillRect(1, 1, 2, 30); g.fillRect(29, 1, 2, 30) }
    // frame by tier
    g.fillStyle = T.frame; g.fillRect(0, 0, 32, 1); g.fillRect(0, 31, 32, 1); g.fillRect(0, 0, 1, 32); g.fillRect(31, 0, 1, 32);
    if (tier === 'elite' || tier === 'boss') { g.fillRect(1, 1, 30, 1); g.fillRect(1, 30, 30, 1); g.fillRect(1, 1, 1, 30); g.fillRect(30, 1, 1, 30) }
    if (tier === 'boss') for (const [x, y] of [[0, 0], [29, 0], [0, 29], [29, 29]]) { P(x, y, '#ffd24a', 3, 3); P(x + 1, y + 1, '#d01a3a') }
    if (tier === 'elite') for (const [x, y] of [[1, 1], [29, 1], [1, 29], [29, 29]]) P(x, y, '#ffe0e0', 2, 2);
  }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + ((1 << 24) + (f(r) << 16) + (f(gg) << 8) + f(b)).toString(16).slice(1) }
  return { draw, SPECS };
})();
