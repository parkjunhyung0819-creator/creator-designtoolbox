function linear6(x) {
  x /= 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}
function lab6(rgb, space = "LAB") {
  if (space === "RGB") return rgb;
  let [r, g, b] = rgb.map(linear6);
  if (space === "OKLAB") {
    let l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
      m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
      s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }
  let [x, y, z] = [
    (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047,
    0.2126729 * r + 0.7151522 * g + 0.072175 * b,
    (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883,
  ].map((t) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 841) / 108 + 4 / 29));
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function de6([L, a, b], [M, u, v]) {
  let cos = (x) => Math.cos((x * Math.PI) / 180),
    sin = (x) => Math.sin((x * Math.PI) / 180),
    sq = (x) => x * x,
    f = (x) => Math.sqrt(x ** 7 / (x ** 7 + 25 ** 7)),
    G = (1 - f((Math.hypot(a, b) + Math.hypot(u, v)) / 2)) / 2;
  a *= 1 + G;
  u *= 1 + G;
  let C = Math.hypot(a, b),
    D = Math.hypot(u, v),
    h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360,
    j = ((Math.atan2(v, u) * 180) / Math.PI + 360) % 360,
    dh = !C || !D ? 0 : Math.abs(j - h) <= 180 ? j - h : j - h + (j > h ? -360 : 360),
    H = !C || !D ? h + j : Math.abs(j - h) <= 180 ? (h + j) / 2 : (h + j + (h + j < 360 ? 360 : -360)) / 2,
    l = (L + M) / 2,
    c = (C + D) / 2,
    T = 1 - 0.17 * cos(H - 30) + 0.24 * cos(2 * H) + 0.32 * cos(3 * H + 6) - 0.2 * cos(4 * H - 63),
    X = (M - L) / (1 + (0.015 * sq(l - 50)) / Math.sqrt(20 + sq(l - 50))),
    Y = (D - C) / (1 + 0.045 * c),
    Z = (2 * Math.sqrt(C * D) * sin(dh / 2)) / (1 + 0.015 * c * T);
  return Math.sqrt(X * X + Y * Y + Z * Z - 2 * f(c) * sin(60 * Math.exp(-sq((H - 275) / 25))) * Y * Z);
}
function hsl6([r, g, b]) {
  let m = Math.min(r, g, b),
    M = Math.max(r, g, b),
    d = M - m,
    s = M + m;
  return [
    d ? ((M === r ? (g - b) / d : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360 : 0,
    d ? d / (255 - Math.abs(s - 255)) : 0,
    s / 510,
    M ? d / M : 0,
    M / 255,
  ];
}
function hex6(a) {
  return (
    "#" +
    a
      .map((x) => Math.round(x).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}
function rgb6(s) {
  return s
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
}
function info6(rgb) {
  let lab = lab6(rgb),
    ok = lab6(rgb, "OKLAB"),
    [h, s, l, v, m] = hsl6(rgb),
    k = 1 - m,
    polar = ([l, a, b]) => [l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
  return {
    HEX: hex6(rgb),
    RGB: rgb,
    HSL: [h, s * 100, l * 100],
    HSV: [h, v * 100, m * 100],
    LAB: lab,
    LCH: polar(lab),
    OKLAB: ok,
    OKLCH: polar(ok),
    CMYK: [...rgb.map((x) => (m ? 100 * (1 - x / 255 / m) : 0)), 100 * k],
    Y: sum(rgb.map((x, i) => linear6(x) * [0.2126, 0.7152, 0.0722][i])),
  };
}
function analyze6({ list, p, index }) {
  let bg = rgb6(p.bg),
    omit = rgb6(p.omit),
    freq = new Map(),
    exact = p.method === "픽셀 빈도",
    total = 0,
    hist = Array.from({ length: 6 }, () => Array(256).fill(0)),
    rates = [0, 0, 0, 0, 0, 0, 0],
    masks = [],
    av = [],
    points = [];
  let dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2,
    nearest = (pt, arr) => {
      let d = Infinity,
        j = 0;
      for (let i = 0; i < arr.length; i++) {
        let t = dist(pt, arr[i]);
        if (t < d) {
          d = t;
          j = i;
        }
      }
      return j;
    };
  for (let [idx, { b, w, h }] of list.entries()) {
    let keys = idx === index ? new Int32Array(w * h).fill(-1) : null,
      avg = [0, 0, 0],
      n = 0;
    for (let j = 0; j < b.length; j += 4) {
      let a = b[j + 3] / 255;
      if (!a && !p.composite) continue;
      if (p.roi) {
        let x = ((j / 4) % w) / w,
          y = ((j / 4 / w) | 0) / h,
          [l, t, r, z] = p.roi;
        if (x < l || x >= r || y < t || y >= z) continue;
      }
      let rgb = [b[j], b[j + 1], b[j + 2]];
      if (p.composite && a < 1) rgb = rgb.map((x, i) => Math.round(x * a + bg[i] * (1 - a)));
      if (p.ignore && dist(rgb, omit) <= p.tolerance * p.tolerance) continue;
      let [r, g, z] = rgb,
        key = exact ? (r << 16) | (g << 8) | z : ((r >> 3) << 10) | ((g >> 3) << 5) | (z >> 3),
        o = freq.get(key);
      if (!o) {
        if (freq.size >= 500000) throw Error("고유색 50만 초과 · K-means 또는 경량 모드를 선택하세요.");
        o = { key, n: 0, r: 0, g: 0, b: 0 };
        freq.set(key, o);
      }
      o.n++;
      o.r += r;
      o.g += g;
      o.b += z;
      if (keys) keys[j / 4] = key;
      let [H, s, l] = hsl6(rgb);
      hist[0][r]++;
      hist[1][g]++;
      hist[2][z]++;
      hist[3][Math.round(l * 255)]++;
      hist[4][Math.round(s * 255)]++;
      if (s > 0.08) hist[5][((H * 256) / 360) | 0]++;
      rates[s <= 0.08 ? 0 : H <= 75 || H >= 300 ? 1 : 2]++;
      rates[s < 0.5 ? 3 : 4]++;
      rates[l < 0.5 ? 5 : 6]++;
      n++;
      total++;
      avg[0] += r;
      avg[1] += g;
      avg[2] += z;
    }
    av.push(avg.map((x) => Math.round(x / (n || 1))));
    if (keys) masks = keys;
  }
  if (!total) return { total: 0, pal: [], hist, rates, av, points };
  let items = [...freq.values()].sort((a, b) => b.n - a.n);
  for (let o of items) {
    o.rgb = [o.r / o.n, o.g / o.n, o.b / o.n];
    o.v = lab6(o.rgb, p.space);
  }
  let cent = [items[0].v],
    K = Math.min(p.count, items.length);
  if (exact) cent = items.slice(0, K).map((o) => o.v);
  else if (p.method === "Median Cut") {
    let boxes = [items.slice()];
    while (boxes.length < K) {
      boxes.sort((a, b) => b.length - a.length);
      let a = boxes.shift(),
        ranges = [0, 1, 2].map((i) => {
          let lo = Infinity,
            hi = -Infinity;
          for (let o of a) {
            lo = Math.min(lo, o.v[i]);
            hi = Math.max(hi, o.v[i]);
          }
          return hi - lo;
        }),
        i = ranges.indexOf(Math.max(...ranges));
      a.sort((a, b) => a.v[i] - b.v[i]);
      let half = a.reduce((s, o) => s + o.n, 0) / 2,
        j = 0;
      while (half > 0 && j < a.length - 1) half -= a[j++].n;
      boxes.push(a.slice(0, j), a.slice(j));
    }
    cent = boxes.map((a) =>
      [0, 1, 2].map((i) => a.reduce((s, o) => s + o.v[i] * o.n, 0) / a.reduce((s, o) => s + o.n, 0)),
    );
  } else {
    while (cent.length < K) {
      let best = -1,
        pick;
      for (let o of items) {
        o.d = Math.min(o.d ?? Infinity, dist(o.v, cent[cent.length - 1]));
        let d = o.d * Math.sqrt(o.n);
        if (d > best) {
          best = d;
          pick = o.v;
        }
      }
      cent.push(pick);
    }
    for (let j = 0; j < 14; j++) {
      let m = cent.map(() => [0, 0, 0, 0]),
        change = 0;
      for (let o of items) {
        let z = nearest(o.v, cent),
          t = m[z];
        if (o.prev !== z) change++;
        o.prev = z;
        for (let i = 0; i < 3; i++) t[i] += o.v[i] * o.n;
        t[3] += o.n;
      }
      if (!change) break;
      cent = m.map((t, i) => (t[3] ? t.slice(0, 3).map((a) => a / t[3]) : cent[i]));
    }
  }
  let groups = cent.map(() => ({ n: 0, r: 0, g: 0, b: 0 })),
    avg = (o) => [o.r, o.g, o.b].map((x) => Math.round(x / o.n));
  for (let [i, o] of items.entries()) {
    if (exact && i >= K) {
      o.id = 254;
      continue;
    }
    let k = exact ? i : nearest(o.v, cent),
      g = groups[k];
    o.group = g;
    g.n += o.n;
    g.r += o.r;
    g.g += o.g;
    g.b += o.b;
  }
  groups = groups.filter((g) => g.n).sort((a, b) => b.n - a.n);
  if (!exact)
    for (let i = groups.length - 1; i >= 1; i--) {
      let g = groups[i],
        d = Infinity,
        k = 0;
      for (let j = 0; j < i; j++) {
        let t = de6(lab6(avg(g)), lab6(avg(groups[j])));
        if (t < d) {
          k = j;
          d = t;
        }
      }
      if (d < p.merge || (100 * g.n) / total < p.min) {
        let h = groups[k];
        g.to = h;
        for (let a of ["r", "g", "b", "n"]) h[a] += g[a];
        groups.splice(i, 1);
      }
    }
  groups.sort((a, b) => b.n - a.n);
  let pal = groups.map((o, i) => {
    o.i = i;
    return { rgb: avg(o), n: o.n, pct: (100 * o.n) / total };
  });
  for (let o of items) {
    while (o.group?.to) o.group = o.group.to;
    if (o.group) o.id = o.group.i;
  }
  let ids = new Uint8Array(masks.length);
  for (let j = 0; j < ids.length; j++) ids[j] = masks[j] < 0 ? 255 : freq.get(masks[j]).id;
  return {
    total,
    pal,
    hist,
    rates: rates.map((n) => (100 * n) / total),
    ids,
    av,
    points: items.slice(0, 2200).map((o) => o.rgb),
  };
}
function ase6(pal) {
  let b = new ArrayBuffer(12 + 42 * pal.length),
    v = new DataView(b),
    i = 0,
    u = (x) => {
      v.setUint16(i, x);
      i += 2;
    },
    l = (x) => {
      v.setUint32(i, x);
      i += 4;
    };
  l(0x41534546);
  u(1);
  u(0);
  l(pal.length);
  for (let o of pal) {
    u(1);
    l(36);
    u(8);
    for (let s of hex6(o.rgb)) u(s.charCodeAt(0));
    u(0);
    l(0x52474220);
    for (let x of o.rgb) {
      v.setFloat32(i, x / 255);
      i += 4;
    }
    u(2);
  }
  return new Uint8Array(b);
}
function readAse6(bytes) {
  let v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  if (v.getUint32(0) !== 0x41534546) throw Error("ASE 서명 오류");
  let out = [];
  for (let j = 0, i = 12; j < v.getUint32(8); j++) {
    let len = v.getUint32(i + 2),
      k = i + 8 + 2 * v.getUint16(i + 6);
    if (v.getUint32(k) !== 0x52474220) throw Error("RGB 블록 필요");
    out.push([4, 8, 12].map((n) => Math.round(255 * v.getFloat32(k + n))));
    i += len + 6;
  }
  return out;
}
