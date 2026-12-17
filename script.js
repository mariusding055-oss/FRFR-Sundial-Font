(() => {
  const $ = s => document.querySelector(s);
  const view = $('#view'), map = $('#map'), dialSvg = $('#dialsvg'), pillar = $('#pillar');
  const sunWrap = $('#sunwrap'), sunB = $('#sunb');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const NS = 'http://www.w3.org/2000/svg';

  const TILT = 30 * Math.PI / 180, PD = 1600, SUNH = 80;
  const ZW = 1000, ZH = 700, GAP = 420, M = 280;
  const WH = 620, WY = M;
  const ZX = M, ZY = [WY + WH + GAP, WY + WH + GAP + ZH + GAP, WY + WH + GAP + 2 * (ZH + GAP)];
  const MW = M * 2 + ZW, MH = M * 2 + WH + GAP + 3 * ZH + 2 * GAP;
  const CW = 1.15, CH = 1.42, FAR = 1150;
  map.style.width = MW + 'px';
  map.style.height = MH + 'px';

  let k = 1, zoom = 1;
  const cam = { x: ZX + ZW / 2, y: ZY[1] + ZH / 2 };
  const sunP = { x: ZX + ZW - 90, y: ZY[1] + ZH - 60 };
  const SUN0 = { ...sunP }, CAM0 = { ...cam };

  const inv = (X, Y) => {
    Y = Math.max(Y, -PD * Math.cos(TILT) / Math.sin(TILT) * 0.9);
    const y = Y / (Math.cos(TILT) + Y * Math.sin(TILT) / PD);
    return { x: X * (PD - y * Math.sin(TILT)) / PD, y };
  };
  const toPlane = (cx, cy) => {
    const u = inv(cx - innerWidth / 2, cy - innerHeight / 2);
    return { x: u.x / k + cam.x, y: u.y / k + cam.y };
  };

  function place() {
    const vw = innerWidth, vh = innerHeight;
    const hud = hudPad();
    k = Math.max(0.5, Math.min(1, (vw - hud * 2) / (ZW + 80), (vh - hud * 2) / (ZH + 80))) * zoom;
    cam.x = clamp(cam.x, ZX, ZX + ZW);
    cam.y = clamp(cam.y, WY, ZY[2] + ZH);
    map.style.transform = `translate(${vw / 2}px,${vh / 2}px) rotateX(${TILT * 180 / Math.PI}deg) scale(${k}) translate(${-cam.x}px,${-cam.y}px)`;
  }

  (function buildSun() {
    const N = 21, C = 10, R = 5.7, B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    const L = (() => { const v = [-0.55, -0.65, 0.52], n = Math.hypot(...v); return v.map(a => a / n); })();
    let body = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const px = (x + 0.5 - (C + 0.5)) / R, py = (y + 0.5 - (C + 0.5)) / R, r = Math.hypot(px, py);
      if (r > 1) continue;
      const nz = Math.sqrt(1 - r * r), I = Math.max(0, px * L[0] + py * L[1] + nz * L[2]);
      const dark = r > 0.82 || I < (B[y % 4][x % 4] + 0.5) / 16 * 0.92;
      body += `<rect x="${x}" y="${y}" width="1" height="1" fill="${dark ? '#000' : '#f6f1e4'}"/>`;
    }
    const rays = [
      [0, -1, [[C, 1], [C, 2]]], [0, 1, [[C, 18], [C, 19]]], [-1, 0, [[1, C], [2, C]]], [1, 0, [[18, C], [19, C]]],
      [-1, -1, [[3, 3], [4, 4]]], [1, -1, [[17, 3], [16, 4]]], [-1, 1, [[3, 17], [4, 16]]], [1, 1, [[17, 17], [16, 16]]]];
    let rs = '';
    rays.forEach(([dx, dy, cells], i) => {
      rs += `<g class="ray${i > 3 ? ' diag' : ''}" style="--dx:${dx}px;--dy:${dy}px" fill="#000">` +
        cells.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join('') + '</g>';
    });
    sunB.innerHTML = `<svg viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" aria-hidden="true">${rs}<g>${body}</g></svg>`;
    sunB.style.transform = `translateZ(${SUNH}px) rotateX(${-TILT * 180 / Math.PI}deg)`;
  })();

  const layer = (el, x, y, w, h) => { Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); };

  function shadeOne(el) {
    const d = Math.hypot(el._x - sunP.x, el._y - sunP.y);
    el.style.setProperty('--wd', Math.round(clamp(d / FAR) * 100));
    el.style.setProperty('--wg', Math.round(clamp(0.5 + (el._y - sunP.y) / FAR) * 100));
  }
  function addGlyph(text, size, x, y, delay = 0, fixed = false) {
    const el = document.createElement('span');
    el.className = 'g' + (text.length > 1 ? ' two' : '') + (fixed ? ' fixed' : '');
    el.textContent = text;
    el.style.fontSize = size + 'px';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el._x = x; el._y = y;
    map.insertBefore(el, sunWrap);
    shadeOne(el);
    el.animate(
      [{ transform: 'translate(-50%,-50%) translateZ(2px) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) translateZ(2px) scale(1)', opacity: 1 }],
      { duration: 260, delay, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' });
    return el;
  }

  const D = { cx: ZX + ZW / 2, cy: ZY[1] + ZH / 2, R: 290, ring: 225, orbit: 410, px: 9 };
  layer(dialSvg, ZX, ZY[1], ZW, ZH);
  dialSvg.setAttribute('viewBox', `0 0 ${ZW} ${ZH}`);
  dialSvg.innerHTML = `<circle class="orbit" cx="${ZW / 2}" cy="${ZH / 2}" r="${D.orbit}"/>
    <circle class="plate" cx="${ZW / 2}" cy="${ZH / 2}" r="${D.ring}"/><g class="shadow"></g>
    <rect class="base" x="${ZW / 2 - D.px}" y="${ZH / 2 - D.px}" width="${D.px * 2}" height="${D.px * 2}"/>`;
  layer(pillar, D.cx - 9, D.cy - 150, 18, 150);
  pillar.style.width = ''; pillar.style.height = '';
  for (let h = 1; h <= 12; h++) {
    const a = h / 12 * Math.PI * 2 - Math.PI / 2;
    addGlyph(String(h), 62, D.cx + Math.cos(a) * D.R, D.cy + Math.sin(a) * D.R, h * 40, true);
  }
  function shadeDial() {
    let dx = D.cx - sunP.x, dy = D.cy - sunP.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    const L = D.ring * (0.35 + 0.6 * clamp(d / FAR * 1.3));
    const px = D.px, seen = new Set(), ox = ZW / 2, oy = ZH / 2;
    let r = '';
    const cell = (gx, gy) => {
      const key = gx + ',' + gy;
      if (seen.has(key)) return; seen.add(key);
      r += `<rect x="${ox + (gx - 0.5) * px}" y="${oy + (gy - 0.5) * px}" width="${px}" height="${px}"/>`;
    };
    for (let t = px; t <= L; t += px * 0.5) {
      const x = dx * t / px, y = dy * t / px;
      cell(Math.round(x), Math.round(y));
      if (t < L / 3) cell(Math.round(x - dy * 0.9), Math.round(y + dx * 0.9));
    }
    dialSvg.querySelector('.shadow').innerHTML = r;
    dialSvg.querySelector('.orbit').classList.toggle('on', !!orbit || (drag && drag.mode === 'sun' && nearDial()));
  }
  const nearDial = () => {
    const d = Math.hypot(sunP.x - D.cx, sunP.y - D.cy);
    return d > D.R * 0.6 && d < D.orbit + 260;
  };

  function light() {
    sunWrap.style.left = sunP.x + 'px';
    sunWrap.style.top = sunP.y + 'px';
    map.querySelectorAll('.g').forEach(shadeOne);
    shadeDial();
  }

  let orbit = null;
  function maybeOrbit() {
    if (!nearDial()) return;
    orbit = { a: Math.atan2(sunP.y - D.cy, sunP.x - D.cx), t: performance.now() };
    requestAnimationFrame(stepOrbit);
  }
  function stepOrbit(now) {
    if (!orbit) return;
    orbit.a += (now - orbit.t) / 24000 * Math.PI * 2; orbit.t = now;
    sunP.x = D.cx + Math.cos(orbit.a) * D.orbit;
    sunP.y = D.cy + Math.sin(orbit.a) * D.orbit;
    light();
    requestAnimationFrame(stepOrbit);
  }
  const stopOrbit = () => { orbit = null; };

  const P = { x0: ZX, y0: ZY[0], items: [] };
  let caret = { col: 0, row: 0 }, lastLetter = '';
  const pickLetter = () => String.fromCharCode(65 + Math.floor(Math.random() * 26));
  function clearPlay() {
    P.items.forEach(el => el.remove());
    P.items = []; caret = { col: 0, row: 0 };
  }
  function fill(ch) {
    clearPlay();
    if (!ch) do { ch = pickLetter(); } while (ch === lastLetter);
    lastLetter = ch;
    const size = 64, m = 24, gw = size * 1.1, gh = size * 1.4;
    const cols = Math.floor((ZW - 2 * m - gw) / (size * CW)) + 1;
    const rows = Math.floor((ZH - 2 * m - gh) / (size * CH)) + 1;
    const sx = (ZW - 2 * m - gw) / (cols - 1), sy = (ZH - 2 * m - gh) / (rows - 1);
    const cx = (cols - 1) / 2, cy = (rows - 1) / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++)
      P.items.push(addGlyph(ch, size, P.x0 + m + gw / 2 + i * sx, P.y0 + m + gh / 2 + j * sy, Math.hypot(i - cx, j - cy) * 40));
  }
  function typeLetter(ch) {
    const size = 72, sx = size * CW, sy = size * CH * 1.2, m = 50;
    const cols = Math.floor((ZW - m * 2) / sx) + 1, rows = Math.floor((ZH - m * 2) / sy) + 1;
    if (caret.col >= cols) { caret.col = 0; caret.row++; }
    if (caret.row >= rows) caret.row = 0;
    if (ch !== ' ') P.items.push(addGlyph(ch, size, P.x0 + m + caret.col * sx, P.y0 + m + caret.row * sy));
    caret.col++;
  }
  function backspace() {
    const el = P.items.pop();
    if (el) el.remove();
    caret.col = Math.max(0, caret.col - 1);
  }

  let big = null;
  function showBig(ch) {
    if (big) big.remove();
    big = addGlyph(ch, 400, ZX + ZW / 2, ZY[2] + ZH / 2, 0, true);
  }

  const pulse = () => sunB.animate(
    [{ scale: 1 }, { scale: 0.78 }, { scale: 1 }], { duration: 280, easing: 'ease-in-out' });
  const PIX = {
    '?': '..#####..|.##...##.|.##...##.|......##.|....###..|...##....|...##....|.........|...##....',
    'x': '##.....##|###...###|.###.###.|..#####..|...###...|..#####..|.###.###.|###...###|##.....##' };
  const pixSVG = pix => {
    const rows = pix.split('|');
    let r = '';
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }));
    return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">${r}</svg>`;
  };
  const hudEl = $('#hud');
  const hudPad = () => innerWidth < 761 ? 46 : 64;
  function key(ch, aria, onClick, pix) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'key'; b.dataset.ch = ch;
    b.setAttribute('aria-label', aria);
    if (pix) b.innerHTML = pixSVG(pix);
    else { const s = document.createElement('span'); s.textContent = ch; b.appendChild(s); }
    b.addEventListener('click', onClick);
    hudEl.appendChild(b);
    return b;
  }
  const both = ch => { pulse(); fill(ch); showBig(ch); };
  const SPK_ON = '...#.....|..##...#.|####.#..#|####..#.#|####..#.#|####.#..#|..##...#.|...#.....|.........';
  const SPK_OFF = '...#.....|..##.....|####.#..#|####..##.|####..##.|####.#..#|..##.....|...#.....|.........';
  const soundBtn = document.createElement('button');
  soundBtn.type = 'button'; soundBtn.className = 'key'; soundBtn.id = 'sound';
  hudEl.appendChild(soundBtn);
  let actx = null, gain = null, muted = false;
  const VOL = 0.8;
  function setSoundIcon() {
    soundBtn.innerHTML = pixSVG(muted || !actx ? SPK_OFF : SPK_ON);
    soundBtn.setAttribute('aria-label', muted || !actx ? 'Turn sound on' : 'Turn sound off');
    soundBtn.setAttribute('aria-pressed', String(!!actx && !muted));
  }
  function startAudio() {
    if (actx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
    gain = actx.createGain();
    gain.gain.value = muted ? 0 : VOL;
    gain.connect(actx.destination);
    fetch('0u0.mp3').then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)).then(buf => {
      const src = actx.createBufferSource();
      src.buffer = buf; src.loop = true;
      src.connect(gain); src.start();
    }).catch(() => {
      const el = new Audio('0u0.mp3');
      el.loop = true;
      actx.createMediaElementSource(el).connect(gain);
      el.play().catch(() => {});
    });
    setSoundIcon();
  }
  const firstTouch = e => {
    if (e.target === soundBtn || (e.target.closest && e.target.closest('#sound'))) return;
    startAudio();
    if (actx && actx.state === 'suspended') actx.resume();
  };
  addEventListener('pointerdown', firstTouch, true);
  addEventListener('keydown', firstTouch, true);
  soundBtn.addEventListener('click', () => {
    if (!actx) { muted = false; startAudio(); }
    else {
      muted = !muted;
      gain.gain.setTargetAtTime(muted ? 0 : VOL, actx.currentTime, 0.05);
      if (!muted && actx.state === 'suspended') actx.resume();
    }
    setSoundIcon();
  });
  setSoundIcon();
  const REFRESH = '...####..|..#....##|.#....###|#........|#.......#|#.......#|.#.....#.|..#####..|.........';
  const refreshBtn = document.createElement('button');
  refreshBtn.type = 'button'; refreshBtn.className = 'key'; refreshBtn.id = 'refresh';
  refreshBtn.setAttribute('aria-label', 'Refresh: clear everything and return to the start');
  refreshBtn.innerHTML = pixSVG(REFRESH);
  hudEl.appendChild(refreshBtn);
  refreshBtn.addEventListener('click', () => {
    stopOrbit(); clearPlay(); lastLetter = '';
    if (typeof wordsIn !== 'undefined') { wordsIn.value = ''; renderWords(); wordsIn.blur(); }
    showBig('A');
    sunP.x = SUN0.x; sunP.y = SUN0.y;
    cam.x = CAM0.x; cam.y = CAM0.y; zoom = 1;
    place(); light(); pulse();
  });
  key('?', 'Random letter: fill the playground and show it on the stage', () => { pulse(); fill(); showBig(lastLetter); }, PIX['?']);
  key('x', 'Clear the playground', () => clearPlay(), PIX.x);
  const AZ = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  [...AZ, ...'0123456789'].forEach(ch => key(ch, (/\d/.test(ch) ? 'Number ' : 'Letter ') + ch + ': fill the playground and show it on the stage', () => both(ch)));
  function layoutHud() {
    const keys = Object.fromEntries([...hudEl.querySelectorAll('[data-ch]')].map(b => [b.dataset.ch, b]));
    const W = innerWidth, H = innerHeight;
    const m = W < 761 ? 8 : 12, g = 4, base = W < 761 ? 38 : 46;
    const kz = Math.min(base, Math.floor((W - 2 * m - 11 * g) / 12));
    hudEl.querySelectorAll('.key').forEach(b => { b.style.width = b.style.height = kz + 'px'; });
    const x0 = m, x1 = W - m - kz, y0 = m, y1 = H - m - kz;
    let best = null;
    for (let T = 12; T <= 19; T++) {
      const S = 20 - T, hp = (x1 - x0) / (T - 1), vp = (y1 - y0) / (S + 1);
      if (hp < kz + g && T > 12) break;
      const score = Math.abs(hp - vp);
      if (!best || score < best.score) best = { T, S, score };
    }
    const { T, S } = best;
    const xs = i => x0 + (x1 - x0) * i / (T - 1), ys = i => y0 + (y1 - y0) * i / (S + 1);
    const corners = T - 12, cr = Math.ceil(corners / 2), cl = corners - cr;
    const pos = [[keys['?'], x0, y0], [keys.x, x1, y0], [soundBtn, x0, y1], [refreshBtn, x1, y1]];
    let li = 0;
    for (let i = 1; i < T - 1; i++) pos.push([keys[AZ[li++]], xs(i), y0]);
    for (let i = 1; i <= S; i++) pos.push([keys[AZ[li++]], x1, ys(i)]);
    for (let i = 0; i < cr; i++) pos.push([keys[AZ[li++]], xs(T - 2 - i), y1]);
    for (let i = 0; i < cl; i++) pos.push([keys[AZ[li++]], xs(cl - i), y1]);
    for (let i = 1; i <= S; i++) pos.push([keys[AZ[li++]], x0, ys(S + 1 - i)]);
    for (let d = 0; d < 10; d++) pos.push([keys[String(d)], xs(cl + 1 + d), y1]);
    pos.forEach(([el, x, y]) => { el.style.transform = `translate(${x}px,${y}px)`; });
  }
  showBig('A');

  const wordsSvg = document.createElementNS(NS, 'svg');
  wordsSvg.setAttribute('class', 'layer'); wordsSvg.setAttribute('aria-hidden', 'true');
  map.insertBefore(wordsSvg, map.firstChild);
  layer(wordsSvg, ZX, WY, ZW, WH);
  wordsSvg.setAttribute('viewBox', `0 0 ${ZW} ${WH}`);
  const WS = 60, WM = 40, WSTEP = WS * 1.32, WLINE = WS * 1.55;
  const WCOLS = Math.floor((ZW - WM * 2) / WSTEP), WROWS = Math.floor((WH - WM * 2 + WS * 0.6) / WLINE);
  let rules = '';
  for (let r = 0; r < WROWS; r++) {
    const y = WM + r * WLINE + WS * 0.95;
    rules += `<line x1="${WM - 10}" y1="${y}" x2="${ZW - WM + 10}" y2="${y}" stroke="#1d1a16" stroke-width="1.5" stroke-dasharray="2 7" opacity=".45"/>`;
  }
  wordsSvg.innerHTML = rules;
  const wordsIn = document.createElement('textarea');
  wordsIn.id = 'words';
  wordsIn.setAttribute('aria-label', 'Type words. They appear in the writing area at the top of the map.');
  wordsIn.setAttribute('autocapitalize', 'characters');
  wordsIn.setAttribute('autocomplete', 'off'); wordsIn.setAttribute('spellcheck', 'false');
  document.body.appendChild(wordsIn);
  const caretEl = document.createElement('div');
  caretEl.id = 'wcaret';
  map.insertBefore(caretEl, sunWrap);
  let wordItems = [], wordPrev = '';
  function layoutWords(text) {
    const lines = text.toUpperCase().replace(/[^A-Z0-9 \n]/g, ' ').split('\n');
    const cells = [];
    let row = 0, col = 0, over = false;
    const put = ch => { if (row >= WROWS) { over = true; return; } cells.push({ ch, row, col }); col++; };
    lines.forEach((line, li) => {
      for (const part of line.split(/( +)/)) {
        if (!part) continue;
        if (/^ +$/.test(part)) { for (let i = 0; i < part.length; i++) { if (col >= WCOLS) { row++; col = 0; } else put(' '); } continue; }
        if (col + part.length > WCOLS && col > 0) { row++; col = 0; }
        for (const ch of part) { if (col >= WCOLS) { row++; col = 0; } put(ch); }
      }
      if (li < lines.length - 1) { row++; col = 0; }
    });
    if (row >= WROWS) over = true;
    return { over, cells, end: { row: Math.min(row, WROWS - 1), col: Math.min(col, WCOLS) } };
  }
  function renderWords() {
    const text = wordsIn.value;
    const { cells, end } = layoutWords(text);
    const grew = text.length > wordPrev.length && text.startsWith(wordPrev);
    wordItems.forEach(el => el.remove());
    wordItems = [];
    const pos = c => ({ x: ZX + WM + c.col * WSTEP + WS * 0.5, y: WY + WM + c.row * WLINE + WS * 0.45 });
    const visible = cells.filter(c => c.ch !== ' ');
    visible.forEach((c, i) => {
      const p = pos(c);
      const el = addGlyph(c.ch, WS, p.x, p.y, 0, true);
      if (!(grew && i === visible.length - 1)) el.getAnimations().forEach(an => an.finish());
      wordItems.push(el);
    });
    if (!text) {
      [...'TYPE HERE'].forEach((ch, i) => {
        if (ch === ' ') return;
        const el = addGlyph(ch, WS, ZX + WM + i * WSTEP + WS * 0.5, WY + WM + WS * 0.45, 0, true);
        el.getAnimations().forEach(an => an.finish());
        el.classList.add('hint');
        wordItems.push(el);
      });
    }
    const cp = pos(end);
    caretEl.style.left = cp.x - WS * 0.15 + 'px';
    caretEl.style.top = cp.y - WS * 0.45 + 'px';
    caretEl.style.height = WS * 0.9 + 'px';
    wordPrev = text;
  }
  wordsIn.addEventListener('input', () => {
    while (wordsIn.value && layoutWords(wordsIn.value).over) wordsIn.value = wordsIn.value.slice(0, -1);
    renderWords();
  });
  wordsIn.addEventListener('focus', () => caretEl.classList.add('on'));
  wordsIn.addEventListener('blur', () => caretEl.classList.remove('on'));
  const inWords = p => p.x >= ZX && p.x <= ZX + ZW && p.y >= WY && p.y <= WY + WH;
  renderWords();

  let drag = null;
  view.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const p = toPlane(e.clientX, e.clientY);
    if (e.target.closest('#sunb')) {
      stopOrbit();
      drag = { mode: 'sun', dx: p.x - sunP.x, dy: p.y - sunP.y };
    } else if (e.target.closest('.g') && !e.target.classList.contains('fixed')) {
      const el = e.target.closest('.g');
      drag = { mode: 'item', el, dx: p.x - el._x, dy: p.y - el._y };
    } else {
      drag = { mode: 'pan', anchor: p, sx: e.clientX, sy: e.clientY };
      view.classList.add('panning');
    }
    drag.id = e.pointerId;
    view.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  view.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = toPlane(e.clientX, e.clientY);
    if (drag.mode === 'pan') {
      cam.x += drag.anchor.x - p.x; cam.y += drag.anchor.y - p.y;
      place();
    } else if (drag.mode === 'sun') {
      sunP.x = clamp(p.x - drag.dx, 0, MW); sunP.y = clamp(p.y - drag.dy, 0, MH);
      light();
    } else {
      const el = drag.el;
      el._x = p.x - drag.dx; el._y = p.y - drag.dy;
      el.style.left = el._x + 'px'; el.style.top = el._y + 'px';
      shadeOne(el);
    }
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.mode === 'sun') { drag = null; maybeOrbit(); }
    else if (drag.mode === 'pan' && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) {
      if (inWords(toPlane(e.clientX, e.clientY))) wordsIn.focus({ preventScroll: true });
      else wordsIn.blur();
    }
    drag = null;
    view.classList.remove('panning');
    shadeDial();
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  view.addEventListener('dblclick', e => {
    const el = e.target.closest('.g');
    if (el && P.items.includes(el)) { el.remove(); P.items.splice(P.items.indexOf(el), 1); }
  });
  view.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.ctrlKey) zoom = clamp(zoom * Math.exp(-e.deltaY * 0.004), 0.55, 1.8);
    else { cam.x += e.deltaX / k; cam.y += e.deltaY / k; }
    place();
  }, { passive: false });

  const zoneAt = () => cam.y < ZY[0] - GAP / 2 ? 3 : cam.y < ZY[1] - GAP / 2 ? 1 : cam.y < ZY[2] - GAP / 2 ? 0 : 2;
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target === wordsIn) { if (e.key === 'Escape') wordsIn.blur(); return; }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (arrows) {
      e.preventDefault();
      if (e.target === sunB) {
        stopOrbit();
        const s = e.shiftKey ? 80 : 20;
        sunP.x = clamp(sunP.x + arrows[0] * s, 0, MW); sunP.y = clamp(sunP.y + arrows[1] * s, 0, MH);
        light();
      } else { cam.x += arrows[0] * 140; cam.y += arrows[1] * 140; place(); }
      return;
    }
    const z = zoneAt();
    if (z === 3) {
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') wordsIn.focus({ preventScroll: true });
      return;
    }
    if (/^[a-z0-9]$/i.test(e.key)) {
      const ch = e.key.toUpperCase();
      if (z === 2) { pulse(); showBig(ch); }
      else if (z === 1 && /[A-Z]/.test(ch)) typeLetter(ch);
    } else if (z === 1 && e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); typeLetter(' '); }
    else if (z === 1 && e.key === 'Enter' && e.target.tagName !== 'BUTTON') { caret.col = 0; caret.row++; }
    else if (z === 1 && e.key === 'Backspace') { e.preventDefault(); backspace(); }
  });

  addEventListener('resize', () => { layoutHud(); place(); });
  layoutHud();
  place();
  light();
  if (document.fonts) document.fonts.ready.then(light);
})();
