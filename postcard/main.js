(() => {
'use strict';
const $ = id => document.getElementById(id), qs = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CHOICES = {
  place: PLACES.map(p => [p.id, p.name]),
  weather: [['clear', 'Clear'], ['golden', 'Golden hour'], ['clouds', 'Cloudy']],
  light: [['auto', 'Your time'], ['day', 'Day'], ['night', 'Night']],
};
const NAMES = { place: 'Place', weather: 'Weather', light: 'Time of day' };
let saved = {}; try { saved = JSON.parse(localStorage.getItem('postcard') || '{}'); } catch (e) { /* private mode */ }
const state = {};
for (const k in CHOICES) state[k] = [qs.get(k), saved[k], CHOICES[k][0][0]].find(v => CHOICES[k].some(c => c[0] === v));

const place = () => PLACES.find(p => p.id === state.place);
const nameOf = (k, v) => k === 'weather' && place()[v] || CHOICES[k].find(x => x[0] === v)[1];
const night = () => { const h = new Date().getHours(); return state.light === 'auto' ? h < 6 || h >= 18 : state.light === 'night'; };
const file = () => '/postcard/web/' + state.place + '-' + state.weather + '-' + (night() ? 'night' : 'day') + '.jpg';
const pictures = new Map();
const load = src => { if (!pictures.has(src)) pictures.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { pictures.delete(src); no(new Error('Could not load ' + src)); }; i.src = src; })); return pictures.get(src); };

const painter = new Painter($('painting')), moving = new Moving($('moving'));
let shown = null, scene = null, asked = 0;
async function paint(seconds) {
  const src = file(), p = place(), turn = ++asked, look = { place: p, weather: state.weather, night: night() };
  let img; try { img = await load(src); } catch (e) { console.error(e); return; }
  if (turn !== asked) return;                                   // something else was picked while this one loaded
  document.body.classList.toggle('night', look.night);
  painter.show(img, p, still ? 0 : seconds);
  shown = src; scene = { ...look, horizon: painter.study.horizon, study: painter.study };
  stamps();
  if (still) { moving.x = null; moving.draw(0, scene); }
}
function write(first) {
  const p = place(), m = $('note'), put = () => { m.textContent = p.note; $('mark-a').textContent = p.postmark[0]; $('mark-b').textContent = p.postmark[1]; $('mark-a').style.fontSize = Math.min(7.6, 76 / p.postmark[0].length) + 'px'; m.classList.remove('swap'); };
  if (first || still) put(); else { m.classList.add('swap'); setTimeout(put, 250); }
}
function choose(kind, value, auto) {
  if (kind === 'place') spent = 0;
  if (state[kind] === value) return;
  state[kind] = value; label();
  if (!auto) try { localStorage.setItem('postcard', JSON.stringify(state)); } catch (e) { /* private mode */ }
  if (kind === 'place') write(false);
  if (file() !== shown) paint(kind === 'place' ? 4.5 : 3.2);
}

// ---------- the picture changes by itself; the border of the place switcher is the clock ----------
const EVERY = 30;                                               // seconds on each place
let spent = 0, paused = still; try { paused = still || localStorage.getItem('postcard-paused') === '1'; } catch (e) { /* private mode */ }
const file2 = id => file().replace(state.place, id);
const following = () => PLACES[(PLACES.indexOf(place()) + 1) % PLACES.length].id;
function tick(dt) {
  if (paused || open || $('card').matches('.turned, .under')) return;      // never change it under someone who is choosing, or reading the back or the letter
  const before = spent; spent += dt;
  if (before < EVERY - 8 && spent >= EVERY - 8) load(file2(following())).catch(() => {});
  if (spent >= EVERY) { spent = 0; const id = following(), from = state.place; load(file2(id)).then(() => { if (state.place === from && !paused && !open) choose('place', id, true); }, e => console.error(e)); }
  ring.style.strokeDashoffset = 100 - spent / EVERY * 100;
}
function hold(on) { paused = on; const b = $('hold'); b.setAttribute('aria-label', on ? 'Change places automatically' : 'Stay on this place'); b.title = b.getAttribute('aria-label'); b.classList.toggle('paused', on); b.parentNode.classList.toggle('held', on); }

// ---------- controls ----------
let open = null;
const label = () => document.querySelectorAll('.control').forEach(c => { const k = c.dataset.kind, name = nameOf(k, state[k]);
  c.querySelector('.now').textContent = name; c.querySelector('.pick').setAttribute('aria-label', NAMES[k] + ': ' + name);
  c.querySelectorAll('.menu button').forEach(b => { b.textContent = nameOf(k, b.dataset.value); b.setAttribute('aria-checked', String(b.dataset.value === state[k])); }); });
