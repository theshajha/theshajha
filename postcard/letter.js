// The long letter: one sheet of the same paper over the painting. Each page has its own address (#about, #work, …), so Back and links work.
(() => {
'use strict';
const $ = id => document.getElementById(id), sheet = $('sheet'), page = $('page'), card = $('card');
const PAGES = { about: 'about', work: 'work', writing: 'writing', books: 'books', 'serendipitous-experiments': 'writing', 'i-turned-28-today': 'writing', quotes: 'writing' };   // page: the tab it sits under
// Tabs are written in index.html. Posts and quotes come from their own pages on this site, so there is one copy of each.
const POSTS = { 'serendipitous-experiments': '/serendipitous-experiments/', 'i-turned-28-today': '/i-turned-28-today/', quotes: '/quotes.html' };
const post = page.querySelector('[data-page=post]'), got = new Map(), title = document.title;
const read = url => { if (!got.has(url)) got.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status + ' for ' + url); return r.text(); }).then(text => {
  const doc = new DOMParser().parseFromString(text, 'text/html'), out = document.createDocumentFragment(), h = document.createElement('h2'), when = doc.querySelector('.post-meta');
  h.textContent = doc.querySelector('h1').textContent.trim(); out.append(h);
  if (when) { const p = document.createElement('p'); p.className = 'when'; p.textContent = when.textContent.trim().replace(/\s+/g, ' '); out.append(p); }
  const body = doc.querySelectorAll('.post-content, body > .intro, .quote-card, .section-note');
  if (!body.length) throw new Error('Nothing to show from ' + url);
  body.forEach(n => out.append(n));
  out.querySelectorAll('script, style').forEach(n => n.remove());
  out.querySelectorAll('a[href]').forEach(a => { a.href = new URL(a.getAttribute('href'), new URL(url, location.origin)).href; });   // links on that page are written from its own address
  return out;
}).catch(e => { got.delete(url); throw e; })); return got.get(url); };
let from = null, now = null;
async function show() {
  const id = location.hash.slice(1), known = Object.hasOwn(PAGES, id);
  if (!known) { if (now) close(); return; }
  if (!now) { from = document.activeElement; card.classList.add('under'); card.inert = true; $('card-open').classList.add('under'); sheet.hidden = false; }
  now = id;
  sheet.querySelectorAll('nav a').forEach(a => { const here = a.hash.slice(1); if (here === PAGES[id]) a.setAttribute('aria-current', here === id ? 'page' : 'true'); else a.removeAttribute('aria-current'); });
  if (POSTS[id]) { try { const copy = (await read(POSTS[id])).cloneNode(true); if (now !== id) return; post.replaceChildren(copy); } catch (e) { console.error(e); if (now !== id) return; post.innerHTML = '<h2>This page did not load</h2><p>You can <a href="' + POSTS[id] + '">open it on its own page</a>.</p>'; } }
  const part = POSTS[id] ? post : page.querySelector('[data-page=' + id + ']');
  [...page.children].forEach(n => { n.hidden = n !== part; });
  page.scrollTop = 0; document.title = part.querySelector('h2').textContent + ' · ' + title;
  page.focus({ preventScroll: true });
}
function close() { now = null; sheet.hidden = true; card.classList.remove('under'); card.inert = false; $('card-open').classList.remove('under'); document.title = title; if (from && from.isConnected) from.focus({ preventScroll: true }); from = null; }
const leave = () => { history.pushState(null, '', location.pathname + location.search); show(); };
$('sheet-close').onclick = leave;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && now && !e.defaultPrevented) leave(); });
addEventListener('hashchange', show); addEventListener('popstate', show);
show();
})();
