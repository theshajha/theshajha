// Counts visits and a few actions, and sends them to PostHog. No cookies, nothing kept on the device, no library.
// The id below is random and lives only as long as this page is open. What people write in a letter is never sent here, and neither is anything after the # in the address.
// Nothing is sent without a key (posthog_key in _config.yml), from a local copy, from automated browsers, or when the visitor's browser says not to track.
// To leave your own device out: open theshajha.com/?skip-me once.
(() => {
'use strict';
const tag = document.currentScript, key = tag.dataset.key, host = tag.dataset.host, local = /^(localhost|127\.)/.test(location.hostname);
let skip = false; try { if (new URLSearchParams(location.search).has('skip-me')) localStorage.setItem('postcard-skip', '1'); skip = localStorage.getItem('postcard-skip') === '1'; } catch (e) { /* private mode */ }
const quiet = skip || navigator.globalPrivacyControl || navigator.doNotTrack === '1' || (!local && (!key || navigator.webdriver));
const uuid7 = () => { const b = crypto.getRandomValues(new Uint8Array(16)); let t = Date.now(); for (let i = 5; i >= 0; i--) { b[i] = t % 256; t = Math.floor(t / 256); } b[6] = b[6] & 15 | 112; b[8] = b[8] & 63 | 128; const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };
const id = quiet ? '' : uuid7(), ua = navigator.userAgent, find = list => (list.find(x => x[1].test(ua)) || ['Other'])[0];
const from = (() => { try { const u = new URL(document.referrer); return u.host === location.host ? null : u; } catch (e) { return null; } })();
const about = {
  $process_person_profile: false, $session_id: id, $window_id: id, $lib: 'postcard', $host: location.host,
  $browser: find([['Microsoft Edge', /Edg/], ['Opera', /OPR/], ['Samsung Internet', /SamsungBrowser/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]]),
  $os: find([['iOS', /iPhone|iPad|iPod/], ['Android', /Android/], ['Windows', /Windows/], ['Mac OS X', /Mac OS X/], ['Linux', /Linux/]]),
  $device_type: /iPad|Tablet/.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/.test(ua) ? 'Mobile' : 'Desktop',
  $referrer: from ? from.origin + from.pathname : '$direct', $referring_domain: from ? from.host : '$direct',
};
for (const [k, v] of new URLSearchParams(location.search)) if (/^utm_(source|medium|campaign|content|term)$/.test(k)) about[k] = v.slice(0, 100);
const waiting = [], once = new Set();
function flush() {
  if (!waiting.length) return;
  const batch = waiting.splice(0);
  if (local) { console.log('Counted (not sent from a local copy):', batch.map(e => e.event).join(', ')); return; }
  navigator.sendBeacon(host + '/batch/', new Blob([JSON.stringify({ api_key: key, batch })], { type: 'text/plain' }));
}
window.count = (event, more, single) => {
  if (quiet || single && once.has(event)) return;
  once.add(event);
  const e = { event, distinct_id: id, timestamp: new Date().toISOString(), properties: { ...about, $current_url: location.origin + location.pathname, $pathname: location.pathname, ...more } };
  waiting.push(e); if (local) (window.counted = window.counted || []).push(e);
};
count('$pageview', { title: document.title });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a) return;
  if (a.protocol === 'mailto:') count('email_clicked'); else if (a.origin !== location.origin) count('link_clicked', { to: a.hostname + a.pathname.replace(/\/$/, '') });
}, true);
addEventListener('load', () => setTimeout(() => { flush(); setInterval(flush, 5000); }, 4000));   // after the painting, never before it
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
addEventListener('pagehide', () => { count('$pageleave'); flush(); });
})();
