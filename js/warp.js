self.Warp = (() => {
  const T = Park.T3, V = T.Vector3, Q = T.Quaternion;
  const v = () => new V(), q = () => new Q(), X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
  const pos = (b, o = v()) => o.setFromMatrixPosition(b.matrixWorld), rot = (b, o = q()) => b.getWorldQuaternion(o);
  const turn = (b, r) => { const p = rot(b.parent); b.quaternion.premultiply(p.clone().invert().multiply(r).multiply(p)); b.updateMatrixWorld(true); };
  const face = (b, w) => { b.quaternion.copy(rot(b.parent).invert().multiply(w)); b.updateMatrixWorld(true); };
  function reach(up, low, end, goal) {
    const a = pos(up), b = pos(low), c = pos(end), l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = Math.max(Math.abs(l1 - l2) + .01, Math.min(l1 + l2 - .0005, a.distanceTo(goal)));
    const u = b.clone().sub(a).normalize(), w = c.clone().sub(b).normalize(), n = u.clone().cross(w); if (n.lengthSq() < 1e-8) return; n.normalize();
    const now = Math.acos(Math.max(-1, Math.min(1, u.dot(w)))), want = Math.acos(Math.max(-1, Math.min(1, (d * d - l1 * l1 - l2 * l2) / (2 * l1 * l2))));
    turn(low, q().setFromAxisAngle(n, want - now)); pos(end, c);
    turn(up, q().setFromUnitVectors(c.sub(a).normalize(), goal.clone().sub(a).normalize()));
  }
  function seatBat(man) { // the same line Man.set uses, after the hand has moved
    const C = man.C.bat, h = man.b[C.on], s = man.b.bat, H = man.D.H[man.D.names.indexOf(C.on)];
    s.position.fromArray(C.p).sub(v().fromArray(H)).applyMatrix4(h.matrixWorld); s.quaternion.copy(rot(h)).multiply(q().fromArray(C.q)); s.updateMatrixWorld(true);
  }
  const KEYS = ['sx', 'sy', 'lean', 'bend', 'gx', 'gy', 'gz', 'yaw', 'roll'], SOFT = { sx: .22, sy: .16, lean: .13, bend: .13, gx: .2, gy: .3, gz: .22, yaw: .16, roll: .16 };
  const zero = () => Object.fromEntries(KEYS.map(k => [k, 0]));
  function apply(man, p, w = 1) {
    if (w <= 0) return; const b = man.b, foot = {}, arm = p.gx || p.gy || p.gz || p.yaw || p.roll;
    if (p.sx || p.sy || p.lean || p.bend) {
      for (const s of 'RL') foot[s] = [pos(b['ft' + s]), rot(b['ft' + s])]; const head = rot(b.hed);
      b.pel.position.x += p.sx * w; b.pel.position.y += p.sy * w; b.pel.updateMatrixWorld(true);
      const e = q().setFromAxisAngle(Z, p.lean * w / 3).multiply(q().setFromAxisAngle(X, p.bend * w / 3)); for (const n of ['sp1', 'sp2', 'cht']) turn(b[n], e);
      face(b.hed, rot(b.hed).slerp(head, .7));
      for (const s of 'RL') { reach(b['th' + s], b['sh' + s], b['ft' + s], foot[s][0]); face(b['ft' + s], foot[s][1]); }
    }
    if (arm) {
      const L0 = pos(b.haL), R0 = pos(b.haR), qL = rot(b.haL), qR = rot(b.haR), c = L0.clone().add(R0).multiplyScalar(.5), g = q(), L = v(), R = v();
      const put = k => { g.setFromAxisAngle(Y, p.yaw * k).multiply(q().setFromAxisAngle(Z, p.roll * k)); const m = v().set(p.gx, p.gy, p.gz).multiplyScalar(k).add(c); L.copy(L0).sub(c).applyQuaternion(g).add(m); R.copy(R0).sub(c).applyQuaternion(g).add(m); };
      const arms = [['L', L, L0], ['R', R, R0]].map(([s, t, o]) => { const a = pos(b['ua' + s]), e = pos(b['fa' + s]); return { a, t, max: Math.max(a.distanceTo(o), a.distanceTo(e) + e.distanceTo(o) - .012) }; }), fits = () => arms.every(x => x.a.distanceTo(x.t) <= x.max);
      put(w); if (!fits()) { let lo = 0, hi = w; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; put(m); fits() ? lo = m : hi = m; } put(lo); }
      for (const [s, t, o] of [['L', L, qL], ['R', R, qR]]) { reach(b['ua' + s], b['fa' + s], b['ha' + s], t); face(b['ha' + s], g.clone().multiply(o)); }
    }
    if (man.C.bat) seatBat(man);
  }
  function solve(man, clip, t, e, goal, p = zero(), rounds = 5) {
    const at = (o, m = v()) => { man.set(man.read(clip, t)); apply(man, o, 1); return man.barrel(m, e); }; p = { ...p };
    for (let i = 0; i < rounds; i++) {
      const b = at(p), r = goal.clone().sub(b); if (r.length() < .012) break;
      const J = KEYS.map(k => { const d = SOFT[k] * .1, m = at({ ...p, [k]: p[k] + d }); return m.sub(b).multiplyScalar(1 / d * SOFT[k]); }); // effect of one "comfortable" unit
      const A = [0, 1, 2].map(a => [0, 1, 2].map(c => J.reduce((s, j) => s + j.getComponent(a) * j.getComponent(c), a === c ? .002 : 0)));
      const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det3(A), rr = r.toArray();
      const y = [0, 1, 2].map(c => det3(A.map((row, a) => row.map((x, k) => k === c ? rr[a] : x))) / D);
      KEYS.forEach((k, n) => { p[k] += SOFT[k] * (J[n].x * y[0] + J[n].y * y[1] + J[n].z * y[2]); p[k] = Math.max(-2.7 * SOFT[k], Math.min(2.7 * SOFT[k], p[k])); });
      p.sy = Math.min(.08, p.sy);
    }
    const b = at(p); p.miss = b.distanceTo(goal); p.gap = b.sub(goal).toArray(); return p;
  }
  return { KEYS, zero, apply, solve, reach, turn, face, pos, rot };
})();
