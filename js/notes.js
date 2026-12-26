// The Notes box for people testing the game: write anything, copy it, send it to whoever sent the link. Nothing is sent from here.
self.Notes = (() => {
  const VERSION = 'Slugger 2000s, Playtest 3', KEY = 'playtest3-notes', get = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }, put = t => { try { localStorage.setItem(KEY, t); } catch (e) { } };
  const PLACE = { tryout: 'the tryout', clubhouse: 'the clubhouse', brawl: 'the bench brawl', game: 'a game', plane: 'the team plane' };
  let el, hooks;
  const where = () => { const g = document.querySelector('#game'), m = g && /(\w+)\.html/.exec(g.src); return m && PLACE[m[1]] || 'the title or opening'; };
  const info = () => { const u = navigator.userAgent, d = /iPhone|iPad|Android|Macintosh|Windows|Linux/.exec(u), v = /(?:OS|Android|Version|Chrome|Firefox)[ /]([\d_.]+)/.exec(u); return [VERSION, `Where: ${where()}`, `Career: ${Keep.label(Keep.pack())}`, `Played on: ${d ? d[0] : 'unknown'}${v ? ' ' + v[1].replace(/_/g, '.') : ''}, ${innerWidth}x${innerHeight}`].join('\n'); };
  const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; el.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { } a.remove(); return ok; } };
  const btn = (t, f, c = '') => { const b = document.createElement('button'); b.textContent = t; b.className = c; b.onclick = e => { e.stopPropagation(); f(); }; return b; };
  const close = () => { el.hidden = true; hooks.close(); };
  function open() {
    el.innerHTML = '<div><header><h2>Send notes</h2></header><p>What was fun, broken or confusing? Your notes stay here while you play. When you’re done, copy them and text them to the friend who sent you this game.</p><textarea aria-label="Your notes" placeholder="Write anything"></textarea><div class="js"></div><p class="msg" role="status"></p><h3>Added to your notes</h3><p class="in"></p></div>'; el.hidden = false; el.scrollTop = 0;
    const T = el.querySelector('textarea'), more = info(), all = () => `${T.value.trim()}\n\n${more}`, msg = t => { el.querySelector('.msg').textContent = t; }; T.value = get(); T.oninput = () => put(T.value); el.querySelector('.in').textContent = more; el.querySelector('header').append(btn('Close', close));
    const row = el.querySelector('.js'), some = f => () => T.value.trim() ? f() : msg('Write something first.'); row.append(btn('Copy my notes', some(async () => msg(await copy(all()) ? 'Copied. Now paste it in a text.' : 'Hold the text above and choose Copy.')), 'back'));
    if (navigator.share) row.append(btn('Share', some(() => navigator.share({ text: all() }).catch(() => { }))));
    row.append(btn('Saves', () => { el.hidden = true; Keep.open(); })); if (/[?&]debug\b/.test(location.search)) row.append(btn('Debug menu', () => { el.hidden = true; Debug.open(); }));
  }
  return { open, close, init(h) { hooks = h; el = document.querySelector('#notes'); document.body.append(el); for (const k of ['pointerdown', 'keydown']) el.addEventListener(k, e => e.stopPropagation()); el.addEventListener('click', e => e.stopPropagation()); }, get up() { return !!el && !el.hidden; } };
})();
