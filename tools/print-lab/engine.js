function print3({ w, h, data, p, k }) {
  let n = w * h,
    cl = (x) => Math.max(0, Math.min(x, 1)),
    rgb = (c) =>
      c
        .slice(1)
        .match(/../g)
        .map((a) => parseInt(a, 16)),
    seed = p.seed | 0,
    rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
    paper = rgb(p.paper),
    chs = p.channels.slice(0, p.n),
    ink = chs.map((o) => rgb(o.ink)),
    v = ink.map((a) => a.map((x) => 1 - x / 255)),
    norm = v.map((a) => a[0] ** 2 + a[1] ** 2 + a[2] ** 2 + 0.025),
    plates = chs.map(() => new Uint8ClampedArray(n)),
    work = new Float32Array(6),
    peak = 0,
    avg = 0;
  for (let i = 0; i < n; i++) {
    let j = i * 4,
      t = data[j + 3] / 255,
      r = (1 - data[j] / 255) * t,
      g = (1 - data[j + 1] / 255) * t,
      b = (1 - data[j + 2] / 255) * t;
    if (p.mode === "CMYK") {
      let K = (Math.min(r, g, b) * p.black) / 100;
      work[0] = (r - K) / (1 - K || 1);
      work[1] = (g - K) / (1 - K || 1);
      work[2] = (b - K) / (1 - K || 1);
      work[3] = K;
    } else if (p.n === 1) work[0] = 0.299 * r + 0.587 * g + 0.114 * b;
    else {
      work.fill(0);
      for (let pass = 0; pass < 4; pass++)
        for (let a = 0; a < p.n; a++) {
          let f = v[a],
            z = cl(work[a] + (r * f[0] + g * f[1] + b * f[2]) / norm[a]),
            d = z - work[a];
          r -= d * f[0];
          g -= d * f[1];
          b -= d * f[2];
          work[a] = z;
        }
    }
    let s = 0;
    for (let a = 0; a < p.n; a++) {
      let f = cl((work[a] * chs[a].density) / 100 + (p.gain / 100) * 4 * work[a] * (1 - work[a]));
      if (p.invert) f = 1 - f;
      if (!chs[a].on) f = 0;
      plates[a][i] = 255 * f;
      s += f;
    }
    peak = Math.max(s, peak);
    avg += s;
  }
  const kernels = {
    "Floyd–Steinberg": [16, [0, 0, 0, 7], [0, 3, 5, 1]],
    Atkinson: [8, [0, 0, 0, 1, 1], [0, 1, 1, 1, 0], [0, 0, 1, 0, 0]],
    "Jarvis–Judice–Ninke": [48, [0, 0, 0, 7, 5], [3, 5, 7, 5, 3], [1, 3, 5, 3, 1]],
    Stucki: [42, [0, 0, 0, 8, 4], [2, 4, 8, 4, 2], [1, 2, 4, 2, 1]],
    Sierra: [32, [0, 0, 0, 5, 3], [2, 4, 5, 4, 2], [0, 2, 3, 2, 0]],
  };
  let period = (p.ppi / p.lpi) * k,
    screen = p.dot,
    dt = p.dither,
    m = dt.startsWith("Bayer") ? +dt[6] : 1,
    mat = [0];
  for (let t = 1; t < m; t *= 2) {
    let arr = [];
    for (let y = 0; y < t * 2; y++)
      for (let x = 0; x < t * 2; x++)
        arr.push(4 * mat[(y % t) * t + (x % t)] + [0, 2, 3, 1][(x >= t ? 1 : 0) + (y >= t ? 2 : 0)]);
    mat = arr;
  }
  for (let [a, ch] of chs.entries()) {
    let src = plates[a],
      out = new Uint8ClampedArray(n),
      ang = (ch.angle * Math.PI) / 180,
      cs = Math.cos(ang),
      sn = Math.sin(ang),
      r = (ch.rot * Math.PI) / 180,
      c = Math.cos(r),
      s = Math.sin(r),
      cell = Math.max(1, Math.round(k * p.cell)),
      diff = kernels[dt],
      err = diff ? new Float32Array(n) : null;
    for (let y = 0; y < h; y += cell)
      for (let x = 0; x < w; x += cell) {
        let dx = x - w / 2 - ch.x * k,
          dy = y - h / 2 - ch.y * k,
          X = Math.round(dx * c + dy * s + w / 2),
          Y = Math.round(dy * c - dx * s + h / 2),
          i = y * w + x,
          f = X >= 0 && Y >= 0 && X < w && Y < h ? src[Y * w + X] / 255 : 0;
        if (screen !== "연속톤") {
          let u = (X * cs + Y * sn) / period,
            v = (Y * cs - X * sn) / period,
            U = Math.abs(u - Math.round(u)) * 2,
            V = Math.abs(v - Math.round(v)) * 2,
            th =
              screen === "원형"
                ? (U * U + V * V) * 0.785398
                : screen === "타원"
                  ? (U * U * 0.55 + V * V * 1.8) * 0.785398
                  : screen === "사각"
                    ? Math.max(U, V) ** 2
                    : screen === "다이아몬드"
                      ? (U + V) ** 2 / 2
                      : screen === "선형"
                        ? U
                        : screen === "크로스 해칭"
                          ? 1 - (1 - Math.min(U, V)) ** 2
                          : screen === "동심원"
                            ? (Math.hypot(dx, dy) / period) % 1
                            : rnd();
          f = f >= 0.999 || f * (p.radius / 100) ** 2 > th ? 1 : 0;
        }
        if (dt !== "없음") {
          let threshold =
              p.threshold / 100 +
              (m > 1
                ? (mat[((y / cell) % m) * m + ((x / cell) % m)] + 0.5) / (m * m) - 0.5
                : dt === "Random"
                  ? rnd() - 0.5
                  : 0),
            val = f + (err ? err[i] : 0);
          f = val > threshold ? 1 : 0;
          if (diff)
            for (let l = 1; l < diff.length; l++)
              for (let j = 0; j < diff[l].length; j++) {
                let X = x + (j - 2) * cell,
                  Y = y + (l - 1) * cell;
                if (diff[l][j] && X >= 0 && X < w && Y < h)
                  err[Y * w + X] += ((val - f) * diff[l][j]) / diff[0];
              }
        }
        for (let yy = y; yy < Math.min(h, y + cell); yy++)
          for (let xx = x; xx < Math.min(w, x + cell); xx++) out[yy * w + xx] = 255 * f;
      }
    plates[a] = out;
  }
  let color = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    let j = i * 4;
    color[j + 3] = 255;
    for (let t = 0; t < 3; t++) {
      let a = paper[t];
      for (let l = 0; l < p.n; l++) a *= 1 - ((plates[l][i] / 255) * v[l][t] * p.opacity) / 100;
      color[j + t] = a;
    }
  }
  for (let layer of p.layers) {
    if (!layer.on) continue;
    let o = layer.name,
      power = layer.power / 100,
      q = layer.pct / 100,
      buf = new Uint8ClampedArray(color),
      d = Math.max(1, Math.round(power * 8 * k));
    for (let y = 0; y < h; y++) {
      let line = rnd(),
        shift = Math.round((line - 0.5) * power * 38 * k),
        stripe = Math.sin(y / (k * 5) + line * 0.15),
        scratch = line < 0.008 * power;
      for (let x = 0; x < w; x++) {
        let j = (y * w + x) * 4,
          grain = rnd() - 0.5,
          offset =
            ((o === "복사 열화"
              ? Math.round(grain * power * 7)
              : o === "가로 글리치" && line < 0.22
                ? shift
                : 0) +
              x +
              w) %
            w,
          alt = 4 * (y * w + offset),
          fold =
            Math.sin((0.031 * x) / k + (0.013 * y) / k + Math.sin(y * 0.036)) * Math.cos((y * 0.023) / k);
        for (let t = 0; t < 3; t++) {
          let a = buf[j + t],
            b = a;
          switch (o) {
            case "입자":
              b += grain * power * 230;
              break;
            case "먼지·스크래치":
              if (scratch || grain < -0.5 + power * 0.028) b = line > 0.5 ? 0 : 255;
              break;
            case "종이 섬유":
              b += power * (line * 31 + grain * 60 + stripe * 8 - 19);
              break;
            case "구김":
              b += power * (fold * 43 + Math.exp(-Math.abs(fold) * 30) * 130);
              break;
            case "토너 부족":
              b += (255 - a) * power * (0.6 + 0.7 * stripe + grain);
              break;
            case "롤러 줄무늬":
              b += power * stripe * 92;
              break;
            case "복사 열화":
              b = (buf[alt + t] - 128) * (1 + power * 2) + 128 + grain * power * 130;
              break;
            case "가로 글리치":
              b = buf[alt + t];
              break;
            case "명도 계단": {
              let z = 2 + Math.round(12 - 12 * power);
              b = (Math.round((a / 255) * z) / z) * 255;
              break;
            }
            case "대비":
              b = (a - 128) * (1 + 3 * power) + 128;
              break;
            case "반전":
              b = a + (255 - 2 * a) * power;
              break;
            case "농도 편차":
              b += power * (255 - a) * (0.3 + fold + grain);
              break;
            default: {
              let r = buf[(y * w + Math.min(w - 1, x + d)) * 4 + t],
                l = buf[(y * w + Math.max(0, x - d)) * 4 + t],
                u = buf[(Math.max(0, y - d) * w + x) * 4 + t],
                z = buf[(Math.min(h - 1, y + d) * w + x) * 4 + t];
              b =
                o === "번짐"
                  ? a + ((r + l + u + z + 2 * a) / 6 - a) * Math.min(1, power * 3)
                  : o === "침식"
                    ? Math.max(r, l, u, z, a)
                    : 255 - Math.abs(4 * a - r - l - u - z);
            }
          }
          if (layer.mode === "곱하기") b = (a * b) / 255;
          if (layer.mode === "스크린") b = 255 - ((255 - a) * (255 - b)) / 255;
          if (layer.mode === "차이") b = Math.abs(a - b);
          color[j + t] = a + (b - a) * q;
        }
      }
    }
  }
  return { color, plates, peak: peak * 100, avg: (avg / n) * 100, w, h, period };
}
