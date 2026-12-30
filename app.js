{
const S = window.SURPRISE, $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const mod = (n, m) => ((n % m) + m) % m;

/* ---------- music box: Auld Lang Syne (traditional), played live ---------- */
const music = (() => {
  let ac, out, on = true, hold = false, t = 0, i = 0, timer;
  const D = 62, G = 67, A = 69, B = 71, d = 74, e = 76, E = 64;
  const tune = [[D,1],[G,1.5],[G,.5],[G,1],[B,1],[A,1.5],[G,.5],[A,1],[B,1],[G,1.5],[G,.5],[B,1],[d,1],[e,3],[e,1],[d,1.5],[B,.5],[B,1],[G,1],[A,1.5],[G,.5],[A,1],[B,1],[G,1.5],[E,.5],[E,1],[D,1],[G,3],
    [e,1],[d,1.5],[B,.5],[B,1],[G,1],[A,1.5],[G,.5],[A,1],[e,1],[d,1.5],[B,.5],[B,1],[d,1],[e,3],[e,1],[d,1.5],[B,.5],[B,1],[G,1],[A,1.5],[G,.5],[A,1],[B,1],[G,1.5],[E,.5],[E,1],[D,1],[G,5]];
  const chords = [[55,62,71],[50,57,66],[55,62,71],[48,60,67],[55,62,71],[50,57,66],[48,60,64],[55,62,71]], beat = .68;
  const ev = []; let b = 0; for (const [n, l] of tune) { ev.push([b, n + 12, .16]); b += l; }
  for (let bar = 0; bar < 16; bar++) chords[bar % 8].forEach((n, k) => { ev.push([1 + bar * 4 + k, n + 12, .06]); if (k === 1) ev.push([4 + bar * 4, n + 12, .045]); });
  ev.sort((x, y) => x[0] - y[0]); const len = b + 1;
  const note = (n, when, v, to = out) => { const f = 440 * 2 ** ((n - 69) / 12);
    [[1, 1, 1.9], [2, .35, 1], [4.1, .16, .35]].forEach(([m, a, dec]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v * a, when + .006); g.gain.exponentialRampToValueAtTime(.0001, when + dec); o.connect(g).connect(to); o.start(when); o.stop(when + dec + .05); }); };
  const tick = () => { while (t + ev[i][0] * beat < ac.currentTime + .4) { if (on && !hold) note(ev[i][1], Math.max(ac.currentTime, t + ev[i][0] * beat), ev[i][2]); if (++i === ev.length) { i = 0; t += len * beat; } } };
  const level = () => ac && out.gain.setTargetAtTime(on && !hold ? .8 : 0, ac.currentTime, .25);
  const wake = () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); const echo = ac.createDelay(1), fb = ac.createGain(); echo.delayTime.value = .34; fb.gain.value = .28; out.connect(ac.destination); out.connect(echo); echo.connect(fb).connect(echo); fb.connect(ac.destination); } ac.resume(); } catch {} };
  return {
    wake, start() { wake(); if (ac && !timer) { t = ac.currentTime + 1.2; timer = setInterval(tick, 120); level(); } },
    hush(h) { hold = h; level(); }, toggle() { on = !on; wake(); level(); return on; },
    click() { wake(); if (ac && on) note(100, ac.currentTime, .035, ac.destination); },
    chime() { wake(); if (ac && on) [79, 83, 86, 91, 95].forEach((n, k) => note(n, ac.currentTime + k * .09, .14, ac.destination)); }
  };
})();
$('sound').onclick = () => $('sound').setAttribute('aria-pressed', music.toggle());

