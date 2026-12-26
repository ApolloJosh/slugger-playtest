self.Grip = (() => {
  const T = Park.T3, V = T.Vector3, Q = T.Quaternion, qa = new Q();
  const BALL = [-1.8005, 3.4489, 0.9992], RADIUS = .121; // ball centre with the right hand in its rest pose, ft
  const FINGERS = { // turn of each finger joint from rest, right hand. First digit: 1 thumb to 5 little finger. Second: 1 knuckle to 3 tip
    f11: [0.0818, -0.0083, -0.1121, 0.9903],
    f12: [0.159, 0.1358, -0.0078, 0.9779],
    f13: [0.0773, 0.0661, -0.0038, 0.9948],
    f21: [0.1999, -0.0464, 0.1465, 0.9677],
    f22: [0.0582, 0.0666, 0.0894, 0.9921],
    f23: [0.0268, 0.0307, 0.0412, 0.9983],
    f31: [-0.0222, 0.1466, 0.0752, 0.9861],
    f32: [0.0898, 0.1027, 0.1379, 0.981],
    f33: [0.0687, 0.0785, 0.1055, 0.9889],
    f41: [0.1512, 0.057, 0.17, 0.9721],
    f42: [0.1321, 0.151, 0.2028, 0.9584],
    f43: [0.0774, 0.0886, 0.1189, 0.9859],
    f51: [0.0955, 0.187, 0.1841, 0.9602],
    f52: [0.1401, 0.1602, 0.2152, 0.9531],
    f53: [0.0734, 0.084, 0.1127, 0.9873] };
  const left = man => !!man.left;
  const hand = (man, out = new V()) => left(man) ? man.at('haL', [-BALL[0], BALL[1], BALL[2]], out) : man.at('haR', BALL, out);
  const turn = (name, isLeft, out = new Q()) => { const q = FINGERS[name]; return isLeft ? out.set(q[0], -q[1], -q[2], q[3]) : out.fromArray(q); };
  const hold = (man, k = 1) => { if (k <= 0) return; const L = left(man), s = L ? 'L' : 'R'; for (const n in FINGERS) { const b = man.b[n + s]; if (b) b.quaternion.slerp(turn(n, L, qa), k); } };
  const into = (man, pose, k = 1) => { const p = { ...pose, q: Float32Array.from(pose.q) }, B = man.C.bones, q = new Q(); for (const n in FINGERS) { const i = B.indexOf(n + 'R') * 4; if (i >= 0) q.fromArray(p.q, i).normalize().slerp(turn(n, false, qa), k).toArray(p.q, i); } return p; };
  if (self.Field) Field.hand = hand;
  return { BALL, RADIUS, FINGERS, hand, hold, into };
})();
