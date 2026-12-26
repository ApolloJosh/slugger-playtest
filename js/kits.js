self.Kits = (() => {
  const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2];
  const WORD = [0, 0, 200, 84, 458, 187, 202, 88], BACK = [0, 88, 184, 190, 164, 198, 186, 192], FRONT = [188, 88, 62, 68, 513, 281, 60, 66], CAP = [188, 160, 58, 58], AT = { hit: [470, 940, 66, 70], pit: [723, 907, 50, 48], first: [723, 907, 50, 48] };
  const HELMET = [424, 780, 270, 244]; // the hitter's helmet on his picture
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const art = kit => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = canvas(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); ok(g.getImageData(0, 0, c.width, c.height)); }; im.onerror = no; im.src = 'data:image/png;base64,' + kit.art; });
  const tint = (tile, fill, edge) => { const c = canvas(tile.width, tile.height), g = c.getContext('2d'), o = g.createImageData(c.width, c.height), a = tile.data, b = o.data; for (let i = 0; i < a.length; i += 4) { const k = a[i] / 255; for (let j = 0; j < 3; j++) b[i + j] = edge[j] + (fill[j] - edge[j]) * k; b[i + 3] = a[i + 1]; } g.putImageData(o, 0, 0); return c; };
  function paint(img, role, kit, tile) {
    const c = canvas(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true }), main = rgb(kit.main), dark = rgb(kit.dark); g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width, [hx, hy, hw, hh] = HELMET, lid = role === 'hit' && !kit.lid;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], G = d[i + 1], b = d[i + 2]; // the painted trim is orange or red, and navy. Skin, leather, wood and hair are none of these
      if (r > 70 && G < r * .52 && b < r * .5) { let to = main; if (lid) { const n = i >> 2, x = n % W, y = n / W | 0; if (x >= hx && x < hx + hw && y >= hy) to = dark; } const k = Math.min(1.08, r / 240); d[i] = to[0] * k; d[i + 1] = to[1] * k; d[i + 2] = to[2] * k; }
      else if (b > 44 && b > r * 1.45 && b > G * 1.25 && r < 90) { const k = Math.min(1.25, b / 104); d[i] = dark[0] * k; d[i + 1] = dark[1] * k; d[i + 2] = dark[2] * k; } }
    g.putImageData(im, 0, 0); const pale = lum(main) > 140, cloth = pale ? tint(tile, dark, main) : tint(tile, main, dark), put = (src, [x, y, w, h], [X, Y, w1, h1]) => g.drawImage(src, x, y, w, h, X - w1 / 2, Y - h1 / 2, w1, h1); g.globalAlpha = .96; for (const m of [WORD, BACK, FRONT]) put(cloth, m, m.slice(4));
    if (AT[role]) { const bright = role === 'hit' && kit.lid; put(tint(tile, bright ? dark : [246, 244, 238], bright ? [246, 244, 238] : dark), CAP, AT[role]); } return c;
  }
  return { art, paint };
})();