/* ---------- number wheels ---------- */
function Wheel(v, label, changed) {
  const root = el('div', { className: 'wh' }), cells = Array.from({ length: 5 }, () => root.appendChild(el('b')));
  let raf;
  const draw = () => { const c = Math.round(v), h = root.clientHeight * .74; cells.forEach((b, k) => { const n = c + k - 2, o = n - v; b.textContent = mod(n, 10); b.style.transform = `translateY(${o * h}px) scaleY(${Math.max(.3, 1 - Math.abs(o) * .3)})`; });
    if (label) root.setAttribute('aria-valuenow', mod(c, 10)); };
  const to = (g, ms = 260) => { cancelAnimationFrame(raf); if (calm) ms = 1; const a = v, t0 = performance.now(); const f = t => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); v = a + (g - a) * (1 - (1 - p) ** 3); draw(); if (p < 1) raf = requestAnimationFrame(f); else { v = mod(g, 10); draw(); changed?.(); } }; raf = requestAnimationFrame(f); };
  const w = { root, draw, to, get value() { return mod(Math.round(v), 10); }, step: n => { to(Math.round(v) + n); music.click(); } };
  if (label) {
    Object.entries({ role: 'spinbutton', tabindex: 0, 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 9 }).forEach(a => root.setAttribute(...a));
    let y0, v0, last, sp;
    root.onpointerdown = e => { cancelAnimationFrame(raf); root.setPointerCapture(e.pointerId); y0 = last = e.clientY; v0 = v; sp = 0; };
    root.onpointermove = e => { if (y0 == null) return; const c = Math.round(v); sp = sp * .6 + (last - e.clientY) * .4; last = e.clientY; v = v0 + (y0 - e.clientY) / (root.clientHeight * .74); if (Math.round(v) !== c) music.click(); draw(); };
    root.onpointerup = root.onpointercancel = e => { if (y0 == null) return; const moved = Math.abs(e.clientY - y0) > 5, r = root.getBoundingClientRect(); y0 = null; if (moved) to(Math.round(v + sp * .06)); else w.step(e.clientY < r.top + r.height * .3 ? -1 : 1); };
    root.addEventListener('wheel', e => { e.preventDefault(); if (root.busy) return; root.busy = setTimeout(() => root.busy = 0, 110); w.step(Math.sign(e.deltaY)); }, { passive: false });
    root.onkeydown = e => { const k = e.key; if (k === 'ArrowUp') w.step(-1); else if (k === 'ArrowDown') w.step(1); else if (/^\d$/.test(k)) { to(+k); music.click(); root.nextElementSibling?.focus(); } else if (k === 'Enter') return $('open').requestSubmit(); else return; e.preventDefault(); };
  }
  new ResizeObserver(draw).observe(root); return w;
}

