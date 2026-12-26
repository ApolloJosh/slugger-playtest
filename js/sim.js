self.Sim = (() => {
  const D = Duel, EDGE = self.SIM_EDGE ?? 1.3; // the computer's pitches here are aimed, not thrown by a thumb that can hit the corners, so every pitcher gets this much on his `tough`. Set so that a game has about as many runs as a big-league one (tools/season.cjs)
  function pa({ st, bat, staff, order, who, F, r, past, edge = 0 }) {
    const P = Manager.of(staff).p, hand = Skills.side(bat, P), side = hand === 'L' ? -1 : 1, h = Skills.theirs(Skills.match(bat, P)), usual = Skills.arm(P).mph; let n = 0; D.depth(F, st.bases, st.outs);
    for (;;) {
      const real = Manager.arm(staff), arm = { ...real, tough: real.tough + EDGE + edge }, jam = st.bases[1] || st.bases[2], q = D.pitch({ balls: st.balls, strikes: st.strikes, arm, side, hand: P.t === 'L' ? -1 : 1 }, r); q.hung = r() < .035 - .012 * arm.control ? 1 : 0; Manager.pitch(staff, q.mph, D.isFast(q.type) ? usual[q.type] : 0, jam); n++;
      const c = D.hitter(q, { balls: st.balls, strikes: st.strikes, past, ...h }, r); past.push({ type: q.type, x: q.x, y: q.y }); if (past.length > 12) past.shift(); let ev;
      if (!c.swing) ev = { kind: D.isStrike(q.x, q.y) ? 'strike' : 'ball' }; else { const o = c.miss ? { q: 'miss' } : D.swing(c.err, { ...c, x: q.x * side, y: q.y, hung: q.hung }, r); if (o.q === 'miss') ev = { kind: 'whiff' }; else { const ball = Park.Phys.fly(o.ev, o.la, o.sp * side, [q.x * .7, q.y, -1.4]), res = Defense.plan(ball, { F, bases: st.bases, who, speed: { bat: Skills.legs(bat), hand, on: st.bases.map(b => b ? Skills.legs(order[b - 1]) : 50) }, outs: st.outs, foul: !!o.foul, r, pt: .66 }); ev = res.q === 'foul' ? { kind: 'foul' } : { kind: 'play', res }; } }
      const a = D.apply(st, ev, who); if (a.over) return { ...a, n, res: ev.res };
    }
  }
  return { pa };
})();
