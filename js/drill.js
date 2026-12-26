self.Drill = (() => {
  const SET = {
    TIME: 7.5, DEEP: 92, // seconds to the bottom, how deep that is in picture units
    FALL: 6, LEAN: 11, DRAG: 1.8, SHAKE: .8, // how fast it tips by itself, how hard he can push it, how much the wood holds it, how unsteady it is
    KNOT: 1.15, KNOTS: 4, // how hard a knot kicks it, how many there are
    NEAT: [2.8, 6, 11], WALL: 34, // average distance from the middle for 3, 2 and 1 stars; how far off it comes out of the side
    MAX: .5, FILL: 1.9, // farthest it can lean, seconds for the corks and the plug
  };
  const W = 340, H = 320, RIM = 196, CX = 150, HALF = 47, BIT = 104, HOLE = 13, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const make = (r = Math.random) => ({ st: 'ready', r, t: 0, th: 0, om: 0, z: 0, x: 0, path: [[0, 0]], sum: 0, n: 0, spin: 0, dust: [], fill: 0, kick: 0, lean: 0, knots: Array.from({ length: SET.KNOTS }, (_, i) => ({ z: 16 + (i + .15 + r() * .6) * (SET.DEEP - 22) / SET.KNOTS, s: r() < .5 ? -1 : 1, hit: 0 })) });
  const start = d => { if (d.st !== 'ready') return; d.st = 'run'; d.om = (d.r() < .5 ? -1 : 1) * .12; };
  const step = (d, dt, lean) => {
    d.t += dt; d.kick = Math.max(0, d.kick - dt * 3); for (const q of d.dust) { q.v += 420 * dt; q.x += q.u * dt; q.y += q.v * dt; q.a -= dt * 1.5; } d.dust = d.dust.filter(q => q.a > 0);
    if (d.st === 'run') {
      d.lean = lean; d.spin += dt * 34; const v = SET.DEEP / SET.TIME; d.om += (SET.FALL * d.th + SET.LEAN * lean * .5 + (d.r() - .5) * SET.SHAKE * 9 - SET.DRAG * d.om) * dt; d.th = cl(d.th + d.om * dt, -SET.MAX, SET.MAX); if (Math.abs(d.th) === SET.MAX) d.om *= .3;
      const z = d.z + v * dt; for (const k of d.knots) if (!k.hit && z > k.z) { k.hit = 1; d.om += k.s * SET.KNOT; d.kick = 1; } d.z = z; d.x -= Math.tan(d.th) * v * dt * 2.3; d.sum += Math.abs(d.x) * dt; d.n += dt; const l = d.path[d.path.length - 1]; if (z - l[1] > 1.5) d.path.push([d.x, z]);
      if (d.r() < dt * 40) d.dust.push({ x: d.x * .2 + (d.r() - .5) * 26, y: -2, u: (d.r() - .5) * 150, v: -60 - d.r() * 90, a: .9, s: 1.5 + d.r() * 2.5 });
      if (Math.abs(d.x) > SET.WALL) d.st = 'out'; else if (d.z >= SET.DEEP) { d.path.push([d.x, d.z]); d.st = 'fill'; }
    } else if (d.st === 'fill') { d.fill += dt; if (d.fill >= SET.FILL) d.st = 'end'; }
    return d.st;
  };
  const off = d => d.n ? d.sum / d.n : 0, neat = d => { const a = off(d); return a < SET.NEAT[0] ? 3 : a < SET.NEAT[1] ? 2 : a < SET.NEAT[2] ? 1 : 0; };
  const at = (d, z) => { for (let i = 1; i < d.path.length; i++) if (d.path[i][1] >= z) { const [a, b] = [d.path[i - 1], d.path[i]], k = (z - a[1]) / (b[1] - a[1] || 1); return a[0] + (b[0] - a[0]) * k; } return d.path[d.path.length - 1][0]; };

  const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  const draw = (g, d) => {
    g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; const jig = d.st === 'run' ? Math.sin(d.t * 90) * (.5 + d.kick * 2.4) : 0;
    const wood = g.createLinearGradient(CX - HALF, 0, CX + HALF, 0); wood.addColorStop(0, '#8a5a2c'); wood.addColorStop(.18, '#c98f50'); wood.addColorStop(.5, '#dba868'); wood.addColorStop(.82, '#c98f50'); wood.addColorStop(1, '#7d4f25');
    g.save(); g.beginPath(); g.moveTo(CX - HALF, H); g.lineTo(CX - HALF, RIM + 14); g.quadraticCurveTo(CX - HALF, RIM, CX - HALF + 14, RIM); g.lineTo(CX + HALF - 14, RIM); g.quadraticCurveTo(CX + HALF, RIM, CX + HALF, RIM + 14); g.lineTo(CX + HALF, H); g.closePath(); g.fillStyle = wood; g.fill(); g.clip();
    g.strokeStyle = '#a4703a88'; g.lineWidth = 1.4; for (let i = -4; i < 5; i++) { g.beginPath(); for (let y = 0; y <= H - RIM; y += 8) { let x = CX + i * 11 + Math.sin(y * .035 + i * 1.7) * 2.4; for (const k of d.knots) { const e = y - k.z, dx = x - (CX + k.s * 15); x += Math.sign(dx || 1) * 9 * Math.exp(-e * e / 90 - dx * dx / 160); } y ? g.lineTo(x, RIM + y) : g.moveTo(x, RIM); } g.stroke(); }
    for (const k of d.knots) for (const [r, c] of [[8, '#8b5628'], [5, '#6d3f1b'], [2.2, '#4a2812']]) { g.fillStyle = c; g.beginPath(); g.ellipse(CX + k.s * 15, RIM + k.z, r, r * .72, .2 * k.s, 0, 7); g.fill(); }
    if (d.path.length > 1) { const lay = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); d.path.forEach(([x, z], i) => i ? g.lineTo(CX + x, RIM + z) : g.moveTo(CX + x, RIM - 4)); g.lineTo(CX + d.x, RIM + d.z); g.stroke(); }; lay(HOLE * 2 + 3, '#5b3517'); lay(HOLE * 2 - 1, '#1f1009'); }
    if (d.st !== 'fill' && d.st !== 'end') { g.setLineDash([5, 6]); g.strokeStyle = '#fff3d6a0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(CX, RIM + 4); g.lineTo(CX, RIM + SET.DEEP); g.stroke(); g.setLineDash([]); }
    if (d.fill) { const n = 5, len = SET.DEEP / (n + .7); for (let i = 0; i < n; i++) { const t = cl((d.fill - i * .22) / .3, 0, 1); if (t <= 0) continue; const z = SET.DEEP - len * (i + .5), zz = -30 + (z + 30) * t * t, a = at(d, Math.max(0, zz - 5)), b = at(d, Math.max(0, zz + 5)); g.save(); g.translate(CX + (a + b) / 2, RIM + zz); g.rotate(-Math.atan2(b - a, 10)); g.fillStyle = '#e3bd86'; g.strokeStyle = '#8b5d2e'; g.lineWidth = 1.5; box(g, -HOLE + 2, -len / 2 + 1, HOLE * 2 - 4, len - 2, 3); g.fill(); g.stroke(); g.fillStyle = '#b98a50'; for (let q = 0; q < 6; q++) { g.fillRect(-8 + (q * 7 + i * 5) % 16, -5 + (q * 5 + i * 3) % 10, 2, 1.6); } g.restore(); } const t = cl((d.fill - 1.35) / .35, 0, 1); if (t > 0) { g.fillStyle = neat(d) > 1 ? '#d3a061' : '#efcf9b'; g.strokeStyle = '#6d431c'; g.lineWidth = neat(d) > 1 ? .8 : 2; box(g, CX - HOLE, RIM - 24 + 24 * t - (neat(d) > 1 ? 0 : 5), HOLE * 2, 14, 2); g.fill(); g.stroke(); } }
    g.restore(); g.strokeStyle = '#4a2c14'; g.lineWidth = 3; g.beginPath(); g.moveTo(CX - HALF, H); g.lineTo(CX - HALF, RIM + 14); g.quadraticCurveTo(CX - HALF, RIM, CX - HALF + 14, RIM); g.lineTo(CX + HALF - 14, RIM); g.quadraticCurveTo(CX + HALF, RIM, CX + HALF, RIM + 14); g.lineTo(CX + HALF, H); g.stroke();
    if (neat(d) < 2 && d.fill > 1.7) { g.fillStyle = '#efcf9b'; box(g, CX - HOLE, RIM - 5, HOLE * 2, 7, 2); g.fill(); g.strokeStyle = '#6d431c'; g.lineWidth = 2; g.stroke(); }
    for (const s of [-1, 1]) { g.fillStyle = '#4d5661'; g.strokeStyle = '#1d2127'; g.lineWidth = 2.5; box(g, s < 0 ? CX - HALF - 44 : CX + HALF, H - 24, 44, 40, 4); g.fill(); g.stroke(); g.fillStyle = '#7b8794'; g.fillRect(s < 0 ? CX - HALF - 40 : CX + HALF + 6, H - 20, 34, 4); }
    if (d.st === 'out') { const s = Math.sign(d.x); g.fillStyle = '#1f1009'; g.beginPath(); g.ellipse(CX + s * HALF, RIM + d.z, 7, 13, 0, 0, 7); g.fill(); g.strokeStyle = '#e9c48c'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .5; g.beginPath(); g.moveTo(CX + s * (HALF + 4), RIM + d.z + (i - 2.5) * 4); g.lineTo(CX + s * (HALF + 13 + i % 3 * 5), RIM + d.z + (i - 2.5) * 9); g.stroke(); } }
    if (d.st === 'ready' || d.st === 'run' || d.st === 'out') {
      g.save(); g.translate(CX + d.x + jig * .5, RIM + d.z - (d.st === 'ready' ? 5 : 0)); g.rotate(d.th + jig * .004);
      g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(-9, -12); g.lineTo(-9, -BIT); g.lineTo(9, -BIT); g.lineTo(9, -12); g.closePath(); const st = g.createLinearGradient(-9, 0, 9, 0); st.addColorStop(0, '#59626c'); st.addColorStop(.4, '#e3e8ec'); st.addColorStop(1, '#6b747e'); g.fillStyle = st; g.fill(); g.clip(); g.strokeStyle = '#2f353c'; g.lineWidth = 5; for (let y = -BIT - 24; y < 20; y += 17) { const o = d.spin * 7 % 17; g.beginPath(); g.moveTo(-11, y + o + 9); g.quadraticCurveTo(0, y + o + 6, 11, y + o - 5); g.stroke(); } g.restore();
      g.strokeStyle = '#17191d'; g.lineWidth = 2.5; g.fillStyle = '#8d98a3'; g.beginPath(); g.moveTo(-11, -BIT + 4); g.lineTo(11, -BIT + 4); g.lineTo(17, -BIT - 18); g.lineTo(-17, -BIT - 18); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#4b545e'; for (let i = -2; i < 3; i++) g.fillRect(i * 6.5 - 1 + Math.sin(d.spin + i) * 1.2, -BIT - 15, 2.2, 13);
      g.fillStyle = '#22242a'; box(g, 8, -BIT - 66, 92, 25, 9); g.fill(); g.stroke(); g.strokeStyle = '#17191d'; g.lineWidth = 6; g.beginPath(); g.moveTo(98, -BIT - 54); g.quadraticCurveTo(128, -BIT - 54, 134, -BIT - 20); g.stroke(); g.lineWidth = 2.5;
      const bd = g.createLinearGradient(-24, 0, 24, 0); bd.addColorStop(0, '#a8661a'); bd.addColorStop(.35, '#f0b545'); bd.addColorStop(1, '#b06f1e'); g.fillStyle = bd; box(g, -24, -BIT - 78, 48, 61, 9); g.fill(); g.stroke(); g.fillStyle = '#3a2a14'; for (let i = 0; i < 3; i++) { box(g, -15, -BIT - 71 + i * 6, 30, 2.6, 1); g.fill(); }
      g.fillStyle = '#d29a70'; g.strokeStyle = '#5e3a22'; g.lineWidth = 2; box(g, 40, -BIT - 73, 40, 15, 7); g.fill(); g.stroke(); for (let i = 0; i < 4; i++) { box(g, 38 + i * 11, -BIT - 63, 12, 29, 6); g.fill(); g.stroke(); }
      g.fillStyle = '#17191d'; box(g, -20, -BIT - 47, 40, 16, 8); g.fill(); g.fillStyle = Math.abs(d.th) < .07 ? '#8fe06a' : Math.abs(d.th) < .2 ? '#e8d64a' : '#ef7a5c'; box(g, -17, -BIT - 44, 34, 10, 5); g.fill(); g.fillStyle = '#ffffffdd'; g.beginPath(); g.ellipse(cl(d.th * 42, -12, 12), -BIT - 39, 5, 4, 0, 0, 7); g.fill(); g.strokeStyle = '#17191d'; g.lineWidth = 1.3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 6.5, -BIT - 44); g.lineTo(s * 6.5, -BIT - 34); g.stroke(); }
      g.restore();
    }
    for (const q of d.dust) { g.globalAlpha = cl(q.a, 0, 1); g.fillStyle = '#ecca95'; g.fillRect(CX + q.x, RIM + q.y, q.s, q.s); } g.globalAlpha = 1;
  };
  return { SET, W, H, make, start, step, neat, off, draw };
})();
