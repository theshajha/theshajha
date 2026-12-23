// The few things that really move: the paraglider, birds, lanterns, rain, a twinkle in the stars.
(() => {
'use strict';
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
window.Moving = class {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.t = rnd(0, 50); this.pointer = null; this.x = null;
    this.birds = Array.from({ length: 5 }, (_, i) => ({ dx: i * 26 + rnd(-6, 6), dy: Math.abs(i - 2) * 11 + rnd(-4, 4), p: rnd(0, TAU) }));
    this.lamps = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), z: rnd(.35, 1), p: rnd(0, TAU) }));
    this.drops = Array.from({ length: 130 }, () => ({ x: Math.random(), y: Math.random(), z: rnd(.4, 1) }));
    this.stars = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), p: rnd(0, TAU), s: rnd(.6, 1.5) })); }
  resize(W, H) { const d = Math.min(2, window.devicePixelRatio || 1); this.W = W; this.H = H; this.U = Math.min(1.5, Math.max(.6, Math.sqrt(W * H) / 1150));
    this.canvas.width = W * d; this.canvas.height = H * d; this.g.setTransform(d, 0, 0, d, 0, 0); this.x = null; }
  draw(dt, scene) {
    const { g, W, H } = this; this.t += dt; g.clearRect(0, 0, W, H);
    const { place, weather, night, rain, snow, horizon, study } = scene;
    if (night && weather === 'clear') this.twinkle(horizon, study.fixed);
    if (!night) this.flock(horizon);
    if (place.boat && place.boat.hideIn !== weather) this.boat(place.boat, study, night);
    if (place.glider) this.glider(dt, night);
    if (place.lanterns && night && weather !== 'clouds') this.lanterns(dt, horizon);
    if (snow) this.snow(dt, night); else if (rain) this.rain(dt, night);
  }
  twinkle(h, fixed) { const { g, W, t } = this; for (const s of this.stars) { if (fixed && s.x * W > fixed[0] - 20 && s.x * W < fixed[1] + 20) continue; const a = .5 + .5 * Math.sin(t * 1.6 + s.p); g.globalAlpha = a * .85; g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(s.x * W, s.y * h * .9, s.s * this.U, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  flock(h) { const { g, W, t, U } = this, span = W + 400, x = (t * 16 * U) % span - 200, y = h * .72 + Math.sin(t * .3) * 14; g.strokeStyle = '#27304a'; g.lineWidth = 1.7 * U; g.lineCap = 'round';
    for (const b of this.birds) { const f = Math.sin(t * 5 + b.p) * 3.5 * U, bx = x - b.dx * U, by = y + b.dy * U, s = 6 * U; g.beginPath(); g.moveTo(bx - s, by - f); g.quadraticCurveTo(bx - s * .4, by - f * .5 - 2 * U, bx, by); g.quadraticCurveTo(bx + s * .4, by - f * .5 - 2 * U, bx + s, by - f); g.stroke(); } }
  lanterns(dt, h) { const { g, W, H, U, t } = this; for (const l of this.lamps) { l.y -= dt * .012 * l.z; if (l.y < -.05) { l.y = 1; l.x = Math.random(); }
      const x = l.x * W + Math.sin(t * .4 + l.p) * 12 * U, y = l.y * H * .62, s = 8.5 * l.z * U, a = Math.min(1, (1 - l.y) * 6) * (.82 + .18 * Math.sin(t * 5 + l.p));
      const glow = g.createRadialGradient(x, y, 0, x, y, s * 4); glow.addColorStop(0, 'rgba(255,176,74,' + .42 * a + ')'); glow.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = glow; g.fillRect(x - s * 4, y - s * 4, s * 8, s * 8);
      g.globalAlpha = a; g.fillStyle = '#ffc868'; g.beginPath(); g.moveTo(x - s * .62, y + s * .8); g.quadraticCurveTo(x - s * .95, y - s * .7, x, y - s); g.quadraticCurveTo(x + s * .95, y - s * .7, x + s * .62, y + s * .8); g.closePath(); g.fill();
      g.fillStyle = '#fff1c2'; g.beginPath(); g.ellipse(x, y + s * .45, s * .38, s * .34, 0, 0, TAU); g.fill(); g.globalAlpha = 1; } }
  boat(b, study, night) {                // back and forth over its stretch of water, turning at the ends
    const { g, t } = this, span = b.to - b.from, lap = (t * .006 / span) % 2, go = lap < 1, x = study.toX(b.from + span * (go ? lap : 2 - lap)), y = study.toY(b.y) + Math.sin(t * 1.1) * 1.2;
    const s = b.size * (study.toY(1) - study.toY(0)) / 900, k = night ? .5 : 1, c = (r, gg, bb) => 'rgb(' + r * k + ',' + gg * k + ',' + (bb * k + (night ? 26 : 0)) + ')';
    g.save(); g.translate(x, y); g.scale(go ? s : -s, s); g.rotate(Math.sin(t * .8) * .015); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = night ? 'rgba(190,205,240,.35)' : 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-34, 9); g.lineTo(-62, 11); g.moveTo(-28, 13); g.lineTo(-48, 15); g.stroke();
    const shape = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };
    if (b.kind === 'abra') { g.fillStyle = c(98, 56, 32); g.beginPath(); g.moveTo(-40, -5); g.quadraticCurveTo(-26, 11, 0, 11); g.quadraticCurveTo(28, 11, 44, -9); g.quadraticCurveTo(24, 1, 0, 1); g.quadraticCurveTo(-24, 1, -40, -5); g.fill();
      g.strokeStyle = c(70, 42, 28); g.lineWidth = 2; g.beginPath(); for (const p of [-20, -2, 17]) { g.moveTo(p, 1); g.lineTo(p, -17); } g.stroke(); shape(c(238, 226, 200), [-25, -16], [-21, -21], [19, -21], [23, -16]);
      for (const [p, r, q, z] of [[-12, 200, 60, 60], [-5, 240, 236, 226], [5, 52, 92, 150], [11, 222, 160, 60]]) { g.fillStyle = c(r, q, z); g.fillRect(p - 2.5, -7, 5, 8); g.fillStyle = c(120, 78, 52); g.beginPath(); g.arc(p, -9.5, 2.4, 0, TAU); g.fill(); } }
    if (b.kind === 'ferry') { shape(c(226, 104, 34), [-38, 0], [42, 0], [36, 10], [-34, 10]); shape(c(240, 150, 62), [-32, -10], [32, -10], [36, 0], [-34, 0]); shape(c(246, 226, 196), [-22, -18], [20, -18], [24, -10], [-24, -10]); g.fillStyle = night ? '#ffd98a' : c(44, 62, 96); for (let i = -27; i < 30; i += 8) g.fillRect(i, -7, 5, 3.5); for (let i = -17; i < 17; i += 8) g.fillRect(i, -15.5, 5, 3); }
    if (b.kind === 'sail') { shape(c(250, 248, 240), [1, -44], [1, -2], [-20, -2]); shape(c(222, 230, 236), [3, -38], [3, -2], [19, -2]); g.strokeStyle = c(80, 60, 50); g.lineWidth = 1.6; g.beginPath(); g.moveTo(2, -46); g.lineTo(2, 2); g.stroke(); shape(c(52, 64, 98), [-22, 1], [24, 1], [16, 9], [-17, 9]); }
    if (night) { g.fillStyle = '#ffdf96'; g.beginPath(); g.arc(b.kind === 'sail' ? 2 : 24, b.kind === 'sail' ? -47 : -20, 2.2, 0, TAU); g.fill(); }
    g.restore(); }
  rain(dt, night) { const { g, W, H, U } = this; g.strokeStyle = night ? '#a9b9d6' : '#eef3f6'; g.lineCap = 'round';
    for (const d of this.drops) { d.y += dt * (.9 + d.z * .7); d.x -= dt * .05; if (d.y > 1.05) { d.y = -.05; d.x = Math.random() * 1.1; } const l = 20 * d.z * U; g.globalAlpha = .38 * d.z; g.lineWidth = 1.5 * d.z * U; g.beginPath(); g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W - l * .08, d.y * H + l); g.stroke(); } g.globalAlpha = 1; }
  snow(dt, night) { const { g, W, H, U, t } = this; g.fillStyle = night ? '#d5def2' : '#ffffff'; for (const d of this.drops) { d.y += dt * (.05 + d.z * .07); if (d.y > 1.03) { d.y = -.03; d.x = Math.random(); } g.globalAlpha = .5 + .45 * d.z; g.beginPath(); g.arc(d.x * W + Math.sin(t * .7 + d.z * 40) * 14 * U, d.y * H, 3 * d.z * U, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  glider(dt, night) {                    // he drifts on his own, and leans towards the pointer
    const { g, W, H, U, t } = this, phone = W < 760;
    let tx = W * (phone ? .6 : .72) + Math.sin(t * .13) * W * .09, ty = H * (phone ? .25 : .34) + Math.sin(t * .21) * H * .045;
    if (this.pointer) { tx = this.pointer.x; ty = Math.min(this.pointer.y, H * .8); }
    if (this.x === null) { this.x = tx; this.y = ty; this.vx = this.vy = 0; }
    const pull = Math.min(1, dt * .5), cap = 95 * U;
    this.vx += (Math.max(-cap, Math.min(cap, (tx - this.x) * .5)) - this.vx) * pull * 2; this.vy += (Math.max(-cap * .6, Math.min(cap * .6, (ty - this.y) * .5)) - this.vy) * pull * 2;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const s = U * (phone ? 1 : 1.25), lean = Math.max(-.38, Math.min(.38, this.vx / 190)) + Math.sin(t * .9) * .025;
    g.save(); g.translate(this.x, this.y); g.rotate(lean); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    const dim = night ? .62 : 1, col = (r, gg, b) => 'rgb(' + r * dim + ',' + gg * dim + ',' + Math.min(255, b * dim + (night ? 34 : 0)) + ')';
    const top = u => [Math.sin(u) * 76, -Math.cos(u) * 62 - 22], low = u => [Math.sin(u) * 68, -Math.cos(u) * 47 - 21], A = 1.18, N = 11;
    g.strokeStyle = night ? 'rgba(210,215,240,.5)' : 'rgba(30,32,60,.6)'; g.lineWidth = .7;
    for (let i = 0; i <= N; i += 1) { const p = low(-A + 2 * A * i / N), side = p[0] < 0 ? -5 : 5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(side, 40); g.stroke(); }
    for (let i = 0; i < N; i++) { const a = -A + 2 * A * i / N, b = -A + 2 * A * (i + 1) / N, p = top(a), q = top(b), r = low(b), o = low(a), m = top((a + b) / 2);
      g.fillStyle = i % 2 ? col(255, 206, 36) : col(222, 22, 120); g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(m[0] * 1.03, m[1] * 1.03, ...q); g.lineTo(...r); g.lineTo(...o); g.closePath(); g.fill();
      g.strokeStyle = i % 2 ? col(255, 236, 140) : col(250, 96, 168); g.lineWidth = 2.2; g.beginPath(); g.moveTo(p[0] * .97, p[1] * .97); g.lineTo(q[0] * .97, q[1] * .97); g.stroke(); }
    g.strokeStyle = col(110, 18, 74); g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(...low(-A + 2 * A * i / 24)); g.stroke();
    const swing = Math.sin(t * 1.3) * 1.5; g.translate(swing, 0);
    g.strokeStyle = col(48, 52, 82); g.lineWidth = 8; g.beginPath(); g.moveTo(-5, 45); g.quadraticCurveTo(-7, 57, 3, 58); g.stroke();              // harness
    g.strokeStyle = col(150, 96, 58); g.lineWidth = 5; g.beginPath(); g.moveTo(0, 56); g.lineTo(14, 55); g.lineTo(20, 65); g.stroke();                // legs
    g.strokeStyle = col(40, 36, 48); g.lineWidth = 4; g.beginPath(); g.moveTo(20, 66); g.lineTo(24, 66); g.stroke();
    g.strokeStyle = col(246, 244, 236); g.lineWidth = 8; g.beginPath(); g.moveTo(-1, 44); g.lineTo(0, 53); g.stroke();                                // shirt
    g.lineWidth = 3; g.beginPath(); g.moveTo(-2, 44); g.lineTo(-7, 34); g.moveTo(1, 44); g.lineTo(8, 33); g.stroke();
    g.fillStyle = col(168, 112, 74); g.beginPath(); g.arc(0, 34.5, 4.6, 0, TAU); g.fill(); g.fillStyle = col(28, 24, 34); g.beginPath(); g.arc(-.6, 33, 4.9, Math.PI * .95, TAU * 1.0); g.fill(); g.beginPath(); g.arc(.6, 36.6, 3.2, 0, Math.PI); g.fill();
    g.restore(); }
};
})();
