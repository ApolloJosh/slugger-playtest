(function (root) {
  const c01 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), gs = r => (r() + r() + r() - 1.5) / .5; // about a bell curve, width 1
  const ZONE = { x: .83, lo: 1.6, hi: 3.5 };
  const PITCHES = { // d: slower than the fastball by, brk: how late and how much it fools you, hard: how tight the release window is
    FF: { n: 'Fastball', d: 0, brk: 0, hard: 1 }, SI: { n: 'Sinker', d: 2, brk: .25, hard: .95 }, SL: { n: 'Slider', d: 9, brk: .6, hard: .85 }, CU: { n: 'Curveball', d: 15, brk: .7, hard: .75 }, CH: { n: 'Changeup', d: 9, brk: .5, hard: .85 },
    FC: { n: 'Cutter', d: 4, brk: .3, hard: .95 }, ST: { n: 'Sweeper', d: 11, brk: .65, hard: .8 }, FS: { n: 'Splitter', d: 8, brk: .55, hard: .8 }, KN: { n: 'Knuckleball', d: 17, brk: .8, hard: .7 } };
  const LEVELS = { easy: { n: 'Easy', stretch: 1.9, win: 1.2, cpu: .8 }, normal: { n: 'Normal', stretch: 1.65, win: 1, cpu: 1 }, hard: { n: 'Hard', stretch: 1.35, win: .85, cpu: 1.12 } };
  const isFast = t => t === 'FF' || t === 'SI' || t === 'FC';
  const outBy = (x, y) => { const dx = Math.abs(x) - ZONE.x, dy = Math.max(ZONE.lo - y, y - ZONE.hi); return (dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy)) - .12; };
  const isStrike = (x, y) => outBy(x, y) <= 0;

  const edge = (x, y) => c01(Math.max(Math.abs(x) / .83, Math.abs(y - 2.55) / .95)) ** 2;

  function windows({ contact = .6, sat = 0, x = 0, y = 2.5, win = 1, hung = 0 }) {
    const k = (.88 + .3 * contact) * (sat > 0 ? 1.35 : sat < 0 ? .85 : 1) * win * (1 - .5 * c01(outBy(x, y) / .6)) * (1 + .2 * hung) * (1 - .16 * edge(x, y));
    return { pure: .021 * k, fair: .058 * k, foul: .1 * k, k };
  }
  const CRUSH = { any: 6, dead: 11, FLAT: 7, TOP: 117, over: .4 };
  const crushed = (ev, e, w, off) => { const v = ev + (CRUSH.any + CRUSH.dead * (1 - e / w.pure)) * (1 - c01(off / .35)); return v > CRUSH.TOP ? CRUSH.TOP + (v - CRUSH.TOP) * CRUSH.over : v; };
  function swing(err, p, r) {
    const w = windows(p), e = Math.abs(err), { x = 0, y = 2.5, power = .5, sat = 0, hung = 0 } = p, off = outBy(x, y);
    if (e > w.foul || off > .85 || (off > .3 && r() < (off - .2) * 1.1)) return { q: 'miss', w };
    const s = err < 0 ? -1 : 1, tm = c01(e / w.fair); if (e > w.fair) return { q: 'ball', w, foul: 1, ev: 62 + r() * 24, la: 18 + r() * 42, sp: s * (.84 + .55 * c01((e - w.fair) / (w.foul - w.fair)) + r() * .15) }; // early pulls it foul to left, late slices it foul to right, and further foul the worse it was
    if (r() < .34 - .22 * (e < w.pure)) return { q: 'ball', w, foul: 1, ev: 60 + r() * 28, la: r() < .3 ? -20 - r() * 20 : 35 + r() * 40, sp: (e < w.pure ? r() < .5 ? -1 : 1 : r() < .04 ? -s : s) * (.84 + .3 * tm + r() * .4) }; // a mistimed one goes foul to its own side
    const t = p.tough || 0, pure = e < w.pure, sq = c01(1 - (e - w.pure * .5) / (w.fair * .95)), sp = -.12 * (1 - tm) ** 2 + s * .6 * tm ** .7 + x * .12 * (1 - tm) + gs(r) * .1; // where it goes is the timing: early to left, late to right, and on time up the middle with a little pull
    const ev = 66 + power * 18 + sq * 14 + (pure ? 8 : 0) + (sat > 0 ? 3 : 0) + hung * 3 - t * 1.3 + gs(r) * 7 - c01(off, 0, .5) * 24 - 7 * edge(x, y);
    return { q: 'ball', w, pure, sp, ev: p.crush && pure ? crushed(ev, e, w, off) : ev,
      la: (pure ? 15 + power * (p.crush ? 11 - CRUSH.FLAT : 11) : 9 + power * 6) + (y - 2.5) * 7 - (p.move || 0) * 1.3 + gs(r) * (pure ? 9 : 21) + (sq < .5 ? (r() < .55 ? -12 : 16) : 0) };
  }

  const PLAIN = { velo: 93, kit: ['FF', 'SI', 'SL', 'CH', 'CU'], mph: { FF: 93, SI: 91, SL: 84, CH: 84, CU: 78 }, share: { FF: .4, SI: .16, SL: .22, CH: .13, CU: .09 }, best: 'SL', tough: 0, control: 0, move: 0 };
  const fastShare = (b, s, arm) => arm ? c01(arm.kit.reduce((n, k) => n + (isFast(k) ? arm.share[k] : 0), 0) + fastShare(b, s) - .56, .12, .92) : .56 + (b > s ? .2 : 0) - (s === 2 ? .18 : 0) - (s > b && s < 2 ? .1 : 0);
  function pitch({ balls, strikes, arm = PLAIN, side = 1, hand = 1 }, r) {
    const pick = f => { const l = arm.kit.filter(k => isFast(k) === f); let q = r() * l.reduce((n, k) => n + arm.share[k], 0); return l.find(k => (q -= arm.share[k]) <= 0) || l[0] || arm.kit[0]; }, ct = c01(arm.control, -2.5, 2.5);
    const want = r() < fastShare(balls, strikes, arm), zone = r() < (balls === 3 ? .8 : strikes === 2 ? .46 : .6) + .04 * ct, type = pick(want), fast = isFast(type);
    const wide = 1 + .1 * ct; let x = (r() * 2 - 1) * .64 * wide, y = 2.55 + (r() * 2 - 1) * .74 * wide; // good control lives nearer the corners
    if (!zone) { const s = r(); if (s < .5) { y = fast && r() < .6 ? 3.95 + r() * .4 : 1.15 - r() * .4; } else x = (r() < (fast ? .5 : .15) ? -1 : 1) * (1.15 + r() * .35) * (fast ? side : hand); }
    return { type, x, y, mph: arm.mph[type] + gs(r) * .8, zone, tough: arm.tough + (type === arm.best ? .4 : -.1), move: arm.move };
  }

  function release({ type, x, y, arm = PLAIN, side = 1, hand = 1 }, err, r) {
    const P = PITCHES[type], k = P.hard * c01(1 + .16 * arm.control, .6, 1.4), e = err === null ? 9 : Math.abs(err), q = err === null ? 'none' : e < .035 * k ? 'perfect' : e < .08 * k ? 'good' : err < 0 ? 'early' : 'late';
    const sd = { perfect: .05, good: .2, early: .32, late: .32, none: .28 }[q] * c01(1 - .14 * arm.control, .6, 1.45); let X = x + gs(r) * sd, Y = y + gs(r) * sd, hung = 0;
    if (q === 'early') { const d = c01((e - .08 * k) / .2); Y += .35 + .5 * d; X -= .3 * d * hand; } else if (q === 'late') { const d = c01((e - .08 * k) / .15); Y -= .3 + .6 * d; X += .3 * d * hand; } // too soon and it sails, too late and he yanks it down
    else if (q === 'none') { X = X * .35; Y = 2.6 + (Y - 2.6) * .35; hung = 1; } // no tap: it hangs over the middle
    if (q === 'early' || q === 'late') hung = .5;
    return { q, type, x: c01(X * side, -1.55, 1.9) * side, y: c01(Y, .5, 5), tough: arm.tough + (type === arm.best ? .4 : -.1), move: arm.move, mph: arm.mph[type] + (q === 'perfect' ? 1.4 : q === 'none' ? -2 : 0) + gs(r) * .6, hung };
  }

  function guess(balls, strikes, past, r) {
    const n = past.slice(-6), seen = n.length ? n.filter(p => isFast(p.type)).length / n.length : .56, f = c01(.45 * fastShare(balls, strikes) + .55 * seen, .08, .92); return { fast: r() < f, f };
  }
  function hitter(p, { balls, strikes, past = [], contact = .55, power = .5, eye = .5, level = 1 }, r) {
    const g = guess(balls, strikes, past, r), tough = p.tough || 0, move = p.move || 0, fast = isFast(p.type), right = g.fast === fast, P = PITCHES[p.type], last = past[past.length - 1];
    const same = past.slice(-3).filter(q => q.type === p.type && Math.hypot(q.x - p.x, q.y - p.y) < .7).length; // show him the same thing and he's on it
    const fooled = P.brk * (1 + .12 * move) * (right ? .22 : .42) * (last && isFast(last.type) && !fast ? 1.2 : 1), seen = outBy(p.x, p.y) + gs(r) * (.2 - .06 * eye) - fooled * (outBy(p.x, p.y) > 0 ? .6 : .2) + (outBy(p.x, p.y) > 0 ? (eye - .511) * .14 : 0);
    let want = 1 / (1 + Math.exp((seen - .05 - (strikes === 2 ? .16 : 0)) / .13)); want *= strikes === 2 ? .97 : balls === 3 && strikes === 0 ? .12 : balls === 3 ? .75 : balls + strikes === 0 ? .5 : .74; if (p.hung >= 1) want = Math.max(want, .85);
    if (r() > want) return { swing: false, guess: g };
    const mu = right ? 0 : fast ? .042 : -.05 - .012 * (P.d > 12), sd = (.072 - .02 * contact) * (1 - .18 * same) * (strikes === 2 ? .95 : 1) * (1 + .06 * tough) / level;
    const err = mu + gs(r) * sd, hi = p.y > 3.2 && fast ? .1 : 0, lo = p.y < 1.8 && !fast ? .12 : 0, whiff = c01((.12 + P.brk * .1 + hi + lo + Math.max(0, outBy(p.x, p.y)) * .5) * (1.25 - .5 * contact) / level - .06 * same - (p.hung ? .1 : 0) + .028 * tough);
    return { swing: true, err, miss: r() < whiff, guess: g, sat: right ? 1 : 0, contact, power, tough, move };
  }

  function advance(bases, b, who = 1) { let runs = 0; if (b === 0) { if (bases[0]) { if (bases[1]) { if (bases[2]) runs++; bases[2] = bases[1]; } bases[1] = bases[0]; } bases[0] = who; return runs; } for (let i = 2; i >= 0; i--) if (bases[i]) { bases[i] = 0; const to = i + b + (b === 1 && i === 1 ? 1 : 0); to >= 3 ? runs++ : bases[to] = 1; } if (b === 4) runs++; else bases[b - 1] = 1; return runs; }
  function plan(s, q) {
    const on = s.bases, stay = [1, 2, 3], o = { runners: stay.slice(), bat: 0, outs: 0, runs: 0, sac: false, dp: false };
    if (q.q === 'out') {
      o.outs = 1; if (q.air) o.sac = !!(q.deep > 255 && on[2] && s.outs < 2); else if (q.ground) { o.dp = !!(q.dp && on[0] && s.outs < 2); if (o.dp) o.outs = 2; if (s.outs + o.outs < 3) for (let i = 0; i < 3 && on[i]; i++) o.runners[i] = i + 2; else if (o.dp) o.runners[0] = 2; } // pushed along by the force
      if (o.sac) o.runners[2] = 4;
    } else { o.bat = q.b; for (let i = 0; i < 3; i++) if (on[i]) o.runners[i] = Math.min(4, i + 1 + q.b + (q.b === 1 && i === 1 ? 1 : 0)); if (q.b === 4) o.runs++; }
    if (s.outs + o.outs < 3) for (let i = 0; i < 3; i++) if (on[i] && o.runners[i] === 4) o.runs++;
    o.bases = [0, 0, 0]; for (let i = 0; i < 3; i++) if (on[i] && o.runners[i] < 4 && !(o.dp && i === 0)) o.bases[o.runners[i] - 1] = 1; if (o.bat && o.bat < 4) o.bases[o.bat - 1] = 1; return o;
  }
  function apply(s, ev, who = 1) {
    const o = { runs: 0, over: false, title: '', sub: '' }, up = () => { s.balls = s.strikes = 0; o.over = true; };
    if (ev.kind === 'ball') { s.balls++; o.title = 'Ball'; if (s.balls >= 4) { o.runs = advance(s.bases, 0, who); o.title = 'Walk'; if (o.runs) o.sub = 'Run comes in'; up(); } }
    else if (ev.kind === 'strike' || ev.kind === 'whiff') { s.strikes++; o.title = ev.kind === 'whiff' ? 'Swing and miss' : 'Strike ' + ['one', 'two', 'three'][s.strikes - 1]; if (s.strikes >= 3) { s.outs++; o.title = ev.kind === 'whiff' ? 'Strikeout' : 'Caught looking'; o.k = 1; up(); } }
    else if (ev.kind === 'hbp') { o.runs = advance(s.bases, 0, who); o.title = 'Hit by pitch'; if (o.runs) o.sub = 'Run comes in'; up(); }
    else if (ev.kind === 'foul') { if (s.strikes < 2) s.strikes++; o.title = 'Foul ball'; }
    else { const q = ev.res, m = q.m || plan(s, q); s.outs += m.outs; s.bases = m.bases; o.runs = m.runs; if (q.q === 'out') { o.title = m.dp ? 'Double play' : q.how; o.sub = q.sub || (m.runs ? 'Run scores' : ''); } else { o.title = ['', 'Single', 'Double', 'Triple', o.runs > 1 ? o.runs === 4 ? 'Grand slam' : o.runs + '-run homer' : 'Home run'][q.b]; o.hit = q.b; o.sub = q.sub || ''; } up(); }
    s.runs += o.runs; return o;
  }
  const fielders = SPOTS => SPOTS.map(([s, a, d]) => { const t = a * Math.PI / 180, of = /F$/.test(s), pc = s === 'P' || s === 'C'; return { s, x: Math.sin(t) * d, z: -Math.cos(t) * d, v: pc ? 13 : of ? 25.6 : 17.2, react: pc ? .72 : of ? 1.18 : .55, arm: of ? 86 : 82 }; });
  const LEGS = { P: [17, .3], C: [16, .65], IF: [21, .27], OF: [22.8, .82] }; // top speed in ft/s, time to the first step
  const squad = (SPOTS, man) => Object.fromEntries(SPOTS.map(([s, a, d]) => { const t = a * Math.PI / 180, of = /F$/.test(s), [v, react] = LEGS[s] || LEGS[of ? 'OF' : 'IF'], x = Math.sin(t) * d, z = s === 'P' ? -54 : -Math.cos(t) * d; return [s, { s, of, x, z, yaw: s === 'C' ? Math.PI : Math.atan2(-x, -z), v, react, man: man(s) }]; }));
  const depth = (F, bases, outs) => { const dp = bases[0] && outs < 2; for (const s of ['2B', 'SS']) { const f = F[s]; f.home = f.home || [f.x, f.z]; f.x = f.home[0] * (dp ? .76 : 1); f.z = f.home[1] + (dp ? 5 : 0); f.yaw = Math.atan2(-f.x, -f.z); } };
  const api = { depth, ZONE, PITCHES, LEVELS, isFast, outBy, isStrike, windows, swing, fastShare, pitch, release, guess, hitter, advance, plan, apply, fielders, squad, LEGS, gs, c01 };
  if (typeof module !== 'undefined') module.exports = api; else root.Duel = api;
})(typeof self !== 'undefined' ? self : globalThis);
