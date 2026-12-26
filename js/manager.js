(function (root) {
  const K = typeof module !== 'undefined' ? require('./skills.js') : root.Skills, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const SET = {
    limit: [[20, 16], [40, 26], [60, 46], [80, 92], [100, 108]], starter: 74, doubt: .09, // pitches in him by stamina, the least a starter has, and how far off that guess can be on the day (hidden)
    jam: .35, long: [22, .4],        // extra strain: each pitch with a man in scoring position, and each pitch past 22 in one inning
    from: .13, to: 34,               // he starts to fade at this share of his limit before he gets there, and is spent this many pitches after that
    warm: 17, toss: .35, cool: .02,  // pitches it takes to get loose, the eight tosses on the mound, and how quickly he cools off again
    loosen: 14,                      // pitches a cold man needs in the game before he is right
    hurt: .0006,
  };
  const line = (x, T) => { let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]]; return b[1] + (a[1] - b[1]) * cl((b[0] - x) / (b[0] - a[0]), -1, 1.2); };
  const guess = p => Math.max(p.pos === 'SP' ? SET.starter : 12, line(p.r[3], SET.limit));
  const bell = r => (r() + r() + r() - 1.5) / .5;
  const fresh = (p, r) => ({ p, n: 0, load: 0, limit: guess(p) * (1 + SET.doubt * bell(r)), faced: 0, free: false, warm: 0, up: false, was: false, cold: 0, calm: 0, visit: 0, inn: 0, gun: 0, st: { o: 0, k: 0, bb: 0, h: 0, r: 0 } });
  function staff(club, starter, r) { const men = [starter, ...club.rp.filter(p => p.id !== starter.id)].map(p => fresh(p, r)); men[0].warm = 1; men[0].was = true; return { cur: starter.id, visits: 4, men }; }
  const of = (s, id = s.cur) => s.men.find(m => m.p.id === id), left = m => m.limit - m.load, tired = m => cl((SET.from * m.limit - left(m)) / SET.to);
  const looks = m => { const t = tired(m); return t > .5 ? 'spent' : t > .14 ? 'tiring' : 'fine'; };
  const arm = (s, m = of(s)) => K.worn(K.arm(m.p), { t: tired(m), cold: m.cold * cl(1 - m.n / SET.loosen), calm: m.calm ? 1 : 0 });
  function pitch(s, mph, usual, jam) { const m = of(s); m.n++; m.inn++; m.load += 1 + (jam ? SET.jam : 0) + (m.inn > SET.long[0] ? SET.long[1] : 0); if (usual) m.gun += (mph - usual - m.gun) * (m.n < 4 ? .5 : .28); }
  function time(s, n = 1) { for (const m of s.men) { if (m.was) continue; if (m.up) { if (m.warm >= 1) m.load += .12 * n; m.warm = cl(m.warm + n / SET.warm); } else m.warm = cl(m.warm - SET.cool * n); } }
  const batter = s => { const m = of(s); m.faced++; m.calm = Math.max(0, m.calm - 1); };
  function half(s, inn, mine) { if (mine) { const m = of(s); m.free = true; m.inn = 0; } time(s, 5); if (mine && inn === 8 && !s.visits) s.visits = 1; if (mine && inn >= 9) s.visits++; } // the break between halves is worth about five pitches in the bullpen
  const owes = s => { const m = of(s); return m.free || m.hurt ? 0 : Math.max(0, 3 - m.faced); }, pen = s => s.men.filter(m => !m.was), warming = s => pen(s).filter(m => m.up);
  const canVisit = (s, inn) => s.visits > 0 && of(s).visit !== inn;
  function visit(s, inn) { if (!canVisit(s, inn)) return null; const m = of(s); s.visits--; m.visit = inn; m.calm = 1; const n = Math.floor(left(m) / 4.2); return n >= 4 ? 'I feel great, Skip.' : n >= 1 ? `I’ve got ${n} more hitter${n > 1 ? 's' : ''} in me.` : 'I’m running on fumes.'; }
  function warm(s, id, on) { const m = of(s, id); if (!m || m.was || on && warming(s).length >= 2 && !m.up) return false; m.up = on; return true; } // room for two at a time
  function bring(s, id) { const m = of(s, id), hurt = of(s).hurt; if (!m || m.was || owes(s)) return false; m.cold = hurt ? 0 : 1 - Math.max(m.warm, SET.toss); if (m.cold < .06) m.cold = 0; m.was = true; m.up = false; s.cur = id; return true; } // coming in for a hurt man he gets all the throws he needs
  const hurt = (s, r) => { const m = of(s); if (!pen(s).length || r() > SET.hurt * (1 + 6 * tired(m))) return false; m.hurt = true; return true; };

  const worth = (m, next) => { const a = K.arm(m.p); let v = a.tough * 10 + a.control * 4; next.forEach((b, i) => { v += (K.side(b, m.p) === (m.p.t === 'L' ? 'L' : 'R') ? 4 : -4) * [1, .7, .5][i]; }); return v; };
  function heat({ inn, bases, outs, lead }) { const on = (bases[0] ? 1 : 0) + (bases[1] ? 1.5 : 0) + (bases[2] ? 1.6 : 0), late = inn >= 9 ? 1.5 : inn >= 7 ? 1.15 : inn >= 5 ? .8 : .5, near = Math.abs(lead) <= 1 ? 1 : Math.abs(lead) <= 3 ? .7 : Math.abs(lead) <= 4 ? .35 : .12; return late * near * (.6 + on * .32 * (outs === 2 ? .8 : 1)); } // how much rides on this hitter, about .1 to 2.5
  function choose(s, c) { const men = pen(s), closer = men.find(m => m.p.pos === 'CL'), save = c.inn >= 9 && c.lead >= 0 && c.lead <= 3, h = heat({ ...c, bases: [0, 0, 0] }); let L = men.filter(m => m !== closer || save || c.inn >= 9 && c.lead === 0); if (!L.length) L = men; if (save && closer) return closer; L.sort((a, b) => worth(b, c.next) - worth(a, c.next)); // the better the spot, the better the arm. Long men eat early innings
    if (c.inn <= 5) return L.slice().sort((a, b) => b.p.r[3] - a.p.r[3])[0]; const i = h > .55 ? 0 : h > .3 ? Math.floor(L.length / 3) : L.length - 1; return L[Math.min(i, L.length - 1)]; }
  function decide(s, c) {
    const m = of(s), sp = m.p.pos === 'SP' && m === s.men[0], room = guess(m.p) - m.n, look = looks(m), h = heat(c), out = {}, men = pen(s); if (!men.length) return out; const between = m.free && m.inn === 0;
    let want = 0; // 1 have somebody ready, 2 take him out now
    if (m.hurt) want = 3; else if (sp) { if (room < 20 || look !== 'fine' || c.inn >= 7 && c.lead <= 3 || m.st.r >= 5) want = 1; if (look === 'spent' || room < -4 || look === 'tiring' && (h > .6 || c.inn >= 6 && between) || m.st.r >= 7 || c.inn >= 8 && between && Math.abs(c.lead) <= 3 && room < 14) want = 2; }
    else { if (room < 9 || look !== 'fine' || c.outs >= 1) want = 1; if (look === 'spent' || room < -6 || look === 'tiring' && h > .4 || between && m.st.o >= 3 && (room < 9 || c.inn >= 7 && Math.abs(c.lead) <= 3 && men.length > 3) || m.st.r >= 3 && h > .3 && men.length > 3) want = 2; const cl9 = men.find(q => q.p.pos === 'CL'); if (cl9 && c.inn >= 9 && between && c.lead > 0 && c.lead <= 3) want = 2; }
    if (want === 2 && men.length <= 2 && look !== 'spent' && c.inn < 9) want = 1; // the last arms are kept back
    if (!want) return out; let up = warming(s).sort((a, b) => b.warm - a.warm)[0]; const best = choose(s, c.outs >= 2 || between ? c : { ...c, inn: c.inn + (c.outs > 0 ? 1 : 0) });
    if (!up || up.warm < .3 && up !== best) { if (up) warm(s, up.p.id, false); warm(s, best.p.id, true); up = best; }
    if (want >= 2 && !owes(s)) { const ready = men.slice().sort((a, b) => b.warm - a.warm)[0]; if (want === 3) out.bring = best.p.id; else if (up.warm > .85) out.bring = up.p.id; else if (ready.warm > .85) out.bring = ready.p.id; else if (look === 'spent' && up.warm > .5 && h > .5) out.bring = up.p.id; }
    if (!out.bring && canVisit(s, c.inn) && h > .75 && (c.bases[1] || c.bases[2]) && (s.visits > 1 || c.inn >= 8) && c.r() < .5) out.visit = true; return out;
  }
  const api = { SET, staff, of, left, tired, looks, arm, pitch, time, batter, half, owes, pen, warming, canVisit, visit, warm, bring, hurt, heat, decide, guess };
  if (typeof module !== 'undefined') module.exports = api; else root.Manager = api;
})(typeof self !== 'undefined' ? self : globalThis);
