self.Throws = (() => {
  const G = 32.17, R = Math.PI / 180;
  const RANGE = [['throw_flip', 24], ['throw_feed', 55], ['throw_quick', 105], ['throw_over', 165], ['throw_long', 400]];
  const spot = to => Array.isArray(to) ? to : Field.BASES[to];
  const place = (p, at) => { const s = Math.sin(at.yaw), k = Math.cos(at.yaw), x = at.mirror ? -p[0] : p[0]; return [at.x + x * k + p[2] * s, p[1] + (at.y || 0), at.z - x * s + p[2] * k]; };
  const face = (clip, at, to) => { const m = Field.info[clip], a = (m.aim || 0) * R * (at.mirror ? -1 : 1), o = { ...at, yaw: Field.yawTo(at.x, at.z, to) - a }; for (let i = 0; i < 6; i++) { const h = place(m.releaseAt, o); o.yaw = Math.atan2(to[0] - h[0], to[1] - h[2]) - a; } return o; };
  const flight = (h, to, mph, high = 4) => {
    const d = Math.hypot(to[0] - h[0], to[1] - h[2]), y = high - h[1]; let v = mph * 1.4667, q; const root = () => v ** 4 - G * (G * d * d + 2 * y * v * v); while ((q = root()) < 0) v *= 1.03;
    const up = Math.atan2(v * v - Math.sqrt(q), G * d), dir = Math.atan2(to[0] - h[0], to[1] - h[2]), s = v * Math.cos(up); return { from: h, v: [Math.sin(dir) * s, v * Math.sin(up), Math.cos(dir) * s], time: d / s, mph: v / 1.4667, up: up / R, dir }; };
  const pick = (from, base, o = {}) => {
    const to = spot(base), d = Math.hypot(to[0] - from.x, to[1] - from.z), at = { x: from.x, z: from.z, yaw: 0, mirror: !!o.left };
    let clip = o.clip || (o.running !== undefined && d > 40 ? 'throw_run' : o.low && d > 24 && d < 125 ? (d < 55 ? 'throw_feed' : 'throw_side') : RANGE.find(r => d <= r[1])[0]);
    const m = Field.info[clip], put = face(clip, at, to);
    const near = m.style ? Math.min(m.mph, 12 + d * .6) : m.mph, hand = place(m.releaseAt, put), fly = flight(hand, to, near * (o.arm || 1), o.high);
    return { clip, at: put, to, dist: d, start: m.start, take: m.take, leave: m.leave, ...fly, turn: clip !== 'throw_run' || o.running === undefined ? 0 : put.yaw - o.running };
  };
  const held = (man, clip, t, o = {}, out = new Park.T3.Vector3()) => { const m = Field.info[clip], k = o.taken ? 1 : Math.max(0, Math.min(1, (t - m.take + .02) / .04)); if (k >= 1) return Field.hand(man, out); Field.pocket(man, out); return k > 0 ? out.lerp(Field.hand(man, new Park.T3.Vector3()), k) : out; };
  const glove = (clip, t, o = {}) => { const m = Field.info[clip]; return o.taken ? Field.GLOVE.rest : Field.gloveAt(t, { catch: m.catch, take: m.take, held: m.catch === undefined }); };
  const ball = (h, t) => [h.from[0] + h.v[0] * t, h.from[1] + h.v[1] * t - G / 2 * t * t, h.from[2] + h.v[2] * t];
  const ez = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, turnTo = a => Math.atan2(Math.sin(a), Math.cos(a));
  const after = (man, clip, at, base, o = {}) => {
    const T3 = Park.T3, V = T3.Vector3, Q = T3.Quaternion, UP = new V(0, 1, 0), C = Field.info[clip], c0 = C.catch || 0, L = c => man.C.clips[c], last = c => L(c).t0 + (L(c).n - 1) / L(c).fps, end = last(clip) - c0, to = spot(base), side = at.mirror ? -1 : 1, left = !!at.mirror; o = { ...o, left };
    const readC = u => Field.read(man, clip, Math.min(u, end) + c0, at), feet = P => { man.set(P); man.g.updateMatrixWorld(true); return ['L', 'R'].map(s => ({ p: man.b['ft' + s].getWorldPosition(new V()), q: man.b['ft' + s].getWorldQuaternion(new Q()) })); };
    const H = [], h = 1 / 60; for (let u = -.1; u <= Math.max(end, 1.2) + h; u += h) { const P = readC(u); H.push({ u, p: P.p, f: feet(P) }); } const I = u => H[Math.max(0, Math.min(H.length - 2, Math.round((u + .1) / h)))], flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), speed = u => { const i = Math.max(0, Math.min(H.length - 7, Math.round((u + .1) / h))); return flat(H[i].p, H[i + 6].p) * 10; };
    const taken = C.take !== undefined; let S, how, run = 0, wait;
    if (o.run !== 0 && !taken) { // still running? then carry on into throw_run
      const a = I(.1).p, b = I(.22).p, v = Math.hypot(b[0] - a[0], b[2] - a[2]) / .12, way = Math.atan2(b[0] - a[0], b[2] - a[2]), d = Math.hypot(to[0] - b[0], to[1] - b[2]), R0 = Field.info.throw_run, W = L('throw_carry'), cyc = (W.n - 1) / W.fps, v0 = Field.info.throw_carry.speed;
      if (v > 7 && d > 40 && d < 130) { let best; for (let u0 = .28; u0 < .28 + cyc; u0 += .02) { // the moment to start the throw, chosen so that his running feet land where the catch left them
          const um = Math.min(.3, u0), m = I(um).p, place = y => { const D = v0 * (u0 - um); return { x: m[0] + Math.sin(y) * D, z: m[2] + Math.cos(y) * D, yaw: y, mirror: left }; }; let w = pick(place(way), base, { ...o, clip: 'throw_run' }); for (let i = 0; i < 3; i++) w = pick(place(w.at.yaw), base, { ...o, clip: 'throw_run' });
          const off = Math.abs(turnTo(w.at.yaw - way)); if (off > .75) continue; const carry = u => { const s = u - u0, k = ((R0.from[1] + s) % cyc + cyc) % cyc; return Field.read(man, 'throw_carry', k, { ...w.at, x: w.at.x + Math.sin(w.at.yaw) * v0 * s, z: w.at.z + Math.cos(w.at.yaw) * v0 * s }); };
          let miss = 0; for (const u of [.24, .3, .36]) { const f = feet(u < u0 ? carry(u) : Field.read(man, 'throw_run', R0.take - .1 + (u - u0), w.at)), g = I(u).f; miss += f[0].p.distanceTo(g[0].p) + f[1].p.distanceTo(g[1].p); } const cost = miss / 6 + u0 * 2.5; if (!best || cost < best.cost) best = { cost, u0, w, carry }; }
        if (best) { run = 1; how = best.w; const t0 = L('throw_run').t0; wait = best.u0 + R0.take - t0; S = u => u < best.u0 ? best.carry(u) : Field.read(man, 'throw_run', t0 + u - best.u0, how.at); } } }
    if (!run) { const gone = Field.next(clip, at); how = pick(gone, base, o); const off = Math.abs(turnTo(how.at.yaw - gone.yaw)), e = I(end).p; let still = 0; for (const k of H) if (k.u > 0 && k.u < end && flat(k.p, e) > 1.3) still = k.u; // body nearly where the throw begins
      const high = (C.catchAt || [0, 0])[1] > 4.5; wait = o.wait ?? Math.max(taken ? C.take - c0 + .12 : 0, high ? .5 : .43, Math.min(still + .16, end + .18)) + Math.max(0, off - .8) / 5.2; S = u => Field.read(man, how.clip, Math.max(L(how.clip).t0, u - wait + Field.info[how.clip].take), how.at); }
    const m = Field.info[how.clip], release = wait - m.take, W0 = Math.max(run ? .06 : .04, wait - (run ? .32 : .36)), W1 = wait - .02;
    const lift = [0, 1].map(j => { const air = []; let a = null; for (let i = 1; i < H.length; i++) { const k = H[i], sp = k.f[j].p.distanceTo(H[i - 1].f[j].p) * 60; if (sp > 3 && a === null) a = H[i - 1].u; if (sp <= 3 && a !== null) { air.push([a, k.u]); a = null; } } const w = air.find(w => w[1] > W0 + .06 && w[0] < W1 && w[1] - w[0] > .06); if (!w) return [W0, W1]; const b = Math.min(w[1], Math.max(W1, w[0] + .12)); return [Math.max(0, Math.min(w[0], b - .22)), b]; });
    const spin = (b, dq) => { const pq = b.parent.getWorldQuaternion(new Q()); b.quaternion.premultiply(pq).premultiply(dq).premultiply(pq.invert()); b.updateMatrixWorld(true); }, wp = b => new V().setFromMatrixPosition(b.matrixWorld);
    const leg = (s, G, q) => { const [th, sh, ft] = ['th', 'sh', 'ft'].map(n => man.b[n + s]), H0 = wp(th), K = wp(sh), a = H0.distanceTo(K), c = K.distanceTo(wp(ft)), d = G.clone().sub(H0), l = Math.min(d.length(), (a + c) * .998); d.normalize(); const v = K.clone().sub(H0), n = v.clone().addScaledVector(d, -v.dot(d)).normalize(), x = (a * a - c * c + l * l) / (2 * l), K2 = d.clone().multiplyScalar(x).addScaledVector(n, Math.sqrt(Math.max(0, a * a - x * x)));
      spin(th, new Q().setFromUnitVectors(v.normalize(), K2.normalize())); const k = wp(sh); spin(sh, new Q().setFromUnitVectors(wp(ft).sub(k).normalize(), G.clone().sub(k).normalize())); spin(ft, q.clone().multiply(ft.getWorldQuaternion(new Q()).invert())); };
    const rel = (A, B) => new Q().fromArray(A.q, 0).normalize().invert().multiply(new Q().fromArray(B.q, 0).normalize()), REF = rel(readC((W0 + W1) / 2), S((W0 + W1) / 2)); if (REF.w < 0) REF.set(-REF.x, -REF.y, -REF.z, -REF.w);
    const hips = (A, B, k, P) => { const r = rel(A, B), s = r.dot(REF) < 0 ? -1 : 1, w = Math.max(-1, Math.min(1, r.w * s)), n = Math.sqrt(1 - w * w); if (n > 1e-4) new Q().fromArray(A.q, 0).normalize().multiply(new Q().setFromAxisAngle(new V(r.x * s / n, r.y * s / n, r.z * s / n), 2 * Math.acos(w) * k)).toArray(P.q, 0); return P; };
    const glove = u => taken ? Field.GLOVE.rest : Field.gloveAt(u, { catch: 0, take: wait });
    const set = u => { const k = ez(u, W0, W1), on = Math.max(W1, lift[0][1], lift[1][1]); if (u >= on) man.set(S(u)); else if (u <= Math.min(W0, lift[0][0], lift[1][0])) man.set(readC(u)); else { const A = readC(u), B = S(u), fa = feet(A), fb = feet(B); man.set(hips(A, B, k, man.mix(A, B, k))); man.g.updateMatrixWorld(true); ['L', 'R'].forEach((s, j) => { const w = ez(u, ...lift[j]), up = Math.sin(Math.PI * w) * Math.min(.25, fa[j].p.distanceTo(fb[j].p) * .12), p = fa[j].p.clone().lerp(fb[j].p, w); p.y += up; leg(s, p, fa[j].q.clone().slerp(fb[j].q, w)); }); } man.flex(glove(u)); man.g.updateMatrixWorld(true); };
    return { how, run, take: wait, release, end: release + last(how.clip), taken, lift, set, glove, held: (u, out) => held(man, how.clip, u - release, { taken }, out) };
  };
  return { pick, after, face, place, flight, ball, held, glove, RANGE };
})();
