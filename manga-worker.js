/* Detección clásica local. Sin red, sin modelos ni datos externos. */
self.onmessage = ({ data }) => {
  const { width, height, pixels, scale } = data;
  if (!width || !height || !pixels) {
    self.postMessage({ regions: [] });
    return;
  }

  const image = new Uint8ClampedArray(pixels);
  const seen = new Uint8Array(width * height);
  const regions = [];

  function component(match, minimum, maximum) {
    for (let seed = 0; seed < width * height; seed++) {
      if (seen[seed]) continue;
      const offset = seed * 4;
      if (!match(offset)) continue;
      seen[seed] = 1;
      const stack = [seed];
      let area = 0, x0 = width, y0 = height, x1 = 0, y1 = 0;
      while (stack.length) {
        const position = stack.pop();
        const x = position % width, y = (position / width) | 0;
        area++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (x > 0) push(position - 1);
        if (x + 1 < width) push(position + 1);
        if (y > 0) push(position - width);
        if (y + 1 < height) push(position + width);
      }
      if (area < minimum || area > maximum) continue;
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      const fill = area / (w * h);
      if (w < 18 || h < 12 || w > width * .95 || h > height * .95) continue;
      if (fill < .28) continue;
      const pad = Math.max(3, Math.round(Math.min(w, h) * .035));
      regions.push({
        x: (Math.max(0, x0 - pad)) / scale,
        y: (Math.max(0, y0 - pad)) / scale,
        w: (Math.min(width, x1 + pad + 1) - Math.max(0, x0 - pad)) / scale,
        h: (Math.min(height, y1 + pad + 1) - Math.max(0, y0 - pad)) / scale,
        kind: "balloon",
        source: "clasico",
        confidence: Math.min(.92, .42 + fill * .45)
      });

      function push(next) {
        if (seen[next]) return;
        const i = next * 4;
        if (match(i)) {
          seen[next] = 1;
          stack.push(next);
        }
      }
    }
  }

  component(i => {
    const r = image[i], g = image[i + 1], b = image[i + 2];
    return r > 218 && g > 218 && b > 218;
  }, Math.max(220, width * height * .00008), width * height * .65);

  seen.fill(0);
  component(i => {
    const r = image[i], g = image[i + 1], b = image[i + 2];
    return r < 78 && g < 78 && b < 78;
  }, Math.max(220, width * height * .00008), width * height * .65);

  const textSeen = new Uint8Array(width * height);
  const textRegions = [];
  function dark(i) {
    const r = image[i], g = image[i + 1], b = image[i + 2];
    const lum = r * .299 + g * .587 + b * .114;
    return lum < 105;
  }
  for (let seed = 0; seed < width * height; seed++) {
    if (textSeen[seed]) continue;
    const i = seed * 4;
    if (!dark(i)) continue;
    textSeen[seed] = 1;
    const stack = [seed];
    let x0 = width, y0 = height, x1 = 0, y1 = 0, area = 0;
    while (stack.length) {
      const p = stack.pop(), x = p % width, y = (p / width) | 0;
      area++; x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const next of [x > 0 ? p - 1 : -1, x + 1 < width ? p + 1 : -1, y > 0 ? p - width : -1, y + 1 < height ? p + width : -1, x > 0 && y > 0 ? p - width - 1 : -1, x + 1 < width && y + 1 < height ? p + width + 1 : -1]) {
        if (next >= 0 && !textSeen[next] && dark(next * 4)) {
          textSeen[next] = 1;
          stack.push(next);
        }
      }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (area >= 3 && w > 3 && h > 3 && w < width * .5 && h < height * .5) {
      textRegions.push({ x0, y0, x1, y1, area });
    }
  }

  const u = width / 1200;
  const merged = [];
  const gx = 10 * u, gy = 11 * u;
  for (const r of textRegions) {
    let placed = false;
    for (const m of merged) {
      const hx = Math.max(m.x0, r.x0) - Math.min(m.x1, r.x1);
      const hy = Math.max(m.y0, r.y0) - Math.min(m.y1, r.y1);
      const sv = (Math.min(m.y1, r.y1) - Math.max(m.y0, r.y0)) / Math.max(1, Math.min(m.y1-m.y0, r.y1-r.y0));
      const sh = (Math.min(m.x1, r.x1) - Math.max(m.x0, r.x0)) / Math.max(1, Math.min(m.x1-m.x0, r.x1-r.x0));
      if ((hx <= 0 && hy <= 0) || (sv > .5 && hx <= gx) || (sh > .5 && hy <= gy)) {
        m.x0 = Math.min(m.x0, r.x0); m.y0 = Math.min(m.y0, r.y0);
        m.x1 = Math.max(m.x1, r.x1); m.y1 = Math.max(m.y1, r.y1);
        m.area += r.area; placed = true; break;
      }
    }
    if (!placed) merged.push({ ...r });
  }
  for (const r of merged) {
    const w = r.x1-r.x0+1, h = r.y1-r.y0+1;
    if (r.area >= 18 && w > 30*u && h > 12*u) {
      const pad = 5*u;
      regions.push({
        x: Math.max(0, r.x0-pad)/scale,
        y: Math.max(0, r.y0-pad)/scale,
        w: (Math.min(width, r.x1+pad+1)-Math.max(0,r.x0-pad))/scale,
        h: (Math.min(height,r.y1+pad+1)-Math.max(0,r.y0-pad))/scale,
        kind: "text-region",
        source: "clasico",
        confidence: .68
      });
    }
  }

  self.postMessage({ regions });
};
