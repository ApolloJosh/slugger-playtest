self.loadSwing = async url => {
  const data = await (await fetch(url)).json(), lib = await Park.Man.clips('hit'), ints = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
  for (const [k, c] of Object.entries(data.clips)) lib.clips[k] = { ...c, s: ints(c.s), q: ints(c.q), p: ints(c.p) };
  return data;
};
