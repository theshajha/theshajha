// The long letter: one sheet of the same paper over the painting. Every page of it is a real page of the site (_layouts/letter.html);
// moving between them swaps only the sheet, so the painting carries on.
(() => {
'use strict';
const $ = id => document.getElementById(id), sheet = $('sheet'), page = $('page'), card = $('card');
const OLD = { about: '/about/', work: '/work/', writing: '/writing/', books: '/books/', 'serendipitous-experiments': '/serendipitous-experiments/', 'i-turned-28-today': '/i-turned-28-today/', quotes: '/quotes.html' };   // the first version used #about and so on
const got = new Map();
const read = path => { if (!got.has(path)) got.set(path, fetch(path).then(r => { if (!r.ok) throw new Error(r.status + ' for ' + path); return r.text(); }).then(text => {
  const doc = new DOMParser().parseFromString(text, 'text/html'), body = doc.getElementById('page');
  if (!body) throw new Error('Not a letter page: ' + path);
  return { title: doc.title, tab: body.dataset.tab, html: body.innerHTML };
}).catch(e => { got.delete(path); throw e; })); return got.get(path); };
let from = null, asked = 0, home = 'Shashank Jha';
function lift(open) { sheet.hidden = !open; card.classList.toggle('under', open); card.inert = open; $('card-open').classList.toggle('under', open); }
async function show(path, top) {
  const turn = ++asked;
  if (path === '/') { lift(false); document.title = home; count('$pageview', { title: home }); const back = from && from.isConnected ? from : card.querySelector('.turn-like'); if (!card.classList.contains('away')) back.focus({ preventScroll: true }); from = null; return; }
  let p; try { p = await read(path); } catch (e) { location.assign(path); return; }      // anything that is not part of the letter opens as usual
  if (turn !== asked) return;
  if (sheet.hidden) from = document.activeElement;
  page.innerHTML = p.html; page.dataset.tab = p.tab; document.dispatchEvent(new Event('letter-page')); document.title = p.title;
  sheet.querySelectorAll('nav a').forEach(a => { if (a.pathname === '/' + p.tab + '/') a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  count('$pageview', { title: p.title });
  lift(true); page.scrollTop = top || 0; page.focus({ preventScroll: true });
}
async function go(path) {
  if (path !== '/') { try { await read(path); } catch (e) { location.assign(path); return; } }
  history.replaceState({ top: page.scrollTop }, ''); history.pushState(null, '', path); show(path);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || /^\/(memes|postcard|assets)\//.test(a.pathname)) return;
  e.preventDefault(); if (a.pathname !== location.pathname) go(a.pathname);
});
$('sheet-close').onclick = () => go('/');
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden && !e.defaultPrevented) go('/'); });
addEventListener('popstate', e => show(location.pathname, e.state && e.state.top));
const old = location.pathname === '/' && OLD[location.hash.slice(1)];
if (old) { history.replaceState(null, '', old); show(old); }
})();
