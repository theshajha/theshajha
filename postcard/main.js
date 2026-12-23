(() => {
'use strict';
const $ = id => document.getElementById(id), qs = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CHOICES = {
  place: PLACES.map(p => [p.id, p.name]),
  weather: [['now', 'Right now'], ['clear', 'Clear'], ['golden', 'Golden hour'], ['clouds', 'Cloudy']],
  light: [['now', 'Right now'], ['auto', 'Your time'], ['day', 'Day'], ['night', 'Night']],
};
const NAMES = { place: 'Place', weather: 'Weather', light: 'Time of day' };
let saved = {}; try { saved = JSON.parse(localStorage.getItem('postcard-2') || '{}'); } catch (e) { /* private mode */ }
const state = {};
for (const k in CHOICES) state[k] = [qs.get(k), saved[k], CHOICES[k][0][0]].find(v => CHOICES[k].some(c => c[0] === v));

const place = () => PLACES.find(p => p.id === state.place);
const nameOf = (k, v) => k === 'weather' && place()[v] || CHOICES[k].find(x => x[0] === v)[1];
function look(id = state.place) {                               // what a place looks like with these choices: the real sky, or the one that was picked
  const p = PLACES.find(q => q.id === id), sky = Sky.at(p), live = state.weather === 'now', h = new Date().getHours();
  const weather = live ? sky.weather : state.weather, night = state.light === 'now' ? sky.night : state.light === 'auto' ? h < 6 || h >= 18 : state.light === 'night';
  return { place: p, weather, night, rain: live ? sky.rain : !!p.rain && weather === 'clouds', snow: live && sky.snow, sky };
}
const file = id => { const l = look(id); return '/postcard/web/' + l.place.id + '-' + l.weather + '-' + (l.night ? 'night' : 'day') + '.webp'; };
const pictures = new Map();
const load = src => { if (!pictures.has(src)) pictures.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { pictures.delete(src); no(new Error('Could not load ' + src)); }; i.src = src; })); return pictures.get(src); };

const painter = new Painter($('painting')), moving = new Moving($('moving'));
let shown = null, scene = null, asked = 0, lens = null;
async function paint(seconds) {
  const src = file(), p = place(), turn = ++asked, now = look(); lens = null;
  let img; try { img = await load(src); } catch (e) { console.error(e); return; }
  if (turn !== asked) return;                                   // something else was picked while this one loaded
  document.body.classList.toggle('night', now.night);
  painter.show(img, p, still ? 0 : seconds);
  shown = src; scene = { ...now, horizon: painter.study.horizon, study: painter.study };
  stamps(); Sound.scene(p.id, now.rain);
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
  if (!auto) count(kind === 'light' ? 'time_picked' : kind + '_picked', { picked: value });
  if (!auto) try { localStorage.setItem('postcard-2', JSON.stringify(state)); } catch (e) { /* private mode */ }
  if (kind === 'place') write(false);
  if (file() !== shown) paint(kind === 'place' ? 4.5 : 3.2);
}

// ---------- the picture changes by itself; the border of the place switcher is the clock ----------
const EVERY = 15;                                               // seconds on each place
let spent = 0, paused = still; try { paused = still || localStorage.getItem('postcard-paused') === '1'; } catch (e) { /* private mode */ }
const following = () => PLACES[(PLACES.indexOf(place()) + 1) % PLACES.length].id;
function tick(dt) {
  if (paused || open || $('card').matches('.turned, .under, .writing, .got')) return;      // never change it under someone who is choosing, or reading the back or the letter
  const before = spent; spent += dt;
  if (before < EVERY - 8 && spent >= EVERY - 8) load(file(following())).catch(() => {});
  if (spent >= EVERY) { spent = 0; const id = following(), from = state.place; load(file(id)).then(() => { if (state.place === from && !paused && !open) choose('place', id, true); }, e => console.error(e)); }
  ring.style.strokeDashoffset = 100 - spent / EVERY * 100;
}
function hold(on) { paused = on; const b = $('hold'); b.setAttribute('aria-label', on ? 'Change places automatically' : 'Stay on this place'); b.title = b.getAttribute('aria-label'); b.classList.toggle('paused', on); b.parentNode.classList.toggle('held', on); }