/* ---------- sky canvas: petals, hearts, stars, fireworks ---------- */
const fx = (() => {
  const cv = $('fx'), c = cv.getContext('2d'); let W, H, night = 0, goal = 0, show = 0, next = 0; const bits = [], sparks = [];
  const size = () => { const r = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; c.setTransform(r, 0, 0, r, 0, 0); }; size(); addEventListener('resize', size);
  const sprite = (fn, s = 64) => { const k = el('canvas', { width: s, height: s }), x = k.getContext('2d'); x.translate(s / 2, s / 2); fn(x, s / 2); return k; };
  const petal = (a, b) => sprite((x, r) => { const g = x.createLinearGradient(0, -r, 0, r); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.moveTo(0, r * .9); x.bezierCurveTo(-r * 1.1, r * .2, -r * .7, -r * .95, 0, -r * .7); x.bezierCurveTo(r * .7, -r * .95, r * 1.1, r * .2, 0, r * .9); x.fill(); });
  const heart = (a, b) => sprite((x, r) => { const g = x.createRadialGradient(-r * .3, -r * .4, 0, 0, 0, r); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.moveTo(0, r * .85); x.bezierCurveTo(-r * 1.5, -r * .15, -r * .75, -r * 1.15, 0, -r * .35); x.bezierCurveTo(r * .75, -r * 1.15, r * 1.5, -r * .15, 0, r * .85); x.fill(); });
  const petals = [petal('#ffd0d3', '#f08a9d'), petal('#f2607c', '#b50f35'), petal('#fff0ea', '#ffc0bb')], hs = [heart('#ff9daa', '#c3143a'), heart('#ffd9dd', '#f2708c'), heart('#fff0cf', '#eaa65c')];
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const fall = y => ({ k: 'p', im: pick(petals), x: R(-.05, 1.05) * W, y: y ?? -20, s: R(9, 20), v: R(16, 38), a: R(0, 6), w: R(.4, 1.3), sw: R(12, 34) });
  if (!calm) for (let i = 0; i < 22; i++) bits.push(fall(R(0, H)));
  const stars = Array.from({ length: 110 }, () => [Math.random(), Math.random() ** 1.5 * .8, R(.5, 1.6), R(0, 6)]);
  const boom = (x, y) => { const col = pick(['#ff8fa3', '#ffd9a0', '#fff3ee', '#ff5c7c', '#ffb27a']), shape = Math.random() < .55, n = 96, k = Math.min(W, H) * R(.2, .34);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; let dx = Math.cos(a), dy = Math.sin(a), m = k * (i % 3 ? 1 : .6); if (shape) { dx = Math.sin(a) ** 3; dy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; m = k; } sparks.push({ x, y, vx: dx * m * 1.9, vy: dy * m * 1.9, l: 0, d: R(1.9, 2.7), col: i % 4 ? col : '#fff6ea' }); } };
  let was = performance.now(); const loop = now => { const dt = Math.min(.05, (now - was) / 1000); was = now; c.clearRect(0, 0, W, H); night += (goal - night) * dt * 1.2;
    if (night > .02) { c.fillStyle = '#fff3ee'; for (const [x, y, r, p] of stars) { c.globalAlpha = night * (.35 + .4 * Math.sin(now / 900 + p) ** 2); c.beginPath(); c.arc(x * W, y * H, r, 0, 7); c.fill(); } c.globalAlpha = 1; }
    for (let i = bits.length; i--;) { const b = bits[i]; if (b.k === 'p') { b.y += b.v * dt; b.a += b.w * dt; if (b.y > H + 30) { bits[i] = fall(); continue; } c.save(); c.globalAlpha = 1 - night * .55; c.translate(b.x + Math.sin(b.a) * b.sw, b.y); c.rotate(b.a); c.scale(1, .45 + .55 * Math.abs(Math.cos(b.a * 1.3))); }
      else { b.t += dt; if (b.t > b.d) { bits.splice(i, 1); continue; } b.vy += 260 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; c.save(); c.globalAlpha = Math.min(1, (b.d - b.t) * 1.6); c.translate(b.x, b.y); c.rotate(b.r += b.w * dt); }
      c.drawImage(b.im, -b.s, -b.s, b.s * 2, b.s * 2); c.restore(); }
    if (show && now > next) { boom(R(.12, .88) * W, R(.08, .42) * H); next = now + R(260, 720); }
    c.lineCap = 'round'; for (let i = sparks.length; i--;) { const s = sparks[i]; s.l += dt; if (s.l > s.d) { sparks.splice(i, 1); continue; } const px = s.x, py = s.y; s.vx *= 1 - 2.1 * dt; s.vy = s.vy * (1 - 2.1 * dt) + 34 * dt; s.x += s.vx * dt; s.y += s.vy * dt; c.globalAlpha = (1 - s.l / s.d) ** .7; c.strokeStyle = s.col; c.lineWidth = 2.6; c.beginPath(); c.moveTo(px - s.vx * .07, py - s.vy * .07); c.lineTo(s.x, s.y); c.stroke(); c.fillStyle = s.col; c.beginPath(); c.arc(s.x, s.y, 2.3, 0, 7); c.fill(); } c.globalAlpha = 1;
    requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  return { night: n => goal = n, fireworks: s => { show = s && !calm; next = 0; }, burst(x, y, n = 70) { if (calm) n = 0; cv.classList.add('top'); clearTimeout(cv.t); cv.t = setTimeout(() => cv.classList.remove('top'), 3000); for (let i = 0; i < n; i++) { const a = R(0, 6.3), v = R(120, 620); bits.push({ k: 'h', im: pick(hs), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, s: R(7, 22), r: R(-.6, .6), w: R(-3, 3), t: 0, d: R(1.6, 3) }); } } };
})();

