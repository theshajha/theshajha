// The letter page: a visitor writes to Shashank. The letter goes to the small service in /letterbox, which checks it and keeps it private until he publishes it.
(() => {
'use strict';
const $ = id => document.getElementById(id);
let draft = {}, sending = false;                                 // the draft survives a look at another page, but not a reload
const say = (text, no) => { const s = $('said'); if (s) { s.textContent = text; s.classList.toggle('no', !!no); } };
function robot(form) {                                          // Cloudflare's check for bots; loaded only when someone starts to write
  const key = form.dataset.robot; if (!key || form.dataset.asked) return; form.dataset.asked = '1';
  const put = () => window.turnstile.render('#robot', { sitekey: key, appearance: 'interaction-only' });
  if (window.turnstile) put(); else document.head.append(Object.assign(document.createElement('script'), { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', onload: put }));
}
async function open() {
  const form = $('write'); if (!form) return;
  for (const k of ['text', 'name']) form.elements[k].value = draft[k] || ''; form.elements.show.checked = !!draft.show;
  try {
    const r = await fetch(form.dataset.to + '/letters'); if (!r.ok) throw new Error('Letters: ' + r.status);
    const { letters } = await r.json(), box = $('letters'); if (!letters.length || !box || !box.hidden) return;
    for (const l of letters) { const d = document.createElement('div'), t = document.createElement('p'), w = document.createElement('p'); d.className = 'got'; t.className = 'words'; w.className = 'who'; t.textContent = l.text; w.textContent = l.name + ', ' + new Date(l.created + '-15').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); d.append(t, w); box.append(d); }
    box.hidden = false;
  } catch (e) { console.warn(e); }                              // writing still works when the old letters do not load
}
document.addEventListener('input', e => { const f = e.target.closest('#write'); if (!f) return; draft = { text: f.elements.text.value, name: f.elements.name.value, show: f.elements.show.checked }; count('letter_started', {}, true); robot(f); });
document.addEventListener('submit', async e => {
  const f = e.target.closest('#write'); if (!f) return;
  e.preventDefault(); if (sending) return;
  const v = f.elements;
  if (!v.text.value.trim()) { say('Write a line first.', true); v.text.focus(); return; }
  if (!v.name.value.trim()) { say('Add your name, so I know who wrote it.', true); v.name.focus(); return; }
  const button = f.querySelector('button'); sending = button.disabled = true; say('Sending...');
  try {
    const r = await fetch(f.dataset.to + '/letters', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: v.text.value, name: v.name.value, show: v.show.checked, website: v.website.value, place: window.postcard.state.place, token: window.turnstile && f.dataset.asked ? window.turnstile.getResponse() : '' }) });
    const j = await r.json();
    if (r.ok) { count('letter_sent', { may_show: v.show.checked }); say(v.show.checked ? 'Sent. Thank you. I read it first, so it may take a while to show up here.' : 'Sent. Thank you. Only I will read it.'); draft = {}; f.reset(); }
    else { if (j.why) count('letter_stopped', { why: j.why }); say(j.error, true); }
  } catch (err) { console.error(err); say('That did not send. Your letter is still here, so try again.', true); }
  if (window.turnstile && f.dataset.asked) window.turnstile.reset();
  sending = button.disabled = false;
});
document.addEventListener('letter-page', open); open();
})();
