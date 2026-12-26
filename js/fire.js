self.Fire = (() => {
  const SET = {
    HOT: 100, BLAZE: 110,  // mph
    MAX: 230,              // most puffs at once
    STEP: [.016, .014],     // seconds between puffs of the tail: hot, blaze
    LIFE: [.6, .85],       // how long a puff lasts
    SIZE: [1, 1.25],     // feet across at 25 ft away, bigger further off so it still reads on a phone
    BLAST: [.42, .6],     // seconds the blast at the bat lasts
    SEATS: .55,            // how steeply the seats rise behind the wall
    GLOW: 6,               // seconds a ball keeps burning if nobody catches it
  };
  const T3 = Park.T3, V = T3.Vector3, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const VERT = 'attribute vec4 look;attribute vec2 uvq;varying vec4 k;varying vec2 q;void main(){k=look;q=uvq;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
  const FRAG = `varying vec4 k;varying vec2 q;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float d=length(q);if(d>1.)discard;
if(k.w>1.5){float g=(1.-d)*(1.-d)*k.z;gl_FragColor=vec4(mix(vec3(1.,.35,.05),vec3(1.,.9,.6),g)*g,g*.35);return;}
if(k.w>.5){float g=smoothstep(1.,.2,d)*k.z;gl_FragColor=vec4(mix(vec3(1.,.3,.02),vec3(1.,.9,.5),k.x)*g,g);return;}
vec2 s=q*1.7+k.y*37.;float w=n(s)*.62+n(s*2.3+9.)*.38,a=smoothstep(0.,.34,1.-d-w*.62)*k.z,t=k.x+(1.-d)*.3-w*.95+.22;
vec3 smoke=vec3(.17,.155,.15)+.12*w,fire=mix(vec3(.72,.09,.01),vec3(1.,.47,.04),smoothstep(.3,.62,t));fire=mix(fire,vec3(1.,.93,.55),smoothstep(.68,1.05,t));
float b=smoothstep(.16,.36,t);gl_FragColor=vec4(mix(smoke,fire,b)*a,a*mix(.62,.9,b));}`;
  function make(S) {
    const N = SET.MAX, uv = new Float32Array(N * 8), idx = [], geo = new T3.BufferGeometry(), A = T3.Float32BufferAttribute;
    for (let i = 0; i < N; i++) { uv.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    const P = new A(new Float32Array(N * 12), 3), L = new A(new Float32Array(N * 16), 4), pos = P.array, look = L.array; geo.setAttribute('position', P); geo.setAttribute('look', L); geo.setAttribute('uvq', new A(uv, 2)); geo.setIndex(idx);
    const mesh = new T3.Mesh(geo, new T3.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: 5, blendSrc: 201, blendDst: 205, blendEquation: 100 })); // custom blending, colour already multiplied by how solid it is: fire and smoke in one go
    mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false; S.s.add(mesh);
    const c = new V(), o = new V(), X = new V(), Y = new V(); let n = 0;
    function puff(p, r, a, heat, seed, solid, kind) {
      if (n >= N || solid < .01) return; const near = S.pos.distanceTo(p); solid *= cl((near - 5) / 9); if (solid < .01) return; r = Math.min(r, near * .3); if (!kind && p.y < r * .85) p.y = r * .85; // and the ground doesn't cut it off
      const C = Math.cos(a) * r, D = Math.sin(a) * r, x1 = X.x * C + Y.x * D, y1 = X.y * C + Y.y * D, z1 = X.z * C + Y.z * D, x2 = Y.x * C - X.x * D, y2 = Y.y * C - X.y * D, z2 = Y.z * C - X.z * D, i = n * 12;
      pos.set([p.x - x1 - x2, p.y - y1 - y2, p.z - z1 - z2, p.x + x1 - x2, p.y + y1 - y2, p.z + z1 - z2, p.x + x1 + x2, p.y + y1 + y2, p.z + z1 + z2, p.x - x1 + x2, p.y - y1 + y2, p.z - z1 + z2], i);
      for (let j = 0; j < 4; j++) look.set([heat, seed, solid, kind], n * 16 + j * 4); n++;
    }
    function blast(p, u, len, k, big, seed) {
      const t = u / len; if (t < 0 || t >= 1) return; const out = 1 - (1 - t) ** 3;
      for (let i = 0; i < (big ? 16 : 6); i++) { const a = rnd(seed + i) * 6.283, e = rnd(seed + i + 50) * 2 - .6, d = (1.2 + 3.4 * rnd(seed + i + 90)) * out * k; o.set(p.x + Math.cos(a) * d, Math.max(.4, p.y + e * d * .8 + t * 1.5), p.z + Math.sin(a) * d); puff(o, (.9 + 1.1 * out) * k, a + t, 1.1 - t * 1.5, rnd(seed + i + 7), (1 - t) ** .8, 0); }
      for (let i = 0, m = big ? 34 : 12; i < m; i++) { const a = rnd(seed + i + 200) * 6.283, v = 9 + 26 * rnd(seed + i + 260), e = rnd(seed + i + 320) * 1.3 - .15; o.set(p.x + Math.cos(a) * v * u * k, Math.max(.1, p.y + e * v * u * k - 16 * u * u), p.z + Math.sin(a) * v * u * k); puff(o, .11 + .09 * k, 0, 1 - t, 0, 1 - t * t, 1); }
      if (u < .12) puff(p, (big ? 5 : 2) * k, 0, 1, 0, 1 - u / .12, 2);
    }
    function step(s) {
      const e = s.play, u = e ? s.t - e.t : -1; n = 0;
      if (!e || e.ev < SET.HOT || u < 0) { mesh.visible = false; return; }
      const big = e.ev >= SET.BLAZE, j = big ? 1 : 0, k = big ? cl((e.ev - SET.BLAZE) / 10) * .3 + 1 : .65 + .3 * cl((e.ev - SET.HOT) / 10), dt = SET.STEP[j], life = SET.LIFE[j];
      if (e.ball.hr && e.down === undefined) { const h = e.ball.hr, q = e.ball.at(h.t), r0 = Math.hypot(q[0], q[2]); let t = h.t; for (; t < e.ball.T; t += .02) { const g = e.ball.at(t); if (g[1] < 11 + (Math.hypot(g[0], g[2]) - r0) * SET.SEATS) break; } e.down = t; }
      if (s.live && e.end === undefined) { const q = s.live.ball.find(q => q.k !== 'fly'); e.end = Math.min(SET.GLOW, q ? q.a : 99, e.down ?? 99); e.caught = !!q && q.a < SET.GLOW; } const end = e.end ?? SET.GLOW;
      S.cam.updateMatrixWorld(); S.cam.position.copy(S.pos); S.cam.lookAt(S.look); X.set(1, 0, 0).applyQuaternion(S.cam.quaternion); Y.set(0, 1, 0).applyQuaternion(S.cam.quaternion);
      const far = p => cl(S.pos.distanceTo(p) / 25, .8, 6);
      if (big && u < 1) for (let i = 0; i < 26; i++) { const b = (i + .5) * .007, a = (u - b) / .5; if (a < 0 || a >= 1) continue; c.fromArray(e.ball.at(b)); const w = SET.SIZE[1] * k * (.55 + .5 * a), g = rnd(i + 900); o.set(c.x + (g - .5) * w, c.y + (rnd(i + 930) - .5) * w + a * a * 1.5, c.z); puff(o, w, g * 6.3 + a, 1 - a * 1.5, g, 1 - a * a, 0); }
      for (let i = Math.max(0, Math.ceil((u - life) / dt)), z = Math.floor(Math.min(u, end) / dt); i <= z; i++) {
        const b = i * dt, a = (u - b) / life, r1 = rnd(i), r2 = rnd(i + 400), r3 = rnd(i + 800); if (a < 0 || a >= 1) continue; c.fromArray(e.ball.at(b)); const f = far(c), w = SET.SIZE[j] * k * f, fade = 1 - .5 * cl((b - 2.5) / 3);
        o.set(c.x + (r1 - .5) * w * (.35 + a), c.y + (r2 - .4) * w * (.35 + a) + a * a * 2.2, c.z + (r3 - .5) * w * (.35 + a));
        if (big) puff(o, w * (.75 + .8 * a) * (.75 + .5 * r1), r2 * 6.3 + a * 2, 1.02 - a * 1.55, r3, (a < .5 ? 1 : (1 - a) / .5) * fade, 0);
        else puff(o, w * (i % 2 ? .6 + 1.2 * a : .75 - .3 * a), r2 * 6.3 + a, i % 2 ? .1 - a * .3 : 1.05 - a * 1.7, r3, (i % 2 ? .8 : 1) * (1 - a) * fade, 0);
        if (i % (big ? 2 : 3) === 0) { o.set(c.x + (r2 - .5) * 5 * a * f * .5, Math.max(.1, c.y + (r1 - .3) * 3 * a - 2.5 * a * a), c.z + (r3 - .5) * 5 * a * f * .5); puff(o, .1 * f, 0, 1 - a, 0, 1 - a, 1); }
      }
      if (u < end) { c.fromArray(e.ball.at(u)); const f = far(c), w = SET.SIZE[j] * k * f; if (big) for (let i = 0; i < 4; i++) { const g = Math.floor(u * 24) + i * 31; o.set(c.x + (rnd(g) - .5) * w * .5, c.y + rnd(g + 9) * w * .5, c.z + (rnd(g + 5) - .5) * w * .5); puff(o, w * .85, rnd(g + 3) * 6.3, .95, rnd(g + 7), .8, 0); } puff(c, w * (big ? 2.3 : 1.1), 0, 1, 0, big ? .75 : .45, 2); }
      c.fromArray(e.from); blast(c, u, SET.BLAST[j], s.calm ? k * .6 : k, big, 3);
      if (big && u > e.down) { c.fromArray(e.ball.at(e.down)); o.copy(S.pos).sub(c).setLength(16); c.add(o); blast(c, u - e.down, .8, 3, true, 77); }
      if (e.caught && u > end) { c.fromArray(e.ball.at(end)); const a = (u - end) / .8; if (a < 1) for (let i = 0; i < (big ? 9 : 4); i++) { const g = rnd(i + 600) * 6.283, d = (.4 + 1.6 * a) * k; o.set(c.x + Math.cos(g) * d, c.y + rnd(i + 640) * d + a * 2, c.z + Math.sin(g) * d); puff(o, (.6 + 1.2 * a) * k, g + a, big ? .6 - a * 1.4 : 0, rnd(i + 660), .8 * (1 - a), 0); } }
      mesh.visible = n > 0; geo.setDrawRange(0, n * 6); P.needsUpdate = L.needsUpdate = true;
    }
    return { step, mesh, get n() { return n; } };
  }
  return { make, SET };
})();