/* ---------- moving between scenes ---------- */
const go = s => { document.querySelectorAll('section').forEach(x => x.classList.toggle('on', x.id === s)); document.body.dataset.s = s; $(s).scrollTop = 0; fx.night({ lock: 0, pics: 0, film: .25, letter: 1, newyear: 1 }[s]); fx.fireworks(s === 'newyear'); if (s !== 'film') { vid.pause(); music.hush(false); } };

/* lock */
$('msg').textContent = S.hint;
const code = String(S.passcode).replace(/\D/g, ''), wheels = [...code].map((_, i) => Wheel(0, `Number ${i + 1} of ${code.length}`)); let tries = 0, opened = false;
$('dials').append(...wheels.map(w => w.root));
document.querySelector('.hearts').append(...[['red', 7, 24, 74, 5], ['pink', 86, 20, 92, 6], ['gold', 20, 44, 46, 4.4], ['pink', 2, 52, 58, 5.6], ['red', 91, 47, 62, 4.8], ['gold', 78, 36, 40, 5.2], ['pink', 27, 17, 40, 4.6], ['red', 70, 15, 44, 5.4]].map(([k, x, y, s, d]) => { const i = el('img', { src: `art/heart-${k}.webp`, alt: '' }); i.style.cssText = `--x:${x}%;--y:${y}%;--s:clamp(${s * .5}px,${s / 9}cqw,${s * 1.25}px);--d:${d}s;animation-delay:-${d * x % 7}s`; return i; }));
$('open').onsubmit = e => { e.preventDefault(); if (opened) return; music.wake(); const box = $('box');
  if (wheels.map(w => w.value).join('') !== code) { box.classList.remove('no'); void box.offsetWidth; box.classList.add('no'); $('msg').textContent = ['Not that one, cutie. Try again.', 'The teddies are shaking their heads.', S.hint][tries++ % 3]; return; }
  opened = true; $('msg').textContent = 'You got it!'; box.classList.add('un'); music.chime(); music.start(); const r = box.getBoundingClientRect(); setTimeout(() => fx.burst(r.left + r.width / 2, r.top + r.height * .55, 110), 650); setTimeout(() => go('pics'), 1500); };

/* photos */
const line = $('line'), ns = 'http://www.w3.org/2000/svg';
S.photos.forEach((p, i) => { const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 100 14'); svg.setAttribute('preserveAspectRatio', 'none'); svg.innerHTML = '<path d="M0 1Q50 19 100 1" vector-effect="non-scaling-stroke"/>';
  const lights = document.createElementNS(ns, 'svg'); lights.innerHTML = [.08, .22, .36, .64, .78, .92].map(t => `<circle r="4" cx="${t * 100}%" cy="${(1 + 36 * t * (1 - t)) / 14 * 100}%"/>`).join('');
  const im = el('img', { alt: p.caption, draggable: false }); if (p.src) im.src = p.src; im.style.objectPosition = `50% ${p.focus || '50%'}`; const b = el('button', { className: 'pol' }, im, el('span', { textContent: p.caption })); b.style.setProperty('--r', [-4, 3, -2, 4, -3, 2][i % 6] + 'deg');
  b.onclick = () => { if (now !== i) return show(i); const d = $('big'); d.querySelector('img').src = p.src; d.querySelector('img').alt = p.caption; d.querySelector('p').textContent = p.caption; d.hidden = false; d.querySelector('button').focus(); d.back = b; };
  line.append(el('li', {}, svg, lights, el('img', { className: 'clip', src: 'art/heart-gold.webp', alt: '' }), b)); });
