self.Field = (() => {
  const P = Park, V = P.T3.Vector3, Q = P.T3.Quaternion, UP = new V(0, 1, 0), R = Math.PI / 180;
  const BASES = { home: [0, 0], first: [63.6, -63.6], second: [0, -127.3], third: [-63.6, -63.6] };
  const SPOTS = Object.fromEntries(P.Phys.SPOTS.map(([n, a, d]) => { const [x, z] = P.Phys.spot(a * R, d); return [n, { x, z, yaw: Math.atan2(-x, -z) }]; }));
  const mound = (x, z) => Math.max(0, Math.min(1, (9 - Math.hypot(x, z + 59.5)) / 7.5)) * .84;
  const yawTo = (x, z, to) => Math.atan2(to[0] - x, to[1] - z); // 0 faces home (+z), +90 degrees faces first base (+x)
  const ints = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
  const info = {};
  const load = async (url, kind = 'pit') => {
    const data = await (await fetch(url)).json(), lib = await P.Man.clips(kind);
    for (const [k, c] of Object.entries(data.clips)) { if (lib.clips[k]) throw new Error('clip name already used: ' + k); lib.clips[k] = { ...c, s: ints(c.s), q: ints(c.q), p: c.pk ? Float32Array.from(ints(c.p), v => v * c.pk) : ints(c.p) }; info[k] = c.marks || {}; }
    return data;
  };
  const read = (man, clip, t, at = {}) => {
    const ax = at.x || 0, az = at.z || 0, p = man.read(clip, t); p.p[2] -= man.C.z; if (at.mirror) mirror(man, p);
    const turn = new Q().setFromAxisAngle(UP, at.yaw || 0), v = new V(p.p[0], p.p[1], p.p[2]).applyQuaternion(turn);
    p.p[0] = v.x + ax; p.p[1] = v.y + (at.y || 0); p.p[2] = v.z + az;
    turn.multiply(new Q().fromArray(p.q, 0)).toArray(p.q, 0); return p; // bone 0 is the pelvis
  };
  const mirror = (man, p) => {
    const B = man.C.bones, q = Float32Array.from(p.q);
    B.forEach((n, i) => { const o = /R$/.test(n) ? n.slice(0, -1) + 'L' : /L$/.test(n) ? n.slice(0, -1) + 'R' : n, j = B.indexOf(o) * 4; p.q[i * 4] = q[j]; p.q[i * 4 + 1] = -q[j + 1]; p.q[i * 4 + 2] = -q[j + 2]; p.q[i * 4 + 3] = q[j + 3]; });
    p.p[0] *= -1; return p;
  };
  const hand = (man, out = new V()) => man.grip(out);
  const pocket = (man, out = new V()) => { if (man.pocket) return man.pocket(out); const D = man.D, h = D.H[D.names.indexOf('haL')], [f, , n] = D.hf.L; return man.at('haL', h.map((v, i) => v + .34 * f[i] + .14 * n[i]), out); };
  const flexAt = (clip, t) => { const g = (info[clip] || {}).glove; if (!g || !g.length) return .25; let i = g.findIndex(k => k[0] > t); if (i < 0) return g[g.length - 1][1]; if (!i) return g[0][1]; const [a, u] = g[i - 1], [b, w] = g[i], k = (t - a) / (b - a); return u + (w - u) * k * k * (3 - 2 * k); };
  const GLOVE = { rest: .4, open: [-.42, -.14], shut: [0, .035], hold: .86, give: [-.13, .01], out: .3, relax: .35 };
  const sm = (x, a, b) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const gloveAt = (t, e = {}) => {
    const G = GLOVE; let v = e.held ? G.hold : G.rest;
    if (e.catch !== undefined) { const d = t - e.catch; v = v * (1 - sm(d, ...G.open)); v += (G.hold - v) * sm(d, ...G.shut); }
    if (e.take !== undefined) { const d = t - e.take; v += (G.out - v) * sm(d, ...G.give); v += (G.rest - v) * sm(d, .05, .05 + G.relax); }
    return v;
  };
  const next = (clip, at = {}) => { const o = (info[clip] || {}).out || [0, 0, 0], m = at.mirror ? -1 : 1, y = at.yaw || 0, ox = o[0] * m; return { ...at, x: (at.x || 0) + ox * Math.cos(y) + o[1] * Math.sin(y), z: (at.z || 0) - ox * Math.sin(y) + o[1] * Math.cos(y), yaw: y + o[2] * R * m }; };
  return { flexAt, gloveAt, GLOVE, next, BASES, SPOTS, mound, yawTo, load, read, mirror, hand, pocket, info };
})();
