self.Defense = (() => {
  const P = Park, V = P.T3.Vector3, Q = P.T3.Quaternion, UP = new V(0, 1, 0), R = Math.PI / 180, PI = Math.PI, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x, a, b) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k;
  const SET = {
    cover: 21,                          // how fast a man runs to a base, ft/s
    stretch: .5, slack: 1.1,            // how much a move's steps may be lengthened: share of its own travel, plus feet
    turn: 1.15,                         // sharpest bend from the run into a move, radians
    close: .1,                          // a play closer than this goes to the runner, seconds
    bold: { bat: .42, run: .3, home: .16, spread: .22 }, // how far ahead of the ball a runner wants to be before he tries for a base, and how much his judgement varies
    home: [.3, .9, 230, 110], wall: .6, // a throw home from the outfield takes this much longer than a perfect one straight to the plate: always, and more from this many feet on over the next so many. wall: again, after he had to dig it out at the wall
    first: .15,                         // runners leave this long after contact
    arm: 1.06,                          // throws, against the speed in the clip
    hurry: 1.1, two: 1.22,              // how much quicker than the clip an infielder gets rid of the ball, and when he wants two
  };
  const B = [Field.BASES.home, Field.BASES.first, Field.BASES.second, Field.BASES.third, Field.BASES.home];
  let man, L, I, T_RUN, lib; const H = {}, PH = {};
  const rot = (p, y) => [p[0] * Math.cos(y) + p[1] * Math.sin(y), -p[0] * Math.sin(y) + p[1] * Math.cos(y)], put = (p, at) => { const q = rot(at.mirror ? [-p[0], p[1]] : p, at.yaw); return [q[0] + at.x, q[1] + at.z]; }, at3 = (p, at) => { const q = put([p[0], p[2]], at); return [q[0], p[1], q[1]]; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), head = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  const len = c => (L[c].n - 1) / L[c].fps, end = c => L[c].t0 + len(c);

  const slot = (h, t) => { const i = cl((t - h.t0) * 30, 0, h.p.length - 1.001), k = Math.floor(i); return [k, i - k]; };
  const hips = (c, t) => { const h = H[c], [k, u] = slot(h, t), a = h.p[k], b = h.p[k + 1]; return [mix(a[0], b[0], u), mix(a[1], b[1], u)]; };
  const trip = (c, t) => { const h = H[c], [k, u] = slot(h, t); return mix(h.s[k], h.s[k + 1], u); };
  function shape(pose, h) { man.set(pose); const p = pose.p, o = []; for (const n of ['ftL', 'ftR', 'haL', 'haR']) { const v = new V().setFromMatrixPosition(man.b[n].matrixWorld), q = rot([v.x - p[0], v.z - p[2]], -h); o.push(q[0], v.y, q[1]); } return o; }
  const apart = (a, b) => { let d = 0; for (let i = 0; i < 12; i++) d += (a[i] - b[i]) ** 2 * (i < 6 ? 1 : .35); return d; };
  const O = { x: 0, z: 0, yaw: 0 }, loop = (c, ph, m = man) => Field.read(m, c, ((ph % 1) + 1) % 1 * len(c), O);
  function prep(m, runLib) {
    man = m; L = man.C.clips; I = Field.info;
    for (const c in I) { if (!L[c] || /^catch_(rec|ball|block)/.test(c)) continue; const h = H[c] = { t0: L[c].t0, p: [], s: [0] }; for (let t = h.t0; t < end(c) + 1 / 30; t += 1 / 30) { const q = Field.read(man, c, t, O).p, n = h.p.push([q[0], q[2]]); if (n > 1) h.s.push(h.s[n - 2] + dist(h.p[n - 1], h.p[n - 2])); } }
    T_RUN = len('base_run'); const N = 24, ref = [...Array(N)].map((_, i) => shape(loop('base_run', i / N), 0));
    for (const c of ['base_jog', 'base_sprint', 'base_walk']) { const s = ref.map((_, i) => shape(loop(c, i / N), 0)); let best = 1e9; for (let o = 0; o < N; o++) { let d = 0; for (let i = 0; i < N; i++) d += apart(ref[i], s[(i + o) % N]); if (d < best) { best = d; PH[c] = o / N; } } }
    for (const c in H) { const m = I[c]; if (m.catch === undefined || /^(pit_|throw_)/.test(c)) continue; H[c].in = [];
      if (m.from && m.from[0] === 'base_run') { H[c].in = [{ e: H[c].t0, v: 20, h: 0, ph: m.from[1] / T_RUN, miss: 0 }]; continue; }
      for (const e of [-1, -.85, -.7, -.55, -.42]) { if (e < H[c].t0 + .05) continue; const a = hips(c, e - .06), z = hips(c, e + .06), v = dist(a, z) / .12, h = head(a, z); if (v < 9.5) continue; const s = shape(Field.read(man, c, e, O), h); let b = 1e9, ph = 0; ref.forEach((q, i) => { const d = apart(q, s); if (d < b) { b = d; ph = i / N; } }); H[c].in.push({ e, v, h, ph, miss: Math.sqrt(b) }); } }
    H.throw_turn_ss.in = [{ e: H.throw_turn_ss.t0, v: 12, h: 0, ph: I.throw_turn_ss.from[1] / len('base_jog') - PH.base_jog, miss: 0 }];
    lib = runLib; clock(50); return { H, PH };
  }
  const clocks = {}, clock = (rating = 50, hand = 'R') => clocks[rating + hand] || (clocks[rating + hand] = clockRunners(lib, rating, hand)); // each speed once
  function clockRunners(lib, rating, hand) {
    const body = { C: { clips: lib } }, T = { bat: [0], lead: [[]], tag: [[]] };
    for (const [to, how] of [[1, 'through'], [2, 'slide'], [3, 'slide'], [4, 'score']]) { const r = new Run.Runner(body, { rating, hand }); r.sim = 1; r.leave({ to, how }); T.bat[to] = r.eta() + Run.swingEnd; }
    for (let b = 1; b < 4; b++) { T.lead[b] = []; T.tag[b] = []; for (let to = b + 1; to <= 4; to++) for (const k of ['lead', 'tag']) { const r = new Run.Runner(body, { base: b, rating }); r.sim = 1; for (let i = 0; i < 3; i++) r.step(.02); r[k](); for (let i = 0; i < 400 && r.state !== k; i++) r.step(.02); r.run({ to, how: to === 4 ? 'score' : 'slide' }); T[k][b][to] = r.eta(); } }
    return T;
  }

  const READY = [0, -.7], stance = (x, z, yaw) => { const q = rot(READY, yaw); return { x: x - q[0], z: z - q[1], yaw }; }, after = n => { const h = put(READY, n); return { x: h[0], z: h[1], yaw: n.yaw }; };
  const FIRST = [['base_charge', 2], ['base_cross', 65], ['base_first', 73], ['base_drop', 135]];
  const spin = (p, dy) => { if (dy) new Q().setFromAxisAngle(UP, dy).multiply(new Q().fromArray(p.q, 0)).toArray(p.q, 0); return p; };
  const nudge = (p, dx, dz, dy) => { p.p[0] += dx; p.p[2] += dz; return spin(p, dy); };
  const stride = v => v < 12 ? 9 * (.5 + .5 * v / 12) : v < 20 ? mix(9, 11.33, (v - 12) / 8) : mix(11.33, 13.05, (v - 20) / 7);
  function gait(m, v, ph, x, z, yaw, idle = 0) {
    const rd = c => loop(c, ph + (PH[c] || 0), m); let p;
    if (v < 12) { p = rd('base_jog'); const k = sm(v, 0, 6) * (.55 + .45 * v / 12); if (k < 1) p = m.mix(Field.read(m, 'base_ready', idle % 2.2, O), p, k); } else p = v < 20 ? m.mix(rd('base_jog'), rd('base_run'), (v - 12) / 8) : m.mix(rd('base_run'), rd('base_sprint'), cl((v - 20) / 7));
    const q = rot([p.p[0], 0], yaw); p.p[0] = x + q[0]; p.p[2] = z + q[1]; return spin(p, yaw);
  }
  function stroll(m, v, ph, x, z, yaw, idle) {
    const V0 = I.base_walk.speed, k = Math.min(1, .25 + .75 * v / V0) * sm(v, 0, .8), rd = c => loop(c, ph + (PH[c] || 0), m); let p = Field.read(m, 'base_stand', idle % len('base_stand'), O); if (k > 0) p = m.mix(p, v > V0 ? m.mix(rd('base_walk'), rd('base_jog'), cl((v - V0) / 5)) : rd('base_walk'), k);
    const q = rot([p.p[0], p.p[2]], yaw); p.p[0] = x + q[0]; p.p[2] = z + q[1]; return spin(p, yaw);
  }
  const pace = v => { const V0 = I.base_walk.speed; return v > V0 ? mix(V0 * len('base_walk'), 9, cl((v - V0) / 5)) : V0 * len('base_walk') * Math.max(.4, Math.min(1, .25 + .75 * v / V0)); };
  function calm(tr, m, u, start, goal, r, near = 0, stay) { // stay: how long he stands there first
    while (tr.length && tr[tr.length - 1].a >= u) tr.pop(); const s = tr[tr.length - 1], at = t => { if (!s) return [start.x, start.z, start.yaw]; let p; if (s.go) { s.go.set(t - s.T); p = m.F; } else p = s.pose(t); const f = new V(0, 0, 1).applyQuaternion(new Q().fromArray(p.q, 0)); return [p.p[0], p.p[2], Math.atan2(f.x, f.z)]; };
    const b = at(u), a = at(u - .15), v0 = dist(a, b) / .15, h = 1 / 30, w = stay ?? .75 + r() * .8, P = []; let [x, z, yaw] = b, v = Math.min(8, v0), ph = r(), th = v0 > 2.2 ? head(a, b) : yaw; if (Math.abs(wrap(th - yaw)) > 1.9) { th = yaw; v = 1; } v = Math.max(v, s ? 1.7 : 0);
    for (let i = 0; i < 390; i++) { P.push([x, z, yaw, v, ph]); const t = i * h, to = [goal[0] - x, goal[1] - z], d = Math.hypot(...to) - near; if (t < w) { v = Math.max(0, v - (1.2 + v * 2) * h); yaw += wrap(th - yaw) * Math.min(1, v * h * 1.6); } else { const want = d > 1 ? Math.min(4.2, 1 + d * .6) : 0; v += cl(want - v, -5 * h, 3.6 * h); if (want) { th = Math.atan2(to[0], to[1]); const e = wrap(th - yaw); yaw += cl(e, -2.3 * h, 2.3 * h) * sm(v, 0, 1.4); } }
      const go = t < w ? th : yaw; x += Math.sin(go) * v * h; z += Math.cos(go) * v * h; ph += v / pace(v) * h; }
    const off = r() * 3; tr.push({ a: u, fade: s ? .5 : .7, n: 'calm', pose: q => { const i = cl((q - u) / h, 0, P.length - 1.001), j = Math.floor(i), A = P[j], B = P[j + 1], k = i - j; return stroll(m, mix(A[3], B[3], k), mix(A[4], B[4], k), mix(A[0], B[0], k), mix(A[1], B[1], k), A[2] + wrap(B[2] - A[2]) * k, q - u + off); } });
  }
  function way(a, ha, b, hb) {
    const d = dist(a, b), N = Math.max(6, Math.round(d)), p = [], s = [0], da = [Math.sin(ha), Math.cos(ha)], db = [Math.sin(hb), Math.cos(hb)];
    for (let i = 0; i <= N; i++) { const u = i / N, u2 = u * u, u3 = u2 * u; p.push([0, 1].map(j => (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * d * da[j] + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * d * db[j])); if (i) s.push(s[i - 1] + dist(p[i], p[i - 1])); }
    const h = p.map((_, i) => i === 0 ? ha : i === N ? hb : head(p[i - 1], p[i + 1])), long = s[N];
    return { long, at(q) { if (q >= long) return [b[0] + db[0] * (q - long), b[1] + db[1] * (q - long), hb]; let i = 1; while (i < N && s[i] < q) i++; const u = cl((q - s[i - 1]) / (s[i] - s[i - 1] || 1)); return [mix(p[i - 1][0], p[i][0], u), mix(p[i - 1][1], p[i][1], u), h[i - 1] + wrap(h[i] - h[i - 1]) * u]; } };
  }
  function sprint(tr, m, me, u0, b, hb, u1, vb, ph1) {
    const back = [b[0] - Math.sin(hb) * 4, b[1] - Math.cos(hb) * 4], th = head([me.x, me.z], back); let d = 1e9, c; for (const [k, a] of FIRST) for (const s of [1, -1]) { const e = Math.abs(wrap(th - me.yaw - s * a * R)); if (e < d) { d = e; c = k + (s > 0 ? '_L' : '_R'); } }
    const o = stance(me.x, me.z, me.yaw), LV = I[c].leave, h0 = hips(c, 0), hl = hips(c, LV), w = wrap(th - me.yaw - head(h0, hl)), p1 = rot([hl[0] - h0[0], hl[1] - h0[1]], me.yaw + w), a = [me.x + p1[0], me.z + p1[1]], h1 = me.yaw + I[c].out[2] * R + w, ul = u0 + LV, D = Math.max(.12, u1 - ul), W = way(a, h1, b, hb);
    const v0 = 20, tau = Math.min(.25, D / 3), ea = tau * (1 - Math.exp(-D / tau)), vm = (W.long - (v0 + vb) * ea) / Math.max(.02, D - 2 * ea), v = t => cl(vm + (v0 - vm) * Math.exp(-t / tau) + (vb - vm) * Math.exp(-(D - t) / tau), 2, 34);
    const n = Math.max(2, Math.ceil(D * 60)), S = [0], F = [0]; for (let i = 1; i <= n; i++) { const q = v((i - .5) / n * D); S[i] = S[i - 1] + q * D / n; F[i] = F[i - 1] + q / stride(q) * D / n; }
    const k = W.long / S[n], f0 = I[c].into[1] / T_RUN; let f1 = F[n]; if (ph1 !== undefined) { f1 = Math.round(f0 + F[n] - ph1) + ph1 - f0; if (f1 < F[n] * .55) f1 += 1; } const kf = f1 / F[n];
    tr.push({ a: u0, fade: .14, n: c, pose: u => { const p = Field.read(m, c, u - u0, o), y = w * sm(u - u0, .05, .6), q = rot([p.p[0] - me.x, p.p[2] - me.z], y); p.p[0] = me.x + q[0]; p.p[2] = me.z + q[1]; return spin(p, y); } });
    me = { ...me };
    tr.push({ a: ul, fade: .1, n: 'run', pose: u => { const t = u - ul, over = Math.max(0, t - D), i = cl(t / D * n, 0, n - .001), j = Math.floor(i), s = (S[j] + (S[j + 1] - S[j]) * (i - j)) * k + over * vb, f = (F[j] + (F[j + 1] - F[j]) * (i - j)) * kf + over * vb / stride(vb), q = W.at(s); return gait(m, over ? vb : v(cl(t, 0, D)), f0 + f, q[0], q[1], q[2]); } });
    return { top: vm, step: kf };
  }
  const jogTime = d => d < .4 ? .3 : .45 + d / Math.min(17, 6 + d * .45);
  function jog(tr, m, from, u0, to, T, fade = .15) {
    const me = { ...from }, d = dist([me.x, me.z], [to.x, to.z]); T = T || jogTime(d); const th = d > .4 ? head([me.x, me.z], [to.x, to.z]) : to.yaw, w = cl(d / 7), a = Math.min(.35, .5 / T), far = k => k < a ? k * k / (2 * a * (1 - a)) : k > 1 - a ? 1 - (1 - k) ** 2 / (2 * a * (1 - a)) : (k - a / 2) / (1 - a), v = k => d / T * Math.min(k / a, 1, (1 - k) / a) / (1 - a), n = Math.ceil(T * 60), F = [0];
    for (let i = 1; i <= n; i++) { const q = v((i - .5) / n); F[i] = F[i - 1] + q / stride(q) * T / n; } const turn = wrap(th - me.yaw) * w, turn2 = wrap(to.yaw - me.yaw - turn);
    tr.push({ a: u0, fade, n: 'jog', pose: u => { const k = cl((u - u0) / T), s = far(k), y = me.yaw + turn * sm(k * T, 0, Math.min(.35, T * .4)) + turn2 * (1 - sm((1 - k) * T, 0, Math.min(.45, T * .5))), i = Math.min(n - 1, Math.floor(k * n)); return gait(m, v(k), F[i] + (F[i + 1] - F[i]) * cl(k * n - i), mix(me.x, to.x, s), mix(me.z, to.z, s), y, u); } }); return u0 + T;
  }
  const FAR = 34, goTime = (me, x, z, v = SET.cover) => { const d = dist([me.x, me.z], [x, z]); return d < FAR ? jogTime(d) : .82 + (d - 20.6) / v + .87; };
  function go(tr, m, me, u0, to, by = 0, cap = 99) {
    const d = dist([me.x, me.z], [to.x, to.z]), need = Math.max(.25, Math.min(goTime(me, to.x, to.z), cap - u0)); let u1;
    if (d < FAR) u1 = jog(tr, m, me, u0, to, cl(by - u0, need, need * 1.4)); else {
      u1 = u0 + cl(by - u0, need, need + .4); const h = head([me.x, me.z], [to.x, to.z]), s = Math.abs(wrap(h + 82 * R - to.yaw)) < Math.abs(wrap(h - 82 * R - to.yaw)) ? 'L' : 'R', c = 'base_stop_' + s, a = hips(c, 0), b = hips(c, end(c)), D = rot([b[0] - a[0], b[1] - a[1]], h), E = [to.x - D[0], to.z - D[1]], ue = u1 - len(c), a2 = rot(a, h), at = { x: E[0] - a2[0], z: E[1] - a2[1], yaw: h }, w = wrap(to.yaw - h - I[c].out[2] * R);
      sprint(tr, m, me, u0, E, h, ue, 20, I[c].from[1] / T_RUN); tr.push({ a: ue, fade: .1, n: c, pose: u => spin(Field.read(m, c, u - ue, at), w * sm(u - ue, .1, len(c))) }); }
    stand(tr, m, u1, to); me.x = to.x; me.z = to.z; me.yaw = to.yaw; return u1;
  }
  const stand = (tr, m, u, me, fade = .2) => { const o = stance(me.x, me.z, me.yaw); tr.push({ a: u, fade, n: 'ready', rest: 1, pose: t => Field.read(m, 'base_ready', Math.max(0, t - u) % 2.2, o) }); };
  function moveIn(tr, m, from, clip, at, e, u, c0 = -.2) {
    const me = { ...from }, hp = put(hips(clip, e), at), dx = me.x - hp[0], dz = me.z - hp[1], dy = wrap(me.yaw - at.yaw), a = trip(clip, e), all = trip(clip, c0) - a;
    tr.push({ a: u, fade: .16, n: clip, pose: q => { const t = e + q - u, k = all > .3 ? mix(sm(t, e, c0), cl((trip(clip, t) - a) / all), .75) : sm(t, e, c0); return nudge(Field.read(m, clip, t, at), dx * (1 - k), dz * (1 - k), dy * (1 - sm(t, e, Math.min(c0, e + .5)))); } });
  }

  const GROUND = { '1B': '1b', '2B': '2b', SS: 'ss', '3B': '3b', P: '2b', C: '2b' }, REL = [[/roller/, 1.05], [/backhand/, 1.2], [/_left/, 1.35], [/dive/, 2.1], [/of_gb/, 1.35], [/bunt/, .95], [/./, 1.1]], relOf = c => REL.find(r => r[0].test(c))[1];
  const AIR = ['of_fly_camp', 'of_fly_high', 'of_fly_left', 'of_fly_right', 'of_fly_in', 'of_fly_shoe', 'of_fly_back_l', 'of_fly_back_r', 'of_line_chest', 'of_line_low', 'of_line_left', 'of_line_right', 'dive_left', 'dive_right', 'dive_in', 'dive_leap', 'dive_leap_left', 'dive_leap_right', 'dive_run_left', 'dive_run_right', 'dive_run_in'], GB = ['of_gb_field', 'of_gb_charge', 'of_gb_left', 'of_gb_right'];
  const press = x => x < 2.9 ? 1.6 + .45 * x : x, awkward = (f, c) => f.of ? 0 : /^of_/.test(c) ? .3 : /roller/.test(c) ? .12 : 0;
  const moves = f => { const g = GROUND[f.s], inf = g ? ['ground', 'left', 'backhand', 'roller', 'charge'].map(k => `inf_${g}_${k}`) : []; return { air: AIR, ground: [...inf, ...GB, ...(g ? ['dive_left', 'dive_right'] : [])], bunt: f.s === 'C' ? ['catch_bunt_first', 'catch_bunt_middle', 'catch_bunt_third'] : [] }; };
  const inside = (x, z) => { const a = Math.abs(Math.atan2(x, -z)), d = Math.hypot(x, z); return a < PI / 4 ? d < P.Phys.fence(a) - 2 : d < 60 + 260 * cl(1 - (a - PI / 4) / .5); };
  function reach(f, ball, till = 99) {
    const dt = ball.dt, N = ball.P.length, land = ball.land ? ball.land.t : 99, S = moves(f), react = f.react, vmax = f.v, me = [f.x, f.z], s = f.left ? -1 : 1, mirror = !!f.left; let best = null; // a left-hander does the same moves the other way round
    const test = (clip, b, vb, u, air) => {
      const m = I[clip], C = m.catchAt, flat = Math.hypot(vb[0], vb[2]), steep = air && vb[1] < -25, base = flat > (steep ? 25 : 4) ? Math.atan2(-vb[0], -vb[2]) : Math.atan2(-b[0], -b[2]), side = s * (clip === 'dive_run_left' ? -PI / 2 : clip === 'dive_run_right' ? PI / 2 : 0), t0 = H[clip].t0, dive = /^dive/.test(clip);
      if (/roller/.test(clip) && flat > 34 || /bunt/.test(clip) && flat > 25) return;
      for (const y of steep ? [0, .3, -.3, .6, -.6, .95, -.95] : [0, .2, -.2, .42, -.42]) {
        const yaw = base + y + side, q = rot([s * C[0], C[2]], yaw), at = { x: b[0] - q[0], z: b[2] - q[1], yaw, mirror }, pen = Math.abs(y) * .18 + (dive ? .55 : 0) + (/leap|high/.test(clip) ? .1 : 0) + (/shoe/.test(clip) ? .06 : 0) + Math.abs(b[1] - C[1]) * .05 + (air ? 0 : press(u + relOf(clip)) + awkward(f, clip));
        if (best && pen >= best.cost || !inside(at.x, at.z)) continue; const take = c => { c.cost += pen; if (!best || c.cost < best.cost) best = { ...c, f, clip, at, T: u, b: b.slice(), air }; };
        for (let e = t0; e <= Math.max(t0, -.45); e += .1) { const us = u + e; if (us < react) continue; const h = put(hips(clip, e), at), w = dist(h, me), far = trip(clip, -.2) - trip(clip, e), room = SET.stretch * far + SET.slack; if (w < room && (far + w) / (-.15 - e) < Math.min(vmax, 19)) take({ how: 'move', e, us, cost: w / room * .22 + Math.max(0, e - t0 - .3) * .25 }); break; } // from where he stands
        if (/^catch_/.test(clip)) continue;
        for (const E of H[clip].in) { const h = put(hips(clip, E.e), at), hd = yaw + s * E.h, d = dist(me, h); if (d < 15) continue; const tn = Math.abs(wrap(hd - head(me, h))); if (tn > SET.turn) continue; const far = d * (1 + tn * tn / 9), av = u + E.e - react; if (av < 1) continue; const v = (far - 9.6) / (av - .82); if (v > vmax || v < (far > 22 ? 13 : 9)) continue; take({ how: 'run', E, h, hd, v, cost: .08 + tn * .1 + Math.max(0, v - 23) * .02 + E.miss * .03 }); }
        if (!dive) { const e = t0 + .15, us = u + e, h = put(hips(clip, e), at); if (dist(me, h) > 1.5 && react + goTime(f, h[0], h[1], Math.min(vmax, 23)) < us) take({ how: 'set', e, us, h, cost: .02 }); } // there early, and waits for it
      } };
    const last = Math.max(N * dt, 1) + 5; for (let u = .3; u < last && u < till; ) {
      const i = Math.min(N - 1, Math.round(u / dt)), b = ball.P[i], a = ball.P[Math.max(0, i - 3)], still = i >= N - 1, vb = still ? [0, 0, 0] : [0, 1, 2].map(j => (b[j] - a[j]) / (3 * dt)), air = u < land - .02, fast = air && vb[1] < -14; if (best && !air && press(u + .95) > best.cost || !f.of && !air && u > 3.4) break;
      if (dist(me, [b[0], b[2]]) < 28 * Math.max(0, u - react) + 14 && b[1] < 10.5 && inside(b[0], b[2])) { for (const c of air ? S.air : S.ground) if (Math.abs(b[1] - I[c].catchAt[1]) < (fast ? Math.abs(vb[1]) * dt * .75 : air ? .45 : .8)) test(c, b, vb, u, air); if (!air && b[1] < .8) for (const c of S.bunt) test(c, b, vb, u, air); }
      u += fast ? dt : air ? .025 : still ? .1 : .035; }
    return best;
  }
  function comeback(ball) { let best = null; const land = ball.land ? ball.land.t : 99; for (let i = 42; i < Math.min(ball.P.length, 260); i++) { const u = i * ball.dt, b = ball.P[i]; if (b[2] > -48 || b[2] < -56.5) continue; for (const w of [0, 1, 2, 3]) { const C = I['pit_come' + w + '_first'].catchAt, off = [b[0] - C[0], b[2] - C[2]], dy = Math.abs(b[1] - C[1]), air = u < land, d = Math.hypot(off[0], off[1] * .6); if ((w === 3) !== air || dy > .95 || d > 2.2) continue; if (!best || d + dy < best.cost) best = { cost: d + dy, T: u, b: b.slice(), air, off, how: 'come', clip: 'pit_come' + w }; } } return best; }

  function receive(base, kind, from, off = 0, mirror = false) { // off: feet in front of the bag, for a throw that is too late to matter, so that the runner has the bag to himself
    const B0 = B[base], tw = base === 4 ? [0, -1] : [(from[0] - B0[0]) / dist(from, B0), (from[1] - B0[1]) / dist(from, B0)], b = [B0[0] + tw[0] * off, B0[1] + tw[1] * off], bag = (c, offset, y) => { const q = rot(mirror ? [-offset[0], offset[1]] : offset, y), at = { x: b[0] - q[0], z: b[1] - q[1], yaw: y, mirror }; return { clip: c, at, to: at3(I[c].catchAt, at) }; };
    if (/^turn/.test(kind)) { const c = 'throw_' + kind, m = I[c]; return { ...bag(c, m.bag, Field.yawTo(b[0], b[1], from) - (m.aim || 0) * R), c0: m.catch, tag: 0 }; }
    if (base === 4) { const a = Math.atan2(from[0], -from[1]), c = 'catch_tag_' + (a < -.3 ? 'left' : a > .3 ? 'right' : 'center'), m = I[c]; return { ...bag(c, m.plate, PI), c0: 0, tag: m.tag }; }
    const c = kind === 'tag' ? 'inf_tag_down' : 'inf_stretch_front', m = I[c]; return { ...bag(c, m.bag, Field.yawTo(b[0], b[1], from)), c0: 0, tag: m.tag ? m.tag.from : 0 };
  }
  const CAN = { 1: ['1B', '2B', 'P'], 2: ['2B', 'SS'], 3: ['3B', 'SS', 'P'], 4: ['C', 'P'] };

  function canGet(f, ball, foul, pt) { const got = ball.got || (ball.got = {}), land = ball.land, wide = foul || (land ? Math.abs(Math.atan2(land.x, -land.z)) : 0) > PI / 4 + .012; if (!(f.s in got)) got[f.s] = reach(f.s === 'P' ? { ...f, react: Math.max(f.react, 1.25 - pt) } : f, ball, wide ? land ? land.t : 0 : 99); return got[f.s] && { ...got[f.s] }; }
  const warm = (ball, F, foul, pt) => { if (ball.hr) return false; const f = Object.values(F).find(f => !ball.got || !(f.s in ball.got)); if (f) canGet(f, ball, foul, pt); return !!f; };

  function plan(ball, { F, bases = [0, 0, 0], who = 1, speed = {}, outs = 0, foul = false, r = Math.random, pt = .6 }) {
    const all = Object.values(F), tracks = {}, me = {}, jobs = {}, on = bases.map(b => !!b), g = () => (r() + r() + r() - 1.5) / .75, land = ball.land, side = land ? Math.abs(Math.atan2(land.x, -land.z)) : 0, first = outs === 2 ? 0 : SET.first, T = clock(speed.bat, speed.hand), TR = [50, ...(speed.on || [50, 50, 50])].map(v => clocks[v + 'R'] || clocks[v + 'L'] || clock(v)); for (const f of all) { tracks[f.s] = []; me[f.s] = { x: f.x, z: f.z, yaw: f.yaw }; }
    const o = { q: 'foul', b: 0, t: 1.1, end: 1.1, tracks, me, jobs, ball: [{ a: 0, k: 'fly' }], orders: [], outs: [], throws: [], m: null, last: 0 }, out = (x, t, how) => { x.out = 1; o.outs.push({ who: x.base, t, how }); };
    const rest = () => { const p = o.p || ball.P[ball.P.length - 1]; for (const f of all) if (!jobs[f.s] && f.s !== 'P' && f.s !== 'C') { const q = me[f.s], d = dist([q.x, q.z], [p[0], p[2]]) || 1, k = Math.min(f.of ? 24 : 7, d * .25), x = q.x + (p[0] - q.x) / d * k, z = q.z + (p[2] - q.z) / d * k; jobs[f.s] = 'back'; if (inside(x, z)) go(tracks[f.s], f.man, q, .4 + r() * .3, { x, z, yaw: head([x, z], [p[0], p[2]]) }); } };
    const calmed = {}, ease = u => { const has = [...o.ball].reverse().find(b => b.k === 'held'), pit = Object.values(F).find(f => f.s === 'P'); for (const f of all) { const idle = calmed[f.s] === undefined && (!jobs[f.s] || jobs[f.s] === 'back'), late = u + .1 + r() * .7, mine = calmed[f.s] ?? (idle ? Math.min(late, 1.9 + r() * .7) : late), ball = has && has.f === f && f.s !== 'P'; calm(tracks[f.s], f.man, Math.max(mine, .3), f, ball ? [pit.x, pit.z] : [f.x, f.z], r, ball ? 9 : 0, idle ? late - mine + r() * .8 : undefined); } }; // men with nothing to do stand up and watch while the others finish
    if (ball.hr) { const e = ball.at(ball.hr.t), d = Math.hypot(e[0], e[2]), k = (P.Phys.fence(Math.atan2(e[0], -e[2])) - 10) / d, f = all.filter(f => f.of).sort((a, b) => dist([a.x, a.z], [e[0], e[2]]) - dist([b.x, b.z], [e[0], e[2]]))[0]; jobs[f.s] = 'watch'; o.p = e; go(tracks[f.s], f.man, me[f.s], f.react, { x: e[0] * k, z: e[2] * k, yaw: head([0, 0], [e[0], e[2]]) }); rest(); ease(ball.hr.t + .5);
      on.forEach((x, i) => { if (x) o.orders.push({ base: i + 1, at: .5, to: 4, how: 'score', trot: true }); }); return Object.assign(o, { q: 'hr', b: 4, t: ball.hr.t, end: ball.hr.t + .35, bat: { to: 4, how: 'score', trot: true }, m: { outs: 0, runs: 1 + on.filter(Boolean).length, bases: [0, 0, 0] } }); }

    const wide = foul || side > PI / 4 + .012; let c = foul || wide || F.P.left ? null : comeback(ball); if (c) { c.f = F.P; c.at = O; } else for (const f of all) { const k = canGet(f, ball, foul, pt); if (!k) continue; k.f = f; k.cost += f.s === 'C' ? .25 : f.s === 'P' ? .15 : k.air && !f.of ? .06 : 0; if (!c || (k.air === c.air ? k.cost < c.cost : k.air)) c = k; }
    if (!c || wide && !c.air) { rest(); o.end = land ? cl(land.t + .1, .8, 1.6) : 1.1; ease(o.end); return o; }
    const f = c.f, m = f.man, tr = tracks[f.s], my = me[f.s], clip = c.clip, from = [c.b[0], c.b[2]]; jobs[f.s] = 'ball'; Object.assign(o, { f, p: c.b, t: c.T, pick: c });
    const late = f => f.s === 'P' ? Math.max(.5, 1.3 - pt) : f.s === 'C' ? .62 : .28;
    if (c.how === 'set') go(tr, m, my, f.react, { x: c.h[0], z: c.h[1], yaw: c.at.yaw }, 0, c.us); if (c.how === 'set' || c.how === 'move') moveIn(tr, m, my, clip, c.at, c.e, c.us);
    if (c.how === 'run') { const u1 = c.T + c.E.e; o.pace = sprint(tr, m, my, f.react, c.h, c.hd, u1, c.E.v, c.E.ph + (f.left ? .5 : 0)); tr.push({ a: u1, fade: .16, n: clip, pose: u => Field.read(m, clip, u - c.T, c.at) }); }

    const done = {}, quick = (t, k) => k === 1 ? t : { ...t, how: t.how, run: t.run, take: t.take / k, release: t.release / k, end: t.end / k, set: u => t.set(u < 0 ? u : u * k), held: (u, v) => t.held(u < 0 ? u : u * k, v) }, toss = (to, wait, k = f.of ? 1 : SET.hurry) => { const key = to.map(v => v.toFixed(1)).join() + (wait || 0).toFixed(2) + k; if (done[key]) return done[key];
      if (c.how === 'come') { const n = clip + '_' + (to[2] > -20 ? 'home' : to[2] < -100 ? 'second' : 'first'), M = I[n]; m.set(Field.read(m, n, M.release, O)); const how = Throws.flight([Field.hand(m, new V()).x + c.off[0], Field.hand(m, new V()).y, Field.hand(m, new V()).z + c.off[1]], [to[0], to[2]], M.mph + 12, to[1]), rel = M.release - M.catch; return done[key] = { come: n, release: rel, take: M.take - M.catch, how, arrive: c.T + rel + how.time }; }
      const t = quick(Throws.after(m, clip, c.at, [to[0], to[2]], { high: to[1], arm: SET.arm * (f.arm || 1), wait }), k); return done[key] = { go: t, release: t.release, take: t.take, how: t.how, arrive: c.T + t.release + t.how.time }; };
    const cover = (base, kind, src = from, not = [], off = 0) => { let b = null; for (const s of CAN[base]) { const q = F[s]; if (!q || jobs[s] || not.includes(s)) continue; const k = kind === 'turn' ? s === 'SS' ? 'turn_ss' : 'turn_2b' : kind, w = receive(base, k, kind === 'turn' ? receive(1, 'force', B[2]).to.filter((_, i) => i !== 1) : src, off, !!q.left), t0 = L[w.clip].t0, h = put(hips(w.clip, k === 'turn_ss' ? t0 : t0 + .1), w.at), there = late(q) + (k === 'turn_ss' ? .82 + Math.max(.3, (dist([q.x, q.z], h) - 9.6) / 19) : goTime(me[s], h[0], h[1])), soon = there + (k === 'turn_ss' ? w.c0 - t0 : .45), cost = soon + (base === 2 && (c.b[0] > 0) === (s === '2B') ? .7 : 0); if (!b || cost < b.cost) b = { ...w, f: q, s, base, kind: k, there, soon, cost }; } return b; };
    const send = (w, k) => { const t = toss(w.to, undefined, k); return t.arrive < w.soon && !t.come ? toss(w.to, t.take + w.soon - t.arrive, 1) : t; };
    const deepest = () => { for (let i = 0; i < Math.min(ball.P.length, c.T / ball.dt); i += 2) { const b = ball.P[i]; if (Math.hypot(b[0], b[2]) > P.Phys.fence(Math.atan2(b[0], -b[2])) - 2.5) return true; } return false; }, late4 = b => { if (b !== 4 || !f.of) return 0; const [a, k, d0, d1] = SET.home; return a + k * cl((Math.hypot(from[0], from[1]) - d0) / d1) + (!c.air && deepest() ? SET.wall : 0); }, peg = (w, b) => { const t = send(w), x = late4(b); return x ? toss(w.to, t.take + x, 1) : t; };
    const work = (w, arr, k = 1) => { const tk = tracks[w.s], q = me[w.s], t0 = L[w.clip].t0, wm = w.f.man; jobs[w.s] = 'cover'; const pace = t => t > w.c0 ? w.c0 + (t - w.c0) * k : t; w.pace = k;
      if (w.kind === 'turn_ss') { const us = arr - w.c0 + t0, h = put(hips(w.clip, t0), w.at); sprint(tk, wm, q, Math.max(late(w.f), us - .82 - Math.max(.3, (dist([q.x, q.z], h) - 9.6) / 14)), h, w.at.yaw, us, 12, H[w.clip].in[0].ph); tk.push({ a: us, fade: .14, n: w.clip, pose: u => Field.read(wm, w.clip, pace(t0 + u - us), w.at) }); }
      else { const e = cl(w.c0 - (arr - w.there), t0 + .1, w.c0 - .4), us = arr - w.c0 + e, h = put(hips(w.clip, e), w.at); go(tk, wm, q, late(w.f), { x: h[0], z: h[1], yaw: w.at.yaw }, us - .3, us); moveIn(tk, wm, q, w.clip, w.at, e, us, w.c0 - .25); const q0 = tk[tk.length - 1], pose = q0.pose; q0.pose = u => pose(us - e + pace(e + u - us)); }
      stand(tk, wm, arr + (end(w.clip) - w.c0) / k - .03, after(Field.next(w.clip, w.at)), .15); w.arr = arr; calmed[w.s] = arr + (/^turn/.test(w.kind) ? (I[w.clip].release - w.c0 + .62) / k : w.kind === 'tag' ? .85 : .75); o.throws.push(w); o.last = arr; };
    const comeIn = n => { const M = I[n], u0 = c.T - M.catch, a = Math.max(.12, u0 + L[n].t0); tr.push({ a, fade: .22, n, abs: 1, pose: u => { const k = sm(u, a, c.T - .12); return nudge(Field.read(m, n, u - u0, O), c.off[0] * k, c.off[1] * k); } }); return u0; };
    const fire = (w, t) => {
      calmed[f.s] = c.T + t.release + (t.come ? .8 : .62);
      if (t.come) { const n = t.come, u0 = comeIn(n), p = Field.read(m, n, end(n), O), v = new V(0, 0, 1).applyQuaternion(new Q().fromArray(p.q, 0)); o.ball.push({ a: c.T, k: 'held', f, take: c.T + t.take }); stand(tr, m, u0 + end(n) - .05, { x: p.p[0] + c.off[0], z: p.p[2] + c.off[1], yaw: Math.atan2(v.x, v.z) }, .4); }
      else { const e = c.T + t.go.end, n = after(Field.next(t.how.clip, t.how.at)); tr.push({ a: c.T, n: 'throw', go: t.go, T: c.T }); o.ball.push({ a: c.T, k: 'held', f, go: t.go, take: c.T + t.take }); if (t.go.run) jog(tr, m, n, e - .1, { x: n.x + Math.sin(n.yaw) * 9, z: n.z + Math.cos(n.yaw) * 9, yaw: n.yaw }, 1.2, .15); else stand(tr, m, e - .05, n, .15); }
      o.ball.push({ a: c.T + t.release, k: 'thrown', how: t.how, by: f }); work(w, t.arrive, w.kind[0] === 't' && w.kind !== 'tag' ? SET.two : 1); o.ball.push({ a: t.arrive, k: 'held', f: w.f }); };
    const keep = () => { calmed[f.s] = c.T + (/^dive/.test(clip) ? end(clip) - .05 : c.how === 'come' ? .9 : Math.min(end(clip) - .1, .62)); o.ball.push({ a: c.T, k: 'held', f }); if (c.how === 'come') { const M = I[clip + '_first'], u0 = comeIn(clip + '_first'), s = tr[tr.length - 1], pose = s.pose; s.pose = u => pose(Math.min(u, u0 + M.take - .2)); } else stand(tr, m, c.T + end(clip) - .05, after(Field.next(clip, c.at)), .4); };

    const M = on.map((x, i) => x && { base: i + 1, to: i + 1 }).filter(Boolean).reverse(), bat = { base: 0, to: 1, t: T.bat[1] }, at = b => M.find(x => x.base === b), lead = (b, to) => first + TR[b].lead[b][to]; M.push(bat); o.bat = { to: 1, how: 'through' };
    const order = (x, to, t, tag) => { x.to = to; x.t = t; o.orders.push({ base: x.base, at: tag ? c.T + .1 : first, tag: !!tag, to, how: to === 4 ? 'score' : 'slide' }); };
    const fin = () => { rest(); if (o.self) calmed[f.s] = o.last + .5; ease(Math.max(o.last || 0, c.T) + .5); const n = o.outs.length, done = outs + n >= 3, t3 = done ? o.outs.map(x => x.t).sort((a, b) => a - b)[2 - outs] : 99, soft = done && o.outs.find(x => x.t === t3).how === 'tag', stay = [0, 0, 0]; let runs = 0; for (const x of M) { if (x.out) continue; if (x.to === 4) { if (!done || soft && x.t < t3) runs++; } else stay[x.to - 1] = x.base ? bases[x.base - 1] : who; } o.m = { outs: n, runs, bases: done ? [0, 0, 0] : stay }; o.end = Math.max(o.end, c.T + .3); return o; };
    const force = b => { for (let i = 1; i < b; i++) if (!on[i - 1]) return false; return true; };

    if (c.air) {
      Object.assign(o, { q: 'out', air: true, how: ball.la > 48 ? 'Popped up' : ball.la > 24 ? 'Flied out' : 'Lined out', end: c.T + .5 }); if (/^dive/.test(clip)) o.sub = 'What a catch'; out(bat, c.T, 'fly'); let thr = null; const deep = Math.hypot(from[0], from[1]);
      if (outs < 2 && c.T > 2.5) for (const b of [3, 2]) { const x = at(b); if (!x || deep < (b === 3 ? 170 : 250) || b === 2 && (at(3) && at(3).to !== 4 || from[0] < -30 && deep < 320)) continue; const w = cover(b + 1, 'tag'); if (!w) continue; const t = peg(w, b + 1), tagged = t.arrive + w.tag, run = c.T + .1 + TR[b].tag[b][b + 1], by = tagged - run; if (by < (b === 3 && deep > 265 ? -.15 : SET.bold.home * .6 + g() * SET.bold.spread)) continue; order(x, b + 1, run, true); o.end = Math.max(o.end, run + .3); if (!thr && by < .9) { if (by > .3) { const v = cover(b + 1, 'tag', from, [], 3.4); if (v) { thr = { w: v, t: peg(v, b + 1), idle: 1 }; o.end = Math.max(o.end, thr.t.arrive + .3); continue; } } thr = { w, t }; o.end = Math.max(o.end, tagged + .3); if (by < -SET.close) { out(x, tagged, 'tag'); o.sub = 'and the throw gets the runner'; } } }
      for (const x of M) if (x.base && x.to === x.base) o.orders.push({ base: x.base, at: .4, back: true }); if (thr) { fire(thr.w, thr.t); if (thr.idle) calmed[thr.w.s] = thr.t.arrive + .2; } else keep(); return fin();
    }

    if (!f.of) {
      o.ground = true; const tryAt = b => { const w = cover(b, b === 4 ? 'tag' : 'force'); if (!w) return null; const t = send(w); return { b, w, t, x: b === 1 ? bat : at(b - 1), by: (b === 1 ? T.bat[1] : lead(b - 1, b)) - t.arrive }; };
      let A = tryAt(1), D = null, best = null; if (f.s === '1B') { const h = put(hips(clip, .45), c.at), u = c.T + .45 + jogTime(dist(h, B[1])) * .92; if (!A || T.bat[1] - u > A.by) A = { b: 1, self: 1, u, by: T.bat[1] - u, x: bat, h }; }
      if (on[0] && outs < 2 && c.T < 2.2) { const w = cover(2, 'turn'); if (w) { const t = send(w, SET.two), w1 = cover(1, 'force', B[2], [w.s]); if (w1 && lead(1, 2) - t.arrive > SET.close) { const n = I[w.clip], fl = Throws.flight(at3(n.releaseAt, w.at), [w1.to[0], w1.to[2]], n.mph * SET.arm * (w.f.arm || 1), w1.to[1]), rel = t.arrive - n.catch / SET.two, u = rel + fl.time; if (u >= w1.soon && T.bat[1] - u > SET.close * .5) D = { w, t, w1, fl, rel, u }; } } }
      const sure = SET.close * (outs < 2 ? 2.2 : 1), F2 = [2, 3, 4].filter(b => on[b - 2] && force(b)).map(tryAt).filter(q => q && q.by > sure).sort((a, b) => outs < 2 ? b.b - a.b : b.by - a.by)[0];
      if (F2 && (outs < 2 || !A || F2.by > A.by + .25)) best = F2; else if (A && A.by > SET.close * .3) best = A;
      const others = () => { for (const b of [3, 2, 1]) { const x = at(b), y = b < 3 && at(b + 1); if (!x || x.out || x.to !== b) continue; if (force(b + 1) || (!y || y.out || y.to > b + 1) && (outs === 2 || b === 2 && from[0] > 5 || b === 3 && /2B|SS/.test(f.s) && c.T > 1.15)) order(x, b + 1, lead(b, b + 1)); } };
      if (D) { Object.assign(o, { q: 'out', how: 'Double play', dp: true, end: D.u + .3 }); fire(D.w, D.t); o.ball.push({ a: D.rel, k: 'thrown', how: D.fl, by: D.w.f }); work(D.w1, D.u); o.ball.push({ a: D.u, k: 'held', f: D.w1.f }); const x = at(1); order(x, 2, lead(1, 2)); out(x, D.t.arrive, 'force'); out(bat, D.u, 'force'); others(); return fin(); }
      if (best) { Object.assign(o, { q: 'out', how: best.b === 1 ? 'Grounded out' : best.b === 4 ? 'Out at the plate' : 'Force at ' + ['second', 'third'][best.b - 2] }); if (best.b > 1) order(best.x, best.b, lead(best.b - 1, best.b));
        if (best.self) { const u1 = c.T + .45, to = { x: B[1][0] - 1.1, z: B[1][1] - .6, yaw: head(best.h, B[1]) }; o.self = true; jog(tr, m, { x: best.h[0], z: best.h[1], yaw: c.at.yaw }, u1, to, best.u - u1, .3); stand(tr, m, best.u, to, .3); o.ball.push({ a: c.T, k: 'held', f }); out(bat, best.u, 'force'); o.last = best.u; } else { fire(best.w, best.t); out(best.x, best.t.arrive, 'force'); } o.end = Math.max(o.last + .3, best.b > 1 ? 3.2 : 0); others(); return fin(); }
      Object.assign(o, { q: 'hit', b: 1, infield: true, end: T.bat[1] + .35 }); others(); if (A && !A.self && A.by > -.7) fire(A.w, A.t); else keep(); return fin(); // nobody: he is on
    }

    const spots = {}, throwTo = b => { if (spots[b]) return spots[b]; const w = cover(b, 'tag'); if (!w) return spots[b] = { u: 99 }; const t = peg(w, b); return spots[b] = { w, t, u: t.arrive + w.tag }; }, tried = []; let cap = 5; o.q = 'hit';
    for (const x of M) { const tm = b => x.base ? lead(x.base, b) : T.bat[b]; let to = x.base + 1; for (let b = to + 1; b <= 4 && b < cap + (cap === 5); b++) { const by = throwTo(b).u - tm(b), want = (b === 4 ? SET.bold.home + (outs === 2 ? -.25 : 0) : (x.base ? SET.bold.run : SET.bold.bat) + (b === 3 ? -.12 : 0)) + g() * SET.bold.spread; if (by <= want) break; to = b; }
      if (x.base) order(x, to, tm(to)); else { x.to = to; x.t = tm(to); o.b = to; o.bat = { to, how: to === 1 ? 'hold' : to === 4 ? 'score' : throwTo(to).u - x.t < 1 ? 'slide' : 'stop' }; } if (to > Math.max(1, x.base + (x.base ? 0 : 1))) tried.push({ x, b: to, by: x.t - throwTo(to).u }); cap = to === 4 ? 5 : to; }
    tried.sort((a, b) => b.by - a.by); const k = tried.find(q => q.by > -.6 && throwTo(q.b).w), goal = k ? k.b : throwTo(2).w ? 2 : 0; if (goal) { let s = throwTo(goal); const mine = M.find(x => x.to === goal); if (mine && s.u - mine.t > .3) { const w = cover(goal, 'tag', from, [], goal === 4 ? 3.4 : 3.8); if (w) s = { w, t: peg(w, goal), u: s.u }; } fire(s.w, s.t); if (!k || k.by < -.3) calmed[s.w.s] = s.t.arrive + .2; /* nobody to tag */ if (k && k.by > SET.close) { out(k.x, s.u, 'tag'); o.sub = 'Out at ' + ['second', 'third', 'the plate'][k.b - 2]; if (k.x === bat) o.b = k.b - 1; } if (k) o.end = Math.max(s.u, k.x.t) + .3; } else keep();
    o.end = Math.max(o.end, c.T + .6, Math.min(bat.t, c.T + 3) + .3); return fin();
  }
  return { SET, prep, plan, warm, reach, hips, put, stance, stride, gait, clock, get H() { return H; }, get PH() { return PH; } };
})();