let now = -1; const items = [...line.children], show = i => { const l = items[Math.max(0, Math.min(items.length - 1, i))]; line.scrollTo({ left: l.offsetLeft + l.offsetWidth / 2 - line.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); };
const mark = () => { const m = line.scrollLeft + line.clientWidth / 2; let k = 0, best = 1e9; items.forEach((l, i) => { const d = Math.abs(l.offsetLeft + l.offsetWidth / 2 - m); if (d < best) { best = d; k = i; } }); if (k === now) return; now = k; items.forEach((l, i) => l.classList.toggle('now', i === k)); $('count').textContent = `${k + 1} of ${items.length}`; $('prev').style.opacity = k ? 1 : .4; $('next').style.opacity = k < items.length - 1 ? 1 : .4; if (k === items.length - 1) $('tofilm').classList.add('beat'); };
line.addEventListener('scroll', mark, { passive: true }); new ResizeObserver(mark).observe(line); mark();
$('prev').onclick = () => show(now - 1); $('next').onclick = () => show(now + 1); line.onkeydown = e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); show(now + s); } };
const shut = () => { const d = $('big'); if (d.hidden) return; d.hidden = true; d.back?.focus(); }; $('big').onclick = shut; addEventListener('keydown', e => e.key === 'Escape' && shut());

/* video: starts from her tap, so browsers let it play with its own sound */
const vid = $('vid'); if (S.video) vid.src = S.video; if (S.videoCover) vid.poster = S.videoCover; vid.muted = false; vid.volume = 1;
vid.onplay = () => music.hush(true); vid.onpause = () => music.hush(false); vid.onended = () => { music.hush(false); $('toletter').classList.add('beat'); };
$('tofilm').onclick = () => { go('film'); vid.currentTime = 0; vid.muted = false; vid.play().catch(() => {}); };
$('toletter').onclick = () => go('letter');

/* letter */
const L = S.letter, paper = $('paper'); paper.append(el('img', { src: 'art/rose-red.webp', alt: '' }), el('img', { src: 'art/rose-pink.webp', alt: '' }), el('p', { className: 'hi', textContent: L.start }), ...L.paragraphs.map(t => el('p', { textContent: t })), el('p', { className: 'by', textContent: L.end + ' ' }, el('b', { textContent: L.from })));
paper.querySelectorAll('p').forEach((p, i) => p.style.setProperty('--i', i)); $('tonew').textContent = `Step into ${S.newYear} with me`;
$('env').onclick = () => { if ($('env').classList.contains('open')) return; $('env').classList.add('open'); music.chime(); const r = $('env').getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height * .5, 40); setTimeout(() => { $('env').hidden = $('lh').hidden = true; paper.hidden = $('tonew').hidden = false; $('letter').scrollTop = 0; }, calm ? 50 : 1750); };

/* new year */
const yr = [...String(S.newYear - 1)].map(n => Wheel(+n)); $('year').append(...yr.map(w => w.root)); let clock;
$('tonew').onclick = () => { go('newyear'); const t = String(S.newYear); yr.forEach((w, i) => { w.to(+String(S.newYear - 1)[i], 1); }); setTimeout(() => { yr.forEach((w, i) => { const a = w.value, b = +t[i]; if (a !== b) w.to(a + mod(b - a, 10), 1500); }); music.chime(); }, 1300); setTimeout(() => fx.burst(innerWidth / 2, innerHeight * .3, 90), 2600);
  clearInterval(clock); const tick = () => { const s = Math.floor((new Date(S.newYear, 0, 1) - new Date()) / 1000), z = n => String(n).padStart(2, '0'); $('count2').textContent = s > 0 ? `Midnight is ${Math.floor(s / 3600)}h ${z(Math.floor(s / 60) % 60)}m ${z(s % 60)}s away, and I already have my wish` : `${S.newYear} is here, and I already have my wish`; }; tick(); clock = setInterval(tick, 1000); };
$('again').onclick = () => go('letter');
$('restart').onclick = () => { opened = false; tries = 0; $('box').classList.remove('un', 'no'); $('msg').textContent = S.hint; wheels.forEach(w => w.to(0)); $('env').classList.remove('open'); $('env').hidden = $('lh').hidden = false; paper.hidden = $('tonew').hidden = true; show(0); go('lock'); };
}
