{
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = cl(k); return k * k * (3 - 2 * k); }, wrap = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI, hyp = Math.hypot;
  const LEN = 50, CX = 0, CZ = -56, R = 23, REACH = 3.6, SIGHT = 15, CONE = .52; // feet, seconds, radians
  const PUNCH = [{ k: 'jab', hit: .15, end: .34, d: 1 }, { k: 'cross', hit: .19, end: .44, d: 1 }, { k: 'hay', hit: .3, end: .66, d: 2 }];
  class Fight {
    constructor(o, r = Math.random) {
      this.r = r; this.brass = !!o.brass; this.t = 0; this.ev = []; this.mot = 40; this.kos = 0; this.saved = 0; this.streak = 0; this.fire = 0; this.over = false; this.n = 0;
      this.men = []; this.pairs = []; this.umps = []; this.you = this.man(0, o.you, CX + 9, CZ + 13); this.you.hp = 5; this.you.max = 5; this.you.is = 'you';
      const m = o.mates, f = o.foes; // [seconds in, how hot they start]
      this.book = [[0, 82, 0, -2], [.3, 34, -12, 5], [1.2, 42, 11, -8], [5, 26, 5, 13], [10, 34, -14, -9], [15, 30, 15, 4], [21, 48, -3, -15], [22, 40, -12, 10], [23.5, 52, 10, 11], [31, 50, -16, -1], [33, 44, 3, 3]].map(([at, h, x, z], i) => ({ at, h: h + r() * 14, x: CX + x + (r() - .5) * 4, z: CZ + z + (r() - .5) * 4, a: m[i], b: f[i], i })).filter(b => b.a && b.b); if (o.batter != null) this.book[0].a = o.batter;
      this.why = o.why; if (o.star) { const up = o.why === 'plunker', z = this.man(1, o.star, CX, up ? CZ + 21 : CZ - 2); z.leave = 1; z.goon = 14; z.hp = z.max = 5; this.star = z; this.you.x = CX + (up ? 0 : 1); this.you.z = up ? CZ - 1 : CZ + 24; if (o.why === 'bench') { this.you.x = CX + 24; this.you.z = CZ + 14; } this.you.yaw = Math.atan2(z.x - this.you.x, z.z - this.you.z); for (const b of this.book) if (b.at < 2) { b.at += 1.2; b.x += b.i ? 0 : -9; } } // in a career game: the man it's about comes straight at you
      this.ump(CX - 17, CZ + 12); this.ump(CX + 19, CZ - 4); this.later = [[22, 0, 21]]; this.next = 1.5;
    }
    man(team, p, x, z) { const m = { i: this.n++, team, p, x, z, yaw: Math.atan2(CX - x, CZ - z), v: 0, st: 'go', t: 0, hp: 4, max: 4, seen: 0, games: 0, thrown: 0, pair: null, combo: 0, last: -9, r: this.r() }; this.men.push(m); return m; }
    ump(x, z) { const u = this.man(2, null, x, z); u.mind = 0; u.job = null; this.umps.push(u); return u; }
    say(k, m, o) { this.ev.push({ k, m, ...o }); }
    set(m, st, o) { if (st === 'fall' || st === 'hurt') m.v = 0; m.st = st; m.t = 0; if (o) Object.assign(m, o); }
    foe(m) { return m.pair ? (m.pair.a === m ? m.pair.b : m.pair.a) : null; }
    eyes(x, z) { return this.umps.find(u => { const dx = x - u.x, dz = z - u.z, d = hyp(dx, dz); return d < 4 || (d < SIGHT && Math.abs(wrap(Math.atan2(dx, dz) - u.yaw)) < CONE); }); }
    book1(m) { const e = this.eyes(m.x, m.z); m.thrown++; if (!e) { if (m.is) this.say('unseen', m); return; } if (this.t - (m.lastSeen ?? -9) < .9) return; m.lastSeen = this.t; m.seen++; const g = m.is ? (this.brass ? 5 : 2) : (m.seen === 1 ? 2 : 1), was = m.games; m.games = Math.min(m.is ? (this.brass ? 20 : 10) : 6, m.games + g); if (m.team === 0 && m.games > was) this.say('seen', m, { g: m.games - was, u: e }); }
    step(dt, I = {}) {
      if (this.over) return; this.t += dt; const Y = this.you, r = this.r; this.fire = Math.max(0, this.fire - dt);
      for (const b of this.book) if (!b.in && this.t >= b.at) { b.in = 1; const s = b.i === 0 ? 5 : 40, a = this.man(0, b.a, b.x - s * .8, b.z + s * .7), z = this.man(1, b.b, b.x + s * .8, b.z + s * .6); if (b.i === 0) { a.x = CX - 1; a.z = CZ + 24; z.x = CX; z.z = CZ - 3; } const p = { a, b: z, heat: b.h, ph: 'come', x: b.x, z: b.z, ang: r() * 6.28, t: 0, i: b.i, prog: 0, next: 1, sway: 0 }; a.pair = z.pair = p; this.pairs.push(p); z.hp = z.max = 4 + Math.round(cl(((z.p.t && z.p.t[1] || 55) - 45) / 25, 0, 2)); if (b.i === 6) this.say('pen'); }
      while (this.later.length && this.t >= this.later[0][0]) { const [, x, z] = this.later.shift(); this.ump(CX + x, CZ + z); }
      for (const m of this.men) m.t += dt;
      this.pairs.forEach(p => this.pair(p, dt)); this.umps.forEach(u => this.watch(u, dt)); this.men.forEach(m => m !== Y && this.solo(m, dt)); this.me(Y, dt, I); this.apart(dt);
      for (const m of this.men) if (m.gone) (this.out = this.out || []).push(m); this.men = this.men.filter(m => !m.gone); const live = this.pairs.some(p => !p.done) || this.book.some(b => !b.in);
      if (this.t >= LEN || (!live && !this.men.some(m => m.st === 'after'))) { this.over = true; for (const p of this.pairs) if (!p.done && p.ph === 'fight') for (const m of [p.a, p.b]) m.games = Math.max(m.games, 2); this.say('over'); }
    }
    walk(m, x, z, v, dt, near = .3) { const dx = x - m.x, dz = z - m.z, d = hyp(dx, dz); if (d < near) { m.v = Math.max(0, m.v - 40 * dt); return true; } const want = Math.min(v, Math.sqrt(2 * 26 * Math.max(.05, d - near)) + .5); m.v += cl(want - m.v, -34 * dt, 30 * dt); let ux = dx / d, uz = dz / d, px = 0; for (const o of this.men) { if (o === m || (m.goon && o === this.you) || (m.pair && m.pair === o.pair && d < 6)) continue; const ox = o.x - m.x, oz = o.z - m.z, q = hyp(ox, oz), f = ox * ux + oz * uz, l = ox * uz - oz * ux; if (f < -.4 || f > Math.min(8, d + .5) || Math.abs(l) > 2.9) continue; px += (l > 0 || (l === 0 && m.i % 2) ? -1 : 1) * (1 - Math.abs(l) / 2.9) * (1 - f / 9) * 1.7; } // go round people
      m.sd = (m.sd || 0) + (cl(px, -1.5, 1.5) - (m.sd || 0)) * Math.min(1, dt * 7); const vx = ux + uz * m.sd, vz = uz - ux * m.sd, n = hyp(vx, vz) || 1; const to = Math.atan2(vx, vz), f = Math.cos(wrap(to - m.yaw)); this.turn(m, to, dt, 10); if (f < .8) m.v = Math.max(0, m.v - (.8 - f) * 60 * dt); if (d > 2) { m.x += Math.sin(m.yaw) * m.v * dt; m.z += Math.cos(m.yaw) * m.v * dt; } else { m.x += vx / n * m.v * dt; m.z += vz / n * m.v * dt; } return false; } // he turns, then goes
    turn(m, to, dt, w = 9) { m.yaw = wrap(m.yaw + cl(wrap(to - m.yaw), -w * dt, w * dt)); }
    pair(p, dt) {
      if (p.done) return; p.t += dt; const { a, b } = p, ca = Math.cos(p.ang), sa = Math.sin(p.ang), gap = p.ph === 'jaw' ? 1.5 : p.ph === 'shove' ? 1.92 : 1.88, w = p.held ? 2.35 : gap, tgt = s => [p.x + sa * w * s + (p.ph === 'shove' && !p.held ? sa * p.sway : 0), p.z + ca * w * s + (p.ph === 'shove' && !p.held ? ca * p.sway : 0)];
      if (p.ph === 'come') { let ok = true; { const dx = b.x - a.x, dz = b.z - a.z; if (hyp(dx, dz) > 4) p.ang = Math.atan2(dx, dz); } // meet face to face, whichever way they came
         for (const [m, s] of [[a, -1], [b, 1]]) { const [x, z] = tgt(s); if (m.st === 'go') ok = this.walk(m, x, z, 21, dt, .5) && ok; else ok = false; } if (ok) { p.ph = 'jaw'; this.set(a, 'jaw'); this.set(b, 'jaw'); } if (p.t > 6) p.ph = 'jaw'; return; }
      const near = this.pairs.some(q => q !== p && !q.done && q.ph === 'fight' && hyp(q.x - p.x, q.z - p.z) < 13); if (!p.held && a.st !== 'down' && b.st !== 'down') p.heat = Math.min(100, p.heat + dt * (4.1 + (p.i % 3) * 1 + (near ? 3 : 0)));
      const ph = p.heat >= 100 ? 'fight' : p.heat >= 55 ? 'shove' : 'jaw'; if (ph !== p.ph) { p.ph = ph; p.next = .7; this.say(ph, a, { p }); for (const m of [a, b]) if (['jaw', 'shove', 'guard'].includes(m.st)) this.set(m, ph === 'fight' ? 'guard' : ph); }
      p.sway = Math.sin(p.t * 2.3 + p.i) * .7 + Math.sin(p.t * 5.1) * .22; if (p.ph !== 'fight') p.ang += dt * .16 * (p.i % 2 ? 1 : -1);
      for (const [m, s] of [[a, -1], [b, 1]]) { if (['down', 'up', 'fall', 'punch', 'hurt'].includes(m.st)) continue; if (m.st === 'go') this.set(m, ph === 'fight' ? 'guard' : ph); const [x, z] = tgt(s), k = 1 - Math.exp(-dt * 7); m.x += (x - m.x) * k; m.z += (z - m.z) * k; m.v = 0; this.turn(m, Math.atan2(p.x - m.x, p.z - m.z), dt); }
      if (p.ph === 'fight' && !p.held && (p.next -= dt) <= 0) { p.next = (p.pile > this.t ? .5 : .75) + this.r() * .7; const s = p.pile > this.t || this.r() < .5 ? [a, b] : [b, a]; if (s[0].st === 'guard' && s[1].st !== 'down' && s[1].st !== 'fall') this.throw(s[0], s[1], Math.floor(this.r() * 2.4)); }
      if (b.mad > this.t && !p.held && !['fall', 'down', 'up', 'punch'].includes(b.st) && (b.sw -= dt) <= 0 && hyp(b.x - this.you.x, b.z - this.you.z) < REACH + 1) { b.sw = .55 + this.r() * .5; this.throw(b, this.you, 1, 1.9); } // he swings back at you
      if (!p.held) p.prog = Math.max(0, p.prog - dt * .35);
    }
    split(p, how) { p.done = how; p.held = false; for (const m of [p.a, p.b]) { m.pair = null; if (!['down', 'fall', 'up'].includes(m.st)) this.set(m, 'go', { leave: 1 }); else m.leave = 1; } }
    throw(m, to, k, slow = 1) { const q = PUNCH[k]; this.set(m, 'punch', { pk: k, to, hitAt: q.hit * slow, endAt: q.end * slow, did: false, slow }); m.yaw = Math.atan2(to.x - m.x, to.z - m.z); this.say('throw', m, { pk: k }); }
    land(m, to, k) {
      const d = hyp(to.x - m.x, to.z - m.z), Y = this.you; if (d > REACH + 1.5 || ['down', 'fall', 'up'].includes(to.st)) return this.say('whiff', m); const own = m.is || to.is, hot = m.is && this.fire > 0, blk = m.is && !hot && !this.brass && k < 2 && to.st !== 'hurt' && this.r() < .3, dmg = m.is ? (hot ? 3 : blk ? 0 : PUNCH[k].d + (this.brass ? 1 : 0)) : to.is ? (m.goon || k === 2 ? 2 : 1) : (this.r() < .62 ? 1 : 0); if (m.team < 2) { this.book1(m); if (m.is && m.lastSeen === this.t) to.wit = 1; } if (!dmg) return this.say('block', to);
      if (to.is) { if (to.st === 'duck') return this.say('miss', m); this.streak = 0; to.prog = 0; if (to.hold) { to.hold.prog = Math.max(0, to.hold.prog - .55); this.free(to); } }
      to.hp -= dmg; this.say('hit', to, { by: m, dmg, pk: hot ? 2 : k }); const a = Math.atan2(to.x - m.x, to.z - m.z); to.x += Math.sin(a) * .35 * dmg; to.z += Math.cos(a) * .35 * dmg;
      if (m.is) { this.streak++; if (this.streak === 7) { this.fire = 7; this.streak = 0; this.say('fire', m); } const near = this.umps.slice().sort((p, q) => hyp(p.x - m.x, p.z - m.z) - hyp(q.x - m.x, q.z - m.z))[0]; if (near && hyp(near.x - m.x, near.z - m.z) < 14) { near.hear = { x: m.x, z: m.z, at: this.t + .75 }; } for (const p of this.pairs) if (!p.done && p.ph !== 'come' && hyp(p.x - m.x, p.z - m.z) < 12) p.heat = Math.min(100, p.heat + 4); }
      if (to.hp <= 0) this.drop(to, m); else if (to.st !== 'punch' || dmg > 1) this.set(to, 'hurt', { from: a });
    }
    drop(to, by) {
      const Y = this.you; to.was1 = 1; this.set(to, 'fall', { from: Math.atan2(to.x - by.x, to.z - by.z) }); this.say('ko', to, { by });
      if (to.is) { this.mot = cl(this.mot - 7, 0, 100); this.fire = 0; this.free(to); return; }
      if (to.team === 1) { if (by.is) { this.kos++; to.quiet = !to.wit; if (to.quiet) { this.mot += 4; this.quiet = (this.quiet || 0) + 1; } this.mot = cl(this.mot + (to.goon ? 3 : Math.max(3, 9 - this.kos)), 0, 100); } else this.mot = cl(this.mot + 4, 0, 100); } else this.mot = cl(this.mot - 4, 0, 100);
      if (to.pair) { const p = to.pair; this.split(p, to.team === 1 ? 'won' : 'lost'); if (p.a !== to && p.a.st !== 'fall') { p.a.cheer = this.t; } }
    }
    solo(m, dt) {
      if (m.team === 2) return; const Y = this.you;
      if (m.st === 'punch') { if (!m.did && m.t >= m.hitAt) { m.did = true; this.land(m, m.to, m.pk); } if (m.t >= m.endAt) this.set(m, m.pair ? 'guard' : m.leave ? 'go' : 'guard'); return; }
      if (m.st === 'hurt') { if (m.t > .36) this.set(m, m.pair ? 'guard' : 'go'); return; }
      if (m.st === 'fall') { if (m.t < 1) { m.x += Math.sin(m.from) * 1.9 * dt; m.z += Math.cos(m.from) * 1.9 * dt; } if (m.t > 1.2) this.set(m, 'down'); return; } if (m.st === 'down') { if (m.t > 1.6) this.set(m, 'up'); return; } if (m.st === 'up') { if (m.t > 2) { m.leave = 1; this.set(m, 'go'); } return; }
      if (m.pair) return;
      if (m.goon) { m.goon -= dt; const d = hyp(Y.x - m.x, Y.z - m.z); if (m.goon <= 0 || ['fall', 'down', 'up'].includes(Y.st)) { m.goon = 0; m.leave = 1; this.set(m, 'go'); return; } if (d > REACH + .1) { if (m.st !== 'go') this.set(m, 'go'); this.walk(m, Y.x, Y.z, 14.5, dt, REACH - .1); } else { m.v = 0; if (m.st === 'go') this.set(m, 'guard'); this.turn(m, Math.atan2(Y.x - m.x, Y.z - m.z), dt); if (m.t > .35 + m.r * .5) this.throw(m, Y, 2, 1.75); } return; }
      if (m.leave) { if (m.st !== 'go') this.set(m, 'go'); const s = m.team === 0 ? -1 : 1; this.walk(m, CX + s * 60, CZ + 44, 8.5, dt); if (hyp(m.x - CX, m.z - CZ) > 46) m.gone = true; return; }
      if (m.st === 'guard' && m.t > .5) { m.leave = 1; this.set(m, 'go'); }
    }
    free(Y) { const p = Y.hold; if (p) { p.held = false; p.a.fend = p.b.fend = 0; } Y.hold = null; }
    me(Y, dt, I) {
      const sp = this.fire > 0 ? 21 : 17.5, il = Math.min(1, hyp(I.x || 0, I.z || 0)); Y.near = null; if (['fall', 'down', 'up'].includes(Y.st)) { if (Y.st === 'fall' && Y.t > 1) this.set(Y, 'down'); else if (Y.st === 'down' && Y.t > .5) this.set(Y, 'up'); else if (Y.st === 'up' && Y.t > 1.45) { Y.hp = 3; this.set(Y, 'go'); } Y.v = 0; return; }
      if (Y.st === 'hurt') { if (Y.t > .34) this.set(Y, 'go'); else return; }
      let best = 6.2; for (const p of this.pairs) if (!p.done && p.ph !== 'come' && p.a.st !== 'fall' && p.b.st !== 'fall') { const d = hyp(p.x - Y.x, p.z - Y.z); if (d < best) { best = d; Y.near = p; } }
      const go = I.swing && !Y.was; Y.was = !!I.swing; if (go) Y.buf = .28; else Y.buf = Math.max(0, (Y.buf || 0) - dt);
      if (Y.st === 'punch') { if (Y.to && !Y.did) { const d = hyp(Y.to.x - Y.x, Y.to.z - Y.z); if (d > REACH - .2) { const s = Math.min(d - (REACH - .2), 19 * dt); Y.x += (Y.to.x - Y.x) / d * s; Y.z += (Y.to.z - Y.z) / d * s; } Y.yaw = Math.atan2(Y.to.x - Y.x, Y.to.z - Y.z); } if (!Y.did && Y.t >= Y.hitAt) { Y.did = true; if (Y.to) this.land(Y, Y.to, Y.pk); else this.say('whiff', Y); } if (Y.t < Y.endAt - (Y.buf > 0 ? .12 : 0)) return; Y.last = this.t; this.set(Y, 'guard'); }
      if (Y.buf > 0) { this.free(Y); Y.buf = 0; let T = null, bs = 9.5; const f = il > .3 ? Math.atan2(I.x, I.z) : Y.yaw; for (const m of this.men) { if (m.team !== 1 || ['fall', 'down', 'up'].includes(m.st) || (m.leave && !m.goon)) continue; const d = hyp(m.x - Y.x, m.z - Y.z), s = d + Math.abs(wrap(Math.atan2(m.x - Y.x, m.z - Y.z) - f)) * 1.3; if (d < 7 && s < bs) { bs = s; T = m; } } const k = this.t - Y.last < .5 ? (Y.combo + 1) % 3 : 0; Y.combo = k; this.throw(Y, T || { x: Y.x + Math.sin(f) * 2, z: Y.z + Math.cos(f) * 2, st: 'fall' }, k); if (T) { if (T.pair) { if (T.pair.heat < 100) T.pair.next = .3; T.pair.heat = 100; if (!(T.mad > this.t)) { T.mad = this.t + 3.5; T.sw = .3 + this.r() * .4; } T.pair.pile = this.t + 2; } if (this.men.filter(m => m.goon > 0).length < (this.kos > 3 ? 2 : 1) && this.r() < .3 + this.kos * .08) { const g = this.men.find(m => m.team === 1 && m.leave && m.st === 'go' && !m.gone && !m.was1) || null; if (g) { g.leave = 0; g.was1 = 1; g.goon = 7; g.hp = Math.max(g.hp, 3); this.say('goon', g); } } } return; }
      if (I.peace && (Y.hold || Y.near) && !Y.duckT) { const p = Y.hold || Y.near; if (!Y.hold) { Y.hold = p; p.held = true; p.stray = .55 + this.r() * .9; this.set(Y, 'between'); } if (p.done) { this.free(Y); this.set(Y, 'go'); return; } const ax = Math.sin(p.ang), az = Math.cos(p.ang), ox = Y.x - p.x, oz = Y.z - p.z, u = ox * ax + oz * az, w = ox * az - oz * ax, sd = w < 0 ? -1 : 1, tw = Math.abs(u) > .55 && Math.abs(u) < 5 ? sd * 2.3 : 0, tu = Math.abs(u) > 1 && Math.abs(w) < 1.7 ? u : 0, st = 24 * dt, k = 1 - Math.exp(-dt * 14); let du = (tu - u) * k, dw = (tw - w) * k; const n = hyp(du, dw); if (n > st) { du *= st / n; dw *= st / n; } Y.x += ax * du + az * dw; Y.z += az * du - ax * dw; let q = p.ang + Math.PI / 2; if (Math.cos(q) < 0) q += Math.PI; this.turn(Y, wrap(q), dt, 14); Y.v = 0; p.prog += dt / (p.ph === 'fight' ? 2.7 : p.ph === 'shove' ? 2.0 : 1.35);
        if (p.wind) { p.wind.w -= dt; if (p.wind.w <= 0) { const m = p.wind.m; p.wind = null; p.stray = .8 + this.r() * 1; this.throw(m, Y, 1, .8); m.pair = p; } } else if (p.ph !== 'jaw' && (p.stray -= dt) <= 0) { const m = this.r() < .5 ? p.a : p.b; if (['guard', 'shove'].includes(m.st)) { p.wind = { m, w: .5 }; this.say('wind', m); } }
        if (p.prog >= 1) { this.saved++; this.mot = cl(this.mot + 2, 0, 100); this.say('split', p.a, { p }); this.free(Y); this.split(p, 'peace'); this.set(Y, 'go'); } return; }
      if (Y.hold) { const p = Y.hold; if (p.wind) { p.duck = 1; this.say('duck', Y); this.set(Y, 'duck'); Y.duckT = .45; Y.keep = p; } this.free(Y); if (!Y.duckT) this.set(Y, 'go'); if (p.wind) { p.wind = null; p.stray = 1; } }
      if (Y.duckT) { Y.duckT = Math.max(0, Y.duckT - dt); if (Y.duckT > .2 && il < .3) { Y.v = 0; return; } if (!Y.duckT || il >= .3) { Y.duckT = 0; this.set(Y, 'go'); } }
      if (Y.st === 'guard' && (il > .15 || Y.t > .8)) this.set(Y, 'go'); if (Y.st === 'between') this.set(Y, 'go');
      if (il > .15) { const a = Math.atan2(I.x, I.z); this.turn(Y, a, dt, 13); Y.v += cl(sp * il - Y.v, -60 * dt, 52 * dt); Y.x += Math.sin(a) * Y.v * dt; Y.z += Math.cos(a) * Y.v * dt; } else Y.v = Math.max(0, Y.v - 60 * dt); const d = hyp(Y.x - CX, Y.z - CZ); if (d > R) { Y.x = CX + (Y.x - CX) * R / d; Y.z = CZ + (Y.z - CZ) * R / d; }
    }
    watch(u, dt) {
      const P = this.pairs.filter(p => !p.done && p.ph !== 'come'); if (u.hear && this.t > u.hear.at) { u.look = { ...u.hear, till: this.t + 1.5 }; u.hear = null; }
      if (u.look && this.t < u.look.till) { u.v = Math.max(0, u.v - 30 * dt); this.turn(u, Math.atan2(u.look.x - u.x, u.look.z - u.z), dt, 2.6); return; }
      if (u.job && (u.job.done || (u.job.held && this.r() < dt * 2))) u.job = null; if (!u.job) { let b = 0; for (const p of P) { if (this.umps.some(q => q !== u && q.job === p)) continue; const s = p.heat + (p.ph === 'fight' ? 60 : 0) - hyp(p.x - u.x, p.z - u.z) * 1.4; if (p.heat > 62 && s > b) { b = s; u.job = p; } } u.busy = 0; }
      if (u.job) { const p = u.job; if (this.walk2(u, p.x, p.z, 6.4, dt, 5.6)) { this.turn(u, Math.atan2(p.x - u.x, p.z - u.z), dt, 3); if (p.ph === 'fight') { u.busy += dt; if (u.busy > 3.2) { this.say('ump', u, { p }); this.split(p, 'ump'); u.job = null; } } else if (this.t > (u.mind || 0)) { u.job = null; u.mind = this.t + 3; } } return; }
      if (!u.wp || hyp(u.wp[0] - u.x, u.wp[1] - u.z) < 1.5) { const a = this.r() * 6.28, d = 6 + this.r() * 13; u.wp = [CX + Math.sin(a) * d, CZ + Math.cos(a) * d]; } this.walk2(u, u.wp[0], u.wp[1], 4.4, dt, 1);
    }
    walk2(u, x, z, v, dt, near) { const dx = x - u.x, dz = z - u.z, d = hyp(dx, dz); if (d < near) { u.v = Math.max(0, u.v - 20 * dt); return true; } const a = Math.atan2(dx, dz); this.turn(u, a, dt, 2.4); const f = cl(Math.cos(wrap(a - u.yaw))); u.v += cl(v * f - u.v, -20 * dt, 12 * dt); u.x += Math.sin(u.yaw) * u.v * dt; u.z += Math.cos(u.yaw) * u.v * dt; return false; }
    apart(dt) { const M = this.men, lie = m => m.st === 'down' || m.st === 'fall' || m.st === 'up', set = m => m.pair && m.st !== 'go', k = Math.min(1, dt * 26), move = (m, x, z) => { m.x += x; m.z += z; };
      for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { const a = M[i], b = M[j]; if (a.pair && a.pair === b.pair) continue; if (a.is && a.hold && b.pair === a.hold) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || .01, min = lie(a) || lie(b) ? 3.3 : set(a) && set(b) ? 2.9 : 2.45; if (d >= min) continue; const ux = dx / d, uz = dz / d, s = Math.min(a.is && !lie(a) && a.st === 'go' ? 1 : .3, (min - d) * (a.is ? .8 : k));
        if (set(a) && set(b) && !lie(a) && !lie(b)) { for (const [m, g] of [[a, -.5], [b, .5]]) { const p = m.pair; if (p.held) continue; for (const q of [p, p.a, p.b]) if (q === p || !lie(q)) move(q, ux * s * g, uz * s * g); } continue; } // two scraps too close: both drift apart
        const w = m => lie(m) ? 0 : m.is && m.st === 'go' ? 2.5 : m.st === 'between' ? .02 : set(m) ? .06 : 1, wa = w(a), wb = w(b), t = wa + wb; if (!t) continue; move(a, -ux * s * wa / t, -uz * s * wa / t); move(b, ux * s * wb / t, uz * s * wb / t); } }
    lost() { return this.men.concat(this.out || []).filter(m => m.team === 0); }
  }
  const worth = p => .014 + cl((p.ovr - 58) / 38) * .034;
  self.Brawl = { Fight, PUNCH, worth, LEN, SIGHT, CONE, R, CX, CZ, REACH };
}
