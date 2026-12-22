/* The rider: a small Moroccan cyclist who rides on top of the hero words and follows the cursor.
   His wheels roll on the real letter shapes: each line of text is drawn off screen and scanned for its top edge. */
{
const head = document.querySelector('.head'), texts = [...head.querySelectorAll('[data-ride]')];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const WHEEL = 32, HALF = 51, CX = 99, CY = 150;      // drawing units: wheel radius, half wheelbase, point between the axles

/* ---- drawing ---- */
const spokes = Array.from({ length: 8 }, (_, i) => `<path d="M0 0L${(28 * Math.cos(i * Math.PI / 4)).toFixed(1)} ${(28 * Math.sin(i * Math.PI / 4)).toFixed(1)}"/>`).join('');
const wheel = (x, id) => `<g transform="translate(${x} 150)"><circle r="30" fill="none" stroke="#0a1738" stroke-width="5"/><circle r="26" fill="none" stroke="#f4f7ff" stroke-width="1.8"/><g data-r="${id}" stroke="#d5def5" stroke-width="1.1">${spokes}<circle r="27.5" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="7 166" /></g><circle r="4" fill="#f4f7ff"/></g>`;
const slipper = c => `<path d="M-7-5C-10 1-9 6-5 7L9 7C16 7 20 4 21-1C16 1 11-1 7-5C3-8-4-8-7-5Z" fill="${c}"/><path d="M-6 7L10 7" stroke="#8a5a12" stroke-width="2" stroke-linecap="round"/>`;
head.insertAdjacentHTML('beforeend', `<button class="rider" type="button" aria-label="Play the rider game"><svg viewBox="0 -14 200 200" aria-hidden="true"><rect y="-14" width="200" height="200" fill="none" pointer-events="all"/>
<defs>
 <linearGradient id="rd-cloth" x1="0" x2="1" y1=".2" y2=".6"><stop offset="0" stop-color="#d9bf97"/><stop offset=".45" stop-color="#f6e8cd"/><stop offset="1" stop-color="#fff6e2"/></linearGradient>
 <linearGradient id="rd-fez" x1="0" x2="1"><stop offset="0" stop-color="#8f1016"/><stop offset=".6" stop-color="#d3262b"/><stop offset="1" stop-color="#e8433f"/></linearGradient>
 <linearGradient id="rd-skin" x1="0" x2="1"><stop offset="0" stop-color="#a9683d"/><stop offset="1" stop-color="#d1935f"/></linearGradient>
</defs>
${wheel(48, 'w1')}${wheel(150, 'w2')}
<g data-r="farcrank" stroke="#9fb0d8" stroke-width="4" stroke-linecap="round"><path/></g>
<path data-r="farshin" stroke="#87502d" stroke-width="9" stroke-linecap="round" fill="none"/>
<g data-r="farfoot">${slipper('#d79f1d')}</g>
<path data-r="farskirt" fill="#b99a6d"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path d="M12 141A37 37 0 0 1 62 115M114 141A37 37 0 0 1 164 116" stroke="#159a68" stroke-width="4"/>
 <path d="M48 150L94 150L78 102M48 150L80 108M94 150C112 146 128 122 137 100M80 109C98 120 122 116 138 102" stroke="#3ddc97" stroke-width="5"/>
 <path d="M150 150C147 134 142 116 135 84" stroke="#3ddc97" stroke-width="5"/>
 <path d="M135 84C133 77 140 74 137 74C131 73 127 76 123 80" stroke="#e8eefc" stroke-width="3.6"/>
 <path d="M126 77L120 82" stroke="#0a1738" stroke-width="5.5"/>
</g>
<path d="M62 98C70 94 84 95 92 98C90 103 76 104 72 106C66 106 61 103 62 98Z" fill="#4a2413"/>
<g>
 <path d="M150 79C146 70 150 66 153 72C153 62 159 60 160 69C164 60 170 63 166 71C172 67 175 72 170 79Z" fill="#2fbf6d"/><path d="M153 78C154 72 155 70 154 67M162 78C162 72 163 70 164 66" stroke="#0f7d43" stroke-width="1.4" fill="none"/>
 <path d="M143 79C144 72 153 71 156 79Z" fill="#e9a94f"/>
 <path d="M140 78L176 78L171 101C170 104 147 104 146 101Z" fill="#c98b4c"/><path d="M142 85.500H174M144 93H172M150 79L153 103M158 79V103M167 79L164 103" stroke="#85521f" stroke-width="1.7"/><path d="M139 78H177" stroke="#eab676" stroke-width="4" stroke-linecap="round"/>
</g>
<g data-r="crank"><circle cx="94" cy="150" r="9" fill="none" stroke="#f4f7ff" stroke-width="3"/><path stroke="#f4f7ff" stroke-width="4" stroke-linecap="round"/></g>
<path data-r="shin" stroke="url(#rd-skin)" stroke-width="10" stroke-linecap="round" fill="none"/>
<path data-r="shin2" stroke="#bd7d4c" stroke-width="10" stroke-linecap="round" fill="none"/>
<g data-r="foot">${slipper('#ffd23f')}</g>
<g data-r="body">
 <path data-r="tail" fill="#c9ab7c"/>
 <path d="M95 32L111 36L113 48L95 50Z" fill="#a9683d"/>
 <path data-r="robe" fill="url(#rd-cloth)"/>
 <path data-r="folds" fill="none" stroke="#b98d57" stroke-width="1.9" stroke-linecap="round"/>
 <path data-r="trim" d="M103 49C106 59 104 71 98 81" fill="none" stroke="#8c4a21" stroke-width="2.4" stroke-dasharray="3 2"/>
 <path data-r="hood" fill="#ead3ab"/><path data-r="hood2" fill="none" stroke="#b98d57" stroke-width="2"/>
 <g data-r="face">
  <path d="M93 24C92 13 100 8 107 9C114 10 117 15 116.500 20C117 22.500 119.500 25.500 120 27.500C120 29.500 118 30 117.200 30C118 37 114 42 108 42C99 42 93.500 34 93 24Z" fill="url(#rd-skin)"/>
  <path d="M94.500 17C93 34 100 45 109 45C116 45 119 39 118 33.500C115 35 112 34 110 32C106 34 102 31 100.500 17Z" fill="#23150e"/>
  <path d="M109 31.500C112 28 117 28.500 120 31.500C117 33.500 112 34 109 31.500Z" fill="#23150e"/><path d="M111.500 35.500C113.500 37.500 116 37.300 117.300 35.500" stroke="#d98873" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M106 27.500C108 29 110 29 111.500 28" stroke="#b8764a" stroke-width="1" fill="none" stroke-linecap="round"/>
  <ellipse cx="98.500" cy="25" rx="3" ry="4.200" fill="#b8764a"/><path d="M98 23C100 24 100 26 98.500 27" stroke="#8a5030" fill="none"/>
  <ellipse cx="112.300" cy="22.500" rx="2.900" ry="2.100" fill="#fff"/><circle cx="113.200" cy="22.500" r="1.700" fill="#1a0f09"/><path d="M109.200 21.200C111 19.800 113.500 19.800 115.300 21.300" stroke="#5b3018" stroke-width="1" fill="none"/><path d="M108.500 17.800C111 16.500 114 16.600 116 17.800" stroke="#23150e" stroke-width="1.900" fill="none" stroke-linecap="round"/>
  <path d="M91 18L95-4C101-8 110-7 114-3L118 14C109 10 99 11 91 18Z" fill="url(#rd-fez)"/><path d="M95-4C101-8 110-7 114-3C108-1 100-1 95-4Z" fill="#a5161c"/>
  <path data-r="tassel" fill="none" stroke="#140c08" stroke-width="2.200" stroke-linecap="round"/><path data-r="tuft" stroke="#140c08" stroke-width="4.500" stroke-linecap="round"/>
 </g>
 <path d="M91 50C96 45 105 47 108 54L117 69L130 74C131 78 129 82 126 84C119 84 112 83 107 79C99 73 92 63 91 50Z" fill="#fff3da"/>
 <path d="M91 50C92 63 99 73 107 79C112 83 119 84 126 84C115 79 104 70 99 56Z" fill="#dcc093"/><path d="M130 74C131 78 129 82 126 84" stroke="#8c4a21" stroke-width="2.400" fill="none"/>
 <path d="M127 76C131 74 135 76 134 79C133 82 129 83 126 81Z" fill="#d1935f"/>
</g></svg></button><span class="tip" aria-hidden="true">Click me to play</span>`);
const el = head.querySelector('.rider'), tip = head.querySelector('.tip'), svg = el.firstElementChild, R = {};
svg.querySelectorAll('[data-r]').forEach(e => R[e.dataset.r] = e);
const f = n => n.toFixed(1), set = (k, d) => R[k].setAttribute('d', d);

/* hip fixed on the saddle, foot fixed on the pedal: the knee is wherever a real leg would bend */
function leg(a) {
  const px = 94 + 13 * Math.cos(a), py = 150 + 13 * Math.sin(a), ax = px - 3, ay = py - 8, hx = 80, hy = 91, L = 38;
  const dx = ax - hx, dy = ay - hy, d = Math.min(Math.hypot(dx, dy), 2 * L - .5), h = Math.sqrt(L * L - d * d / 4), n = Math.hypot(dx, dy);
  return { px, py, ax, ay, kx: hx + dx / 2 + dy / n * h, ky: hy + dy / 2 - dx / n * h };
}
function skirt(g, w) { // robe over thigh and knee, hem halfway down the shin
  const hx = g.kx + (g.ax - g.kx) * .5, hy = g.ky + (g.ay - g.ky) * .5;
  return `Q${f(g.kx - 8)} ${f(g.ky - 12)} ${f(g.kx + 5)} ${f(g.ky - 6)}Q${f(g.kx + 10)} ${f(g.ky)} ${f(hx + 9)} ${f(hy + 1)}Q${f(hx)} ${f(hy + 5)} ${f(hx - 11 - w)} ${f(hy + 2)}Q${f(g.kx - 18 - w)} ${f(g.ky + 15)} 72 108`;
}
function pose(turn, crank, wind, t) {
  const near = leg(crank), far = leg(crank + Math.PI), w = wind * 5, fl = Math.sin(t * 14) * wind * 3;
  R.w1.setAttribute('transform', `rotate(${f(turn * 57.3)})`); R.w2.setAttribute('transform', `rotate(${f(turn * 57.3 + 40)})`);
  R.farcrank.firstChild.setAttribute('d', `M94 150L${f(far.px)} ${f(far.py)}`); R.crank.lastChild.setAttribute('d', `M94 150L${f(near.px)} ${f(near.py)}`);
  set('farshin', `M${f(far.kx)} ${f(far.ky)}L${f(far.ax)} ${f(far.ay)}`); set('shin', `M${f(near.kx)} ${f(near.ky)}L${f(near.ax)} ${f(near.ay)}`); set('shin2', `M${f(near.kx)} ${f(near.ky)}L${f(near.ax)} ${f(near.ay)}`);
  R.farfoot.setAttribute('transform', `translate(${f(far.ax)} ${f(far.ay + 1)}) rotate(${f(7 * Math.cos(crank))})`); R.foot.setAttribute('transform', `translate(${f(near.ax)} ${f(near.ay + 1)}) rotate(${f(-7 * Math.cos(crank))})`);
  set('farskirt', `M76 84L98 82${skirt(far, w)}Z`);
  set('robe', `M107 44C115 56 111 72 101 83${skirt(near, w)}C61 104 60 92 63 83C65 67 74 50 91 42C96 40 103 41 107 44Z`);
  set('folds', `M92 80Q${f((92 + near.kx) / 2)} ${f(near.ky - 4)} ${f(near.kx - 2)} ${f(near.ky + 4)}M72 84Q74 98 ${f(near.kx - 16)} ${f(near.ky + 9)}M83 56Q74 68 72 82`);
  set('tail', `M66 84C58 92 ${f(58 - w * 2)} ${f(102 - w + fl)} ${f(54 - w * 3)} ${f(112 - w * 2 + fl)}Q${f(66 - w)} ${f(116 - w - fl)} 78 108Z`);
  set('hood', `M103 43C95 33 84 34 77 44C71 52 ${f(62 - w)} ${f(58 - w + fl)} ${f(55 - w * 2)} ${f(63 - w * 2 + fl)}C${f(68 - w)} ${f(70 - w)} 84 66 92 55C96 50 101 48 103 43Z`);
  set('hood2', `M100 43C92 41 85 46 80 54Q74 61 ${f(64 - w)} ${f(63 - w + fl)}`);
  set('tassel', `M104-5Q${f(94 - w)} -8 ${f(90 - w * 1.6)} ${f(6 - w + fl)}`); R.tuft.setAttribute('d', `M${f(90 - w * 1.6)} ${f(6 - w + fl)}L${f(89 - w * 2.3)} ${f(12 - w * 1.5 + fl * 1.4)}`);
  R.body.setAttribute('transform', `translate(0 ${f(Math.sin(crank * 2) * .9)})`); 
}

/* ---- the road: one height profile per line of text ---- */
let roads = [], scale = .3, box;
function survey() {
  box = head.getBoundingClientRect(); roads = [];
  const size = parseFloat(getComputedStyle(texts[0]).fontSize), high = Math.min(60, Math.max(46, size * 1.04));
  scale = high / 190; el.style.width = el.style.height = 200 * scale + 'px';
  const r = WHEEL * scale, half = Math.round(HALF * scale), cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
  for (const t of texts) {
    const cs = getComputedStyle(t), fs = parseFloat(cs.fontSize), node = t.firstChild, lines = [];
    for (const m of node.data.matchAll(/\S+/g)) {
      const g = document.createRange(); g.setStart(node, m.index); g.setEnd(node, m.index + m[0].length); const b = g.getBoundingClientRect(), l = lines.at(-1);
      if (l && Math.abs(l.top - b.top) < fs / 2) { l.words.push(m[0]); l.left = Math.min(l.left, b.left); l.right = Math.max(l.right, b.right); } else lines.push({ top: b.top, height: b.height, left: b.left, right: b.right, words: [m[0]] });
    }
    for (const l of lines) {
      const W = Math.ceil(l.right - l.left), H = Math.ceil(l.height * 1.3), up = Math.ceil(l.height * .15); if (W < 60) continue;
      cv.width = W; cv.height = H; c.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`; if ('fontStretch' in c) c.fontStretch = cs.fontStretch === '75%' ? 'condensed' : 'normal';
      c.direction = cs.direction; c.textAlign = 'left';
      const s = l.words.join(' '), m = c.measureText(s), asc = m.fontBoundingBoxAscent ?? fs * .9, base = up + (l.height - asc - (m.fontBoundingBoxDescent ?? fs * .25)) / 2 + asc;
      c.setTransform(W / m.width, 0, 0, 1, 0, 0); c.fillText(s, 0, base);
      const px = c.getImageData(0, 0, W, H).data, top = new Array(W).fill(null), low = base - fs * .28;
      for (let x = 0; x < W; x++) for (let y = 0; y < low; y++) if (px[(y * W + x) * 4 + 3] > 110) { top[x] = y; break; }
      const first = top.findIndex(v => v !== null); if (first < 0) continue;
      for (let x = 0, a = first; x < W; x++) if (top[x] !== null) { for (let k = a + 1; k < x; k++) top[k] = top[a] + (top[x] - top[a]) * (k - a) / (x - a); a = x; }  // bridge the gaps between words
      let lastY = top[first]; for (let x = 0; x < W; x++) { if (top[x] === null) top[x] = lastY; else lastY = top[x]; }
      const ri = Math.floor(r), axle = top.map((_, x) => { let y = 1e9; for (let d = -ri; d <= ri; d++) { const q = top[x + d]; if (q !== undefined) y = Math.min(y, q - Math.sqrt(r * r - d * d)); } return y; });
      const y = axle.map((_, x) => { let a = 0, n = 0; for (let d = -5; d <= 5; d++) if (axle[x + d] !== undefined) { a += axle[x + d]; n++; } return a / n + l.top - up - box.top; });
      roads.push({ l: l.left - box.left, w: W, y, mid: l.top - box.top + l.height / 2, half });
    }
  }
}
function at(o, x) { // where the bike sits and how it leans at x on road o
  const i = v => o.y[Math.max(0, Math.min(o.w - 1, Math.round(v - o.l)))], a = i(x - o.half), b = i(x + o.half);
  return { y: (a + b) / 2, tilt: Math.atan2(b - a, 2 * o.half) };
}
const clampX = (o, x) => Math.max(o.l + o.half * .8, Math.min(o.l + o.w - o.half * .8, x));

/* ---- riding ---- */
const b = { road: 0, x: 0, y: 0, v: 0, tilt: 0, dir: 1, face: 1, turn: 0, crank: .9, wind: 0, squash: 0, hop: null };
let cur = null, raf = 0, last = 0, game = null;
function show(t) {
  const sx = b.face, sy = 1 - b.squash * .16;
  el.style.transform = `translate(${f(b.x)}px,${f(b.y)}px) rotate(${b.tilt.toFixed(3)}rad) scale(${(Math.abs(sx) < .12 ? .12 * (sx < 0 ? -1 : 1) : sx).toFixed(2)},${sy.toFixed(2)})`;
  if (tip.classList.contains('on')) tip.style.transform = `translate(${f(Math.max(0, Math.min(b.x - tip.offsetWidth / 2, head.clientWidth - tip.offsetWidth)))}px,${f(b.y - 170 * scale - 34)}px)`;
  pose(b.turn, b.crank, b.wind, t);
}
// he waits when the cursor is on him, so he can be clicked
const onHim = () => cur && Math.abs(cur.x - b.x) < 100 * scale && cur.y > b.y - 175 * scale && cur.y < b.y + 36 * scale;
function pick() {
  let best = b.road, bd = Infinity;
  roads.forEach((o, i) => { const dx = Math.max(o.l - cur.x, 0, cur.x - o.l - o.w), d = Math.hypot(dx, cur.y - o.mid) - (i === b.road ? 10 : 0); if (d < bd) { bd = d; best = i; } });
  return best;
}
function frame(now) {
  const dt = Math.min(.034, (now - last) / 1000 || .016), t = now / 1000; last = now; let busy = false;
  if (!roads.length || game) { raf = 0; return; }
  if (b.hop) {
    const h = b.hop; h.t = Math.min(1, h.t + dt / h.dur); const e = h.t, ox = b.x;
    b.x = h.x0 + (h.x1 - h.x0) * e; b.y = h.y0 + (h.y1 - h.y0) * e - h.high * 4 * e * (1 - e);
    b.tilt = (h.x1 >= h.x0 ? -1 : 1) * .38 * Math.cos(e * Math.PI) * Math.min(1, Math.abs(h.x1 - h.x0) / 60) * (1 - e * .4);
    b.v = (b.x - ox) / dt * .5; b.turn += dt * 9 * b.dir * b.dir; busy = true;
    if (e === 1) { b.hop = null; b.road = h.road; b.squash = 1; }
  } else {
    const wait = onHim();
    if (cur && !wait) { const p = pick(); if (p !== b.road) { const o = roads[p], x1 = clampX(o, cur.x), y1 = at(o, x1).y, d = Math.hypot(x1 - b.x, y1 - b.y); if (Math.abs(x1 - b.x) > 6) b.dir = Math.sign(x1 - b.x); b.hop = { road: p, x0: b.x, y0: b.y, x1, y1, t: 0, dur: Math.min(.95, .38 + d / 900), high: 16 + d * .13 }; busy = true; } }
    const o = roads[b.road];
    if (!b.hop) {
      let want = 0;
      if (cur && !wait) { const goal = clampX(o, cur.x), gap = goal - b.x, stop = Math.abs(cur.x - goal) > 1 ? 0 : 14; if (Math.abs(gap) > stop + 1.5) { want = Math.max(-560, Math.min(560, (gap - Math.sign(gap) * stop) * 5.5)); if (Math.abs(gap) > stop + 5) b.dir = Math.sign(gap); } }
      b.v += (want - b.v) * Math.min(1, dt * 9); if (!want && Math.abs(b.v) < 4) b.v = 0;
      const nx = clampX(o, b.x + b.v * dt), moved = nx - b.x; b.x = nx; b.turn += Math.abs(moved) / (WHEEL * scale); b.crank += Math.abs(moved) / (WHEEL * scale) * .55;
      const p = at(o, b.x), k = Math.min(1, dt * 22); b.y += (p.y - b.y) * k; b.tilt += (p.tilt - b.tilt) * Math.min(1, dt * 16);
      busy ||= b.v !== 0 || Math.abs(p.y - b.y) > .2 || Math.abs(p.tilt - b.tilt) > .005;
    }
  }
  b.face += (b.dir - b.face) * Math.min(1, dt * 14); if (Math.abs(b.dir - b.face) < .01) b.face = b.dir; else busy = true;
  b.wind += (Math.min(1, Math.abs(b.v) / 330) - b.wind) * Math.min(1, dt * 6); if (b.wind > .02) busy = true; else b.wind = 0;
  b.squash = Math.max(0, b.squash - dt * 5); if (b.squash) busy = true;
  show(t); raf = busy ? requestAnimationFrame(frame) : 0;
}
const wake = () => { if (!raf && !game) { last = performance.now(); raf = requestAnimationFrame(frame); } };

addEventListener('pointermove', follow, { passive: true }); addEventListener('pointerdown', follow, { passive: true });
function follow(e) {
  if (calm || game || !roads.length || document.querySelector('dialog[open]')) return;
  const h = head.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top;
  if (y < -70 || y > h.height + 60) return;           // near the words is enough
  cur = { x, y }; wake();
}
function park(end) { if (game) quit(true); const o = roads[Math.min(b.road, roads.length - 1)]; if (!o) return; b.road = roads.indexOf(o); b.hop = null; b.x = clampX(o, end); Object.assign(b, at(o, b.x)); show(0); }
let w0 = 0;
new ResizeObserver(() => { if (head.clientWidth !== w0) { w0 = head.clientWidth; const x = b.x; survey(); cur = null; park(x); } }).observe(head);
const begin = () => { survey(); const o = roads[0]; if (!o) return; park(calm ? 1e5 : 0); el.classList.add('on'); if (!calm) { cur = { x: o.l + o.w - 30, y: o.mid }; wake(); } setTimeout(() => { if (!game) { tip.classList.add('on'); show(0); setTimeout(() => tip.classList.remove('on'), 4500); } }, calm ? 0 : 1900); };  // he rides in along the first line
Promise.race([document.fonts ? Promise.all(texts.map(t => { const c = getComputedStyle(t); return document.fonts.load(`${c.fontWeight} ${c.fontSize} ${c.fontFamily}`, t.textContent); })).then(() => document.fonts.ready) : 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(begin);
document.fonts?.addEventListener?.('loadingdone', () => { if (!roads.length || game) return; const x = b.x; survey(); if (!raf) park(x); });

/* ---- the game: click the rider, jump over the tea glasses ---- */
const JUMP_SOUND = 'jump.mp3';   // lives in /public; replace the file to change the sound
const path = document.querySelector('#path'), cv = path.querySelector('canvas'), g2 = cv.getContext('2d');
const scoreEl = document.querySelector('#g-score'), msg = document.querySelector('#g-msg'), snd = document.querySelector('#g-sound');
const PH = 214, GROUND = 184, GRAV = 2300, JUMP = 690, rnd = (a, z) => a + Math.random() * (z - a);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

/* sound: loaded when the game opens, so the first jump is instant */
let ac, clip, voice, muted = store.get('mdv-mute') === '1';
const label = () => { snd.textContent = muted ? 'Sound off' : 'Sound on'; snd.setAttribute('aria-pressed', !muted); }; label();
function audio() {
  if (ac) return ac.resume().catch(() => {});
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  fetch(JUMP_SOUND).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(d => ac.decodeAudioData(d)).then(d => clip = d).catch(() => console.warn('Jump sound could not be loaded:', JUMP_SOUND));
}
function jumpSound() {
  if (muted || !ac || !clip) return;
  hush();   // a quick second jump restarts the voice instead of stacking two
  const src = ac.createBufferSource(), v = ac.createGain(); src.buffer = clip; src.connect(v).connect(ac.destination); src.start(); voice = { src, v };
}
function hush() {
  if (!voice) return; const t = ac.currentTime; voice.v.gain.setValueAtTime(1, t); voice.v.gain.linearRampToValueAtTime(0, t + .03); voice.src.stop(t + .04); voice = null;
}

/* Moroccan tea glasses: coloured glass, gold pattern, tea and a sprig of mint */
const glass = (c, dark) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="256" viewBox="0 0 40 64">
<path d="M19 15C13 14 10 9 11 4C17 4 20 9 20 14C20 7 24 2 30 2C31 8 27 13 21 15Z" fill="#35c777"/><path d="M19 14C17 10 14 7 12 5M21 14C23 9 26 6 29 3" stroke="#0f7d43" fill="none"/>
<path d="M4 14C5 30 9 38 9 50C9 57 13 60 20 60C27 60 31 57 31 50C31 38 35 30 36 14Z" fill="${c}"/>
<path d="M5.300 19H34.700C34 27 32.500 33 31.600 39H8.400C7.500 33 6 27 5.300 19Z" fill="#c9701a"/><path d="M5.300 19H34.700L34.300 22H5.700Z" fill="#f0a33c"/>
<path d="M7 28H33L31.300 41H8.700Z" fill="${c}"/><g fill="none" stroke="#ffe08a" stroke-width="1.300"><path d="M7 28.500H33M8.700 41H31.300M9 40V35A3.700 3.700 0 0 1 16.400 35V40M16.400 40V35A3.700 3.700 0 0 1 23.800 35V40M23.800 40V35A3.700 3.700 0 0 1 31.200 35V40"/></g><path d="M20 44L23 48L20 52L17 48ZM12.500 46L14 48L12.500 50L11 48ZM27.500 46L29 48L27.500 50L26 48Z" fill="#ffe08a"/>
<path d="M29 15C28.500 30 25.500 38 25.500 58C29.500 56.500 31 54 31 50C31 38 35 30 36 14Z" fill="${dark}" opacity=".45"/><path d="M8.500 17C9.500 28 12 36 12 47" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".75"/>
<ellipse cx="20" cy="14.500" rx="16" ry="2.600" fill="none" stroke="#ffd23f" stroke-width="2.200"/><path d="M11 58C14 62 26 62 29 58" stroke="#ffd23f" stroke-width="2.600" fill="none" stroke-linecap="round"/></svg>`); return i; };
const CUPS = [['#12a06a', '#04492f'], ['#d8324a', '#6d0d20'], ['#ff8f3a', '#963c05'], ['#c25bd6', '#58186a'], ['#25b8c4', '#085660'], ['#f4f0e4', '#8f8461']].map(c => glass(...c));

/* a far skyline: minaret, houses, arches and palms */
function skyline(c, off, W) {
  c.fillStyle = 'rgba(255,255,255,.13)';
  for (let x = -off % 460 - 460; x < W; x += 460) {
    c.beginPath(); c.rect(x + 40, 84, 34, 100); c.rect(x + 35, 80, 44, 6); c.rect(x + 49, 62, 16, 20); c.arc(x + 57, 60, 8, 0, 7); c.fill();
    c.beginPath(); c.rect(x + 84, 138, 62, 46); c.rect(x + 146, 124, 44, 60); for (let i = 0; i < 5; i++) c.rect(x + 146 + i * 9.500, 118, 6, 7); c.rect(x + 330, 132, 84, 52); c.moveTo(x + 392, 132); c.arc(x + 372, 132, 20, 0, Math.PI, true); c.fill();
    c.beginPath(); c.rect(x + 252, 128, 5, 56); for (const a of [-2.900, -2.300, -1.570, -.850, -.250]) { c.moveTo(x + 254, 129); c.quadraticCurveTo(x + 254 + Math.cos(a) * 18, 120 + Math.sin(a) * 20, x + 254 + Math.cos(a) * 34, 134 + Math.sin(a) * 18); c.quadraticCurveTo(x + 254 + Math.cos(a) * 14, 128 + Math.sin(a) * 10, x + 254, 129); } c.fill();
  }
}
const base = () => path.offsetTop + 3 + GROUND - 32 * scale, homeX = () => path.offsetLeft + Math.max(64, Math.min(190, path.clientWidth * .16));
function reset() { Object.assign(game, { mode: 'ride', cups: [], bits: [], n: 0, h: 0, vy: 0, speed: game.start, next: game.start * 1.700, held: false }); b.tilt = 0; msg.textContent = 'Space or tap to jump'; tally(); }
const tally = () => { scoreEl.textContent = `${game.n} ${game.n === 1 ? 'glass' : 'glasses'}${game.best ? `, best ${game.best}` : ''}`; };

function start() {
  if (game || !roads.length) return;
  cancelAnimationFrame(raf); raf = 0; b.hop = null; b.v = 0; tip.classList.remove('on'); cur = null; audio();
  const W = document.documentElement.clientWidth;
  game = { mode: 'enter', t: 0, x0: b.x, y0: b.y, start: 270 + Math.min(80, W * .06), best: +store.get('mdv-best') || 0, far: 0, near: 0, cups: [], bits: [], n: 0 };
  document.body.classList.add('playing'); b.dir = 1; msg.textContent = ''; tally(); path.focus({ preventScroll: true });
  const d = Math.min(2, devicePixelRatio || 1); cv.width = path.clientWidth * d; cv.height = PH * d; g2.setTransform(d, 0, 0, d, 0, 0);
  setTimeout(() => { if (game) { const r = path.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) path.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); } }, 480);
  last = performance.now(); game.raf = requestAnimationFrame(loop);
}
function quit(now) {
  if (!game) return; cancelAnimationFrame(game.raf); game = null; hush(); document.body.classList.remove('playing'); b.v = 0; b.wind = 0; b.tilt = 0;
  if (document.activeElement === path || path.contains(document.activeElement)) document.activeElement.blur();
  if (now === true || !roads.length) return;
  const i = roads.reduce((a, o, k) => o.l < 80 && o.mid > roads[a].mid ? k : a, 0), o = roads[i], x1 = clampX(o, b.x + 60), y1 = at(o, x1).y;   // back up onto the headline
  if (calm) { b.road = i; return park(x1); }
  b.hop = { road: i, x0: b.x, y0: b.y, x1, y1, t: 0, dur: .6, high: 50 }; wake();
}
function jump() {
  if (!game) return;
  if (game.mode === 'crash') { if (game.t > .450) reset(); return; }
  if (game.mode !== 'ride') return;
  if (game.h > 0) { game.early = .110; return; }        // pressed just before landing still counts
  game.vy = JUMP; game.h = .1; game.held = true; msg.textContent = ''; jumpSound();
}
function plant() {   // random size, colour, grouping and distance
  const quick = Math.min(1, (game.speed - game.start) / 260), k = Math.random(), count = k < .5 ? 1 : k < .82 || quick < .25 ? 2 : 3;
  let x = path.clientWidth + 30;
  for (let i = 0; i < count; i++) { const h = rnd(34, count === 3 ? 42 : 52), w = h * .625; game.cups.push({ x, w, h, img: CUPS[Math.floor(Math.random() * CUPS.length)], last: i === count - 1, wob: rnd(0, 6) }); x += w * .920; }
  game.next = game.speed * rnd(.950, 2.100) + (x - path.clientWidth);
}
function loop(now) {
  if (!game) return;
  const dt = Math.min(.034, (now - last) / 1000), G = game, W = path.clientWidth, t = now / 1000; last = now;
  const gx = homeX(), gy = base(); let run = 0;
  if (G.mode === 'enter') {
    G.t = Math.min(1, G.t + dt / .650); const e = G.t; b.x = G.x0 + (gx - G.x0) * e; b.y = G.y0 + (gy - G.y0) * e - 70 * 4 * e * (1 - e); b.tilt = -.250 * Math.cos(e * Math.PI) * (1 - e); b.turn += dt * 9;
    if (e === 1) { reset(); b.squash = 1; }
  } else if (G.mode === 'ride') {
    G.speed = Math.min(G.start + 300, G.speed + dt * 6); run = G.speed * dt;
    if (G.h > 0) { G.vy -= GRAV * dt * (G.vy > 0 && !G.held ? 1.700 : 1); G.h += G.vy * dt; if (G.h <= 0) { G.h = 0; G.vy = 0; b.squash = 1; if (G.early > 0) { G.early = 0; jump(); G.held = false; } } }
    G.early = Math.max(0, (G.early || 0) - dt);
    G.next -= run; if (G.next <= 0) plant();
    b.x = gx; b.y = gy - G.h; b.tilt += ((G.h ? -G.vy / JUMP * .260 : 0) - b.tilt) * Math.min(1, dt * 14);
    b.turn += run / (WHEEL * scale); b.crank += run / (WHEEL * scale) * .400; b.wind += (.900 - b.wind) * Math.min(1, dt * 5);
    const px = gx - path.offsetLeft, r = WHEEL * scale * .800, half = HALF * scale;
    for (const c of G.cups) {
      c.x -= run; const l = c.x + c.w * .200, rr = c.x + c.w * .800, top = c.h * .760;
      for (const w of [px - half, px + half]) { const dx = Math.max(l - w, 0, w - rr), dy = Math.max(0, G.h + WHEEL * scale - top); if (dx * dx + dy * dy < r * r) { crash(c); break; } }
      if (G.mode !== 'ride') break;
      if (!c.done && c.x + c.w < px - half) { c.done = true; G.n++; if (G.n > G.best) G.best = G.n; tally(); }
    }
    G.cups = G.cups.filter(c => c.x > -80);
  } else {
    G.t += dt; G.h = Math.max(0, G.h - 520 * dt); b.y = gy - G.h; b.tilt += (.420 - b.tilt) * Math.min(1, dt * 12); b.wind *= .940;
  }
  b.face += (1 - b.face) * Math.min(1, dt * 14); b.squash = Math.max(0, b.squash - dt * 5); show(t);
  G.far += run * .180; G.near += run;
  const c = g2; c.clearRect(0, 0, W, PH); skyline(c, G.far, W);
  c.fillStyle = '#fff'; c.fillRect(0, GROUND, W, 3); c.fillStyle = 'rgba(255,255,255,.55)'; for (let x = -(G.near % 90); x < W; x += 90) c.fillRect(x, GROUND + 13, 42, 3);
  for (const k of G.cups) if (k.x < W + 5) {
    c.drawImage(k.img, k.x, GROUND - k.h * .970, k.w, k.h);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.600; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 9; i++) { const y = GROUND - k.h - 3 - i * 2, x = k.x + k.w * .650 + Math.sin(i * .700 + t * 4 + k.wob) * 2.400; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  }
  for (const p of G.bits) { p.vy += 900 * dt; p.x += p.vx * dt; p.y = Math.min(GROUND - 2, p.y + p.vy * dt); if (p.y >= GROUND - 2) p.vx *= .900; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
  game.raf = requestAnimationFrame(loop);
}
function crash(cup) {
  game.mode = 'crash'; game.t = 0; store.set('mdv-best', game.best);
  for (let i = 0; i < 18; i++) game.bits.push({ x: cup.x + cup.w / 2, y: GROUND - cup.h * .700, vx: rnd(-120, 220), vy: rnd(-330, -80), r: rnd(1.500, 4), c: ['#c9701a', '#f0a33c', '#35c777'][i % 3] });
  msg.textContent = `Tea spilled after ${game.n} ${game.n === 1 ? 'glass' : 'glasses'}. Space or tap to try again, click outside to stop.`;
}

el.addEventListener('click', start);
for (const [e, on] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) el.addEventListener(e, () => { if (game) return; tip.classList.toggle('on', !!on); if (on) show(0); });
snd.addEventListener('click', () => { muted = !muted; if (muted) hush(); store.set('mdv-mute', muted ? '1' : '0'); label(); path.focus({ preventScroll: true }); });
addEventListener('pointerdown', e => { if (!game) return; if (!path.contains(e.target)) return quit(); if (!snd.contains(e.target)) { e.preventDefault(); jump(); } }, true);
addEventListener('pointerup', () => { if (game) game.held = false; });
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
addEventListener('keydown', e => {
  if (!game || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape') { e.preventDefault(); return quit(); }
  if (JUMP_KEYS.includes(e.code) && !(e.code === 'Space' && e.target === snd)) { e.preventDefault(); if (!e.repeat) jump(); }
}, true);
addEventListener('keyup', e => { if (game && JUMP_KEYS.includes(e.code)) { game.held = false; if (e.target !== snd) e.preventDefault(); } }, true);
addEventListener('hashchange', () => quit());
document.addEventListener('visibilitychange', () => { if (!game) return; if (document.hidden) cancelAnimationFrame(game.raf); else { last = performance.now(); game.raf = requestAnimationFrame(loop); } });
}