// ---------- controls ----------
let open = null;
const label = () => document.querySelectorAll('.control').forEach(c => { const k = c.dataset.kind, sky = Sky.at(place()), name = state[k] !== 'now' ? nameOf(k, state[k]) : k === 'weather' ? sky.word + (sky.temp === null ? '' : ', ' + sky.temp + '°') : sky.time;
  const now = c.querySelector('.now'); if (k === 'weather' && state[k] === 'now' && sky.temp !== null) { const w = document.createElement('i'); w.textContent = sky.word + ', '; now.replaceChildren(w, sky.temp + '°'); } else now.textContent = name; c.querySelector('.pick').setAttribute('aria-label', NAMES[k] + ': ' + name);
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
card.addEventListener('click', e => { const act = e.target.closest('a, button, form'); if (act ? /^to-(back|front)$/.test(act.id) : String(getSelection()) === '') { count('card_flipped', {}, true); turn(!card.classList.contains('turned'), e.detail === 0); } });   // keep keyboard users' place; a mouse click needs no focus ring

// ---------- the back: painted places are stamps, the rest are postmarks, the wishes are empty frames ----------
const li = (ul, html, vars) => { const e = document.createElement('li'); e.innerHTML = html; for (const v in vars) e.style.setProperty(v, vars[v]); $(ul).append(e); return e; };
PLACES.forEach((p, i) => { li('stamps', '<button type="button" data-id="' + p.id + '"><span class="stamp" style="display:block"><img alt=""></span>' + p.name + '<small></small></button>', { '--r': [-2, 1.5, -1, 2, -1.6][i % 5] + 'deg' }).firstChild.onclick = e => { choose('place', p.id); turn(false, e.detail === 0); }; });
NEXT.forEach(n => li('stamps', '<span class="blank"><i>next</i>' + n + '</span>'));
const SHAPES = ['<circle cx="50" cy="32" r="30"/><circle cx="50" cy="32" r="26.500"/>', '<rect x="7" y="12" width="86" height="40" rx="3"/><rect x="10.500" y="15.500" width="79" height="33" rx="1.500"/>', '<ellipse cx="50" cy="32" rx="45" ry="24"/><ellipse cx="50" cy="32" rx="41" ry="20.500"/>', '<path d="M18 10h64l14 22-14 22H18L4 32z"/>'];
BEEN.forEach(([n, y], i) => { const k = (i + (i / 6 | 0)) % 4, room = [46, 74, 72, 76][k], size = Math.min(13, room / (n.length * .62));
  li('marks', '<svg viewBox="0 0 100 64" role="img" aria-label="' + n + ', ' + y + '">' + SHAPES[k] + '<text x="50" y="32" font-size="' + size.toFixed(1) + '">' + n + '</text><text x="50" y="44" font-size="8.500">' + y + '</text></svg>', { '--r': [-7, 4, -3, 8, -5, 3, 6, -4, 5, -8, 2, -6][i % 12] + 'deg', '--y': [0, 3, -2, 2, -1, 3][i % 6] + 'px', '--c': ['#1c2547', '#a81259', '#0f6466', '#573a95'][(i * 3 + (i / 6 | 0)) % 4] }); });
function stamps() { const pic = id => file(id).replace('web/', 'web/stamps/'); $('stamp').src = pic();
  document.querySelectorAll('#stamps button').forEach(b => { const id = b.dataset.id, sky = Sky.at(PLACES.find(p => p.id === id)); b.querySelector('img').src = pic(id); b.querySelector('small').textContent = sky.time; b.setAttribute('aria-current', String(id === state.place)); }); }
$('count').textContent = COUNTRIES + ' countries so far';

const put = away => { $('card').classList.toggle('away', away); $('card-open').hidden = !away; (away ? $('card-open') : $('card-close')).focus({ preventScroll: true }); };
$('card-close').onclick = () => put(true); $('card-open').onclick = () => put(false);

// ---------- the pilot follows the pointer over the picture ----------
const pic = $('painting');
let brush = null;
function sweep(e) {                                             // the pointer is a brush: it paints night over day, or day over night, and the picture slowly takes it back
  if (still || !scene) return;
  if (!lens) { count('painting_brushed', {}, true); const mine = lens = scene; load('/postcard/web/' + mine.place.id + '-clear-' + (mine.night ? 'day' : 'night') + '.webp').then(i => { if (lens === mine && scene === mine) painter.lens(i, mine.place); }).catch(() => {}); }
  const to = { x: e.clientX, y: e.clientY }, far = brush ? Math.hypot(to.x - brush.x, to.y - brush.y) : 0, gap = 20 * painter.U;
  if (brush && far < gap) return;
  const n = brush && far < 400 ? Math.min(12, Math.ceil(far / gap)) : 1; for (let i = 1; i <= n; i++) painter.touch(brush && n > 1 ? brush.x + (to.x - brush.x) * i / n : to.x, brush && n > 1 ? brush.y + (to.y - brush.y) * i / n : to.y);
  brush = to;
}
pic.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') moving.pointer = { x: e.clientX, y: e.clientY - 30 }; sweep(e); });
pic.addEventListener('pointerleave', () => { brush = null; }); pic.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') brush = null; });
pic.addEventListener('pointerdown', e => { moving.pointer = { x: e.clientX, y: e.clientY - 30 }; });
document.documentElement.addEventListener('pointerleave', () => { moving.pointer = null; });

function size() { painter.resize(innerWidth, innerHeight); moving.resize(innerWidth, innerHeight); }
let w = innerWidth, h = innerHeight, wait;
addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth === w && Math.abs(innerHeight - h) < 90) return; w = innerWidth; h = innerHeight; size(); paint(1.5); }, 200); });
const refresh = () => { label(); stamps(); if (shown && file() !== shown) paint(5); else if (scene) { Object.assign(scene, look()); Sound.scene(scene.place.id, scene.rain); } };
setInterval(() => Sky.load().catch(() => {}).then(refresh), 60000);

const hear = $('hear');
hear.onclick = async () => { const on = !Sound.on; hear.setAttribute('aria-pressed', String(on)); try { await Sound.set(on); count(on ? 'sound_on' : 'sound_off', { place: state.place }); hear.title = on ? 'Turn sound off' : 'Turn sound on'; } catch (e) { console.error(e); Sound.set(false); hear.setAttribute('aria-pressed', 'false'); hear.title = 'The sound did not load. Try again.'; } hear.setAttribute('aria-label', hear.title); };

let last = performance.now(), idle = 0;
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (scene) { tick(dt); idle += dt; if (painter.painting) painter.step(dt); else if (idle > .05) { painter.step(idle); idle = 0; } moving.draw(dt, scene); }
  requestAnimationFrame(frame); }
label(); write(true); size();
const sky = Sky.load().catch(e => { console.warn(e); });
Promise.race([sky, new Promise(ok => setTimeout(ok, 1200))]).then(() => { label(); paint(5); sky.then(refresh); });   // give the weather a moment, but never wait long for it
if (!still) requestAnimationFrame(frame);
window.postcard = { painter, state };
})();
