self.Pong = (() => {
  const SET = {
    TO: 7, LONG: 4.5, WIDE: 2.5, NET: .55, AT: 5.25, G: 30, // points to win (by two), half the table, the net, how far from the middle they hit it from, gravity
    REACH: .72, HAND: 15, // how far off the middle of the paddle still counts, how fast his paddle follows the finger
    SLOW: .64, FAST: .42, SMASH: .36, QUICKER: .02, // seconds to the far side: the first shot, the quickest rally shot, a smash, what each hit takes off
    FLICK: .2, // how long before the ball gets there a flick counts, in seconds
    FOE: { run: [4.2, 7.4], off: [.6, .4], reach: .62, smash: [.12, .4], wide: [1.3, 2] }, // the other man at skill 0 and 1: feet a second, how badly he reads it, how far he reaches, how often he hits a high one hard, how far from the middle he aims
  };
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), mix = ([a, b], k) => a + (b - a) * k;
  const make = ({ skill = .4, rand = Math.random } = {}) => {
    const G = { me: { v: 0, s: 0 }, he: { v: 0, s: 0, go: 0 }, ball: { u: 0, v: 0, y: 0, on: 0 }, score: [0, 0], turn: 0, st: 'serve', t: 0, rally: 0, best: 0, over: false, events: [], due: null, skill }, b = G.ball, say = (k, o) => G.events.push([k, o]);
    let vel = [0, 0, 0], last = 0, hops = 0, then = null, flick = 0;
    const send = (u, v, T) => { vel = [(u - b.u) / T, (.5 * SET.G * T * T - b.y) / T, (v - b.v) / T]; }, pace = () => Math.max(SET.FAST, SET.SLOW - G.rally * SET.QUICKER);
    const ahead = side => { let u = b.u, v = b.v, y = b.y, [x, h, z] = vel, t = 0; if (then) return null; while (t < 2) { t += 1 / 120; u += x / 120; v += z / 120; h -= SET.G / 120; y += h / 120; if (y < 0 && Math.abs(u) < SET.LONG && Math.abs(v) < SET.WIDE && h < 0) { y = 0; h *= -.86; x *= .93; } if (u * side >= SET.AT) return { v, y, t }; } return null; };
    const plan = () => { const a = ahead(1); if (!a) return; G.he.go = a.v + (rand() + rand() - 1) * mix(SET.FOE.off, skill) * (1 + Math.min(2, G.rally * .1)); };
    const mine = () => { G.due = ahead(-1); };
    const point = (who, why) => { if (G.st !== 'play') return; G.score[who]++; G.st = 'point'; G.t = 0; G.due = null; const [a, c] = G.score; if (Math.max(a, c) >= SET.TO && Math.abs(a - c) > 1) G.over = true; say('point', { who, why, rally: G.rally, over: G.over }); };
    const strike = side => { last = side; hops = 0; then = null; G.rally++; G.best = Math.max(G.best, G.rally); };
    const start = side => { b.u = side * SET.AT; b.v = side < 0 ? G.me.v : G.he.v; b.y = .9; b.on = 1; G.st = 'play'; G.t = 0; G.rally = 0; strike(side); const v = side < 0 ? cl(G.me.v * .6, -1.4, 1.4) : (rand() - .5) * 2 * mix(SET.FOE.wide, skill) * .8; then = [-side * (2.7 + rand() * .7), v, .56]; send(side * 3.1, b.v * .82 + v * .1, .17); say('hit', { side, serve: 1 }); };
    G.serve = () => { if (G.st === 'serve' && G.turn === 0 && G.t > .25) start(-1); };
    G.step = (dt, I = {}) => {
      G.t += dt; const m = G.me, h = G.he, was = m.v; if (I.v !== undefined) m.v += cl(cl(I.v, -3.1, 3.1) - m.v, -SET.HAND * dt, SET.HAND * dt); m.s += ((m.v - was) / Math.max(dt, .001) - m.s) * Math.min(1, dt * 18); flick = I.push ? SET.FLICK : Math.max(0, flick - dt);
      const goal = G.st === 'play' && last < 0 ? h.go : 0, d = cl(goal - h.v, -mix(SET.FOE.run, skill) * dt, mix(SET.FOE.run, skill) * dt); h.v += d; h.s = d / Math.max(dt, .001);
      if (G.st === 'serve') { b.on = 1; const o = G.turn ? h : m; b.u = (G.turn ? 1 : -1) * (SET.AT + .1); b.v = o.v; b.y = .75 + .12 * Math.abs(Math.sin(G.t * 4)); if (G.turn && G.t > 1.1) start(1); return; }
      if (G.st === 'point') { if (G.t > (G.over ? 1.6 : 1.15)) { if (G.over) { G.st = 'end'; say('end', { won: G.score[0] > G.score[1] }); return; } G.st = 'serve'; G.t = 0; const n = G.score[0] + G.score[1]; G.turn = Math.floor(n / 2) % 2; return; } } if (G.st === 'end') return;
      const pu = b.u; vel[1] -= SET.G * dt; b.u += vel[0] * dt; b.y += vel[1] * dt; b.v += vel[2] * dt;
      if (pu * b.u <= 0 && pu !== b.u && G.st === 'play' && Math.abs(b.v) < 2.8 && b.y < SET.NET && b.y > -.1) { b.u = Math.sign(pu || last) * .08; vel[0] *= -.12; vel[2] *= .3; vel[1] = Math.min(vel[1], 0); say('net'); point(last < 0 ? 1 : 0, 'net'); }
      if (b.y < 0 && vel[1] < 0 && b.y > -.5 && Math.abs(b.u) < SET.LONG && Math.abs(b.v) < SET.WIDE) { b.y = 0; const side = Math.sign(b.u); say('bounce', { u: b.u, v: b.v }); if (then) { send(...then); then = null; if (last < 0) plan(); else mine(); return; } vel[1] *= -.86; vel[0] *= .93; if (G.st === 'play') { if (side === last) point(last < 0 ? 1 : 0, 'own'); else if (++hops > 1) point(last < 0 ? 0 : 1, 'twice'); } }
      if (b.y < -2.5) { b.y = -2.5; vel[1] *= -.6; vel[0] *= .6; vel[2] *= .6; if (G.st === 'play') point(hops ? (last < 0 ? 0 : 1) : last < 0 ? 1 : 0, hops ? 'past' : 'out'); }
      if (G.st !== 'play') return;
      const end = -last; if (b.u * end >= SET.AT && pu * end < SET.AT && hops === 1) {
        if (end < 0) { const off = b.v - m.v; if (Math.abs(off) > SET.REACH) return; const hard = flick > 0; b.y = Math.max(b.y, .25); strike(-1); G.due = null; const v = cl(off * 2.1 + m.s * .16 + b.v * .25, -2.85, 2.85); send(hard ? 3.5 : 2.9 + rand() * .6, v, hard ? SET.SMASH : pace()); flick = 0; plan(); say('hit', { side: -1, hard }); }
        else { if (Math.abs(b.v - h.v) > SET.FOE.reach) return; const high = b.y > .75, hard = high && rand() < mix(SET.FOE.smash, skill), w = mix(SET.FOE.wide, skill); b.y = Math.max(b.y, .3); strike(1); const v = cl((rand() < .35 + skill * .35 ? -Math.sign(m.v || rand() - .5) * w * (.6 + rand() * .5) : (rand() * 2 - 1) * w), -2.7, 2.7); send(-(2.7 + rand() * .8), v, hard ? SET.SMASH + .05 : pace()); mine(); say('hit', { side: 1, hard }); }
      }
    };
    return G;
  };
  return { SET, make };
})();
