(function (root) {
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const BASE = { you: [.65, .6], cpu: [.522, .511, .511], mph: 93 };
  const PER = { you: [.17, .13, .055], cpu: [.16, .16, .2], legs: 16, glove: { v: .02, react: .06, arm: .04 }, control: .16 };
  let A = { bat: [70.5, 71.3, 69.8, 66.3, 64.6], sp: [68, 70, 66.1, 80.8], velo: 94.1 };
  const use = avg => { A = avg; }, z = (p, i, k = 'bat') => cl((p.r[i] - A[k][i]) / 10, -3.5, 3);
  const yours = p => ({ contact: cl(BASE.you[0] + PER.you[0] * z(p, 0), .05, 1.4), power: cl(BASE.you[1] + PER.you[1] * z(p, 1), .05, 1.2), look: cl(.42 - PER.you[2] * z(p, 2), .22, .6) });
  const theirs = p => ({ contact: cl(BASE.cpu[0] + PER.cpu[0] * z(p, 0), 0, 1.15), power: cl(BASE.cpu[1] + PER.cpu[1] * z(p, 1), 0, 1.1), eye: cl(BASE.cpu[2] + PER.cpu[2] * z(p, 2), 0, 1.2) });
  const FAST = ['FF', 'SI', 'FC'], velo = p => (p.a.find(a => FAST.includes(a[0])) || p.a[0])[1]; // his main fastball
  function arm(p) {
    const st = z(p, 0, 'sp'), ct = z(p, 1, 'sp'), mv = z(p, 2, 'sp'), top = velo(p), slow = p.a.find(a => !FAST.includes(a[0])), hard = p.a.find(a => FAST.includes(a[0]));
    return { velo: top, kit: p.a.map(a => a[0]), mph: Object.fromEntries(p.a), share: Object.fromEntries(p.a.map(a => [a[0], a[2] / 100])), best: top > 97 && hard || !slow ? hard[0] : slow[0], tough: cl(.5 * st + .3 * (top - A.velo) / 2.1 + .25 * mv, -2.5, 2.5), control: ct, move: cl(mv, -2, 2) };
  }
  const WORN = { mph: 4.2, control: 2, tough: 1, move: 1, coldMph: 1.8, coldControl: 1.5, coldTough: .7, calmControl: .8, calmTough: .35 };
  function worn(a, { t = 0, cold = 0, calm = 0 }) { const W = WORN, d = W.mph * t + W.coldMph * cold; return { ...a, velo: a.velo - d, mph: Object.fromEntries(Object.entries(a.mph).map(([k, v]) => [k, v - d])), control: a.control - W.control * t - W.coldControl * cold + W.calmControl * calm, tough: cl(a.tough - .14 * d - W.tough * t - W.coldTough * cold + W.calmTough * calm, -4, 3), move: cl(a.move - W.move * t, -2.5, 2) }; }
  const HANDS = 4.5, match = (b, p) => { const d = side(b, p) === (p.t === 'L' ? 'L' : 'R') ? -HANDS : HANDS; return { ...b, r: b.r.map((v, i) => i < 3 ? v + d : v) }; };
  const legs = p => Math.round(cl(50 + PER.legs * z(p, 3), 0, 100) / 4) * 4;
  const glove = (p, f) => { const d = z(p, 4), s = z(p, 3), G = PER.glove; return { v: f.v * cl(1 + G.v * (d + s), .9, 1.1), react: f.react * cl(1 - G.react * d, .82, 1.2), arm: cl(1 + G.arm * d, .9, 1.12) }; };
  const side = (b, p) => b.b === 'S' ? (p.t === 'L' ? 'R' : 'L') : b.b === 'L' ? 'L' : 'R';
  const short = n => { const w = n.split(' ').filter(x => !/^(Jr\.?|Sr\.?|I{2,3}|IV)$/.test(x)); return w.length > 1 ? w.slice(1).join(' ') : w[0]; };
  const api = { BASE, PER, WORN, HANDS, worn, match, use, yours, theirs, arm, legs, glove, side, short, velo };
  if (typeof module !== 'undefined') module.exports = api; else root.Skills = api;
})(typeof self !== 'undefined' ? self : globalThis);
