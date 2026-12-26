self.Who = (() => {
  let ready = false, foes = null;
  const known = key => { if (!foes) { try { foes = JSON.parse(localStorage.getItem('slugger-season')).x.rivals.list.filter(r => r.real).map(r => Who.key(r)); } catch (e) { foes = []; } } return foes.includes(key) || /^mate-/.test(key); };
  const Who = (m, key, skin, o) => { if (!ready || m.own) return; const f = Face.of(key, skin, o); Face.wear(m, known(key) ? { face: f.face } : f); };
  Who.load = async () => { if (!self.Face || ready) return; try { await Face.load(); ready = true; } catch (e) { console.error(e); } }; // no faces is no reason to stop the game
  Who.mate = name => 'mate-' + name;
  Who.key = p => { const id = String(p.real || p.id || p.name || p.n).replace(/^rv-/, ''); return id === 'rat' ? Who.mate(p.name || p.n) : id; };
  return Who;
})();
