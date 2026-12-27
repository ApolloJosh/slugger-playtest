self.Scene = (() => {
  const P = Park, T3 = P.T3, V = T3.Vector3, Q = T3.Quaternion, c01 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (x, a, b) => { const k = c01((x - a) / (b - a)); return k * k * (3 - 2 * k); }, mixn = (a, b, k) => a + (b - a) * k;
  const LAG = .15;          // tap to contact, seconds
  const SWEET = 2.36;       // where the approved swing meets the ball, ft up the bat
  const CAT = { x: 0, z: 4, yaw: Math.PI };
  const COLS = [[-.75, 'bare'], [0, 'mid'], [.8, 'glove']], ROWS = [[1.48, 'lo'], [2.5, 'mid'], [3.4, 'hi']];
  const VIEW = { // [camera], [looks at], vertical angle. tall: phone upright, wide: everything else
    hit: { tall: [[-.7, 8.9, 17.5], [-1.0, 2.7, -6], 38], wide: [[-.6, 8.4, 16.5], [-.9, 2.9, -8], 27] },
    aim: { tall: [[-.6, 6.1, -50], [-.95, 2.75, 0], 12.5], wide: [[-.6, 6.1, -50], [-1, 2.9, 0], 9] },
    throw: { tall: [[-1.5, 8.2, -84], [-.8, 2.6, 0], 26], wide: [[-2.6, 7.6, -75], [-.6, 3, 0], 17] },
    play: { from: [0, 26], near: [44, 40], up: 6, rise: .12, angle: [44, 30], swing: 1.05 }, // the ball in play: which side it is seen from, feet away (upright phone, wide), feet up, and more with distance
    late: { tall: [[-1.4, 6.6, -57], [-1.0, 2.8, 0], 14.5], wide: [[-1.4, 6.4, -57], [-1, 3, 0], 10] },
  };
  const S_EDGE = 160;
  class Scene {
    constructor(el) { this.el = el; this.on = {}; this.mode = 'idle'; this.t = -9; this.clock = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.cam = null; this.view = 'hit'; this.blend = {}; }
    async load(step = () => {}) {
      const all = [P.Man.load('hit'), P.Man.load('pit'), P.Man.load('cat'), P.Man.clips('hit'), P.Man.clips('pit')]; let n = 0; all.forEach(p => p.then(() => step(++n / 9))); await Promise.all(all);
      const [sw, pi] = await Promise.all([loadSwing('tex/swing_clips.json'), loadPitch('tex/pitch_clips.json'), Field.load('tex/catch_clips.json')].map(p => p.then(v => { step(++n / 9); return v; }))); this.info = pi; Run.bat = sw.bat; await Run.load(); step(.8);
      const S = this.S = new P.RetroPark(this.el), hit = this.hit = new P.Man('hit'), pit = this.pit = new P.Man('pit'), cat = this.cat = new P.Man('cat'); cat.C = pit.C; this.batHold = sw.bat; hit.C = { ...hit.C, bat: sw.bat }; this.men = [1, 2, 3].map(() => { const m = new P.Man('hit'); m.C = { ...m.C, bat: null }; m.g.visible = false; return m; }); this.runs = [];
      for (const m of [hit, pit, cat, ...this.men]) { S.s.add(m.g); m.m[2].visible = m.m[3].visible = false; } // by day two of the three floodlight shadows are invisible, so don't draw them
      this.crew = new Crew(S); await this.crew.load(pit, cat, [hit, ...this.men]); this.ball = Ball.make({ man: pit }); S.s.add(this.ball); this.at = new V(); this.tmp = new V(); this.sweet = new V();
      const dot = i => { const m = new T3.Mesh(new T3.SphereGeometry(.115 * (1 - i / 11), 10, 6), new T3.MeshBasicMaterial({ color: '#f6f2ea', transparent: true, opacity: .32 * (1 - i / 9) })); m.renderOrder = 3; m.visible = false; S.s.add(m); return m; }; this.trail = [...Array(9)].map((_, i) => dot(i)); this.fire = self.Fire && Fire.make(S);
      for (const [x, z] of [[63.6, -63.6], [0, -127.3], [-63.6, -63.6]]) { const m = new T3.Mesh(new T3.BoxGeometry(1.5, .25, 1.5), new T3.MeshBasicMaterial({ color: '#efeade' })); m.position.set(x, .125, z); m.rotation.y = Math.PI / 4; S.s.add(m); }
      this.side = 1; this.arm = 'R'; this.grip();
      this.plain = {}; this.base = pit.mats[0].uniforms.map.value; await Promise.all(['hit', 'pit', 'cat', 'hit_away', 'pit_home', 'cat_home', 'first', 'first_home'].map(k => new Promise(done => { const im = new Image(); im.onload = () => { this.plain[k] = im; done(); }; im.onerror = done; im.src = `tex/skin_${k}.jpg`; }))); step(1);
      this.idle();
    }
    grip() { const m = this.pit; m.set(Field.read(m, 'pitch', 0, { x: 0, z: m.C.z, yaw: 0, mirror: this.arm === 'L' })); Grip.hold(m, 1); m.g.updateMatrixWorld(true); this.rel = Field.hand(m, new V()); this.relQ = Ball.hold(m, this.arm); }
    async clubs(away, home) {
      const pair = away.id + home.id; if (this.pair !== pair) { this.pair = ''; this.skins = this.skins || {}; const T = this.base, wait = () => new Promise(f => setTimeout(f)), old = Object.values(this.skins); this.skins = {};
      for (const [side, t] of [['away', away], ['home', home]]) { const art = await Kits.art(t.kit); for (const [role, k] of side === 'away' ? [['hit', 'hit_away'], ['pit', 'pit'], ['first', 'first'], ['cat', 'cat']] : [['hit', 'hit'], ['pit', 'pit_home'], ['first', 'first_home'], ['cat', 'cat_home']]) { const x = new T.constructor(Kits.paint(this.plain[k], role, t.kit, art)); for (const f of ['wrapS', 'wrapT', 'minFilter', 'anisotropy', 'flipY', 'colorSpace']) x[f] = T[f]; x.needsUpdate = true; this.skins[side + role] = x; await wait(); } } // one picture at a time, so the page never freezes
      this.old = old; this.pair = pair; }
      const need = new Set(); for (const t of [away, home]) { if ([...t.sp, ...t.rp].some(p => p.t === 'L')) need.add('P'); for (const p of t.bats) if (p.t === 'L' && /^(1B|LF|CF|RF)$/.test(p.pos)) need.add(p.pos); } await this.crew.lefties([...need]);
    }
    dress(top, bat, field) {
      this.top = top; const b = this.skins[(top ? 'away' : 'home') + 'hit'], side = top ? 'home' : 'away', who = Object.fromEntries(field.bats.map(p => [p.pos, p])); who.P = field.pitcher; this.order = bat.bats; this.crew.man(who); this.pit = this.crew.F.P.man; this.arm = this.crew.F.P.left ? 'L' : 'R';
      for (const m of [this.hit, ...this.men]) m.mats[0].uniforms.map.value = b; for (const f of Object.values(this.crew.F)) f.man.mats[0].uniforms.map.value = this.skins[side + (f.s === 'C' ? 'cat' : f.s === '1B' ? 'first' : 'pit')];
      for (const t of this.old || []) t.dispose(); this.old = null; this.grip();
    }
    up(p, hand) { this.side = hand === 'L' ? -1 : 1; this.speed = Skills.legs(p); Look.wear(this.hit, { ht: p.look[0], wt: p.look[1], skin: p.look[2] }); if (self.Who) Who(this.hit, Who.key(p), p.look[2]); }
    idle(view) { this.mode = 'idle'; this.t = -9; this.path = null; this.play = null; this.sw = null; this.D = .7; this.Tm = .75; this.hurt = null; this.blend = {}; this.legs = this.star = this.batter = null; if (this.hit) this.hit.C.bat = this.batHold; if (this.crew) this.crew.reset(); this.live = null; this.mitted = this.rlsd = false; if (view) this.look(view, true); }
    onBase(bases, outs = 0) { Duel.depth(this.crew.F, bases, outs); this.runs = []; this.men.forEach((m, i) => { m.g.visible = false; if (!bases[i]) return; const p = this.order[bases[i] - 1]; Look.wear(m, { ht: p.look[0], wt: p.look[1], skin: p.look[2] }); if (self.Who) Who(m, Who.key(p), p.look[2]); const r = Run.make(m, { base: i + 1, rating: Skills.legs(p) }); r.from1 = i + 1; for (let k = 0; k < 2; k++) r.step(.01); r.lead(); this.runs.push(r); }); }
    field(o) { const rating = this.speed; this.live = o; this.crew.play(o, this.sw.tc); if (o.bat) this.legs = { ...o.bat, rating }; for (const r of this.runs) { const x = o.orders.find(x => x.base === r.from1); r.wish = !x ? null : x.back ? { home: 1, at: x.at } : { tag: x.tag, at: x.at, o: { to: x.to, how: x.how, trot: x.trot } }; } }
    runners(dt) {
      const u = this.play ? this.t - this.play.t : -1; for (const r of this.runs) { const w = r.wish; if (w && u >= 0) { if (w.home || w.tag) { if (r.state === 'lead' && u > .3) r.back(); else if (w.tag && r.state === 'on') r.tag(); else if (w.tag && r.state === 'tag' && u >= w.at) { r.run(w.o); r.wish = null; } } else if (u >= w.at && r.state === 'lead') { r.run(w.o); r.wish = null; } } r.step(dt); }
      for (const r of this.runs) { r.draw(); const p = r.man.b.pel.position, c = this.project(p.x, p.y, p.z); r.man.g.visible = this.crew.cut > 0 || this.tmp.z < 1 && c[0] > -S_EDGE && c[0] < this.S.w + S_EDGE; }
    }
    look(view, cut) { this.view = view; if (cut) this.cam = null; }
    start({ type = 'FF', mph = 93 } = {}, stretch = 1.65, from = -1.9) { this.idle(); this.mode = 'pitch'; this.t = from; this.stretch = stretch; this.D = .4 * 93 / mph * stretch; this.Tm = this.D * 1.07; }
    pitch(p) {
      this.hurt = null; const body = p.hbp && Warp.pos(this.hit.b.cht); if (body) { p.x = -Math.abs(body.x) * .94 * this.side; p.y = body.y - .15; }
      const f = P.Phys.throwPitch(this.rel.toArray(), p.mph, p.type, p.x, p.y, this.arm), k = this.stretch; this.p = p; this.path = u => this.at.fromArray(f.at(Math.max(0, u) / k)); this.D = f.T * k; let m = f.T; const lx = c01(-p.x, -1.9, 2.1); while (m < f.tail - .01 && f.at(m)[2] < CAT.z - 1.85) m += .002; this.Tm = m * k; this.mittAt = f.at(m).slice(); if (body) { let u = 0; while (u < f.tail && f.at(u)[2] < body.z - .5) u += .002; this.hurt = { t: u * k, at: f.at(u).slice(), hit: false }; }
      this.catch = this.receive(CAT.x - this.mittAt[0], this.mittAt[1]); const c = f.at(f.T); this.warp0 = Warp.solve(this.hit, 'swing', 0, this.eAt(p.x * this.side), new V(c[0] * this.side, c[1], -1.35)); if (this.hitPose) this.hit.set(this.hitPose);
    }
    eAt(x) { return SWEET + c01(x, -1, 1) * .3; } // inside pitches meet the bat a little nearer the hands
    receive(lx, y) {
      if (y > 3.9) return [['catch_rec_hi_mid', 1], ['catch_ball_high', c01((y - 3.4) / 1.5)]]; if (y < 1.2) return [['catch_rec_lo_mid', 1], ['catch_ball_low', c01((1.48 - y) / .73)]];
      if (lx > 1.1) return [['catch_rec_mid_glove', 1], ['catch_ball_glove', c01((lx - .8) / 1.3)]]; if (lx < -1.05) return [['catch_rec_mid_bare', 1], ['catch_ball_bare', c01((-.75 - lx) / 1.15)]];
      const i = lx < 0 ? 0 : 1, j = y < 2.5 ? 0 : 1, u = c01((lx - COLS[i][0]) / (COLS[i + 1][0] - COLS[i][0])), v = c01((y - ROWS[j][0]) / (ROWS[j + 1][0] - ROWS[j][0])), n = (a, b) => `catch_rec_${ROWS[a][1]}_${COLS[b][1]}`;
      return [[n(j, i), 1], [n(j, i + 1), u], [n(j + 1, i), v, n(j + 1, i + 1), u]];
    }
    swing(err, out, res) {
      if (this.sw || !this.path) return false; const h = this.t - this.D, hs = c01(h, -.45, -.22), miss = out.q === 'miss'; let tc = miss ? this.D + err : this.D + c01(err * .35, -.016, .012); tc = Math.max(tc, this.t + (miss ? Math.max(.12, -hs / 1.9) : .06)); let w = Warp.zero();
      if (!miss) { const c = this.path(tc).clone(); c.x *= this.side; w = Warp.solve(this.hit, 'swing', 0, this.eAt(this.p.x * this.side), c, this.warp0, 3); if (this.hitPose) this.hit.set(this.hitPose); if (w.miss > .24) return 'reach'; }
      this.sw = { tap: this.t, tc, hs, miss, w, out, res, clip: miss ? 'whiff' : 'swing' }; this.cross('hit', .07); return true;
    }
    cross(k, d) { const F = k === 'hit' && this.hitPose || this[k].F; this.blend[k] = { q: { q: Float32Array.from(F.q), p: Float32Array.from(F.p) }, a: this.clock, d }; }
    put(k, man, pose) { const b = this.blend[k]; if (b) { const u = (this.clock - b.a) / b.d; if (u < 1) pose = man.mix(b.q, pose, ss(u, 0, 1)); else delete this.blend[k]; } man.set(pose); return pose; }
    hitter() {
      const m = this.hit, t = this.t, s = this.sw; let clip = 'take', h = t - this.D, w = 0;
      if (s) { if (t < s.tc) { const L = s.tc - s.tap, u = (t - s.tap) / L; h = s.hs * (1 - u) + (-s.hs - L) * u * (1 - u); } else h = t - s.tc; clip = s.clip; w = ss(h, -.2, -.012) * (1 - ss(h, .05, Run.swingEnd)); if (clip === 'swing' && h > 2) clip = 'reset'; }
      if (this.legs && this.play && h >= Run.swingEnd) { if (!this.batter) { m.C.bat = null; delete this.blend.hit; this.batter = Run.make(m, { rating: this.legs.rating, hand: this.side < 0 ? 'L' : 'R', on: (e, b) => this.on.runner && this.on.runner(e, b) }); this.batter.leave(this.legs); this.batter.step(h - Run.swingEnd); } else this.batter.step(this.dt); this.batter.draw(); this.h = h; return; }
      const end = m.end(clip), rest = h < -1.5 || (h > end - .05 && clip !== 'swing'); if (h > end) { clip = 'swing'; h = -1.55; }
      const pose = this.hitPose = this.put('hit', m, m.read(clip, Math.max(-1.55, h))); this.h = h; if (w > 0 && !s.miss) Warp.apply(m, s.w, w);
      const target = rest && !this.calm ? 1 : 0; this.sway = mixn(this.sway || 0, target, c01((this.dt || 0) * (target ? 2.5 : 6))); const a = this.sway, c = this.clock; if (a > .01) Warp.apply(m, { sx: Math.sin(c * 1.5) * .05, sy: Math.sin(c * 3) * .012 - .012, lean: 0, bend: 0, gx: Math.sin(c * 2.3) * .035, gy: Math.sin(c * 2.9) * .04, gz: 0, yaw: Math.sin(c * 2.6) * .1, roll: Math.cos(c * 2.6) * .1 }, a);
      if (this.hurt) this.flinch(m); if (this.side < 0) this.turn(m);
    }
    flinch(m) { const t = this.t - this.hurt.t, k = ss(t, -.17, .05) * (1 - .7 * ss(t, .7, 1.7)); if (k <= 0) return; const q = new Q().setFromAxisAngle(new V(0, 1, 0), -.26 * k); for (const n of ['sp1', 'sp2', 'cht']) Warp.turn(m.b[n], q); Warp.apply(m, { ...Warp.zero(), sx: -.22, sy: -.16, lean: .2, bend: .3 }, k); }
    turn(m) { const B = m.C.bones, p = { q: new Float32Array(B.length * 4), p: m.b.pel.position.toArray() }; B.forEach((n, i) => m.b[n].quaternion.toArray(p.q, i * 4)); Field.mirror(m, p); m.set(p); Run.hold(m, 'L'); }
    catcher() { if (this.live) return;
      const m = this.cat, c = this.t - this.Tm, R = (k, u) => Field.read(m, k, u, CAT); let pose, flex;
      const set = R('catch_set', (this.clock * 1) % 2.38); if (this.catch && c > -.5 && c < 1.15) { pose = null; for (const [n, k, n2, k2] of this.catch) { if (k <= 0) continue; let q = R(n, c); if (n2 && k2 > 0) q = m.mix(q, R(n2, c), k2); pose = pose ? m.mix(pose, q, k) : q; } let k = ss(c, -.5, -.34) * (1 - ss(c, .8, 1.15)); if (this.play) k *= 1 - ss(this.t - this.sw.tc, 0, .3); pose = m.mix(set, pose, k); flex = this.play ? .2 : mixn(.2, Field.gloveAt(c, { catch: 0 }), ss(c, -.5, -.3)); } else { pose = set; flex = this.mitted ? .86 : .2; }
      this.put('cat', m, pose); m.flex(flex);
    }
    pitcher() { if (this.live) return; const m = this.pit, t = c01(this.t, -2, 1.15); this.put('pit', m, Field.read(m, 'pitch', t, { x: 0, z: m.C.z, yaw: 0, mirror: this.arm === 'L' })); if (!this.calm) { const a = this.t > 1 ? ss(this.t, 1, 1.4) : this.t < -1.95 ? 1 : 0; if (a) Warp.turn(m.b.cht, new Q().setFromAxisAngle(new V(1, 0, 0), a * ((.012 + .028 * (this.tired || 0)) * Math.sin(this.clock * (1.9 + 1.6 * (this.tired || 0))) + .1 * (this.tired || 0)))); } // a tired man breathes hard and droops between pitches
      m.flex(Field.GLOVE.rest * .6); Grip.hold(m, t <= 0 ? 1 : Math.max(0, 1 - t / .06)); }
    meet(o, t) { const s = this.sw, k = ss(t, s.tc - .14, s.tc), g = s.w.gap; return g ? o.set(o.x + g[0] * k * this.side, o.y + g[1] * k, o.z + g[2] * k) : o; }
    where(t, o, past) {
      const s = this.sw;
      if (this.play && t >= this.sw.tc) { const u = t - this.sw.tc; return this.live ? this.crew.ball(u, this.play.ball, o, past) : o.fromArray(this.play.ball.at(u)); } if (t <= 0 || !this.path) return Field.hand(this.pit, o); const H = this.hurt; if (H && t >= H.t) { const u = t - H.t, y = H.at[1] + 3 * u - 16.1 * u * u, land = (3 + Math.sqrt(9 + 64.4 * (H.at[1] - .12))) / 32.2, w = Math.min(u, land) + (u > land ? .5 * (1 - Math.exp(-(u - land) * 2)) : 0); return o.set(H.at[0] + 4 * this.side * w, u < land ? y : .12 + .5 * Math.abs(Math.sin((u - land) * 7)) * Math.exp(-(u - land) * 4), H.at[2] - 7 * w); } if (t >= this.Tm) return this.cat.pocket(o);
      this.path(t); o.copy(this.at); if (s && !s.miss) this.meet(o, t); const k = ss(t, this.Tm - .09, this.Tm); if (k > 0) o.lerp(this.cat.pocket(this.tmp), k); return o;
    }
    step(real) {
      real = Math.min(real, .05); this.dt = real; this.clock += real; if (this.mode !== 'idle') this.t += real; const t = this.t, s = this.sw, go = (f, a) => f && f(a);
      if (this.mode === 'pitch' && !this.rlsd && t >= 0 && this.path) { this.rlsd = true; go(this.on.release); }
      if (s && !s.miss && !this.play && this.path) { const o = s.out; if (!s.ball) { s.from = this.meet(this.path(s.tc), s.tc).toArray(); s.ball = P.Phys.fly(o.ev, o.la, o.sp, s.from); } else if (t < s.tc) Defense.warm(s.ball, this.crew.F, !!o.foul, s.tc); }
      if (s && !s.miss && !this.play && t >= s.tc) { const { from, ball, out: o } = s; this.play = { ev: o.ev, la: o.la, dir: o.sp, from, t: s.tc, ball, foul: !!o.foul }; if (!this.calm) this.S.shake = c01((o.ev - 72) / 40) * .2 + (o.ev >= 110 ? .35 : .1 * c01((o.ev - 102) / 4)); go(this.on.contact, this.play); }
      if (this.hurt && !this.hurt.hit && t >= this.hurt.t) { this.hurt.hit = true; if (!this.calm) this.S.shake = .12; go(this.on.hbp); }
      if (this.path && !this.play && !this.mitted && !this.hurt && t >= this.Tm && !(s && !s.miss)) { this.mitted = true; go(this.on.mitt); }
      this.hitter(); this.runners(real); this.catcher(); this.pitcher(); this.crew.toGo = this.mode === 'pitch' ? -this.t : 9; this.crew.step(this.live ? this.t - this.play.t : 0, real, this.ballAt && t > 0 ? this.ballAt : null, this.clock); this.camera(real);
      const b = this.ball, live = this.play && t > this.play.t, o = new V(); this.where(t, o); b.visible = t > this.info.ballHiddenUntil && !this.ballGone; const d = this.S.pos.distanceTo(o), px = .24 / d / (2 * Math.tan(this.S.cam.fov * Math.PI / 360)) * this.S.h, held = live && this.live && this.crew.piece(t - this.play.t).k === 'held', big = t > 0 && !this.mitted && !held ? Math.max(1, (live ? 9 : 7.5) / px) : 1; b.scale.setScalar(Math.min(big, live ? 7 : 4)); this.ballAt = o;
      b.show(this.S, o, t > 0 && !live && this.path && !this.mitted ? Ball.turn({ man: this.pit, t, take: -9, out: { T: 0, v: new V(0, 0, 1), q: this.relQ } }) : live ? Ball.spin(this.relQ, new V(o.x, 0, o.z), t - this.play.t, { rps: 8 }) : Ball.hold(this.mitted ? this.cat : this.pit, this.mitted ? 'L' : this.arm, this.mitted));
      this.trail.forEach((m, i) => { const u = t - (i + 1) * (live ? .02 : .011), a = live ? this.play.t : 0; m.visible = b.visible && !this.mitted && !(this.hurt && this.hurt.hit) && u > a && t > 0 && !!this.path; if (m.visible) { if (this.where(u, m.position, 1)) m.scale.setScalar(b.scale.x); else m.visible = false; } });
      if (this.fire) { this.fire.step(this); if (live && this.play.ev >= Fire.SET.CATCH[1] - 1) this.trail.forEach(m => { m.visible = false; }); } // hard-hit balls burn: js/fire.js
      this.S.draw(real);
    }
    camera(dt) {
      const S = this.S, tall = S.w / S.h < .8, lay = v => { const g = VIEW[v][tall ? 'tall' : 'wide'], k = v !== 'throw' ? this.side : this.arm === 'L' ? -1 : 1; return k > 0 ? g : [[-g[0][0], ...g[0].slice(1)], [-g[1][0], ...g[1].slice(1)], g[2]]; }; let g; // lay: left-handers are seen from the other side
      const t = this.t, pl = this.play, u = pl ? t - pl.t : 0; let rate = 5, eye = 0;
      if (pl && !(this.view === 'throw' && u < .16)) { // follow the play, see chase()
        if (this.view === 'throw') { this.view = 'hit'; this.cam = null; } const h = lay('hit'), k = ss(u, .05, .75), a = this.chase(u, tall); g = [h[0].map((x, i) => mixn(x, a[0][i], k)), h[1].map((x, i) => mixn(x, a[1][i], k)), mixn(h[2], a[2], k)]; rate = 3 + 8 * ss(u, .08, .4); eye = mixn(rate, 4, ss(u, .5, 1.1)); if (this.live && this.crew.piece(u).k === 'thrown') rate = eye = 5;
      } else if (this.view === 'throw') { const A = lay('throw'), B = lay('late'), k = ss(t, .02, this.D); g = [A[0].map((x, i) => mixn(x, B[0][i], k)), A[1].map((x, i) => mixn(x, B[1][i], k)), mixn(A[2], B[2], k)]; rate = 7; }
      else g = lay(this.view);
      const c = this.cam || (this.cam = [[...g[0]], [...g[1]], g[2]]), e = 1 - Math.exp(-dt * rate); const e2 = eye ? 1 - Math.exp(-dt * eye) : e; for (const i of [0, 1]) for (let j = 0; j < 3; j++) c[i][j] += (g[i][j] - c[i][j]) * (i ? e : e2); c[2] += (g[2] - c[2]) * e;
      S.pos.set(...c[0]); S.look.set(...c[1]); S.cam.fov = c[2];
      if (pl && pl.ev >= 100 && u > .2 && this.ballAt && this.live && this.crew.piece(u).k === 'fly') { const b = this.ballAt, p = S.pos, L = S.look, far = Math.hypot(L.x - p.x, L.z - p.z), up = Math.atan2(b.y - p.y, Math.hypot(b.x - p.x, b.z - p.z)) - c[2] * Math.PI / 360 * .55, now = Math.atan2(L.y - p.y, far); if (up > now) L.y = p.y + Math.tan(now + (up - now) * ss(u, .2, .6)) * far;
        const y0 = Math.atan2(L.x - p.x, L.z - p.z), off = Math.atan2(Math.sin(Math.atan2(b.x - p.x, b.z - p.z) - y0), Math.cos(Math.atan2(b.x - p.x, b.z - p.z) - y0)), side = Math.atan(Math.tan(c[2] * Math.PI / 360) * S.w / S.h) * .6, y1 = y0 + (Math.abs(off) > side ? off - Math.sign(off) * side : 0) * ss(u, .2, .6); L.x = p.x + Math.sin(y1) * far; L.z = p.z + Math.cos(y1) * far; } // and sideways
      const o = this.shift || 0; S.cam.setViewOffset(S.w, S.h, 0, o, S.w, S.h); S.cam.updateProjectionMatrix();
    }
    chase(u, tall) {
      const o = this.live, F = VIEW.play, b = this.ballAt || new V(...this.play.ball.at(u)), T = [b.x, 3, b.z], end = o && (o.last || o.t); let D = F.near[tall ? 0 : 1], turn = 0, high = Math.max(0, b.y - 9), ang = F.angle[tall ? 0 : 1];
      const to = (p, k) => { T[0] = mixn(T[0], p[0], k); T[2] = mixn(T[2], p[1], k); }, line = (p, q, k) => { const vx = T[0] - F.from[0], vz = T[2] - F.from[1], sx = q[0] - p[0], sz = q[1] - p[1], L = Math.hypot(vx, vz) * Math.hypot(sx, sz) || 1, sin = (vx * sz - vz * sx) / L, cos = Math.abs((vx * sx + vz * sz) / L); let a = Math.atan2(sin, cos); if (vx * sx + vz * sz < 0) a = -a; turn += Math.max(-F.swing, Math.min(F.swing, a)) * k; };
      if (o && o.f && o.q !== 'foul') {
        if (u < o.t) { const p = o.f.at, d = Math.hypot(p[0] - b.x, p[1] - b.z), left = o.t - u, near = 1 - ss(left, .7, 1.7), far = ss(d, 12, 60); to(p, .5 * ss(u, .3, .9) * (1 - ss(d, 70, 110)) * (tall ? 1 : .7)); to([o.p[0], o.p[2]], mixn(.3 * ss(u, .1, .6), .8, near)); high *= 1 - near * .75; D += Math.min(26, d * .28) * (tall ? 1 : .7); if (tall) line([b.x, b.z], p, ss(u, .3, 1) * far); }
        else if (u > end + .45 && this.batter && o.q === 'hit' && !['done', 'on', 'held'].includes(this.batter.state)) { const q = this.hit.b.pel.position; to([q.x, q.z], ss(u, end + .45, end + 1.1)); }
      }
      const pc = o && this.crew.piece(u); if (pc && pc.k === 'thrown') { const w = pc.next.f.at, far = Math.hypot(w[0] - b.x, w[1] - b.z), all = Math.hypot(w[0] - o.p[0], w[1] - o.p[2]); to(w, all > 150 ? mixn(.75, 1, 1 - c01(far / all)) : .4); D += Math.min(all > 150 ? 14 : 30, far * .14); high *= .3; }
      if (o && o.q === 'hr') { D += 45 * ss(u, .6, 2); high = Math.max(high, 25 * ss(u, 1, 2)); }
      D += Math.min(34, high * .5); T[1] = 3 + high * .62;
      const dx = T[0] - F.from[0], dz = T[2] - F.from[1], L = Math.hypot(dx, dz) || 1, d = Math.min(L, D), c = Math.cos(turn), n = Math.sin(turn), ux = (dx * c - dz * n) / L, uz = (dx * n + dz * c) / L;
      return [[T[0] - ux * d, F.up + d * F.rise, T[2] - uz * d], T, ang];
    }
    project(x, y, z) { const v = this.tmp.set(x, y, z).project(this.S.cam); return [(v.x + 1) / 2 * this.S.w, (1 - v.y) / 2 * this.S.h]; }
  }
  Scene.LAG = LAG; Scene.VIEW = VIEW; return Scene;
})();
