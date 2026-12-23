// Sound is off until someone turns it on, and nothing is downloaded before that. One 95 KB loop per place; rain is made here, from noise.
(() => {
'use strict';
let ctx = null, on = false, want = null, wet = false, playing = null, rain = null;
const tapes = new Map();
const tape = id => { if (!tapes.has(id)) tapes.set(id, fetch('/postcard/sound/' + id + '.mp3').then(r => { if (!r.ok) throw new Error('Sound: ' + r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).then(seamless).catch(e => { tapes.delete(id); throw e; })); return tapes.get(id); };
function seamless(b) {                   // fold the end over the start, so the loop has no click
  const over = Math.floor(b.sampleRate * 1.2), n = b.length - over, out = ctx.createBuffer(1, n, b.sampleRate), from = b.getChannelData(0), to = out.getChannelData(0);
  for (let i = 0; i < n; i++) { const k = i / over; to[i] = i < over ? from[i] * Math.sqrt(k) + from[n + i] * Math.sqrt(1 - k) : from[i]; }
  return out;
}
function start(buffer, level, filter) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; s.loop = true; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(level, ctx.currentTime + 1.6); (filter ? s.connect(filter) : s).connect(g).connect(ctx.destination); s.start(); return { s, g }; }
function stop(v) { if (!v) return; const t = ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + 1.2); v.s.stop(t + 1.3); }
function shower() { const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .35; return start(b, .035, f); }
async function play() {
  if (!on || !want) return;
  const id = want;
  if (wet && !rain) rain = shower(); else if (!wet && rain) { stop(rain); rain = null; }
  if (playing && playing.id === id) return;
  const b = await tape(id);
  if (!on || want !== id || (playing && playing.id === id)) return;
  stop(playing); playing = { id, ...start(b, .8) };
}
window.Sound = {
  get on() { return on; },
  scene(id, rainy) { want = id; wet = rainy; play().catch(e => console.error(e)); },
  async set(yes) {                       // called from a tap, which is the only way a browser allows sound
    on = yes;
    if (!yes) { stop(playing); stop(rain); playing = rain = null; return; }
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume(); await play();
  },
};
document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
})();
