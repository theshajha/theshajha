// Paints a picture onto a canvas stroke by stroke, then keeps touching it up for as long as it is on screen.
// The picture only supplies colour. Direction, size and order of the strokes are worked out here:
// strokes run along edges, stop where the colour changes, and get finer where there is more to see.
(() => {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TRIM = .045;                       // the generated plates have ragged paper edges; leave them out
const LAYERS = [                         // width in units, how closely packed, how much detail a spot needs
  { w: 40, pack: .62, need: 0, len: 4.2 },
  { w: 17, pack: .62, need: 0, len: 4.4 },
  { w: 8, pack: .66, need: .05, len: 4.6 },
  { w: 4, pack: .74, need: .13, len: 4.2 },
];

class Study {                            // everything the brush needs to know about one picture at one size
  constructor(img, W, H, place) {
    const w = this.w = Math.min(900, Math.round(W * .75)), h = this.h = Math.round(w * H / W);
    this.kx = w / W; this.ky = h / H;
    const iw = img.width * (1 - 2 * TRIM), ih = img.height * (1 - 2 * TRIM);
    const s = Math.max(W / iw, H / ih), sw = W / s, sh = H / s;
    const sx = img.width * TRIM + (iw - sw) * place.focus, sy = img.height * TRIM + (ih - sh) * .35;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    this.px = g.getImageData(0, 0, w, h).data;
    this.horizon = clamp((place.horizon * img.height - sy) / sh, 0, 1) * H;
    this.toX = f => (f * img.width - sx) / sw * W; this.toY = f => (f * img.height - sy) / sh * H;
    this.fixed = place.fixed ? place.fixed.map(this.toX) : null;
    const n = w * h, lum = new Float32Array(n);
    for (let i = 0; i < n; i++) lum[i] = (this.px[i * 4] * .3 + this.px[i * 4 + 1] * .59 + this.px[i * 4 + 2] * .11) / 255;
    const soft = blur(lum, w, h, 3);
    const xx = new Float32Array(n), xy = new Float32Array(n), yy = new Float32Array(n), busy = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, gx = soft[i + 1] - soft[i - 1], gy = soft[i + w] - soft[i - w];
      xx[i] = gx * gx; xy[i] = gx * gy; yy[i] = gy * gy; busy[i] = Math.abs(lum[i] - soft[i]) + Math.hypot(gx, gy);
    }
    this.xx = blur(xx, w, h, 4); this.xy = blur(xy, w, h, 4); this.yy = blur(yy, w, h, 4);
    this.busy = blur(busy, w, h, 2);
  }
  at(x, y) { return clamp(y * this.ky | 0, 0, this.h - 1) * this.w + clamp(x * this.kx | 0, 0, this.w - 1); }
  angle(x, y) {                          // along the edge that runs through here, or a lazy slant where nothing does
    const i = this.at(x, y), xx = this.xx[i], xy = this.xy[i], yy = this.yy[i];
    const lazy = y < this.horizon ? -.28 + Math.sin(x * .004 + y * .009) * .22 : .12 + Math.sin(x * .006 - y * .005) * .3;
    const e = xx + yy, sure = e / (e + 6e-4), along = Math.atan2(2 * xy, xx - yy) + Math.PI;   // double angles, so that opposite directions agree
    const vx = (xx - yy || xy) ? sure * Math.cos(along) : 0, vy = sure * Math.sin(along);
    return .5 * Math.atan2(vy + (1 - sure) * .55 * Math.sin(2 * lazy), vx + (1 - sure) * .55 * Math.cos(2 * lazy));
  }
}
function blur(src, w, h, r) {
  const mid = new Float32Array(src.length), out = new Float32Array(src.length), k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + clamp(x, 0, w - 1)];
    for (let x = 0; x < w; x++) { mid[y * w + x] = s * k; s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += mid[clamp(y, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s * k; s += mid[Math.min(h - 1, y + r + 1) * w + x] - mid[Math.max(0, y - r) * w + x]; } }
  return out;
}

window.Painter = class {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.study = null; this.queue = null; this.time = 0; this.other = null; this.healing = []; }
  resize(W, H) {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1), keep = document.createElement('canvas'), first = !this.W;
    if (!first) { keep.width = this.canvas.width; keep.height = this.canvas.height; keep.getContext('2d').drawImage(this.canvas, 0, 0); }
    this.W = W; this.H = H; this.U = clamp(Math.sqrt(W * H) / 1150, .55, 1.7);
    this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
    if (first) { this.g.fillStyle = '#e9e6dc'; this.g.fillRect(0, 0, this.canvas.width, this.canvas.height); }   // bare paper before the first stroke
    else this.g.drawImage(keep, 0, 0, this.canvas.width, this.canvas.height);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0); this.g.lineCap = 'round';
  }
  show(img, place, seconds) {            // a new picture, brushed across the old one
    this.study = new Study(img, this.W, this.H, place); this.other = null; this.healing = [];
    const { W, H, U } = this, list = [], dir = Math.random() < .5 ? 1 : -1;
    LAYERS.forEach((l, n) => {
      const step = l.w * U * l.pack;
      for (let y = -step; y < H + step; y += step) for (let x = -step; x < W + step; x += step) {
        const px = x + Math.random() * step, py = y + Math.random() * step;
        if (l.need && this.study.busy[this.study.at(px, py)] < l.need * (.45 + Math.random() * .8)) continue;
        const across = (dir > 0 ? px : W - px) / W * .8 + py / H * .2;
        list.push([across * .62 + n * .115 + Math.random() * .05, px, py, n]);
      }
    });
    list.sort((a, b) => a[0] - b[0]);
    this.queue = list; this.done = 0; this.clock = 0; this.seconds = seconds;
    if (!seconds) { for (const s of list) this.stroke(s[1], s[2], LAYERS[s[3]]); this.queue = null; }
  }
  lens(img, place) { this.other = new Study(img, this.W, this.H, place); }   // the same place at the other end of the day
  touch(x, y) {                          // paint that other time wherever the pointer goes; it fades back a little later
    if (!this.other || this.queue) return;
    const r = 62 * this.U;
    for (let n = 0; n < 22; n++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, l = LAYERS[n < 7 ? 1 : n < 16 ? 2 : 3];
      this.stroke(px, py, l, this.other); this.healing.push([this.time + 4, px, py, l]); }
  }
  get painting() { return !!this.queue; }
  step(dt) {
    this.time += dt;
    if (!this.study) return;
    const until = performance.now() + 11;
    if (this.queue) {
      this.clock += dt / this.seconds;
      while (this.done < this.queue.length && this.queue[this.done][0] < this.clock) {
        const s = this.queue[this.done++]; this.stroke(s[1], s[2], LAYERS[s[3]]);
        if ((this.done & 31) === 0 && performance.now() > until) { this.clock = Math.min(this.clock, s[0]); break; }
      }
      if (this.done >= this.queue.length) this.queue = null;
      return;
    }
    while (this.healing.length && this.healing[0][0] < this.time && performance.now() < until) { const [, x, y, l] = this.healing.shift(); this.stroke(x, y, LAYERS[1]); this.stroke(x + (Math.random() - .5) * 26 * this.U, y + (Math.random() - .5) * 20 * this.U, LAYERS[2]); this.stroke(x, y, l); }
    for (let i = 0; i < 70; i++) {       // the sky moves, so it needs the brush more often than the land
      const sky = Math.random() < .6, y = sky ? Math.random() * this.study.horizon : Math.random() * this.H, x = Math.random() * this.W;
      const b = this.study.busy[this.study.at(x, y)], fine = b * (.6 + Math.random() * .8);
      this.stroke(x, y, LAYERS[fine > .1 ? 3 : fine > .035 ? 2 : 1]);
    }
  }
  drift(x, y) {                          // clouds sway on the wind, more the higher they are
    let up = smooth(-this.study.horizon, -this.study.horizon * .55, -y);
    const f = this.study.fixed; if (f && up) up *= 1 - smooth(-90 * this.U, -35 * this.U, -Math.max(f[0] - x, x - f[1]));
    return up ? Math.sin(this.time * .06 + y * .004) * 34 * this.U * up : 0;
  }
  stroke(x, y, l, s = this.study) {
    const { g, U } = this, px = s.px, i = s.at(x + this.drift(x, y), y) * 4, r = px[i], gr = px[i + 1], b = px[i + 2];
    const w = l.w * U * (.75 + Math.random() * .5), a = s.angle(x, y) + (Math.random() - .5) * .2, ca = Math.cos(a), sa = Math.sin(a);
    const half = w * l.len * .5 * (.7 + Math.random() * .6), tol = l.w > 30 ? 90 : l.w > 12 ? 58 : 44, hop = Math.max(2, w * .4);
    const reach = d => {                 // how far the brush can go before it would cross into something else
      let t = 0;
      while (t < half) { const qx = x + ca * d * (t + hop), qy = y + sa * d * (t + hop), j = s.at(qx + this.drift(qx, qy), qy) * 4;
        if (Math.abs(px[j] - r) + Math.abs(px[j + 1] - gr) + Math.abs(px[j + 2] - b) > tol) break; t += hop; }
      return t;
    };
    const f = reach(1), k = reach(-1), hairs = clamp(Math.round(w / 2.6), 2, 9), gap = w / hairs, bend = (Math.random() - .5) * w * .5;
    for (let n = 0; n < hairs; n++) {
      const o = (n + .5) * gap - w / 2, j = (Math.random() - .5) * 20, f1 = f * (.75 + Math.random() * .3), k1 = k * (.75 + Math.random() * .3);
      g.strokeStyle = 'rgb(' + (r + j | 0) + ',' + (gr + j | 0) + ',' + (b + j | 0) + ')';
      g.globalAlpha = .72 + Math.random() * .28; g.lineWidth = gap * (1 + Math.random() * .5);
      const ox = x - sa * o, oy = y + ca * o;
      g.beginPath(); g.moveTo(ox - ca * k1, oy - sa * k1);
      g.quadraticCurveTo(ox - sa * bend, oy + ca * bend, ox + ca * f1 + .1, oy + sa * f1); g.stroke();
    }
    g.globalAlpha = 1;
  }
};
})();
