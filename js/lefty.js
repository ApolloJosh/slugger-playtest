self.Lefty = (() => {
  const P = Park, V = P.T3.Vector3;
  const make = async ({ body = 'pit', ...opt } = {}) => {
    const [, clips] = await Promise.all([P.Man.load(body + '_left'), P.Man.clips('pit')]);
    const man = new P.Man(body + '_left', { skin: `tex/skin_${body}.jpg`, ...opt }), D = man.D, r = D.H[D.names.indexOf('haR')];
    man.C = clips; man.left = true;
    man.b.mit.position.set(-r[0], -r[1], -r[2]); man.b.haR.add(man.b.mit);
    man.grip = (out = new V()) => man.at('haL', [-clips.ball[0], clips.ball[1], clips.ball[2]], out);
    return man;
  };
  return { make };
})();
