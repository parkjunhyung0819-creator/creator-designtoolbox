function diffEngine({ a, b, w, h, p, k }) {
  let n = w * h,
    m = new Uint8Array(n),
    sumD = 0,
    regions = [],
    roi = p.rect?.map((x) => x * k),
    threshold = Math.max(p.tol, p.jpeg ? 14 : 0),
    sn = 0,
    ss = 0;
  for (let sy = 0; sy < h; sy += 8)
    for (let sx = 0; sx < w; sx += 8) {
      let u = 0,
        v = 0,
        uv = 0,
        uu = 0,
        vv = 0,
        t = 0;
      for (let y = sy; y < Math.min(h, sy + 8); y++)
        for (let x = sx; x < Math.min(w, sx + 8); x++) {
          let i = y * w + x,
            j = 4 * i;
          if (roi && (x >= roi[0] && y >= roi[1] && x < roi[2] && y < roi[3]) === p.exclude) continue;
          let r = a[j] - b[j],
            g = a[j + 1] - b[j + 1],
            z = a[j + 2] - b[j + 2],
            al = Math.abs(a[j + 3] - b[j + 3]),
            A = 0.299 * a[j] + 0.587 * a[j + 1] + 0.114 * a[j + 2],
            B = 0.299 * b[j] + 0.587 * b[j + 1] + 0.114 * b[j + 2],
            Y = A - B,
            d =
              p.channel === "명도"
                ? Math.abs(Y)
                : p.channel === "색차"
                  ? Math.max(Math.abs(r - Y), Math.abs(g - Y), Math.abs(z - Y))
                  : p.channel === "R"
                    ? Math.abs(r)
                    : p.channel === "G"
                      ? Math.abs(g)
                      : p.channel === "B"
                        ? Math.abs(z)
                        : p.channel === "알파"
                          ? al
                          : Math.max(Math.abs(r), Math.abs(g), Math.abs(z), al);
          u += A;
          v += B;
          uv += A * B;
          uu += A * A;
          vv += B * B;
          t++;
          if (d > threshold) m[i] = Math.min(255, Math.max(1, Math.round(d)));
        }
      if (t) {
        u /= t;
        v /= t;
        ss +=
          ((2 * u * v + 6.5025) * (2 * (uv / t - u * v) + 58.5225)) /
          ((u * u + v * v + 6.5025) * (uu / t - u * u + vv / t - v * v + 58.5225));
        sn++;
        sumD += t;
      }
    }
  let seen = new Uint8Array(n),
    q = new Int32Array(n),
    count = 0,
    total = 0,
    amt = 0,
    step = Math.max(1, Math.round(p.gap * k));
  for (let i = 0; i < n; i++)
    if (m[i] && !seen[i]) {
      let head = 0,
        tail = 1,
        x0 = w,
        y0 = h,
        x1 = -1,
        y1 = -1,
        d = 0;
      q[0] = i;
      seen[i] = 1;
      while (head < tail) {
        let j = q[head++],
          x = j % w,
          y = (j / w) | 0;
        d += m[j];
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        for (let yy = Math.max(y - 1, 0); yy <= Math.min(y + 1, h - 1); yy++)
          for (let xx = Math.max(x - 1, 0); xx <= Math.min(x + 1, w - 1); xx++) {
            let t = yy * w + xx;
            if (m[t] && !seen[t]) {
              seen[t] = 1;
              q[tail++] = t;
            }
          }
      }
      if (tail < p.min * k * k) {
        for (let j = 0; j < tail; j++) m[q[j]] = 0;
        continue;
      }
      total += tail;
      amt += d;
      count++;
      let obj = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, px: tail, mean: d / tail };
      if (regions.length < 5000) regions.push(obj);
    }
  if (step > 1 && regions.length <= 2000 && regions.length === count) {
    for (let i = regions.length - 1; i > 0; i--) {
      let a = regions[i];
      for (let j = 0; j < i; j++) {
        let b = regions[j];
        if (
          a.x <= b.x + b.w + step &&
          a.x + a.w + step >= b.x &&
          a.y <= b.y + b.h + step &&
          a.y + a.h + step >= b.y
        ) {
          let x = Math.min(a.x, b.x),
            y = Math.min(a.y, b.y);
          regions[j] = {
            x,
            y,
            w: Math.max(a.x + a.w, b.x + b.w) - x,
            h: Math.max(a.y + a.h, b.y + b.h) - y,
            px: a.px + b.px,
            mean: (a.mean * a.px + b.mean * b.px) / (a.px + b.px),
          };
          regions.splice(i, 1);
          count--;
          break;
        }
      }
    }
  }
  return {
    m,
    count,
    total,
    percent: (total * 100) / (sumD || 1),
    mean: amt / (total || 1),
    ssim: sn ? ss / sn : null,
    regions: regions.sort((a, b) => b.px - a.px),
  };
}
