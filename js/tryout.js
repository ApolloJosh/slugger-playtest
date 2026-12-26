{
  const $ = q => document.querySelector(q), D = Duel, r = Math.random, c01 = D.c01, S = new Scene($('#view')), P = Park, T3 = P.T3, V = T3.Vector3, show = (el, on) => { el.hidden = !on; }, ss = (x, a, b) => { const k = c01((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  const SET = {
    plate: { mph: [62, 66, 70, 75, 80, 84, 88, 92], kinds: ['FF', 'FF', 'FF', 'FF', 'CH', 'FF', 'SL', 'FF'], strike: .88 },   // round 1: every pitch a little faster, slow stuff from the fifth
    show: { swings: 10, mph: 66 },                                                                                             // round 3
    bat: { contact: .6, power: .6 }, look: .4,                                                                                  // the slugger as he is now, a little above average
    swinging: { contact: .6, power: .8, win: 1.25 }, juiced: { contact: 1, power: 1.12, win: 1.85, ev: 5 }, cost: 20, safe: 3,                                                    // swinging for the fence in round 3, then one dose, what it takes from the meter, and how many go unnoticed
    earn: { crushed: 20, solid: 14, contact: 5, foul: 2, k: 18, out: 10, perfect: 3 },                                          // juice from rounds 1 and 2
    arm: { velo: 90, kit: ['FF', 'SL', 'CH'], mph: { FF: 90, SL: 81, CH: 80 }, share: { FF: .5, SL: .3, CH: .2 }, best: 'SL', tough: -.3, control: .1, move: 0 },
    foes: [{ n: 'The contact man', r: [74, 58, 66, 66, 50], look: [70, 178, 4], num: '4' }, { n: 'The free swinger', r: [60, 72, 48, 60, 50], look: [74, 212, 5], num: '19' }, { n: 'The big bat', r: [66, 82, 64, 45, 50], look: [76, 248, 2], num: '44' }],
    any: 75, tiers: [[60, 9], [46, 17], [30, 23], [0, 30]],                                                                     // team quality that lets you pick any club; below it, three clubs ranked no better than this
  };
  const SAY = {
    side: ['Grab a bat. Which side do you hit from?'], sides: { L: 'A lefty. My wife loves lefties.', R: 'Like everybody else. Fine.', S: 'Both? Pick a lane, kid. No? Okay, both.' },
    one: ['Eight pitches. They start slow. They won\'t stay slow.'], two: ['Bat down. Glove on.', 'Three hitters. Get them out.'],
    three: ['Ten swings. I only count the ones that leave.', 'Whatever you\'ve got in the tank, use it.'], seen: ['Somebody in the stands just wrote that down.'],
    done: [['I\'ve seen worse. Not today.', 0], ['You\'ll do. Somebody has to bat eighth.', 38], ['Good hands. Loud bat. I\'ll make a call.', 58], ['Kid, who are you, and what are you eating?', SET.any]],
  };
  const PRO = { main: '8c2f2b', dark: '2a2f3a', lid: 0 }, FOE = { main: '35507a', dark: '20242f', lid: 0 }, ME = { build: .4, ht: 73, skin: 3 };

  let mode = 'load', round = 0, phase = 'none', p = null, tapAt = null, cpu = null, out = null, err = null, sit = 0, type = 'FF', aim = { x: .4, y: 2.2 }, juice = 0, dose = false, bats = 'R', doses = 0, noted = false, waits = [], paused = false, skip = false, st, past = [], bat = null, now = { ...SET.bat }, swell = 0, res = null, shot = null, shotT = 0, arrived = 0;
  const fresh = () => ({ plate: [], mound: [], show: [], strikes: 0, thrown: 0, perfect: 0, best: 0, far: 0 }); let log = fresh(), clubs, A, B, me = {}, foeHit, foePit, coach, scout, set;
  const later = (sec, f) => waits.push([S.clock + sec, f]), EXEC = -.16;

  const font = new FontFace('Grad', 'url(Graduate.ttf)');
  const tile = num => { const c = Object.assign(document.createElement('canvas'), { width: 260, height: 290 }), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 260, 290); if (num) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [x, y, w, H, px] of [[0, 88, 184, 190, 150], [188, 88, 62, 68, 46]]) { g.font = px + 'px Grad'; g.lineWidth = px * .09; g.strokeStyle = 'rgb(0,255,0)'; g.strokeText(num, x + w / 2, y + H / 2, w - 6); g.fillStyle = 'rgb(255,255,0)'; g.fillText(num, x + w / 2, y + H / 2, w - 6); } } return g.getImageData(0, 0, 260, 290); };
  Kits.art = async kit => tile(kit.num);
  const paint = (k, role, kit, num, cloth) => { const im = S.plain[k], c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); g.drawImage(im, 372, 232, 72, 96, 474, 232, 72, 96); const o = Kits.paint(c, role, kit, tile(num)); if (cloth) { const h = o.getContext('2d'), d = h.getImageData(0, 0, o.width, o.height), a = d.data, W = o.width; for (let i = 0; i < a.length; i += 4) { const x = (i >> 2) % W, y = (i >> 2) / W | 0, up = Math.max(a[i], a[i + 1], a[i + 2]), lo = Math.min(a[i], a[i + 1], a[i + 2]); if (up > 60 && up - lo < up * .22 && !(x > 905 && y > 905 && y < 955) && !(x > 815 && x < 908 && y > 795)) for (let q = 0; q < 3; q++) a[i + q] = Math.min(255, a[i + q] / 178 * cloth[q]); } h.putImageData(d, 0, 0); } const O = S.base, t = new O.constructor(o); for (const f of ['wrapS', 'wrapT', 'minFilter', 'anisotropy', 'flipY', 'colorSpace']) t[f] = O[f]; t.needsUpdate = true; return t; };
  { const w = Look.wear, q = Look.prep; Look.wear = (m, o) => m.own ? Build.wear(m, m.own) : w(m, o); Look.prep = m => m.own ? Build.prep(m) : q(m); }
  const man = (kind, C, skin, body, wear) => { const m = new P.Man(kind, { skin: `tex/skin_${kind === 'hit' ? 'hit' : 'pit'}.jpg` }); m.C = C; m.skin = skin; m.mats[0].uniforms.map.value = skin; m.m[2].visible = m.m[3].visible = false; if (wear) wear(m, body); else { m.own = body; Build.wear(m, body); } m.g.visible = false; S.S.s.add(m.g); return m; };
  const paintOn = m => { m.mats[0].uniforms.map.value = m.skin; };
  function cast() {
    foeHit = S.hit; foePit = S.crew.F.P.man; const lib = foePit.C; me.hit = man('hit', { ...foeHit.C }, paint('hit_away', 'hit', PRO, '27'), { ...ME }); me.pit = man('pit', lib, paint('pit', 'pit', PRO, '27'), { ...ME });
    coach = man('civ', lib, paint('pit', 'pit', PRO, '', [128, 44, 40]), { ht: 70, wt: 262, skin: 2 }, Look.wear); scout = man('civ', lib, paint('pit', 'pit', { main: '8d8778', dark: '26282e', lid: 0 }, '', [86, 84, 78]), { ht: 71, wt: 196, skin: 2 }, Look.wear); Who(coach, 'tryout-coach', 2, { old: true }); Who(scout, 'tryout-scout', 2, { old: true });
    foeHit.skins = SET.foes.map(f => paint('hit', 'hit', FOE, f.num)); set = Sets.make(S.S, coach); for (const g of [set.park, set.bath, set.sack, set.needle, set.board]) g.visible = false;
    { const y = STAND.y, g = new T3.Group(), box = (w, h, d, x, yy, z, c) => { const m = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshBasicMaterial({ color: c })); m.position.set(x, yy, z); g.add(m); }; box(9, .3, 1.5, 0, 1.45, -.35, '#3b4a63'); box(9, 1.6, .2, 0, 2.3, -1.15, '#33415a'); box(9, .3, 6, 0, -.15, 0, '#7f8389'); box(9, 3.2, .3, 0, -1.6, 3, '#676b72'); g.position.set(STAND.x, y, STAND.z); g.rotation.y = STAND.yaw; g.visible = false; S.S.s.add(g); scout.seat = g; }
  }
  const STAND = { x: 26, y: 9, z: 52, yaw: Math.PI + .45 }, COACH = { x: 12, z: 4, yaw: -.5 };
  const palm = (m, s, o) => { const c = m.C.ball; return m.at('ha' + s, s === 'R' ? c : [-c[0], c[1], c[2]], o); }, yq = a => new T3.Quaternion().setFromAxisAngle(new V(0, 1, 0), a);
  function extras() {
    const who = shot && shot.who; coach.g.visible = who === 'coach'; scout.g.visible = scout.seat.visible = who === 'scout'; set.board.visible = !!who;
    if (who === 'coach') { const u = shotT % 7, t = u < 4.2 ? u : 4.2; coach.g.position.set(COACH.x, 0, COACH.z); coach.set(Field.read(coach, 'op_coach', t, { yaw: COACH.yaw })); coach.g.updateMatrixWorld(true); set.clip(coach, 1); }
    if (who === 'scout') { const t = 28.4 + 2.4 * (.5 - .5 * Math.cos(shotT * .9)); scout.g.position.set(STAND.x, STAND.y - .1, STAND.z); scout.set(Field.read(scout, 'op_sit', t, { yaw: STAND.yaw })); const n = scout.b.hed; n.rotateX(-.3 * (1 - ss(shotT, .7, 1.1)) + .1 * Math.sin(shotT * 9) * .2); scout.g.updateMatrixWorld(true); set.clip(scout, .62);
      const h = scout.D.hf.R.map(a => new V(...a)), n1 = new V(0, 1, 0).applyQuaternion(set.board.quaternion), up = new V(0, 0, -1).applyQuaternion(set.board.quaternion), side = up.clone().cross(n1), wr = ss(shotT, .8, 1.1), q = P.aim(new T3.Quaternion(), h[0], h[2], up.clone().multiplyScalar(.6).addScaledVector(side, -.75).addScaledVector(n1, -.25).normalize(), n1.clone().multiplyScalar(-.8).addScaledVector(side, -.5).normalize()), b = scout.b, at = set.board.position.clone().addScaledVector(n1, .15).addScaledVector(side, .08 + .05 * Math.sin(shotT * 3.1) + .012 * Math.sin(shotT * 23) * wr).addScaledVector(up, .04 + .02 * Math.sin(shotT * 19) * wr).sub(h[0].clone().multiplyScalar(.42).applyQuaternion(q)); Warp.reach(b.uaR, b.faR, b.haR, at); Warp.face(b.haR, q); }
  }

  const tall = () => S.S.w / S.S.h < .8, cam0 = S.camera.bind(S);
  S.camera = dt => { if (!shot) return cam0(dt); shotT += dt; const [a, b, f] = shot.at(shotT), q = S.S, asp = q.w / q.h; q.pos.set(...a); q.look.set(...b); q.cam.fov = 2 * Math.atan(Math.tan(f * Math.PI / 360) / Math.min(asp, 1.78)) * 180 / Math.PI; q.cam.setViewOffset(q.w, q.h, 0, 0, q.w, q.h); q.cam.updateProjectionMatrix(); S.cam = null; };
  const bone = (m, n) => m.b[n].getWorldPosition(new V()).toArray(), near = (a, d) => a.map((x, i) => x + d[i]);
  const pit0 = S.pitcher.bind(S); S.pitcher = () => { if (!shot || !shot.stand) return pit0(); const m = S.pit, q = Field.read(m, 'op_stand', S.clock % 10, { x: 0, z: m.C.z + .6, yaw: .1 }); q.p[1] += .84; m.set(q); m.flex(shot === SHOT.glove ? .3 + .5 * Math.max(0, Math.sin(shotT * 9)) : .3); S.blend.pit = null; delete S.blend.pit; }; // in his own shots he stands on the rubber at ease
  const SHOT = {
    box: { at: t => { const k = ss(t, 0, 5); return [[.35, 5.5, 13.5 + k * .8], [-.6, 3.5, -10], tall() ? 42 : 54]; } }, // where the opening leaves off
    coach: { who: 'coach', at: t => { const z = ss(t, 2.1, 2.4) * .6; return [[COACH.x - 4.2 + z, 5, COACH.z + 8.6 - z * 1.6], [COACH.x, tall() ? 3.9 : 4.95, COACH.z], tall() ? 30 : 42]; } },
    bat: { at: t => { const h = bone(S.hit, 'haL'); return [near(h, [-2.6 + t * .3, .3, 3.4]), h, 30]; } },
    glove: { stand: 1, at: t => { const h = bone(S.pit, 'haL'); return [near(h, [1.2 - t * .2, .5, 3]), h, 34]; } },
    mound: { stand: 1, at: t => { const h = bone(S.pit, 'cht'); return [near(h, [3.4 - t * .25, -2.4, 9.5 - t * .3]), near(h, [0, tall() ? .1 : .75, 0]), tall() ? 32 : 50]; } },
    scout: { who: 'scout', at: t => { const y = STAND.yaw, k = ss(t, 0, 2.6), d = 7.4 - k * 2.2, a = y - .35; return [[STAND.x + Math.sin(a) * d, STAND.y + 3.5, STAND.z + Math.cos(a) * d], [STAND.x, STAND.y + (tall() ? 2.95 : 2.35), STAND.z], tall() ? 34 : 52]; } },
  };
  const film = s => { shot = s; shotT = 0; S.cam = null; };

  let talkT = null; const txt = $('#txt'), box = $('#box');
  function talk(lines, then) { mode = 'talk'; deck(null); let i = 0, n = 0; const next = () => { if (i >= lines.length) { talkT = null; show(box, false); return then(); } n = 0; txt.textContent = ''; $('#next').classList.remove('on'); show(box, true); }; talkT = { step(dt) { const L = lines[i], a = n; if (n < L.length) { n = Math.min(L.length, n + dt * 34); if ((a | 0) !== (n | 0)) { txt.textContent = L.slice(0, n | 0); if (n >= L.length) { txt.textContent = L; $('#next').classList.add('on'); } } } }, tap() { const L = lines[i]; if (n < L.length) { n = L.length; txt.textContent = L; $('#next').classList.add('on'); } else { Sound.click(); i++; next(); } } }; next(); }
  let sayT = 0; function say(a, b = '', ms = 1300) { const e = $('#say'); e.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; e.append(s); } e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); sayT = S.clock + ms / 1000; }
  const cut = f => { $('#cut').classList.remove('off'); later(.1, () => { f(); later(.05, () => $('#cut').classList.add('off')); }); };
  function deck(kind) { $('#deck').classList.toggle('off', !kind); show($('#kit'), kind === 'pitch'); show($('#throw'), kind === 'pitch'); show($('#sit'), kind === 'hit'); show($('#juice'), kind === 'show'); }
  const NAMES = ['', 'At the plate', 'On the mound', 'Show off'];
  function hud() {
    const n = [0, SET.plate.mph.length, 3, SET.show.swings][round], l = round === 1 ? log.plate.map(x => x >= 8 ? 'c' : x >= 5 ? 'b' : 'a') : round === 2 ? log.mound.map(x => x >= 70 ? 'c' : 'a') : log.show.map(x => x ? 'c' : 'a'); $('#pips').innerHTML = Array.from({ length: n || 0 }, (_, i) => `<i class="${l[i] || (i === l.length ? 'now' : '')}"></i>`).join('');
    const hr = log.show.filter(Boolean).length; $('#nm').textContent = round === 2 && st && mode === 'play' ? `${bat.n}, ${st.balls}-${st.strikes}` : round === 3 ? `${NAMES[3]}: ${hr} gone` : NAMES[round] || ''; $('#jc i').style.width = juice + '%'; $('#pips').ariaLabel = `${l.length} of ${n}`;
    const j = $('#juice'), can = juice >= SET.cost; j.disabled = !can && !dose; j.setAttribute('aria-pressed', dose); j.innerHTML = dose ? 'Juiced<small>Tap to save it</small>' : can ? `Use Juice<small>${Math.floor(juice / SET.cost)} left. Farther, and easier to time</small>` : 'No Juice left<small>All you now</small>';
  }
  const earn = k => { const was = juice; juice = Math.min(100, juice + SET.earn[k]); if (juice > was) Sound.more(); hud(); };

  const hitting = () => round !== 2, STR = 1.65 * 94.4 / 93;
  function nextPitch() {
    p = out = cpu = tapAt = err = null; dose = false; skip = false; S.ballGone = false; show($('#mark'), false); show($('#tm'), false); shot = null; mode = 'play';
    if (hitting()) {
      S.idle('hit'); S.onBase([0, 0, 0], 0); phase = 'ready'; const n = log.plate.length; $('#hint').textContent = round === 1 ? (n < 2 ? 'Tap when the ring closes' : n === 4 ? 'Now he mixes in slow ones. Guess if you like' : '') : log.show.length < 1 ? 'Only home runs count' : ''; deck(round === 3 ? 'show' : 'hit'); show($('#sit'), round === 1 && n >= 4); later(round === 3 ? 1.5 : n ? 1 : 1.5, deliver);
    } else { S.idle('aim'); S.onBase([0, 0, 0], 0); phase = 'aim'; deck('pitch'); $('#hint').textContent = log.thrown < 2 ? 'Pick a pitch, drag the target, then press Pitch' : ''; }
    hud();
  }
  function deliver() {
    if (round === 1) { const i = log.plate.length, mph = SET.plate.mph[i] + (r() - .5) * 1.5, t = SET.plate.kinds[i]; p = D.pitch({ balls: 0, strikes: 0 }, r); for (let k = 0; k < 30 && (r() < SET.plate.strike) !== D.isStrike(p.x, p.y); k++) p = D.pitch({ balls: 0, strikes: 0 }, r); p.type = t; p.mph = mph - (t === 'FF' ? 0 : D.PITCHES[t].d); p.tough = -1 + i * .12; }
    else p = { type: 'FF', x: D.gs(r) * .22, y: 2.6 + D.gs(r) * .28, mph: SET.show.mph + r() * 3, tough: -1.5, move: 0 };
    S.start(p, STR); S.pitch(p); phase = 'windup'; if (round === 3) deck('show');
  }
  $('#throw').onclick = () => { if (phase !== 'aim' || mode !== 'play') return; Sound.click(); deck(null); S.start({ type, mph: SET.arm.mph[type] }, STR); S.look('throw'); phase = 'windup'; log.thrown++; if (log.thrown < 4) say('', 'Tap when the ring closes', 1500); };
  function letGo(e) {
    p = D.release({ type, ...aim, arm: SET.arm }, e, r); S.pitch(p); tapAt = 1; if (p.q === 'perfect') { log.perfect++; earn('perfect'); } say({ perfect: 'Perfect', good: 'Good', early: 'Early', late: 'Late', none: 'Hung it' }[p.q], '', 650);
    cpu = D.hitter(p, { balls: st.balls, strikes: st.strikes, past, ...Skills.theirs(bat), level: 1.3 + .1 * log.mound.length }, r); past.push({ type: p.type, x: p.x, y: p.y });
  }
  const throwOut = (e, a) => { const o = D.swing(e, { ...a, x: p.x * S.side, y: p.y, tough: p.tough, move: p.move }, r); if (o.sp !== undefined) o.sp *= S.side; return o; }; // worked out as a right-hander's, turned round for a left-hander
  function cpuSwing() { const e = cpu.err; out = cpu.miss ? { q: 'miss' } : throwOut(e, { ...cpu, hung: p.hung }); if (S.swing(e, out) === 'reach') { out = { q: 'miss' }; S.swing(e, out); } cpu = null; }
  function tap() {
    Sound.wake(); if (paused) return; if (mode === 'talk') return talkT && talkT.tap(); if (mode !== 'play') return; if (phase === 'done' || phase === 'play') { skip = true; return; }
    if (!hitting()) { if (phase === 'windup' && !tapAt && S.t > -1 && S.t < -.01) letGo(S.t - EXEC); return; }
    if ((phase !== 'windup' && phase !== 'flight') || S.sw || S.t < .12 || S.t > S.D + .12) return; const e = S.t - (S.D - Scene.LAG), sat = round === 1 && sit ? ((sit > 0) === D.isFast(p.type) ? 1 : -1) : 0; err = e;
    if (dose) { juice -= SET.cost; doses++; } const J = SET.juiced, b = dose ? { contact: J.contact, power: J.power, win: J.win } : round === 3 ? SET.swinging : { ...SET.bat, win: 1 }; out = throwOut(e, { ...b, sat, crush: 1 }); if (dose && out.ev && !out.foul) out.ev += J.ev; if (round === 3 && out.pure) out.la = 24 + (out.la - 24) * .55; // a man swinging only for the fence gets under it
    if (S.swing(e, out) === 'reach') { out = { q: 'miss', w: out.w }; S.swing(e, out); } Sound.pass(); show($('#ring'), false); deck(null);
    const w = out.w, span = w.foul * 1.25, pc = x => 50 + 50 * x / span; $('#tm u').style.cssText = `left:${pc(-w.fair)}%;right:${100 - pc(w.fair)}%`; $('#tm s').style.cssText = `left:${pc(-w.pure)}%;right:${100 - pc(w.pure)}%`; $('#tm b').style.left = c01(pc(e), 2, 98) + '%'; show($('#tm'), true); hud();
  }
  const when = e => e === null ? '' : Math.abs(e) < out.w.pure ? 'Right on time' : e < 0 ? 'Early' : 'Late', name = q => `${Math.round(q.mph)} mph ${D.PITCHES[q.type].n.toLowerCase()}`;
  S.on.runner = (e, b) => { const to = S.legs && S.legs.to; if ((e === 'bag' || e === 'touch') && b === to % 4) arrived = S.clock; };
  S.on.release = () => { phase = 'flight'; Sound.pass(); if (round === 1) deck(null); };
  S.on.mitt = () => { Sound.pop(); const missed = !!S.sw, strike = D.isStrike(p.x, p.y); S.last = { x: p.x, y: p.y }; $('#mark').className = strike ? 'ok' : ''; show($('#mark'), true); after({ kind: missed ? 'whiff' : strike ? 'strike' : 'ball' }); };
  S.on.contact = e => {
    phase = 'play'; arrived = 0; Sound.crack(e.ev); const b = e.ball, plan = Defense.plan(b, { F: S.crew.F, bases: [0, 0, 0], who: 1, speed: { bat: round === 2 ? Skills.legs(bat) : 50, hand: S.side < 0 ? 'L' : 'R', on: [50, 50, 50] }, outs: 0, foul: e.foul, r, pt: S.sw.tc }); e.res = plan; if (hitting()) plan.bat = null; // he stays in the box and hits the next one
    S.field(plan); const far = b.hr ? b.hr.d + 12 : b.land ? b.land.d : 0, foul = plan.q === 'foul', end = hitting() ? Math.min(plan.end, b.hr ? 4.6 : foul ? 1.5 : 3.6) : plan.end; later(.9, () => show($('#tm'), false)); const go = () => after(foul ? { kind: 'foul' } : { kind: 'play', res: plan, ev: e.ev, la: e.la, far, hr: !!b.hr }), t0 = S.clock, wait = () => S.clock - t0 >= end || skip && S.clock - t0 > .8 ? go() : later(.05, wait); wait();
  };

  function after(ev) {
    phase = 'done'; skip = false; let title, sub = '', wait = 1.4, good = false, next = nextPitch;
    if (round === 1) {
      let v = 0; const solid = ev.kind === 'play' && ev.ev >= 90 && ev.la > -4 && ev.la < 48; if (ev.kind === 'play') { v = ev.hr || ev.ev >= 101 && solid ? 10 : solid ? 8 : 5; earn(v === 10 ? 'crushed' : v === 8 ? 'solid' : 'contact'); title = ev.hr ? 'Gone' : v === 10 ? 'Crushed' : v === 8 ? 'Solid' : 'In play'; sub = `${Math.round(ev.ev)} mph${ev.far > 120 ? `, ${Math.round(ev.far)} ft` : ''}`; log.best = Math.max(log.best, ev.ev); good = v >= 8; }
      else if (ev.kind === 'foul') { v = 2.5; earn('foul'); title = 'Foul'; sub = when(err); } else if (ev.kind === 'ball') { v = 4; title = 'Good eye'; sub = name(p); } else { title = ev.kind === 'whiff' ? 'Missed' : 'Watched it'; sub = ev.kind === 'whiff' ? when(err) : name(p); }
      log.plate.push(v); if (log.plate.length >= SET.plate.mph.length) next = toMound;
    } else if (round === 2) {
      if (ev.kind !== 'ball') log.strikes++; const o = D.apply(st, ev); title = o.title; sub = o.sub || (ev.kind === 'play' ? `${Math.round(ev.ev)} mph off the bat` : name(p)); wait = o.over ? 1.9 : 1.3; good = o.over ? st.outs > 0 : ev.kind !== 'ball';
      if (o.over) { const v = o.k ? 100 : st.outs ? 70 : o.hit === 1 ? 40 : o.hit === 4 ? 0 : o.hit ? 20 : 28; if (o.k) earn('k'); else if (st.outs) earn('out'); log.mound.push(v); next = log.mound.length >= 3 ? toShow : () => hitter(log.mound.length); }
      if (o.hit) { const t0 = S.clock, most = [0, 4, 6, 8, 3][o.hit], n2 = next; next = () => S.clock - t0 > most || skip || arrived ? cut(n2) : later(.05, next); say(title, sub, 1900); hud(); Sound.bad(); return later(wait, next); }
    } else {
      if (ev.kind === 'ball' || ev.kind === 'strike') { title = 'Let it go'; sub = 'Doesn\'t count'; wait = 1; } else { const hr = ev.kind === 'play' && ev.hr; log.show.push(hr ? 1 : 0); good = hr; title = hr ? ['Gone', 'Way gone', 'Not coming back', 'See you'][Math.min(3, Math.max(0, Math.floor((ev.far - 395) / 22)))] : ev.kind === 'play' ? 'Stayed in' : ev.kind === 'foul' ? 'Foul' : 'Missed'; sub = ev.kind === 'play' ? `${Math.round(ev.far)} ft` : when(err); if (hr) { log.far = Math.max(log.far, ev.far); S.S.shake = S.calm ? 0 : .12; } if (log.show.length >= SET.show.swings) next = grades; }
      if (doses > SET.safe && !noted) { noted = true; const n = next; next = () => cut(() => { film(SHOT.scout); Sound.hold(); show($('#top'), false); talk(SAY.seen, () => { cut(() => { show($('#top'), true); n(); }); }); }); say(title, sub, wait * 1000); return good ? (Sound.steal(3), later(wait, next)) : later(wait, next); }
    }
    hud(); say(title, sub, wait * 1000); good ? (title === 'Solid' ? Sound.deal(1) : Sound.steal(3)) : ev.kind === 'foul' || round === 2 && !(st.outs) && ev.kind !== 'play' ? Sound.tick(round === 2) : Sound.bad(); const t0 = S.clock, w = () => S.clock - t0 > wait || skip && S.clock - t0 > .45 ? cut(next) : later(.05, w); w();
  }

  const batter = m => { if (S.hit !== m) S.hit.g.visible = false; S.hit = m; S.crew.more = [m, ...S.men]; m.g.visible = true; S.blend = {}; S.hitPose = null; S.sway = 0; };
  function side(mine) { // mine: the slugger is on the mound
    batter(mine ? foeHit : me.hit); S.crew.F.P.R = mine ? me.pit : foePit; (mine ? foePit : me.pit).g.visible = false; S.dress(!mine, mine ? B : A, mine ? A : B); S.up(mine ? { ...SET.foes[0], look: SET.foes[0].look } : { r: [70, 70, 70, 60, 50], look: [73, 215, 3] }, mine || bats === 'R' ? 'R' : 'L'); if (mine) paintOn(me.pit); else paintOn(me.hit); S.grip(); S.idle('hit'); S.onBase([0, 0, 0], 0);
  }
  const mine0 = () => { try { const m = JSON.parse(localStorage.getItem('slugger-me')); if (m && m.bats) return bats = m.bats; } catch (e) { } return null; }; mine0();
  function begin() { mine0(); log = fresh(); juice = doses = 0; noted = dose = false; res = null; past = []; round = 1; sit = 0; press(); show($('#card'), false); $('#card').className = ''; waits = []; side(false); film(SHOT.box); show($('#top'), true); hud(); later(.1, () => $('#cut').classList.add('off')); later(1.1, () => cut(() => { film(SHOT.coach); if (mine0()) return talk([SAY.sides[bats], ...SAY.one], () => cut(nextPitch)); talk(SAY.side, () => card('<h1>Which side do you hit from?</h1><div class="three"><button data-a="L">Left</button><button class="main" data-a="R">Right</button><button data-a="S">Both</button></div><p>Both means you always bat from the side the pitcher hates. You can change this in the clubhouse.</p>', Object.fromEntries(['L', 'R', 'S'].map(k => [k, () => { bats = k; show($('#card'), false); $('#card').className = ''; show($('#top'), true); side(false); film(SHOT.coach); talk([SAY.sides[k], ...SAY.one], () => cut(nextPitch)); }])))); })); mode = 'film'; }
  function toMound() { round = 2; mode = 'film'; deck(null); show($('#mark'), false); film(SHOT.bat); hud(); Sound.pass(); later(.8, () => cut(() => { side(true); film(SHOT.glove); Sound.pop(); later(.35, () => Sound.pop()); later(1, () => cut(() => { film(SHOT.mound); talk(SAY.two, () => cut(() => hitter(0))); })); })); }
  function hitter(i) { st = { balls: 0, strikes: 0, outs: 0, bases: [0, 0, 0], runs: 0 }; bat = SET.foes[i]; past = past.slice(-2); S.up(bat, 'R'); foeHit.mats[0].uniforms.map.value = foeHit.skins[i]; Defense.clock(Skills.legs(bat), 'R'); nextPitch(); say(bat.n, `${i + 1} of 3`, 1300); }
  function toShow() { round = 3; mode = 'film'; side(false); film(SHOT.coach); hud(); talk(SAY.three, () => cut(nextPitch)); }

  const LET = [[93, 'A+'], [85, 'A'], [77, 'A-'], [69, 'B+'], [61, 'B'], [53, 'B-'], [45, 'C+'], [37, 'C'], [29, 'C-'], [19, 'D'], [-1, 'F']], letter = v => LET.find(l => v >= l[0])[1];
  function score() { const n = SET.plate.mph.length, hr = log.show.filter(Boolean).length, hit = 50 * Math.min(1, log.plate.reduce((a, b) => a + b, 0) / n / 7.5) + 50 * Math.min(1, hr / 6) ** .8, pit = .78 * log.mound.reduce((a, b) => a + b, 0) / 3 + 22 * (.5 * c01(log.strikes / Math.max(1, log.thrown) / .7) + .5 * c01(log.perfect / Math.max(1, log.thrown) / .4)), q = .65 * Math.max(hit, pit) + .35 * Math.min(hit, pit); return { hr, hit, pit, q, any: q >= SET.any }; }
  const KEY = 'slugger-tryout', keep = o => { o.signed = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), card = (html, wire, cls = '') => { mode = 'card'; phase = 'none'; deck(null); show($('#top'), false); const c = $('#card'); c.className = cls; c.firstElementChild.innerHTML = html; c.scrollTop = 0; show(c, true); for (const k in wire) c.querySelector(`[data-a="${k}"]`).onclick = () => { Sound.wake(); Sound.click(); wire[k](); }; };
  function grades() {
    res = score(); film(SHOT.coach); show($('#top'), false); const line = SAY.done.filter(l => res.q >= l[1]).pop()[0];
    talk([line], () => card(`<h1>Coach's report</h1><div class="gr"><div><span>Hitting</span><b>${letter(res.hit)}</b><span>${log.plate.filter(x => x >= 8).length} of ${log.plate.length} hit hard, ${res.hr} home run${res.hr === 1 ? '' : 's'}</span></div><div><span>Pitching</span><b>${letter(res.pit)}</b><span>${log.mound.filter(x => x >= 70).length} of 3 retired, ${log.mound.filter(x => x === 100).length} struck out</span></div></div>${noted ? '<p class="note">A man in the stands wrote something down.</p>' : ''}<p>${res.any ? 'Everybody called. Pick any team you want.' : 'Three teams called.'}</p><button class="main" data-a="go">${res.any ? 'Pick your team' : 'See who called'}</button><button data-a="again">Try out again</button>`, { go: pick, again: () => cut(begin) }));
  }
  function pick() {
    if (!res.offers) { const top = SET.tiers.find(t => res.q >= t[0])[1], l = clubs.filter(c => c.rank > (res.any ? 0 : top - 9) && c.rank <= (res.any ? 30 : top)); res.offers = res.any ? clubs.slice().sort((a, b) => (a.city + a.name).localeCompare(b.city + b.name)) : l.sort(() => r() - .5).slice(0, 3).sort((a, b) => a.rank - b.rank); }
    const good = k => k <= 6 ? 'Contender' : k <= 14 ? 'Good team' : k <= 22 ? 'Middle of the pack' : 'Needs help'; card(`<h1>${res.any ? 'Pick your team' : 'Three teams called'}</h1><div class="clubs">${res.offers.map((c, i) => `<button data-a="t${i}" style="--c:#${esc(c.main)}">${esc(c.city)} ${esc(c.name)}<small>${good(c.rank)}</small></button>`).join('')}</div><button data-a="again">Try out again</button>`, { ...Object.fromEntries(res.offers.map((c, i) => ['t' + i, () => signed(c)])), again: () => cut(begin) }, 'pick');
  }
  function signed(c) { keep({ v: 1, team: c.id, bats, hit: Math.round(res.hit), pitch: Math.round(res.pit), quality: Math.round(res.q), doses, noted }); Sound.win(); card(`<h1>Welcome to the ${esc(c.name)}</h1><p>You signed with ${esc(c.city)}. Your locker is waiting.</p>${noted ? '<p class="note">So does somebody\'s file on you.</p>' : ''}${parent !== self ? '<button class="main" data-a="club">Go to the clubhouse</button>' : ''}<button data-a="again">Try out again</button>${parent !== self ? '<button data-a="open">Watch the opening</button>' : ''}`, { again: () => cut(begin), ...(parent !== self ? { club: () => parent.postMessage('slugger-clubhouse', '*'), open: () => parent.postMessage('slugger-opening', '*') } : {}) }); }

  const press = () => { document.querySelectorAll('#sit button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === sit)); document.querySelectorAll('#kit button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === type)); };
  document.querySelectorAll('#sit button').forEach(b => b.onclick = () => { Sound.click(); sit = sit === +b.dataset.v ? 0 : +b.dataset.v; press(); }); $('#kit').innerHTML = SET.arm.kit.map(k => `<button data-v="${k}">${D.PITCHES[k].n}<small>${SET.arm.mph[k]}</small></button>`).join(''); document.querySelectorAll('#kit button').forEach(b => b.onclick = () => { Sound.click(); type = b.dataset.v; press(); });
  $('#juice').onclick = () => { if (mode !== 'play' || round !== 3 || S.sw || (!dose && juice < SET.cost)) return; Sound.wake(); dose = !dose; dose ? Sound.star() : Sound.click(); hud(); };
  let drag = null; const W = $('#view'), put = (x, y) => { aim.x = c01(x, -1.4, 1.4); aim.y = c01(y, .9, 4.2); }, pxFt = () => Math.abs(S.project(0, 3.5, -1.4)[1] - S.project(0, 2.5, -1.4)[1]);
  W.addEventListener('pointerdown', e => { e.preventDefault(); if (phase === 'aim' && mode === 'play' && !paused) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: { ...aim }, far: 0 }; Sound.wake(); } else tap(); });
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = pxFt(); drag.far = Math.max(drag.far, Math.hypot(dx, dy)); put(drag.a.x - dx / k, drag.a.y - dy / k); });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (!drag || e.pointerId !== drag.id) return; if (drag.far < 8 && k === 'pointerup') { const a = S.project(0, 2.55, -1.4), f = pxFt(), x = -(e.clientX - a[0]) / f, y = 2.55 - (e.clientY - a[1]) / f; if (Math.abs(x) < 1.7 && y > .6 && y < 4.6) put(x, y); } drag = null; });
  addEventListener('keydown', e => { if (e.repeat || e.target.closest && e.target.closest('button') && e.code !== 'Escape') return; if (e.code === 'Space') { e.preventDefault(); phase === 'aim' && mode === 'play' ? $('#throw').click() : tap(); } if (e.code === 'KeyJ') $('#juice').click(); if (e.code === 'Escape') pause(!paused); const d = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.code]; if (d && phase === 'aim') put(aim.x + d[0], aim.y + d[1]); }); W.addEventListener('contextmenu', e => e.preventDefault());
  const frames = [], smooth = () => { if (frames.length < 60) return ''; const a = frames.slice().sort((x, y) => x - y); return `${Math.round(1000 / (a.reduce((x, y) => x + y) / a.length))} frames a second`; };
  function pause(on) { if (on === paused || on && !['play', 'film', 'talk'].includes(mode)) return; paused = on; const c = $('#card'); if (!on) return show(c, false); c.className = ''; c.firstElementChild.innerHTML = `<h1>Paused</h1><p>${smooth()}</p><button class="main" data-a="go">Keep playing</button><div class="two"><button data-a="snd">Sound and music</button><button data-a="re">Start over</button></div>${parent !== self ? '<button data-a="open">Watch the opening</button>' : ''}${self.name === 'slugger' ? '<button data-a="debug">Send notes</button>' : ''}`; show(c, true); const on1 = (k, f) => { c.querySelector(`[data-a="${k}"]`).onclick = f; }; on1('go', () => pause(false)); if (parent !== self) on1('open', () => parent.postMessage('slugger-opening', '*')); if (self.name === 'slugger') on1('debug', () => parent.postMessage('slugger-debug', '*')); on1('snd', e => { Sound.panel(); }); on1('re', () => { paused = false; cut(begin); }); }
  $('#pause').onclick = () => pause(true); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

  const place = (el, x, y, k = 1) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(3)})`; };
  function overlay() {
    const on = mode === 'play' && !shot && phase !== 'play' && !S.play, z = $('#zone'), sp = $('#spot'), rg = $('#ring'); show(z, on); if (on) { const a = S.project(-D.ZONE.x, D.ZONE.hi, -1.4), b = S.project(D.ZONE.x, D.ZONE.lo, -1.4), x = Math.min(a[0], b[0]); z.style.width = Math.abs(b[0] - a[0]) + 'px'; z.style.height = b[1] - a[1] + 'px'; z.style.transform = `translate(${x}px,${a[1]}px)`; z.style.opacity = S.t > S.D - .1 && S.sw ? .35 : 1; }
    const aiming = on && round === 2 && (phase === 'aim' || phase === 'windup'); show(sp, aiming); if (aiming) { const a = S.project(aim.x, aim.y, -1.4); place(sp, a[0], a[1], phase === 'aim' ? 1 : .62); }
    rg.classList.toggle('juiced', dose); if (aiming && phase === 'windup' && !tapAt && S.t > -1) { const a = S.project(aim.x, aim.y, -1.4), u = (EXEC - S.t) / .84; show(rg, true); place(rg, a[0], a[1], .2 + Math.max(0, u) * 1.5); rg.classList.toggle('hot', Math.abs(S.t - EXEC) < .05); }
    else if (on && hitting() && phase === 'flight' && !S.sw && p) { const T = S.D - Scene.LAG, sat = round === 1 && sit ? ((sit > 0) === D.isFast(p.type) ? 1 : -1) : 0, from = sat > 0 ? .06 : sat < 0 ? 9 : round === 3 ? .15 : SET.look, a = S.project(p.x, p.y, -1.4); show(rg, S.t / S.D > from && S.t < T + .05); place(rg, a[0], a[1], .3 + Math.max(0, (T - S.t) / T) * 1.5); rg.classList.toggle('hot', Math.abs(S.t - T) < .035); } else show(rg, false);
    if (on && S.last && !$('#mark').hidden) { const a = S.project(S.last.x, S.last.y, -1.4); place($('#mark'), a[0], a[1]); } else if (!on) show($('#mark'), false);
  }
  let last = 0, slow = 0;
  function step(dt) {
    if (paused) return; for (let i = 0; i < waits.length; i++) if (S.clock >= waits[i][0]) { const [, f] = waits.splice(i--, 1)[0]; f(); } if (talkT) talkT.step(dt);
    if (mode === 'play' && phase === 'windup' && round === 2 && !tapAt && S.t + dt >= -.012) letGo(null); if (mode === 'play' && round === 2 && cpu && cpu.swing && !S.sw && S.t + dt >= S.D - Scene.LAG + cpu.err) cpuSwing();
    const to = dose || round === 3 && S.sw && S.play && doses && dose ? 1 : 0; if (swell !== to) { swell += Math.sign(to - swell) * Math.min(Math.abs(to - swell), dt * 5); me.hit.own.build = ME.build + .45 * swell; Build.wear(me.hit, me.hit.own); } // he swells up with a dose, and it doesn't last
    extras(); S.step(dt); if (sayT && S.clock > sayT) { $('#say').classList.remove('go'); sayT = 0; } overlay();
  }
  function frame(t) { requestAnimationFrame(frame); if (self.HOLD) return; const ms = t - last; last = t; step(Math.min(.05, ms / 1000)); if (mode === 'play' && !paused && ms < 400) { frames.push(ms); if (frames.length > 900) frames.shift(); slow = ms > 21 ? slow + 1 : Math.max(0, slow - .5); if (slow > 50 && S.S.lines > 430) { S.S.lines = S.S.lines > 600 ? 580 : 430; S.S.fit(); slow = 0; } } }
  (async () => {
    await Who.load(); const [, d] = await Promise.all([S.load(k => $('#load i').style.setProperty('--p', k * .9)), fetch('tex/tryout.json').then(q => q.json()), font.load().then(f => document.fonts.add(f)), P.Man.load('civ')]); await Field.load('tex/opening_clips.json'); Skills.use(d.avg); clubs = d.teams;
    const club = (id, kit, bats) => ({ id, city: '', name: '', kit, bats: bats.map(b => ({ ...b })), sp: [], rp: [], pitcher: { t: 'R', b: 'R', pos: 'P', n: 'Pitcher', r: [60, 60, 60, 70], look: [74, 205, 4], a: [['FF', 90, 60], ['CH', 80, 40]] } }); A = club('SLG', { ...PRO, num: '8' }, d.squads[0]); B = club('TRY', { ...FOE, num: '12' }, d.squads[1]);
    await S.clubs(A, B); cast(); side(false); step(.016); $('#load').remove(); self.X = { clear() { waits = []; talkT = null; show(box, false); }, S, SET, SHOT, step, tap, begin, toMound, toShow, grades, pick, film, hitter, side, talk, score, set: o => { if (o.juice !== undefined) juice = o.juice; if (o.round) round = o.round; if (o.log) log = o.log; if (o.dose !== undefined) dose = o.dose; hud(); }, get s() { return { mode, round, phase, log, juice, doses, noted, st, p, out, res, shot, err }; } }; begin(); { // the debug menu's jumps, with a middling day filled in for the rounds skipped
      const w = location.hash.slice(1), day = { plate: [7, 9, 5, 8, 6, 9, 4, 8], mound: [100, 70, 40], show: [1, 0, 1, 0, 1, 1, 0, 0, 1, 0], strikes: 9, thrown: 14, perfect: 3, best: 418, far: 418 }, past1 = n => { waits = []; later(.1, () => $('#cut').classList.add('off')); juice = Math.max(juice, 60); log.plate = day.plate.slice(); if (n > 1) Object.assign(log, { mound: day.mound.slice(), strikes: 9, thrown: 14, perfect: 3 }); if (n > 2) Object.assign(log, { show: day.show.slice(), best: 418, far: 418 }); };
      if (w === 'plate') { waits = []; later(.1, () => $('#cut').classList.add('off')); cut(nextPitch); } else if (w === 'mound') { past1(1); round = 2; side(true); hud(); cut(() => hitter(0)); } else if (w === 'show') { past1(2); toShow(); } else if (w === 'report') { past1(3); round = 3; grades(); } else if (w === 'pick') { past1(3); round = 3; res = score(); film(SHOT.coach); pick(); } }
    last = performance.now(); requestAnimationFrame(frame); document.documentElement.dataset.ready = 1;
  })().catch(e => { console.error(e); const l = $('#load span'); if (l) l.textContent = 'This could not load. Please reload the page.'; });
}
