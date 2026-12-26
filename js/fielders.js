self.Crew = (() => {
  const P = Park, T3 = P.T3, V = T3.Vector3, Q = T3.Quaternion, UP = new V(0, 1, 0), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x, a, b) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const LOD = { full: 150, mid: 46 };   // height on screen in pixels above which a man gets all his triangles, or a third of them
  const LOOK = 1.15;                    // how far a head turns from the chest, radians
  const STEP = { off: .2, time: .34, lift: .22 }; // how far off a foot may stand before he moves it, how long that takes, how high he lifts it
  let FEW = null; const shapes = {};
  const share = man => { Look.prep(man); if (self.Face) Face.prep(man); const k = man.k; if (!shapes[k]) { const g = man.geo, o = shapes[k] = { full: g }; for (const n of ['mid', 'far']) { const s = atob(FEW[k][n]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const q = o[n] = new T3.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(Array.from(new Uint16Array(u.buffer))); } } detail(man, 'full'); };
  const detail = (man, n) => { if (man.own || man.lod === n) return; /* the slugger keeps his own shape */ man.lod = n; for (const m of man.m) m.geometry = shapes[man.k][n]; };
  class Crew {
    constructor(S) { this.S = S; this.men = {}; this.toGo = 9; this.u = 0; this.o = null; }
    async load(pit, cat, more = []) {
      const [f] = await Promise.all([fetch('tex/lod.json').then(r => r.json()), P.Man.load('first'), Field.load('tex/field_clips.json'), Field.load('tex/calm_clips.json')]); FEW = f; const lib = await P.Man.clips('pit'), add = k => this.join(Object.assign(new P.Man(k), { C: lib }));
      Defense.prep(pit, (await P.Man.clips('hit')).clips); this.F = Duel.squad(P.Phys.SPOTS, s => s === 'P' ? pit : s === 'C' ? cat : add(s === '1B' ? 'first' : 'pit')); for (const m of [...Object.values(this.F).map(f => f.man), ...more]) share(m); this.more = more;
      let i = 0; for (const f of Object.values(this.F)) { f.seed = (i++ * .83) % 2.2; f.head = 0; f.ctx = { man: f.man, seg: { kind: 'clip', n: '' }, lift: 0 }; }
      const p = pit.read('pitch', 1.15).p; Object.assign(this.F.P, { x: p[0], z: p[2] }); Object.assign(this.F.C, { x: 0, z: 4.6 }); this.reset();
    }
    join(m) { m.m[2].visible = m.m[3].visible = false; this.S.s.add(m.g); return m; }
    async lefties(spots) { for (const s of spots) { const f = this.F[s]; if (f.L) continue; f.R = f.man; const m = f.L = this.join(await Lefty.make({ body: s === '1B' ? 'first' : 'pit' })); m.g.visible = false; share(m); } }
    man(who) {
      for (const f of Object.values(this.F)) { const p = who[f.s], left = p.t === 'L' && !!f.L, m = left ? f.L : f.R || f.man, legs = Duel.LEGS[f.s] || Duel.LEGS[f.of ? 'OF' : 'IF'], base = { v: legs[0], react: legs[1] }; if (f.man !== m) f.man.g.visible = false; m.g.visible = true; f.man = f.ctx.man = m; f.left = left; f.who = p; Object.assign(f, f.s === 'P' ? { ...base, arm: 1 } : Skills.glove(p, base)); Look.wear(m, { ht: p.look[0], wt: p.look[1], skin: p.look[2] }); if (self.Who) Who(m, Who.key(p), p.look[2]); }
      const pit = this.F.P, p = Field.read(pit.man, 'pitch', 1.15, { x: 0, z: pit.man.C.z, yaw: 0, mirror: pit.left }).p; pit.x = p[0]; pit.z = p[2]; this.reset();
    }
    get field() { return Object.values(this.F).filter(f => f.s !== 'P' && f.s !== 'C'); }
    reset() { this.o = null; this.cut = 2; for (const f of Object.values(this.F)) { f.track = null; f.catch = null; f.last = f.shown = f.snapOf = null; f.ctx.feet = null; f.head = 0; f.at = [f.x, f.z]; } }
    idle(f) { const o = Defense.stance(f.x, f.z, f.yaw), q = { x: f.x, z: f.z, yaw: f.yaw }; return () => { const k = this.o ? 1 : sm(-this.toGo, -1.25 + f.seed * .16, -.6 + f.seed * .16), low = k > 0 && Field.read(f.man, 'base_ready', (this.clock * .8 + f.seed) % 2.2, o); return k >= 1 ? low : k > 0 ? f.man.mix(Field.read(f.man, 'base_stand', (this.clock + f.seed * 1.5) % 3.5, q), low, k) : Field.read(f.man, 'base_stand', (this.clock + f.seed * 1.5) % 3.5, q); }; }
    play(o, pt) {
      this.o = o; for (const f of Object.values(this.F)) { const tr = o.tracks[f.s], first = f.s === 'P' ? { a: -99, n: 'pitch', abs: 1, pose: u => Field.read(f.man, 'pitch', Math.min(1.15, pt + u), { x: 0, z: f.man.C.z, yaw: 0, mirror: f.left }) } : f.s === 'C' ? null : { a: -99, n: 'ready', rest: 1, pose: this.idle(f) }; f.track = tr;
        if (f.s === 'P') { tr.unshift(first); if (!tr[1] || !tr[1].abs) { const s = { a: 1.05 - pt, fade: .45, n: 'ready', rest: 1, pose: this.idle(f) }; if (!tr[1] || tr[1].a > s.a) tr.splice(1, 0, s); } }
        else if (f.s === 'C') { const at = { x: 0, z: 4, yaw: Math.PI }, low = { a: -99, n: 'ready', rest: 1, pose: () => Field.read(f.man, 'catch_set', this.clock % 2.38, at) }; if (/bunt/.test(tr[0] && tr[0].n)) tr.unshift(low); else tr.unshift({ ...low, a: -99 }, { a: .1, fade: .1, n: 'catch_rise', pose: u => Field.read(f.man, 'catch_rise', u - .1, at) }, { a: .58, fade: .1, n: 'ready', rest: 1, pose: this.idle(f) }); }
        else tr.unshift(first); f.catch = null; }
      if (o.pick && o.q !== 'foul') { const t = o.ball.find(b => b.k === 'held'); if (t) o.f.catch = { at: t.a, take: t.take, spot: o.p }; } for (const w of o.throws) { const m = Field.info[w.clip]; w.f.catch = { at: w.arr, spot: w.to, take: m.take !== undefined && m.release !== undefined ? w.arr + (m.take - m.catch) / w.pace : undefined, give: m.release !== undefined ? w.arr + (m.release - m.catch) / w.pace : undefined }; }
    }
    pose(f, u, dt, ball) {
      const m = f.man, tr = f.track; let s, i = 0, p, rise = 1; if (!tr) { m.set(p = this.idle(f)(u)); s = { rest: 1, n: 'ready' }; } else {
        i = tr.length - 1; while (i && tr[i].a > u) i--; s = tr[i];
        if (s.go) { s.go.set(u - s.T); const c = f.catch, k = c.take === undefined ? 0 : sm(u, c.take - .1, c.take) * (1 - sm(u, s.T + s.go.release, s.T + s.go.release + .06)); this.meet(f, u); Grip.hold(m, k); m.g.updateMatrixWorld(true); f.last = { q: Float32Array.from(m.F.q), p: Float32Array.from(m.F.p) }; f.shown = f.last; f.shownU = u; f.ctx.feet = null; f.at = [m.b.pel.position.x, m.b.pel.position.z]; return; }
        p = s.pose(u); rise = s.abs ? 0 : 1; const w = i && s.fade ? (u - s.a) / s.fade : 1; if (w < 1) { const b = tr[i - 1]; let a, own = 0; if (s.n === 'calm') { if (f.snapOf !== s) { f.snapOf = s; f.snap = f.shown && u - f.shownU < .1 ? { q: Float32Array.from(f.shown.q), p: Float32Array.from(f.shown.p), x: p.p[0], z: p.p[2] } : null; } if (f.snap) { own = 1; a = { q: f.snap.q, p: Float32Array.from(f.snap.p) }; a.p[0] += p.p[0] - f.snap.x; a.p[2] += p.p[2] - f.snap.z; } } // easing off starts from whatever he was doing just then
          if (!a) a = b.go ? f.last : b.pose(u); if (a) { const k = sm(w, 0, 1); if (own || b.abs || b.go) rise *= k; else if (s.abs) rise = 1 - k; p = m.mix(a, p, k); } } }
      if (rise) p.p[1] += rise * Field.mound(p.p[0], p.p[2]); m.set(p); if (s.n === 'calm') { this.settle(f, s, dt); f.ctx.feet = null; } else if (!s.abs && !/^(dive|catch_set|pitch)/.test(s.n)) { f.ctx.t = u; Run.Runner.prototype.plant.call(f.ctx, p); } else f.ctx.feet = null; f.at = [p.p[0], p.p[2]]; f.shown = p; f.shownU = u;
      const c = f.catch, G = Field.GLOVE; m.flex(c ? Field.gloveAt(u, { catch: c.at, take: c.take }) : s.n === 'pitch' ? G.rest * .6 : G.rest); if (c && c.take !== undefined) { const k = sm(u, c.take - .1, c.take) * (1 - sm(u, (c.give ?? 99), (c.give ?? 99) + .06)); if (k > 0) { Grip.hold(m, k); m.g.updateMatrixWorld(true); } }
      m.g.updateMatrixWorld(true); this.meet(f, u); this.eyes(f, s, dt, ball);
    }
    settle(f, s, dt) {
      const m = f.man, W = Warp; m.g.updateMatrixWorld(true); if (!f.legs || f.legs.s !== s) f.legs = { s, L: { t: -1, d: new V() }, R: { t: -1, d: new V() } };
      for (const [k, o] of [['L', 'R'], ['R', 'L']]) { const q = f.legs[k], ft = m.b['ft' + k], c = W.pos(ft), v = q.was && dt > 0 ? Math.hypot(c.x - q.was.x, c.z - q.was.z) / dt : 0, low = c.y - Field.mound(c.x, c.z) < .45; q.was = c; let up = 0;
        if (q.t >= 0) { q.t += dt; const g = q.t / STEP.time; if (g >= 1) { q.t = -1; q.d.set(0, 0, 0); q.pin = low ? c.clone() : null; } else { q.d.copy(q.d0).multiplyScalar(1 - sm(g, 0, 1)); up = STEP.lift * Math.sin(Math.PI * g) * Math.min(1, q.d0.length() / .6); } }
        else if (low && v < 6) { if (!q.pin) q.pin = c.clone().add(q.d); q.d.copy(q.pin).sub(c).setY(0); if (q.d.length() > STEP.off && f.legs[o].t < 0 || q.d.length() > 1.5) { q.d0 = q.d.clone(); q.t = 0; } }
        else { q.pin = null; q.d.multiplyScalar(Math.exp(-dt / .08)); }
        if (up || q.d.length() > .004) { const r = W.rot(ft); W.reach(m.b['th' + k], m.b['sh' + k], ft, c.clone().add(q.d).setY(c.y + up)); W.face(ft, r); } } }
    meet(f, u) {
      const c = f.catch, w = c && c.spot ? sm(u, c.at - .32, c.at) * (1 - sm(u, c.at + .06, c.at + .36)) : 0; if (w <= 0) return; const m = f.man, b = m.b;
      if (w < 1 || !c.off) { const d = new V(...c.spot).sub(Field.pocket(m, new V())); if (u >= c.at && c.off) d.copy(c.off); else c.off = d.clone(); if (d.length() > 1.6) d.setLength(1.6); this.lift(m, d.multiplyScalar(w)); }
      else this.lift(m, c.off.clone().multiplyScalar(w));
    }
    lift(m, d) { const k = m.left ? 'R' : 'L', B = m.b, b = { sp1: B.sp1, cht: B.cht, ua: B['ua' + k], fa: B['fa' + k], ha: B['ha' + k] }, W = Warp, h = W.rot(b.ha), goal = W.pos(b.ha).add(d); // the glove arm
      for (let i = 0; i < 2; i++) { const a = W.pos(b.ua), l = a.distanceTo(W.pos(b.fa)) + W.pos(b.fa).distanceTo(W.pos(b.ha)), over = a.distanceTo(goal) - l * .985; if (over <= 0) break; const p = W.pos(b.sp1), to = a.clone().add(goal.clone().sub(a).setLength(Math.min(.8, over))), r = new Q().setFromUnitVectors(a.sub(p).normalize(), to.sub(p).normalize()), t = new Q().slerp(r, .5); W.turn(b.sp1, t); W.turn(b.cht, t); } W.reach(b.ua, b.fa, b.ha, goal); W.face(b.ha, h); m.g.updateMatrixWorld(true); }
    eyes(f, s, dt, ball) {
      const m = f.man, on = ball && (s.rest || s.n === 'calm' && !(this.o && this.piece(this.u).f === f) || s.n === 'run' || s.n === 'jog' || /^base_/.test(s.n)); f.look = (f.look || 0) + ((on ? 1 : 0) - (f.look || 0)) * (1 - Math.exp(-dt * 7)); if (f.look < .02 || !ball) return;
      const h = m.b.hed, q = h.getWorldQuaternion(new Q()), z = new V(0, 0, 1).applyQuaternion(q), at = new V().setFromMatrixPosition(h.matrixWorld), c = new V(0, 0, 1).applyQuaternion(m.b.cht.getWorldQuaternion(new Q())), d = ball.clone().sub(at), W = a => Math.atan2(Math.sin(a), Math.cos(a)), yc = Math.atan2(c.x, c.z), y0 = Math.atan2(z.x, z.z), y1 = yc + cl(W(Math.atan2(d.x, d.z) - yc), -LOOK, LOOK), e0 = Math.asin(cl(z.y, -1, 1)), e1 = cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -.5, .8), turn = W(y1 - y0) * f.look * .9, up = (e1 - e0) * f.look * .8;
      f.head += (turn - f.head) * (1 - Math.exp(-dt * 9)); const y = f.head, side = new V(Math.cos(y0 + y), 0, -Math.sin(y0 + y)), r = new Q().setFromAxisAngle(side, -up).multiply(new Q().setFromAxisAngle(UP, y)), half = new Q().slerp(r, .45); Warp.turn(m.b.nck, half); Warp.turn(m.b.hed, r.clone().multiply(half.clone().invert()));
    }
    seen(f, S) { const [x, z] = f.at, m = f.man, v = this.tmp || (this.tmp = new V()); v.set(x, 3, z); const d = v.distanceTo(S.pos); v.project(S.cam); const px = 6.2 / d / (2 * Math.tan(S.cam.fov * Math.PI / 360)) * S.h, edge = 1 + px / Math.min(S.w, S.h) * 1.4, on = v.z < 1 && Math.abs(v.x) < edge && Math.abs(v.y) < edge + .2; m.g.visible = on; if (on) detail(m, px > LOD.full ? 'full' : px > LOD.mid ? 'mid' : 'far'); return on; }
    step(u, dt, ball, clock) { this.clock = clock; this.u = u; const has = this.o && this.piece(u), cut = this.cut > 0; this.cut--; // just after a cut the camera's new place isn't known yet, so everybody is drawn
      for (const f of Object.values(this.F)) { if (!this.o && (f.s === 'P' || f.s === 'C')) { f.man.g.visible = true; detail(f.man, 'full'); continue; } const on = this.seen(f, this.S) || cut, busy = this.o && (has.f === f || f.catch && Math.abs(f.catch.at - u) < .5); if (on || busy) this.pose(f, u, dt, ball); else if (f.track) { const tr = f.track; let i = tr.length - 1; while (i && tr[i].a > u) i--; const s = tr[i]; if (s.pose) { const p = s.pose(u).p; f.at = [p[0], p[2]]; } } } for (const m of this.more) if (m.g.visible || m === this.more[0]) this.seen({ man: m, at: [m.b.pel.position.x, m.b.pel.position.z] }, this.S); if (cut) for (const m of [...Object.values(this.F).map(f => f.man), this.more[0]]) { m.g.visible = true; if (m === this.more[0]) detail(m, 'full'); } }
    piece(u) { const L = this.o.ball; let i = L.length - 1; while (i && L[i].a > u) i--; return Object.assign(L[i], { next: L[i + 1] }); }
    ball(u, fly, out, past) {
      const s = this.piece(u), n = s.next; if (s.k === 'held') { if (past) return null; const f = s.f, c = f.catch, m = f.man; if (s.go) return s.go.held(u - s.a, out); Field.pocket(m, out); if (c && c.take !== undefined && u > c.take - .02) out.lerp(Field.hand(m, new V()), cl((u - c.take + .02) / .04)); return out; }
      if (s.k === 'fly') out.fromArray(fly.at(u)); else out.fromArray(Throws.ball(s.how, u - s.a)); if (n && n.k === 'held' && u > n.a - .16 && !past) out.lerp(Field.pocket(n.f.man, new V()), sm(u, n.a - .16, n.a)); return out;
    }
  }
  Crew.LOD = LOD; Crew.detail = detail; return Crew;
})();