function shut(focus) { if (!open) return; open.querySelector('.menu').classList.remove('open'); const b = open.querySelector('.pick'); b.setAttribute('aria-expanded', 'false'); if (focus) b.focus(); open = null; }
function fold(c) { const was = open === c; shut(); if (was) return; open = c; c.querySelector('.menu').classList.add('open'); c.querySelector('.pick').setAttribute('aria-expanded', 'true'); c.querySelector('[aria-checked=true]').focus({ preventScroll: true }); }
document.querySelectorAll('.control').forEach(c => { const k = c.dataset.kind;
  c.innerHTML = '<button class="pick" type="button" aria-haspopup="menu" aria-expanded="false"><span class="now"></span><svg viewBox="0 0 10 7" aria-hidden="true"><path d="M1.2 5.4L5 1.6l3.8 3.8"/></svg></button><div class="menu" role="menu" aria-label="' + NAMES[k] + '"></div>';
  for (const [v, n] of CHOICES[k]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.value = v; b.tabIndex = -1; b.setAttribute('role', 'menuitemradio'); b.onclick = () => { shut(true); choose(k, v); }; c.querySelector('.menu').append(b); }
  c.querySelector('.pick').onclick = () => fold(c);
  c.onkeydown = e => { const all = [...c.querySelectorAll('.menu button')], at = all.indexOf(document.activeElement);
    if (e.key === 'Escape') { if (open) e.preventDefault(); shut(true); } else if (e.key === 'Tab') shut();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (open !== c) fold(c); else all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); } };
});
const timed = document.querySelector('.timed');
timed.insertAdjacentHTML('beforeend', '<button id="hold" class="hold" type="button"><svg viewBox="0 0 12 12" aria-hidden="true"><path class="bars" d="M3.5 2v8M8.500 2v8"/><path class="go" d="M3 1.500v9L10.500 6z"/></svg></button><svg class="ring" aria-hidden="true"><rect pathLength="100"/></svg>');
const ring = timed.querySelector('.ring rect');
$('hold').onclick = () => { hold(!paused); try { localStorage.setItem('postcard-paused', paused ? '1' : '0'); } catch (e) { /* private mode */ } };
hold(paused); $('hold').hidden = still;
document.addEventListener('pointerdown', e => { if (open && !open.contains(e.target)) shut(); });

// ---------- card ----------
const card = $('card');
function turn(back, focus = true) { card.classList.toggle('turned', back); $('front').inert = back; $('back').inert = !back; if (focus) $(back ? 'to-front' : 'to-back').focus({ preventScroll: true }); }
card.addEventListener('click', e => { const act = e.target.closest('a, button'); if (act ? act.classList.contains('turn') : String(getSelection()) === '') turn(!card.classList.contains('turned'), e.detail === 0); });   // keep keyboard users' place; a mouse click needs no focus ring

// ---------- the back: painted places are stamps, the rest are postmarks, the wishes are empty frames ----------
const li = (ul, html, vars) => { const e = document.createElement('li'); e.innerHTML = html; for (const v in vars) e.style.setProperty(v, vars[v]); $(ul).append(e); return e; };
PLACES.forEach((p, i) => { li('stamps', '<button type="button" data-id="' + p.id + '"><span class="stamp" style="display:block"><img alt=""></span>' + p.name + '</button>', { '--r': [-2, 1.5, -1, 2, -1.6][i % 5] + 'deg' }).firstChild.onclick = e => { choose('place', p.id); turn(false, e.detail === 0); }; });
NEXT.forEach(n => li('stamps', '<span class="blank"><i>next</i>' + n + '</span>'));
const SHAPES = ['<circle cx="50" cy="32" r="30"/><circle cx="50" cy="32" r="26.500"/>', '<rect x="7" y="12" width="86" height="40" rx="3"/><rect x="10.500" y="15.500" width="79" height="33" rx="1.500"/>', '<ellipse cx="50" cy="32" rx="45" ry="24"/><ellipse cx="50" cy="32" rx="41" ry="20.500"/>', '<path d="M18 10h64l14 22-14 22H18L4 32z"/>'];
BEEN.forEach(([n, y], i) => { const k = (i + (i / 6 | 0)) % 4, room = [46, 74, 72, 76][k], size = Math.min(13, room / (n.length * .62));
  li('marks', '<svg viewBox="0 0 100 64" role="img" aria-label="' + n + ', ' + y + '">' + SHAPES[k] + '<text x="50" y="32" font-size="' + size.toFixed(1) + '">' + n + '</text><text x="50" y="44" font-size="8.500">' + y + '</text></svg>', { '--r': [-7, 4, -3, 8, -5, 3, 6, -4, 5, -8, 2, -6][i % 12] + 'deg', '--y': [0, 3, -2, 2, -1, 3][i % 6] + 'px', '--c': ['#1c2547', '#a81259', '#0f6466', '#573a95'][(i * 3 + (i / 6 | 0)) % 4] }); });
function stamps() { const end = '-' + state.weather + '-' + (night() ? 'night' : 'day') + '.jpg'; $('stamp').src = '/postcard/web/stamps/' + state.place + end;
  document.querySelectorAll('#stamps button').forEach(b => { b.querySelector('img').src = '/postcard/web/stamps/' + b.dataset.id + end; b.setAttribute('aria-current', String(b.dataset.id === state.place)); }); }

const put = away => { $('card').classList.toggle('away', away); $('card-open').hidden = !away; (away ? $('card-open') : $('card-close')).focus({ preventScroll: true }); };
$('card-close').onclick = () => put(true); $('card-open').onclick = () => put(false);

// ---------- the pilot follows the pointer over the picture ----------
const pic = $('painting');
pic.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') moving.pointer = { x: e.clientX, y: e.clientY - 30 }; });
pic.addEventListener('pointerdown', e => { moving.pointer = { x: e.clientX, y: e.clientY - 30 }; });
document.documentElement.addEventListener('pointerleave', () => { moving.pointer = null; });

function size() { painter.resize(innerWidth, innerHeight); moving.resize(innerWidth, innerHeight); }
let w = innerWidth, h = innerHeight, wait;
addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth === w && Math.abs(innerHeight - h) < 90) return; w = innerWidth; h = innerHeight; size(); paint(1.5); }, 200); });
setInterval(() => { if (state.light === 'auto' && shown && file() !== shown) paint(6); }, 60000);

let last = performance.now(), idle = 0;
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (scene) { tick(dt); idle += dt; if (painter.painting) painter.step(dt); else if (idle > .05) { painter.step(idle); idle = 0; } moving.draw(dt, scene); }
  requestAnimationFrame(frame); }
label(); write(true); size(); paint(5);
if (!still) requestAnimationFrame(frame);
window.postcard = { painter, state };
})();
