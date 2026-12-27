(function (root) {
  const at = document.currentScript && document.currentScript.src || location.href, DIR = new URL(/\/js\//.test(at) ? '../snd/' : 'snd/', at).href;
  const PAGE = (location.pathname.match(/(\w+)\.html$/) || [0, 'index'])[1];
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const TAKES = { bat0: 4, bat75: 4, bat90: 4, bat100: 4, batfire: 4, bat110: 4, glove: 5, swing: 3, batdrop: 2, punch: 4, kick: 4, grunt: 3, effort: 4, stephall: 5, runhall: 5, stepdirt: 5, locker: 2, switch: 2, click: 3, cash: 2, chips: 3, tablebounce: 3 };
  const LEVEL = { bat0: 1.3, glove: .9, swing: .7, pitch: .5, punch: .8, kick: .8, grunt: .5, effort: .5, stephall: 1.6, runhall: 1.5, stepdirt: 1.8, click: 1.2, homer: .62, cheer: .5, rise: .5, clap: .9, groan: .6, boo: .55, whistle: .4, locker: .6, door: .7, cash: .6, chime: .8, paddle: 1.1, tablebounce: 1 };
  const ALIAS = { 'pong-paddle': ['paddle', 0], 'pong-bounce': ['tablebounce', 0], 'pong-net': ['tablebounce', 1400] };
  const CROWD = { homer: 1, cheer: 1, rise: 1, groan: 1, boo: 1, clap: 1 };
  const SCENES = {
    title: { song: ['title', .8], ready: ['click'] },
    opening: { bed: ['field', .8], song: ['opening', .45], ready: ['stepdirt', 'click'] },
    tryout: { bed: ['field', 1], ready: ['bat0', 'bat75', 'bat90', 'bat100', 'batfire', 'bat110', 'glove', 'swing', 'pitch', 'clap', 'batdrop', 'click'] },
    park: { bed: ['park', 1], ready: ['bat0', 'bat75', 'bat90', 'bat100', 'batfire', 'bat110', 'glove', 'swing', 'pitch', 'homer', 'cheer', 'rise', 'groan', 'clap', 'click', 'slide'] },
    club: { bed: ['hum', .8], radio: 'club', ready: ['stephall', 'runhall', 'locker', 'door', 'click', 'switch', 'cash', 'punch', 'grunt', 'fall', 'swing', 'whistle', 'paddle', 'tablebounce'] },
    brawl: { bed: ['mob', .9], song: ['brawl', .5], ready: ['punch', 'kick', 'grunt', 'effort', 'fall', 'fallslide', 'swing', 'whistle', 'boo', 'homer', 'click'] },
    plane: { bed: ['plane', 1], song: ['plane', .35], ready: ['carddeal', 'cardflip', 'shuffle', 'chips', 'chime', 'click'] },
    quiet: { ready: ['click'] }
  };
  const HOME = { index: 'title', game: 'park', tryout: 'tryout', brawl: 'brawl', clubhouse: 'club', plane: 'plane' };
  const S = { away: false }, mix = Object.assign({ on: true, music: .7, fx: 1, crowd: .9 }, get('slugger-mix', {}));
  if (get('slugger-sound', true) === false) mix.on = false;
  let ctx, master, bus = {}, buf = {}, wait = {}, last = {}, live = {}, now = null, asked = null, dead = false;

  let out = null, lent = null; const host = () => { try { return root.name === 'slugger' && root.parent !== root && root.parent.Sound && root.parent.Sound.lend ? root.parent.Sound.lend() : null; } catch (e) { return null; } };
  S.unplug = () => { if (lent) { lent.disconnect(); lent = null; } }; S.lend = () => { if (!ctx) return null; S.unplug(); lent = ctx.createGain(); lent.connect(ctx.destination); return { ctx, out: lent }; };
  function build() {
    const h = host(); if (h) { ctx = h.ctx; out = h.out; } else ctx = new (root.AudioContext || root.webkitAudioContext)();
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .16;
    master = ctx.createGain(); master.gain.value = mix.on ? .85 : 0; lim.connect(master); master.connect(out || ctx.destination);
    for (const k of ['music', 'fx', 'crowd', 'bed']) { bus[k] = ctx.createGain(); bus[k].connect(lim); }
    level();
  }
  const ramp = (p, v, t = .08) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, t); };
  function level() { if (!ctx) return; ramp(master.gain, mix.on ? .85 : 0, .04); ramp(bus.music.gain, mix.music); ramp(bus.fx.gain, mix.fx); ramp(bus.crowd.gain, mix.crowd); ramp(bus.bed.gain, mix.crowd); }

  function load(f) {
    if (buf[f]) return Promise.resolve(buf[f]);
    return wait[f] = wait[f] || fetch(DIR + f + '.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((y, n) => ctx.decodeAudioData(b, y, n))).then(b => { delete wait[f]; return buf[f] = b; }).catch(e => { delete wait[f]; throw e; });
  }
  const files = n => TAKES[n] ? Array.from({ length: TAKES[n] }, (_, i) => n + (i + 1)) : [n];
  const take = n => { const c = TAKES[n]; if (!c) return n; let i; do i = 1 + Math.floor(Math.random() * c); while (i === last[n]); last[n] = i; return n + i; };

  S.play = (n, o = {}) => {
    if (typeof o === 'number') o = { vol: o }; if (ALIAS[n]) { o = Object.assign({ low: ALIAS[n][1] }, o); n = ALIAS[n][0]; }
    if (!ctx || !mix.on || ctx.state !== 'running') return null;
    const f = o.take ? n + (TAKES[n] ? o.take : '') : take(n), asked = ctx.currentTime;
    const go = b => {
      const late = ctx.currentTime - asked; if (!mix.on || late > (CROWD[n] ? 1.5 : .3)) return null;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = o.rate || (CROWD[n] ? 1 : .97 + Math.random() * .06); g.gain.value = (o.vol == null ? 1 : o.vol) * (LEVEL[n] || 1);
      let q = s; if (o.low) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.low; q.connect(l); q = l; } if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; q.connect(p); q = p; }
      q.connect(g); if (o.loud) g.gain.value *= mix.fx; g.connect(CROWD[n] ? bus.crowd : o.loud ? master : bus.fx); s.start(asked + Math.max(late, o.at || 0)); return { s, g };
    };
    if (buf[f]) return go(buf[f]);
    load(f).then(go).catch(() => { }); return null;
  };

  function loop(f, len, to, vol, fade, from = 0) {
    const h = { stop() { h.off = 1; if (h.g) { const t = ctx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, .25); h.s.stop(t + 1.4); } } };
    load(f).then(b => { if (h.off) { delete buf[f]; return; } const s = h.s = ctx.createBufferSource(), g = h.g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + len; g.gain.value = 0; s.connect(g); g.connect(to); s.start(0, .15 + from); h.t0 = ctx.currentTime - from; g.gain.setTargetAtTime(vol, ctx.currentTime, fade || .5); delete buf[f]; }).catch(() => { });
    return h;
  }
  let place = get('slugger-radio', {}); const GAP = 120;
  const back = (k, len) => { const p = place[k]; if (!p) return 0; const gone = (Date.now() - p.t) / 1000; return (p.at + (gone > 0 && gone < GAP ? gone : 0)) % len; };
  const keep = () => { if (!ctx) return; if (live.song && live.song.t0 != null && ctx.state === 'running') { const L = LEN['music_' + live.song.id]; place[live.song.id] = { at: (ctx.currentTime - live.song.t0) % L, t: Date.now() }; } if (air) place[air.k] = { i: air.i, at: Math.max(0, spot()), t: Date.now() }; put('slugger-radio', place); };

  const SONGS = {"club": [271.64, 156.687, 175.587, 178.268, 179.873], "hall": [182.491, 112.561, 146.137, 126.855], "spy": [139.686]}, PIECE = 40, SOUND = { club: .7, hall: .65, spy: .5 };
  let air = null, aired = null, muffle = 1;
  const spot = () => ctx.currentTime - air.t0;
  function chain(k) {
    const inn = ctx.createGain(), out = ctx.createGain(), f = (t, hz, g) => { const b = ctx.createBiquadFilter(); b.type = t; b.frequency.value = hz; if (g) b.gain.value = g; return b; }; out.gain.value = 0; out.connect(bus.music);
    if (k === 'spy') { inn.connect(out); return { inn, out }; }
    const lo = f('highpass', k === 'club' ? 130 : 330), mid = f('peaking', k === 'club' ? 1300 : 1900, 3), hi = f('lowpass', k === 'club' ? 6500 : 3900); inn.connect(lo); lo.connect(mid); mid.connect(hi); hi.connect(out);
    if (k === 'hall') { const d = ctx.createDelay(.5), g = ctx.createGain(); d.delayTime.value = .11; g.gain.value = .28; hi.connect(d); d.connect(g); g.connect(d); g.connect(out); }
    return { inn, out, hi };
  }
  function tune(k) {
    if (!ctx || (air ? air.k : null) === k) return; keep();
    if (air) { const o = air, t = ctx.currentTime; o.off = 1; clearInterval(o.tick); o.c.out.gain.cancelScheduledValues(t); o.c.out.gain.setTargetAtTime(0, t, .45); setTimeout(() => { o.src.forEach(s => { try { s.stop(); } catch (e) { } }); o.c.out.disconnect(); }, 2600); air = null; }
    if (!k || !SONGS[k]) return;
    const p = place[k] || { i: 0, at: 0, t: 0 }, gone = (Date.now() - p.t) / 1000; let i = p.i % SONGS[k].length, at = p.at + (gone > 0 && gone < GAP ? gone : 0); while (at >= SONGS[k][i]) { at -= SONGS[k][i]; i = (i + 1) % SONGS[k].length; }
    const a = air = { k, i, t0: ctx.currentTime - at, c: chain(k), src: [], next: null, busy: 0 }; tone(); a.next = { i, n: Math.floor(at / PIECE), from: at % PIECE, first: 1 }; feed(a); a.tick = setInterval(() => { feed(a); if (ctx.state === 'running') keep(); }, 1000);
  }
  function feed(a) {
    if (a.off || a.busy || !a.next || ctx.state !== 'running' || !(a.next.first || a.end - ctx.currentTime < 10)) return; const q = a.next, song = SONGS[a.k][q.i], f = `r_${a.k}${q.i}_${q.n}`; a.busy = 1;
    load(f).then(b => {
      delete buf[f]; a.busy = 0; if (a.off) return; const now = ctx.currentTime, len = Math.min(PIECE, song - q.n * PIECE) - q.from, t = q.first ? now + .03 : Math.max(a.end, now + .03), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.connect(g); g.connect(a.c.inn);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .02); g.gain.setValueAtTime(1, t + len); g.gain.linearRampToValueAtTime(0, t + len + .02); s.start(t, .25 + q.from, len + .03); a.src = a.src.slice(-2).concat(s); a.end = t + len;
      const start = t - q.n * PIECE - q.from, i = q.i; setTimeout(() => { if (!a.off) { a.i = i; a.t0 = start; } }, Math.max(0, (t - now) * 1000));
      if (q.first) { a.i = i; a.t0 = start; a.c.out.gain.setTargetAtTime(SOUND[a.k] * muffle, now, .5); }
      const more = (q.n + 1) * PIECE < song - .01; a.next = more ? { i, n: q.n + 1, from: 0 } : { i: (i + 1) % SONGS[a.k].length, n: 0, from: 0 };
    }).catch(() => { a.busy = 0; a.miss = (a.miss || 0) + 1; if (a.miss > 5) { a.miss = 0; a.next = { i: (q.i + 1) % SONGS[a.k].length, n: 0, from: 0, first: 1 }; } });
  }
  function tone() { if (!air || !air.c.hi || air.k !== 'club') return; air.c.hi.frequency.setTargetAtTime(muffle < 1 ? 1100 : 6500, ctx.currentTime, .3); if (air.end) ramp(air.c.out.gain, SOUND.club * muffle, .3); }
  root.addEventListener('pagehide', () => { keep(); if (!out) return; out.disconnect(); for (const q of [...Object.values(live).map(h => h.s), ...(air ? air.src : [])]) try { q.stop(); } catch (e) { } });
  const LEN = {"park_loop": 28, "field_loop": 24, "mob_loop": 18, "gym_loop": 24, "hum_loop": 12, "plane_loop": 16, "drill_loop": 3.2, "breath_loop": 11.56, "music_title": 70.82086, "music_club": 80.01197, "music_club2": 77.53846, "music_plane": 76.8, "music_sneak": 69.81814, "music_brawl": 54.4, "music_work": 66.20612, "music_opening": 67.09678, "music_season": 59.38163, "music_win": 68.92306};
  S.scene = n => {
    asked = n; if (!ctx || ctx.state !== 'running' || dead || now === n || !SCENES[n]) return; now = n; const c = SCENES[n];
    for (const k of ['bed', 'song']) { const want = c[k] ? c[k][0] : ''; if (live[k] && live[k].id === want) { if (live[k].g) ramp(live[k].g.gain, c[k][1], .4); continue; } if (live[k]) live[k].stop(); delete live[k]; if (want) { live[k] = k === 'bed' ? loop(want + '_loop', LEN[want + '_loop'], bus.bed, c[k][1]) : loop('music_' + want, LEN['music_' + want], bus.music, c[k][1], .8, back(want, LEN['music_' + want])); live[k].id = want; } }
    if (!c.radio) tune(null); else tune(aired || c.radio);
    c.ready.forEach(r => files(r).forEach(f => load(f).catch(() => { })));
  };
  S.tension = v => { if (ctx && live.bed && live.bed.g && now === 'park') ramp(live.bed.g.gain, .8 + 1.3 * Math.max(0, Math.min(1, v)), 1.2); };

  let cheerG = null;
  S.crowd = (k, o = {}) => {
    if (S.away && !o.plain) k = { homer: 'groan', cheer: 'groan', rise: 'groan', hit: 'groan', clap: '', groan: 'cheer', out: 'clap' }[k] === undefined ? k : { homer: 'groan', cheer: 'groan', rise: 'groan', hit: 'groan', clap: '', groan: 'cheer', out: 'clap' }[k];
    k = { hit: 'rise', out: 'groan' }[k] || k; if (!k || !ctx) return;
    if (cheerG) { try { cheerG.g.gain.setTargetAtTime(0, ctx.currentTime, .35); } catch (e) { } }
    cheerG = S.play(k, o);
    if (k === 'homer') { S.play('cheer', { at: 2.2, vol: .5 }); if (live.song) duck(); }
  };
  function duck() { ramp(bus.music.gain, mix.music * .4, .2); setTimeout(() => ctx && ramp(bus.music.gain, mix.music, 1), 6000); }

  S.wake = () => {
    try {
      if (dead) return; if (!ctx) build();
      const ok = () => { if (ctx.state === 'running' && !dead) S.scene(asked || HOME[PAGE] || 'quiet'); };
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.then) p.then(ok, () => { }); } else ok();
    } catch (e) { }
  };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { keep(); ctx.suspend(); } else S.wake(); });
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) root.addEventListener(e, () => { if (!ctx || ctx.state !== 'running') S.wake(); }, { capture: true, passive: true });
  S.stop = () => { keep(); tune(null); for (const k in live) live[k].stop(); live = {}; now = null; asked = 'quiet'; };

  Object.defineProperty(S, 'on', { get: () => mix.on, set: v => { mix.on = !!v; put('slugger-sound', mix.on); S.mix({}); } });
  S.mix = o => { if (o) { Object.assign(mix, o); put('slugger-mix', mix); level(); } return Object.assign({}, mix); };
  S.menu = el => {
    el.innerHTML = '<div class="mixer" style="display:grid;gap:10px;text-align:left"><button type="button" style="min-height:44px"></button>' + [['music', 'Music'], ['fx', 'Effects'], ['crowd', 'Crowd and background']].map(([k, t]) => `<label style="display:grid;gap:2px">${t}<input type="range" min="0" max="1" step=".05" data-k="${k}" value="${mix[k]}" style="width:100%;height:32px"></label>`).join('') + '</div>';
    const b = el.querySelector('button'), say = () => b.textContent = 'Sound ' + (mix.on ? 'on' : 'off'); say(); b.onclick = () => { S.on = !S.on; S.wake(); say(); };
    el.querySelectorAll('input').forEach(i => { i.oninput = () => S.mix({ [i.dataset.k]: +i.value }); i.onchange = () => { S.wake(); if (i.dataset.k !== 'music') S.play(i.dataset.k === 'fx' ? 'glove' : 'clap'); }; });
  };

  const is = (...p) => p.includes(PAGE), nil = () => { };
  const STEPS = [[110, 'bat110'], [100, 'bat100'], [90, 'bat90'], [75, 'bat75'], [-1e9, 'bat0']];
  S.crack = ev => {
    ev = +ev || 80; const [from, n] = STEPS.find(q => ev >= q[0]), more = Math.min(1, Math.max(0, (ev - Math.max(from, 55)) / 12)), q = S.play(n, { vol: .88 + .14 * more, rate: .985 + Math.random() * .03, loud: 1 });
    if (ev >= 103 && ev < 110) S.play('batfire', { vol: Math.min(1, (ev - 102) / 4), rate: 1, loud: 1 });
    if (ev >= 100 && ctx) { const hold = ev >= 110 ? 900 : 450, k = ev >= 110 ? .3 : .5; for (const b of ['crowd', 'bed', 'music']) ramp(bus[b].gain, (b === 'music' ? mix.music : mix.crowd) * k, .015); setTimeout(() => { if (ctx) for (const b of ['crowd', 'bed', 'music']) ramp(bus[b].gain, b === 'music' ? mix.music : mix.crowd, .35); }, hold); }
    return q;
  };
  S.pop = () => S.play('glove');
  S.pass = () => S.play('swing', { vol: is('game', 'tryout') ? .55 : .8 });
  S.pitch = () => S.play('pitch');
  S.punch = (d, v = 1) => { S.play(d > 2 && Math.random() < .5 ? 'kick' : 'punch', { vol: (.6 + Math.min(d, 4) * .12) * v }); if (v > .6 && Math.random() < .35) S.play('grunt', { at: .05, vol: v }); };
  S.thud = () => is('plane') ? S.play('chips') : (S.play(Math.random() < .5 ? 'fall' : 'fallslide'));
  S.whistle = () => S.play('whistle');
  S.click = () => S.play('click');
  S.step = (k = 'hall') => S.play(k === 'run' ? 'runhall' : k === 'dirt' ? 'stepdirt' : 'stephall', { vol: .7 + Math.random() * .3 });
  S.deal = (n = 1) => { if (is('plane')) { for (let i = 0; i < Math.min(n, 4); i++) S.play('carddeal', { at: i * .13 }); } else if (is('game')) S.crowd(n > 1 ? 'cheer' : 'rise'); else if (is('tryout')) S.play('clap', { vol: .4 }); else S.play('locker', { vol: .5 }); };
  S.steal = () => { if (is('game')) S.crowd('homer'); else if (is('tryout')) S.play('clap', { vol: .7 }); else if (is('brawl')) { S.play('kick'); S.play('effort'); } else S.play('cash'); };
  S.bad = () => { if (is('game')) S.crowd('groan'); else if (is('brawl')) S.crowd('boo', { plain: 1 }); else if (is('plane')) S.play('cardflip'); else if (is('tryout')) S.play('batdrop', { vol: .4 }); else S.play('door'); };
  S.win = () => { if (is('game')) S.crowd('homer'); else if (is('brawl')) S.crowd('homer', { plain: 1 }); else if (is('tryout')) S.play('clap'); else if (is('plane')) { S.play('chips', { take: 1 }); S.play('chips', { take: 2, at: .3 }); S.play('chips', { take: 3, at: .65 }); } else S.play('cash'); };
  S.tick = hot => { if (is('game') && hot) S.crowd('clap', { vol: .35 }); else if (is('clubhouse')) S.play('swing', { vol: .3 }); };
  S.more = () => S.play(is('plane') ? 'chips' : 'click'); S.hold = () => S.play('switch', { vol: .6 }); S.hang = () => S.play('switch');
  S.ring = () => { if (is('plane')) S.play('chime'); else for (let i = 0; i < 9; i++) S.play('runhall', { at: i * .11, vol: .8 }); };
  S.flip = () => S.play('cardflip'); S.star = () => S.play('cash'); S.buzzer = nil;
  let bore; S.drill = v => { if (v > 0 && mix.on && ctx) { if (!bore) { bore = loop('drill_loop', LEN.drill_loop, bus.fx, .9, .03); } if (bore.s) bore.s.playbackRate.setTargetAtTime(.7 + .4 * v, ctx.currentTime, .05); } else if (bore) { if (bore.g) { const t = ctx.currentTime; bore.g.gain.setTargetAtTime(0, t, .05); bore.s.stop(t + .4); } bore.off = 1; bore = null; } };

  let foot = null, want = null, since = 0;
  S.walk = (x, z, room, o = {}) => {
    const T = performance.now(), OWN = o.base === 'vis' ? ['vis', 'vbath', 'vtunnel'] : ['home', 'gym', 'bath', 'office', 'tunnel'], k = o.off || (o.hot && aired === 'spy') ? 'spy' : OWN.includes(room) ? 'club' : 'hall';
    if (k !== want) { want = k; since = T; } if (aired !== k && (!aired || T - since > (aired === 'spy' ? 2500 : 500))) { aired = k; if (now === 'club') tune(k); }
    const m = k !== 'club' || room === o.base ? 1 : room === 'tunnel' || room === 'vtunnel' ? .4 : .65; if (m !== muffle) { muffle = m; tone(); }
    const t = performance.now(); if (!foot) { foot = { x, z, d: 0, t, v: 0 }; return; }
    const d = Math.hypot(x - foot.x, z - foot.z), dt = Math.max(.001, (t - foot.t) / 1000); foot.x = x; foot.z = z; foot.t = t; if (d > 4) return; foot.v += (d / dt - foot.v) * .2; foot.d += d;
    const run = foot.v > 7; if (foot.d > (run ? 4.4 : 2.7)) { foot.d = 0; S.step(run ? 'run' : 'hall'); }
  };

  const FILM = {
    dusk: () => S.scene('opening'), buzz: () => S.scene('buzz'), crowd: () => { S.scene('walkout'); S.play('cheer', { at: .6, vol: .7 }); },
    pat: () => S.play('punch', { vol: .3, low: 700 }), paper: () => S.play('cardflip', { vol: .8 }), jab: () => S.play('switch', { vol: .5 }), oof: () => S.play('grunt', { vol: .6 }),
    zap: () => S.play('switch', { vol: .35, rate: 1.3 }), dead: () => { S.scene('quiet'); S.play('switch'); }, uh: () => S.play('effort', { vol: .5 }), uh2: () => S.play('effort', { vol: .8 }), step: v => S.play('stepdirt', { vol: v }), next: () => S.play('click')
  };
  SCENES.buzz = { bed: ['hum', 1.4], ready: ['stephall', 'switch', 'grunt'] }; SCENES.walkout = { bed: ['park', 1.2], song: ['opening', .5], ready: ['cheer', 'effort', 'stepdirt'] };
  S.film = { wake: S.wake, play: (n, v) => FILM[n] && FILM[n](v), quiet: () => S.scene('quiet'), hold: p => { if (ctx) p ? ctx.suspend() : S.wake(); }, get on() { return mix.on; }, set on(v) { S.on = v; } };

  S.credits = () => {
    const d = document.createElement('div'); d.id = 'soundcredits'; d.setAttribute('role', 'dialog'); d.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;background:#17130f;color:#f6efdc;font:16px/1.5 Grad,serif;padding:20px 16px 40px;text-align:left';
    const b = document.createElement('button'); b.textContent = 'Close'; b.style.cssText = 'position:sticky;top:0;min-height:44px;padding:0 20px;font:inherit;background:#8c2f2b;color:#f6efdc;border:2px solid #d8c594;border-radius:0'; b.onclick = e => { e.stopPropagation(); d.remove(); };
    const h = document.createElement('h2'); h.textContent = 'Credits'; const p = document.createElement('p'); p.textContent = 'Recordings from Freesound and songs from Free Music Archive, cut and levelled for this game.'; const o = document.createElement('p'); o.textContent = 'A parody made for fun. It’s all fiction, and no league, team or player had anything to do with it. Some movement comes from mocap.cs.cmu.edu, created with funding from NSF EIA-0196217. The lettering is Graduate, SIL Open Font License. Cover men made with Stable Diffusion XL.'; d.append(b, h, o, p); document.body.append(d); b.focus();
    fetch(DIR + 'credits.json').then(r => r.json()).then(c => { const seen = {}; for (const k of Object.keys(c).sort((x, y) => /^music/.test(y) - /^music/.test(x))) { const q = c[k]; if (seen[q.url]) continue; seen[q.url] = 1; const l = document.createElement('p'), a = document.createElement('a'), e = document.createElement('a'); a.target = e.target = '_blank'; a.rel = e.rel = 'noopener'; a.href = q.url; a.textContent = q.title; e.href = q.licenceUrl; e.textContent = q.licence; a.style.color = e.style.color = '#e8b64a'; l.append(a, ' by ' + q.by + ', ', e); d.append(l); } }).catch(() => { p.textContent = 'The list did not load. Close this and try again.'; });
  };
  S.panel = () => {
    if (document.getElementById('soundpanel')) return; S.wake(); const d = document.createElement('div'), b = document.createElement('div'), m = document.createElement('div'), btn = (t, y, f) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.style.cssText = 'display:block;width:100%;min-height:48px;margin-top:10px;font:16px Grad,serif;border:2px solid #d8c594;border-radius:0;' + (y ? 'background:#8c2f2b;color:#f6efdc' : 'background:#1b171c;color:#f6efdc'); x.onclick = f; return x; };
    d.id = 'soundpanel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Sound and music'); d.style.cssText = 'position:fixed;inset:0;z-index:9998;display:grid;place-items:center;overflow:auto;padding:16px;background:rgba(0,0,0,.6)'; b.style.cssText = 'width:100%;max-width:340px;box-sizing:border-box;padding:18px;background:#17130f;color:#f6efdc;font:16px/1.4 Grad,serif;border:2px solid #d8c594;accent-color:#e8b64a';
    for (const e of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown']) d.addEventListener(e, q => q.stopPropagation());
    S.menu(m); m.querySelector('button').style.cssText = 'min-height:48px;font:16px Grad,serif;border:2px solid #d8c594;border-radius:0;background:#1b171c;color:#f6efdc'; b.append(m, btn('Done', 1, () => d.remove()), btn('Who made the sound and music', 0, () => S.credits())); d.append(b); document.body.append(d);
  };
  S.names = () => ({ takes: TAKES, scenes: SCENES }); S.state = () => ({ ctx: ctx && ctx.state, now, ready: Object.keys(buf).length, song: live.song && live.song.id, radio: air && { list: air.k, song: air.i, at: +spot().toFixed(1), heard: !!air.end }, bed: live.bed && live.bed.id });
  Object.defineProperty(S, 'started', { get: () => !!ctx }); S.tap = () => ctx && [ctx, master];
  root.Sound = S;
  try { if (root.name === 'slugger' && root.parent !== root && root.parent.Sound.started) S.wake(); } catch (e) { }
})(self);
