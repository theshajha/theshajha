// The real sky over each place: one small request to Open-Meteo (free, no key) covers every place at once.
// Until it answers, or if it never does, the place still gets its own clock and a clear sky.
(() => {
'use strict';
const KEEP = 15 * 60e3, WORDS = [[0, 'Clear'], [1, 'Mostly clear'], [2, 'Some clouds'], [3, 'Cloudy'], [48, 'Fog'], [57, 'Drizzle'], [67, 'Rain'], [77, 'Snow'], [82, 'Showers'], [86, 'Snow'], [99, 'Storm']];
let data = null, at = 0;
const local = (p, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: p.tz, ...opts }).format(new Date());
window.Sky = {
  async load() {
    if (data && Date.now() - at < KEEP) return false;
    try { const old = JSON.parse(sessionStorage.getItem('sky') || 'null'); if (!data && old && Date.now() - old.at < KEEP && old.n === PLACES.length) { data = old.data; at = old.at; return true; } } catch (e) { /* private mode */ }
    const list = i => PLACES.map(p => p.at[i]).join(',');
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + list(0) + '&longitude=' + list(1) + '&current=temperature_2m,weather_code,cloud_cover,precipitation&daily=sunrise,sunset&forecast_days=1&timezone=auto', { referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error('Weather: ' + r.status);
    const j = await r.json(); at = Date.now();
    data = Object.fromEntries(PLACES.map((p, i) => [p.id, { code: j[i].current.weather_code, cloud: j[i].current.cloud_cover, wet: j[i].current.precipitation, temp: Math.round(j[i].current.temperature_2m), rise: j[i].daily.sunrise[0].slice(11), set: j[i].daily.sunset[0].slice(11) }]));
    try { sessionStorage.setItem('sky', JSON.stringify({ at, data, n: PLACES.length })); } catch (e) { /* private mode */ }
    return true;
  },
  at(p) {
    const d = data && data[p.id], mins = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), now = mins(local(p, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
    const rise = d ? mins(d.rise) : 360, set = d ? mins(d.set) : 1080, night = now < rise || now >= set, low = Math.abs(now - rise) < 50 || Math.abs(now - set) < 50;
    const code = d ? d.code : 0, snow = (code >= 71 && code <= 77) || code === 85 || code === 86, rain = !snow && (code >= 51 || (d && d.wet > 0));
    const grey = rain || snow || (p.clouds === 'Fog' ? code === 45 || code === 48 || (d && d.cloud > 90) : code >= 3);
    return { weather: grey ? 'clouds' : low ? 'golden' : 'clear', night, rain, snow, temp: d ? d.temp : null, word: d ? WORDS.find(w => code <= w[0])[1] : 'Clear', time: local(p, { hour: 'numeric', minute: '2-digit', hourCycle: 'h12' }) };
  },
};
})();
