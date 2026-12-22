function shape2(g, o, w, h) {
  let path = new Path2D(),
    type = o.type,
    c = o.color;
  path.roundRect(0, 0, w, h, Math.min(o.radius, w / 2, h / 2));
  if (["coin", "oval", "disk"].includes(type)) {
    path = new Path2D();
    path.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7);
  }
  if (["body", "hand", "bear", "bottle", "key"].includes(type)) {
    let d = {
      body: "M50 0 A12 7 0 1 0 50 14 A12 7 0 1 0 50 0 M27 15H73L99 50L88 53L69 29L77 100H56L50 58L44 100H23L31 29L12 53L1 50Z",
      hand: "M30 100 L6 67 Q-6 47 6 48L25 61L17 18Q23 9 31 18L39 45L38 4Q45 -4 51 5L54 44L59 10Q68 4 73 13L70 46L86 23Q94 19 99 28L89 78L75 100Z",
      bear: "M15 21C-12 -4 30 -6 33 10H67C70 -6 112 -4 85 21C113 37 93 50 79 53L100 75L85 80L77 70L89 100H55L50 87L45 100H11L23 70L15 80L0 75L21 53Q-5 35 15 21Z",
      bottle: "M31 0H69V14L99 24V100H1V24L31 14Z",
      key: "M40 40A46 22 0 1 1 60 40V80H83V100H40Z",
    }[type];
    path = new Path2D();
    path.addPath(new Path2D(d), new DOMMatrix().scale(w / 100, h / 100));
  }
  g.fillStyle = c;
  g.fill(path);
  g.strokeStyle = "#333945";
  g.lineWidth = Math.min(w, h) * 0.009;
  g.stroke(path);
  g.fillStyle = "#222935";
  let txt = (s, x, y, z) => {
    g.textAlign = "center";
    g.font = "690 " + z + "px P";
    g.fillText(s, x, y, w * 0.88);
  };
  if (type === "card") {
    g.fillRect(w * 0.07, h * 0.31, w * 0.15, h * 0.2);
    txt("ID–1", w * 0.8, h * 0.22, h * 0.12);
    txt("0000   0000   0000   0000", w / 2, h * 0.76, h * 0.115);
  }
  if (type === "coin" || type === "disk") {
    g.beginPath();
    g.arc(w / 2, h / 2, w * (type === "disk" ? 0.12 : 0.43), 0, 7);
    g.stroke();
    if (type === "coin") txt(o.name, w / 2, h * 0.56, h * 0.23);
  }
  if (type === "note") {
    g.strokeRect(w * 0.04, h * 0.08, w * 0.92, h * 0.84);
    txt(o.name, w / 2, h * 0.6, h * 0.27);
  }
  if (type === "phone" || type === "screen") {
    g.fillRect(w * 0.03, h * 0.04, w * 0.94, h * 0.91);
    g.fillStyle = "#e4e4e4";
    g.beginPath();
    g.arc(w * 0.5, h * 0.068, h * 0.012, 0, 7);
    g.fill();
  }
  if (type === "can" || type === "pen") {
    g.fillRect(0, 0.07 * h, w, h * 0.03);
    g.fillRect(0, 0.83 * h, w, h * 0.03);
  }
  if (type === "rule") for (let x = 0; x < w; x++) g.fillRect(x, 0, 0.2, x % 10 === 0 ? h * 0.4 : h * 0.2);
  if (type === "keyboard")
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 18; i++) g.fillRect(((i + 0.2) * w) / 18, ((j + 0.2) * h) / 6, w / 23, h / 8);
  if (type === "glasses")
    for (let i of [0.255, 0.745]) {
      g.beginPath();
      g.ellipse(w * i, h / 2, w * 0.223, h * 0.43, 0, 0, 7);
      g.stroke();
    }
}
async function surface2(o, back = false) {
  let f = back ? o.back || o.im : o.im,
    W = Math.max(o.w, o.h),
    k = Math.min(1600 / W, 24),
    c = canvas(o.w * k, o.h * k),
    g = c.getContext("2d");
  g.scale(c.width / o.w, c.height / o.h);
  if (f) {
    let im = await raster(f, light ? 650 : 1800);
    if (o.trim) {
      let b = pixels(im),
        x = im.width,
        y = im.height,
        X = 0,
        Y = 0;
      for (let j = 0; j < b.length; j += 4)
        if (b[j + 3]) {
          let a = (j / 4) % im.width,
            r = (j / 4 / im.width) | 0;
          x = Math.min(x, a);
          y = Math.min(y, r);
          X = Math.max(a, X);
          Y = Math.max(r, Y);
        }
      if (X >= x) {
        let t = canvas(X - x + 1, Y - y + 1);
        t.getContext("2d").drawImage(im, -x, -y);
        im = t;
      }
    }
    let m = Math.min(o.margin, Math.min(o.w, o.h) * 0.48);
    place(g, im, m, m, o.w - 2 * m, o.h - 2 * m);
    if (!o.white) {
      g.globalCompositeOperation = "destination-in";
      g.fillStyle = "#000a";
      g.fillRect(0, 0, o.w, o.h);
    }
  } else shape2(g, o, o.w, o.h);
  return c;
}
function bounds2(objs = S.objs, view = S.p.view) {
  let ls = objs.map((o) => {
    let a = rad(o.rot),
      w = Math.abs(Math.cos(a)) * o.w + Math.abs(Math.sin(a)) * o.h,
      h = Math.abs(Math.sin(a)) * o.w + Math.abs(Math.cos(a)) * o.h;
    return {
      o,
      x: o.x,
      y: o.y,
      w: view === "측면" ? o.t * o.count : w,
      h: view === "평면" ? o.t * o.count : h,
    };
  });
  let l = Math.min(...ls.map((q) => q.x - q.w / 2)),
    r = Math.max(...ls.map((q) => q.x + q.w / 2)),
    t = Math.min(...ls.map((q) => q.y - q.h / 2)),
    b = Math.max(...ls.map((q) => q.y + q.h / 2));
  return { ls, l, r, t, b, w: r - l, h: b - t, cx: (l + r) / 2, cy: (b + t) / 2 };
}
let coord2;
async function flat2(objs, view, lines, selected = false, bare = false) {
  let a = bounds2(objs, view),
    pad = bare ? 0 : Math.max(a.w, a.h) * 0.15,
    k = Math.min(200, 1800 / (a.w + 2 * pad), 1480 / (a.h + 2 * pad)),
    c = canvas((a.w + pad * 2) * k, (a.h + pad * 2) * k, bare ? null : "#f8f8f6"),
    g = c.getContext("2d"),
    left = a.l - pad,
    top = a.t - pad,
    fs = 21 / k;
  if (selected) coord2 = { k, left, top, ls: a.ls };
  g.scale(k, k);
  g.translate(-left, -top);
  if (S.p.rule && !bare) {
    let step = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((v) => v * k >= 36) || 1000;
    g.font = fs * 0.8 + "px P";
    g.fillStyle = "#555";
    for (let i = 0; i < a.w + 0.01; i += step) {
      g.fillRect(a.l + i, top, 1 / k, fs * 0.6);
      g.fillText(fmt(i), a.l + i, top + fs * 1.5);
    }
    for (let i = 0; i < a.h + 0.01; i += step) {
      g.fillRect(left, a.t + i, fs * 0.55, 1 / k);
      g.fillText(fmt(i), left + fs * 0.7, a.t + i);
    }
  }
  for (let { o, x, y, w, h } of a.ls) {
    g.save();
    g.translate(x, y);
    if (!["측면", "평면"].includes(view)) {
      g.rotate(rad(o.rot));
      g.translate(-o.w / 2, -o.h / 2);
      let im = await surface2(o, view === "뒷면");
      if (o.im && !o.outline && !bare) {
        g.globalAlpha = o.mat === "투명" ? 0.25 : 1;
        g.fillStyle = o.color;
        g.beginPath();
        g.roundRect(0, 0, o.w, o.h, Math.min(o.radius, o.w / 2, o.h / 2));
        g.fill();
        g.globalAlpha = 1;
      }
      g.drawImage(im, 0, 0, o.w, o.h);
      if (!bare && o.hole) {
        g.lineWidth = 1;
        g.strokeStyle = "#606770";
        g.beginPath();
        g.arc(o.w / 2, 4, 2, 0, 7);
        g.stroke();
        g.beginPath();
        g.arc(o.w / 2, -3, 8, 0, 7);
        g.stroke();
      }
    } else {
      g.fillStyle = o.color;
      g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = "#222";
      g.lineWidth = 1 / k;
      g.strokeRect(-w / 2, -h / 2, w, h);
    }
    g.restore();
    if (selected && o.key === S.sel) {
      g.strokeStyle = accent;
      g.lineWidth = 2 / k;
      g.setLineDash([8 / k, 6 / k]);
      g.strokeRect(x - w / 2 - 3 / k, y - h / 2 - 3 / k, w + 6 / k, h + 6 / k);
      g.setLineDash([]);
    }
    if (lines) {
      let yy = y + h / 2 + fs * 1.9;
      dimension(g, x - w / 2, yy, x + w / 2, yy, fmt(w) + " mm", Math.min(fs, w / 4));
      dimension(
        g,
        x - w / 2 - fs * 0.48,
        y + h / 2,
        x - w / 2 - fs * 0.48,
        y - h / 2,
        fmt(h) + " mm",
        Math.min(fs, h / 4),
      );
      g.font = "640 " + fs + "px P";
      g.textAlign = "center";
      g.fillStyle = "#222";
      g.fillText(o.name, x, yy + fs * 1.42, w + fs);
    }
  }
  return c;
}
async function model2(mock = false) {
  let b = bounds2(S.objs, "정면"),
    p = S.p,
    span = Math.max(b.w * 0.84, b.h * 1.46, ...S.objs.map((o) => o.t * o.count * 1.6)),
    scene = scene3D(light ? 960 : 1680, light ? 720 : 1260, p.shadow);
  for (let o of S.objs) {
    let t = o.t * o.count,
      gr = group3(scene, o.x - b.cx, b.cy - o.y, 0);
    gr.userData.key = o.key;
    gr.rotation.z = -rad(o.rot);
    let im = await surface2(o),
      op = {
        alpha: { 투명: 0.31, 반투명: 0.62, 홀로그램: 0.48, 유색: 0.7 }[o.mat] || 1,
        gloss: o.finish === "유광",
      };
    if (!o.im && ["oval", "coin", "disk", "hand", "body", "bear", "bottle", "key"].includes(o.type))
      slab3(gr, o.w, o.h, t, o.color, op, im);
    else
      slab3(
        gr,
        o.w,
        o.h,
        t,
        o.mat === "홀로그램" ? "#c5a7ff" : o.color,
        op,
        o.outline ? im : null,
        o.radius,
        o.hole ? 2 : 0,
      );
    if (o.print !== "뒷면") face3(gr, im, o.w, o.h, 0, 0, t / 2 + 0.03);
    if (o.back || o.print !== "앞면") face3(gr, await surface2(o, true), o.w, o.h, 0, 0, -t / 2 - 0.03, true);
    if (o.hole)
      mesh3(gr, new TH.TorusGeometry(8, 0.8, 8, 45), "#a1a2a4", 0, o.h / 2 + 3, t / 2 + 1, {
        metal: true,
        gloss: true,
      }).rotation.y = 0.77;
    if (o.mat === "홀로그램") {
      let m = canvas(300, 300),
        g = m.getContext("2d"),
        l = g.createLinearGradient(0, 0, 300, 260);
      for (let i = 0; i <= 10; i++) l.addColorStop(i / 10, "hsl(" + i * 80 + " 100% 70%)");
      g.fillStyle = l;
      g.fillRect(0, 0, 300, 300);
      face3(gr, m, o.w, o.h, 0, 0, t / 2 + 0.1, false, 0.25);
    }
  }
  if (!mock && p.desk)
    box3(scene, span * 2, span * 0.025, span * 1.3, 0, -b.h / 2 - span * 0.014, 0, "#d6cbb9");
  return finish3D(
    [0, 0, 0],
    span,
    p.view === "등각" ? 45 : p.yaw,
    p.view === "등각" ? 35.264 : p.pitch,
    p.persp && p.view !== "등각",
  );
}
