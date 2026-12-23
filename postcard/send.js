// Send this postcard: the note travels inside the link itself (after the #), so nothing is stored anywhere, not even on this site.
(() => {
'use strict';
const $ = id => document.getElementById(id), card = $('card'), form = $('write'), MAX = { to: 40, text: 220, from: 40 };
const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const mode = m => { card.classList.toggle('writing', m === 'write'); card.classList.toggle('got', m === 'got'); $('mine').hidden = !!m; form.hidden = m !== 'write'; $('got').hidden = m !== 'got'; $('address').hidden = !!m; $('send').hidden = !!m; $('sent-by').hidden = m !== 'got'; $('note').hidden = !!m; $('no-store').hidden = m !== 'write'; };
$('send').onclick = () => { count('postcard_started'); $('made').textContent = ''; mode('write'); form.elements.to.focus({ preventScroll: true }); };
$('not-now').onclick = () => { mode(''); $('send').focus({ preventScroll: true }); };
form.onsubmit = async e => {
  e.preventDefault();
  const note = {}; for (const k in MAX) note[k] = form.elements[k].value.trim().slice(0, MAX[k]);
  if (!note.text) { $('made').textContent = 'Write a line first.'; form.elements.text.focus(); return; }
  const url = location.origin + '/?place=' + window.postcard.state.place + '#card=' + pack(note);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'A postcard for you', url }); $('made').textContent = 'Sent.'; count('postcard_sent', { how: 'shared' }); return; } catch (err) { if (err.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); $('made').textContent = 'Link copied. Paste it to your friend.'; count('postcard_sent', { how: 'copied' }); }
  catch (err) { $('made').replaceChildren('Copy this link: ', Object.assign(document.createElement('input'), { value: url, readOnly: true })); $('made').querySelector('input').select(); }
};
function open() {
  const m = location.hash.match(/^#card=([\w-]+)$/); if (!m) return;
  let n; try { n = unpack(m[1]); } catch (e) { return; }
  const clip = k => String(n[k] || '').slice(0, MAX[k]);
  if (!clip('text')) return;
  $('got-to').textContent = clip('to') ? 'Dear ' + clip('to') + ',' : 'Hello,'; $('got-text').textContent = clip('text'); $('got-from').textContent = clip('from') ? 'From ' + clip('from') : '';
  mode('got'); count('postcard_opened');
}
$('meet').onclick = () => { history.replaceState(null, '', '/'); mode(''); $('title').scrollIntoView({ block: 'nearest' }); };
addEventListener('hashchange', open); open();
})();
