async function stats4(f) {
  let c = await raster(f, 96),
    b = pixels(c),
    sum = [0, 0, 0],
    h = Array(24).fill(0),
    count = 0,
    y2 = 0,
    edge = 0,
    avg = 0,
    prev = 0,
    m = new Map();
  for (let i = 0; i < b.length; i += 4) {
    if (b[i + 3] < 30) continue;
    let r = b[i],
      g = b[i + 1],
      z = b[i + 2],
      a = (r + 2 * g + z) / 4;
    sum[0] += r;
    sum[1] += g;
    sum[2] += z;
    avg += a;
    y2 += a * a;
    edge += Math.abs(a - prev);
    prev = a;
    count++;
    h[((a * 24) / 256) | 0]++;
    let k = (r >> 4) * 256 + (g >> 4) * 16 + (z >> 4);
    m.set(k, (m.get(k) || 0) + 1);
  }
  count = count || 1;
  let rgb = sum.map((x) => Math.round(x / count)),
    [r, g, z] = rgb,
    max = Math.max(...rgb),
    min = Math.min(...rgb),
    d = max - min,
    hue = d
      ? ((max === r ? (g - z) / d : max === g ? (z - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360
      : 0;
  let q = canvas(9, 8),
    gc = q.getContext("2d");
  gc.drawImage(c, 0, 0, 9, 8);
  let bytes = pixels(q),
    hash = "";
  for (let i = 0; i < 72; i++)
    if (i % 9 !== 8) {
      let j = i * 4;
      hash += +(bytes[j] + bytes[j + 1] + bytes[j + 2] > bytes[j + 4] + bytes[j + 5] + bytes[j + 6]);
    }
  let colors = [...m]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(
      ([k]) =>
        "#" + [k >> 8, (k >> 4) & 15, k & 15].map((v) => (v * 17).toString(16).padStart(2, "0")).join(""),
    );
  let bytesFile = await A.get(f.id).arrayBuffer();
  return {
    hue,
    bright: avg / count,
    sat: d / (max || 1),
    warm: r - z,
    rgb,
    h,
    colors,
    edge: edge / count,
    contrast: Math.sqrt(Math.max(0, y2 / count - (avg / count) ** 2)),
    hash,
    digest: Array.from(sha256(new Uint8Array(bytesFile))).join(".") + ":" + f.page,
  };
}
function similar4(a, b) {
  return Math.hypot(...a.rgb.map((x, i) => x - b.rgb[i]), a.contrast - b.contrast, a.edge - b.edge);
}
function object4(kind) {
  return {
    kind,
    key: uid(),
    name: kind,
    author: "",
    url: "",
    note: "",
    tags: "",
    fav: false,
    rating: 0,
    group: "",
    lock: false,
    pg: S.pg,
    x: 160,
    y: 125,
    w: 355,
    h: 155,
    angle: 0,
    fill: kind === "메모" ? "#f6e675" : "#241f20",
    font: 43,
    cropX: 50,
    cropY: 50,
    crop: 100,
    fit: "보드 설정",
  };
}
async function import4(fs) {
  for (let [i, a] of fs.entries()) {
    progress("특징 추출", i, fs.length);
    let info = await stats4(a),
      o = { ...object4("이미지"), name: a.name, im: a, info };
    S.items.push(o);
    if (!i) S.sel = [o.key];
  }
}
function order4(list) {
  let p = S.p,
    seed = p.seed,
    rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
    first = list[0]?.info;
  let metric = (o) =>
    [
      0,
      o.info.hue,
      -o.info.bright,
      -o.info.sat,
      -o.info.warm,
      similar4(o.info, first),
      -o.im.w / o.im.h,
      -o.im.h * o.im.w,
      -o.im.size,
      o.tags,
      -o.rating,
      0,
    ][sorts4.indexOf(p.sort)];
  if (p.sort === "무작위") {
    for (let i = list.length - 1; i > 0; i--) {
      let j = (rnd() * (i + 1)) | 0;
      [list[i], list[j]] = [list[j], list[i]];
    }
  } else list.sort((a, b) => (p.sort === "태그" ? a.tags.localeCompare(b.tags) : metric(a) - metric(b)));
  return list;
}
function layout4(style = S.p.layout) {
  let p = S.p;
  p.layout = style;
  let images = order4(S.items.filter((o) => o.im));
  if (style === "그라데이션") images.sort((a, b) => a.info.hue - b.info.hue);
  S.items = [...images, ...S.items.filter((o) => !o.im)];
  let seed = p.seed,
    rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < images.length; i += p.per) {
    let list = images.slice(i, i + p.per),
      n = list.length,
      pg = i / p.per,
      m = Math.min(p.margin, p.w / 5, p.h / 5),
      x = m,
      y = m,
      w = p.w - 2 * m,
      h = p.h - 2 * m,
      g = style === "밀착 타일" ? 0 : Math.min(p.gap, Math.min(w, h) / (n + 1)),
      cols = Math.min(n, p.cols),
      rows = Math.ceil(n / cols);
    let put = (o, x, y, w, h, a = 0) => {
      if (!o.lock) Object.assign(o, { x, y, w: Math.max(w, 1), h: Math.max(h, 1), angle: a, pg });
    };
    function grid4(arr, x, y, w, h, cols) {
      if (!arr.length) return;
      let r = Math.ceil(arr.length / cols),
        cw = (w + g) / cols,
        ch = (h + g) / r;
      arr.forEach((o, i) => put(o, x + (i % cols) * cw, y + ((i / cols) | 0) * ch, cw - g, ch - g));
    }
    if (style === "Masonry") {
      let cw = (w + g) / cols,
        H = Array(cols).fill(0),
        ls = list.map((o) => {
          let j = H.indexOf(Math.min(...H)),
            z = (cw * o.im.h) / o.im.w,
            r = [o, j, H[j], z];
          H[j] += z + g;
          return r;
        });
      for (let [o, j, t, z] of ls) put(o, x + j * cw, y + (t * h) / H[j], cw - g, (z * h) / H[j]);
    } else if (style === "저스티파이드") {
      let ch = (h + g) / rows;
      for (let j = 0; j < rows; j++) {
        let ls = list.slice(j * cols, (j + 1) * cols),
          total = sum(ls.map((o) => o.im.w / o.im.h)),
          xx = x;
        for (let o of ls) {
          let ww = ((w - g * (ls.length - 1)) * o.im.w) / o.im.h / total;
          put(o, xx, y + ch * j, ww, ch - g);
          xx += ww + g;
        }
      }
    } else if (style === "콜라주") {
      list.forEach((o, i) => {
        let ww = Math.min(w, (w / Math.sqrt(n)) * (0.96 + (rnd() * p.random) / 100)),
          hh = Math.min(h, (ww * o.im.h) / o.im.w);
        put(o, x + (w - ww) * rnd(), y + (h - hh) * rnd(), ww, hh, (rnd() - 0.5) * p.random);
      });
    } else if (["편집 디자인", "대표와 목록", "포스터"].includes(style) && n > 1) {
      let a = list.slice(0, Math.min(n - 1, p.lead)),
        b = list.slice(a.length),
        q = style === "대표와 목록" ? 0.61 : 0.405;
      if (style === "포스터") {
        grid4(a, x, y, w, h * 0.6 - g, a.length);
        grid4(b, x, y + h * 0.6, w, h * 0.4, Math.min(cols, b.length));
      } else {
        grid4(a, x, y, w * q - g, h, Math.max(1, Math.ceil(a.length / 2)));
        grid4(
          b,
          x + w * q,
          y,
          w * (1 - q),
          h,
          Math.min(b.length, Math.ceil(b.length / Math.max(1, Math.round(Math.sqrt(b.length / 1.6))))),
        );
      }
    } else if (style === "중앙 강조") {
      let a = Math.ceil((n - 1) / 2);
      put(list[0], x + w * 0.25, y, w * 0.5, h);
      grid4(list.slice(1, a + 1), x, y, w * 0.25 - g, h, 1);
      grid4(list.slice(a + 1), x + w * 0.75 + g, y, w * 0.25 - g, h, 1);
    } else if (style === "책 펼침면") {
      let a = Math.ceil(n / 2);
      grid4(list.slice(0, a), x, y, w * 0.47, h, Math.min(2, a));
      grid4(list.slice(a), x + w * 0.53, y, w * 0.47, h, Math.min(2, n - a));
    } else grid4(list, x, y, w, h, style === "세로 스트립" ? n : style === "가로 띠" ? 1 : cols);
  }
  S.pg = clamp(S.pg, 0, pages4() - 1);
}
function pages4() {
  return S.items.reduce((n, o) => Math.max(n, o.pg + 1), 1);
}
async function board4(pg, edit = false, max = Infinity) {
  let p = S.p,
    k = Math.min(1, max / Math.max(p.w, p.h)),
    c = canvas(p.w * k, p.h * k, p.bg),
    g = c.getContext("2d");
  g.scale(k, k);
  for (let [i, o] of S.items.entries()) {
    if (o.pg !== pg || o.hide) continue;
    let { x, y, w, h } = o;
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate(rad(o.angle));
    g.translate(-w / 2, -h / 2);
    g.fillStyle = o.fill;
    if (o.im) {
      let im = await raster(
          o.im,
          Math.max(180, Math.ceil(Math.min(6000, (k * Math.max(w, h) * o.crop) / 90))),
        ),
        s = o.crop / 100,
        cover = o.fit === "채우기" || (o.fit === "보드 설정" && p.crop);
      g.save();
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      let scale = s * (cover ? Math.max : Math.min)(w / im.width, h / im.height);
      g.drawImage(
        im,
        ((w - im.width * scale) * o.cropX) / 100,
        ((h - im.height * scale) * o.cropY) / 100,
        im.width * scale,
        im.height * scale,
      );
      g.restore();
      if (p.numbers || p.labels) {
        let t = (p.numbers ? String(i + 1).padStart(2, "0") : "") + (p.labels ? " " + o.name : ""),
          fs = Math.min(25, h * 0.15, w * 0.17);
        g.font = "640 " + fs + "px P";
        g.fillStyle = "#191919";
        let tw = Math.min(g.measureText(t).width + fs * 0.85, w);
        g.fillRect(0, h - fs * 1.5, tw, fs * 1.5);
        g.fillStyle = "white";
        g.fillText(t, fs * 0.35, h - fs * 0.37, tw - fs * 0.7);
      }
    } else {
      if (o.kind === "화살표") {
        let p = new Path2D("M0 40H73V0L100 50L73 100V60H0Z");
        g.save();
        g.scale(w / 100, h / 100);
        g.fill(p);
        g.restore();
      } else if (o.kind !== "텍스트") g.fillRect(0, 0, w, h);
      if (["텍스트", "메모"].includes(o.kind)) {
        g.font = "720 " + o.font + "px P";
        if (o.kind === "메모") g.fillStyle = "#181818";
        g.fillText(o.name, 8, Math.min(o.font + 8, h), Math.max(1, w - 16));
      }
    }
    if (edit && S.sel.includes(o.key)) {
      g.lineWidth = 3 / k;
      g.strokeStyle = "#4362ff";
      g.strokeRect(0, 0, w, h);
      g.fillStyle = "#4362ff";
      g.fillRect(w - 7 / k, h - 7 / k, 14 / k, 14 / k);
    }
    g.restore();
  }
  return c;
}
