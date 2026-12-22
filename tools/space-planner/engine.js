// 도면과 장면에 같은 객체의 중심 X,Y, 바닥 Z를 쓴다.
const get7 = (k) => S.objs.find((o) => o.key === k),
  current7 = () => get7(S.sel[0]),
  picked7 = () => S.objs.filter((o) => S.sel.includes(o.key)),
  visible7 = () => S.objs.filter((o) => !o.hidden && !parents7(o).some((q) => q.hidden)),
  views7 = ["평면", "정면", "좌측", "우측", "후면", "등각", "자유 3D", "관람객", "판매자", "부스 정면"],
  flat7 = (v = S.view) => views7.indexOf(v) < 5;
function parents7(o) {
  let a = [],
    p = o;
  while (p?.parent) {
    p = get7(p.parent);
    if (!p || a.includes(p) || p === o) break;
    a.push(p);
  }
  return a;
}
function family7(arr) {
  return S.objs.filter((o) => arr.includes(o) || parents7(o).some((q) => arr.includes(q)));
}
function turn7(x, y, a) {
  let s = Math.sin(rad(a)),
    c = Math.cos(rad(a));
  return [x * c - y * s, x * s + y * c];
}
function corners7(o) {
  let a = o.w / 2,
    b = o.d / 2;
  return [
    [-a, -b],
    [a, -b],
    [a, b],
    [-a, b],
  ].map(([x, y]) => {
    let [u, v] = turn7(x, y, o.angle);
    return [u + o.x, v + o.y];
  });
}
function local7(o, x, y) {
  return turn7(x - o.x, y - o.y, -o.angle);
}
function box7(o) {
  let a = rad(o.angle),
    w = Math.abs(o.w * Math.cos(a)) + Math.abs(o.d * Math.sin(a)),
    d = Math.abs(o.w * Math.sin(a)) + Math.abs(o.d * Math.cos(a));
  return { x: o.x - w / 2, y: o.y - d / 2, X: o.x + w / 2, Y: o.y + d / 2, w, d };
}
function contains7(o, x, y) {
  let [a, b] = local7(o, x, y);
  return Math.abs(a) <= o.w / 2 + 0.01 && Math.abs(b) <= o.d / 2 + 0.01;
}
function overlap7(a, b) {
  if (a.z >= b.z + b.h - 0.01 || b.z >= a.z + a.h - 0.01) return false;
  let p = corners7(a),
    q = corners7(b);
  for (let r of [a.angle, b.angle])
    for (let k of [0, 90]) {
      let u = rad(r + k),
        f = ([x, y]) => x * Math.cos(u) + y * Math.sin(u),
        l = p.map(f),
        t = q.map(f);
      if (Math.max(...l) <= Math.min(...t) + 0.01 || Math.max(...t) <= Math.min(...l) + 0.01) return false;
    }
  return true;
}
function roomPoly7() {
  let { w, d, poly, shape } = S.p;
  if (shape === "L자")
    return [
      [0, 0],
      [w, 0],
      [w, d * 0.56],
      [w * 0.6, d * 0.56],
      [w * 0.6, d],
      [0, d],
    ];
  if (shape === "다각형") {
    let pts = poly
      .split(/[;\n]/)
      .map((t) => t.trim().split(/[, ]+/).map(Number))
      .filter((a) => a.length === 2 && a.every(Number.isFinite));
    if (pts.length >= 3) return pts;
  }
  return [
    [0, 0],
    [w, 0],
    [w, d],
    [0, d],
  ];
}
function areaPoly7(poly) {
  return (
    Math.abs(
      sum(poly.map(([x, y], i) => x * poly[(i + 1) % poly.length][1] - y * poly[(i + 1) % poly.length][0])),
    ) / 2
  );
}
function inside7(poly, x, y) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    let [X, Y] = poly[i],
      [u, v] = poly[j];
    if (
      Math.abs((x - X) * (v - Y) - (y - Y) * (u - X)) < 0.01 &&
      x >= Math.min(X, u) - 0.01 &&
      x <= Math.max(X, u) + 0.01 &&
      y >= Math.min(Y, v) - 0.01 &&
      y <= Math.max(Y, v) + 0.01
    )
      return true;
    if (Y > y !== v > y && x < ((u - X) * (y - Y)) / (v - Y) + X) ok = !ok;
  }
  return ok;
}
function shift7(objs, dx, dy, dz = 0) {
  for (let q of family7(objs)) {
    q.x += dx;
    q.y += dy;
    q.z += dz;
  }
}
function rotate7(objs, delta) {
  let c = objs[0];
  if (!c) return;
  let { x, y } = c;
  for (let a of family7(objs)) {
    let [u, v] = turn7(a.x - x, a.y - y, delta);
    a.x = x + u;
    a.y = y + v;
    a.angle = ((a.angle + delta + 540) % 360) - 180;
  }
}
function supportTop7(a, x, y, shelf = 0) {
  let t = a.type;
  if (t.startsWith("steps")) {
    let n = +t.at(-1),
      v = local7(a, x, y)[1];
    return a.z + (a.h * (n - clamp(Math.floor((v / a.d + 0.5) * n), 0, n - 1))) / n;
  }
  if (shelf && ["rack", "bookshelf", "cart"].includes(t))
    return a.z + (0.08 + (0.92 * (shelf - 1)) / 3) * a.h;
  return a.z + a.h;
}
function check7() {
  let a = visible7(),
    poly = roomPoly7(),
    flags = [],
    eq = (o, text, b) => flags.push({ key: o.key, text: o.name + " · " + text + (b ? " / " + b.name : "") }),
    p = S.p,
    rels = new Map(a.map((o) => [o, parents7(o)])),
    root = a.filter((o) => !o.parent && !area7(o) && o.z < 12),
    used = sum(root.map((o) => o.w * o.d)),
    area = areaPoly7(poly),
    table = a.filter((o) => o.type === "table"),
    free = sum(
      table.map((o) =>
        Math.max(
          0,
          o.w * o.d -
            sum(
              a
                .filter((q) => q.parent === o.key && q.type !== "cloth" && q.z >= o.z + o.h - 1)
                .map((q) => q.w * q.d),
            ),
        ),
      ),
    );
  for (let [i, o] of a.entries()) {
    let r = box7(o),
      corn = corners7(o),
      b = get7(o.parent);
    if (!corn.every(([x, y]) => inside7(poly, x, y)) || o.z < 0 || o.z + o.h > p.h) eq(o, "공간 이탈");
    if (
      b &&
      support7(b) &&
      o.type !== "cloth" &&
      o.z >= b.z + b.h * 0.2 &&
      !corn.every(([x, y]) => contains7(b, x, y))
    )
      eq(o, "받침 밖 돌출", b);
    if (
      o.z > 3 &&
      !o.parent &&
      !area7(o) &&
      !["print", "label", "panel", "frame", "light", "hang", "window", "spot", "power", "screen"].includes(
        o.type,
      ) &&
      !a.some((q) => support7(q) && contains7(q, o.x, o.y) && Math.abs(supportTop7(q, o.x, o.y) - o.z) < 3)
    )
      eq(o, "공중 배치 · 지지 확인");
    for (let j = 0; j < i; j++) {
      let q = a[j];
      if (rels.get(o).includes(q) || rels.get(q).includes(o)) continue;
      let u = box7(q),
        gx = Math.max(r.x - u.X, u.x - r.X),
        gy = Math.max(r.y - u.Y, u.y - r.Y);
      if (gx <= 0 && gy <= 0) {
        if (o.type === "ban" || q.type === "ban") eq(o, "금지 영역 교차", q);
        else if (
          !area7(o) &&
          !area7(q) &&
          !["cloth"].includes(o.type) &&
          !["cloth"].includes(q.type) &&
          overlap7(o, q)
        ) {
          let t = o.type === "table" ? o : q.type === "table" ? q : null,
            s = t === o ? q : o;
          if (!(t && s.z + s.h < t.z + t.h * 0.89)) eq(o, "외접 상자 겹침", q);
        }
      } else if (
        o.z < 10 &&
        q.z < 10 &&
        !area7(o) &&
        !area7(q) &&
        !person7(o) &&
        !person7(q) &&
        (gx < 0 || gy < 0) &&
        Math.max(gx, gy) < p.pass
      )
        eq(o, "축 방향 틈 " + fmt(Math.max(gx, gy)) + " mm < 기준", q);
    }
    if (["frame", "print", "monitor", "screen"].includes(o.type)) {
      let forward = turn7(0, 1, o.angle);
      for (let q of root) {
        if (q === o || q.z + q.h < Math.min(p.eye, o.z + o.h / 2) || person7(q)) continue;
        let x = q.x - o.x,
          y = q.y - o.y,
          dot = x * forward[0] + y * forward[1];
        if (dot > 0 && dot < 2400 && Math.abs(x * forward[1] - y * forward[0]) < Math.max(q.w, q.d) * 0.45)
          eq(o, "정면 시야 가림 후보", q);
      }
    }
  }
  if (table.length && Math.min(...table.map((o) => box7(o).y)) < p.staff)
    eq(table[0], "뒤쪽 판매자 여유 부족 · 사용자 기준 " + p.staff + " mm");
  let points = a.filter((o) => o.type === "power"),
    cables = sum(a.filter((o) => o.type === "cable").map((o) => o.w)),
    power = points.length
      ? sum(
          a
            .filter((o) =>
              ["monitor", "projector", "speaker", "tower", "laptop", "light", "spot"].includes(o.type),
            )
            .map((o) =>
              Math.min(...points.map((q) => Math.abs(o.x - q.x) + Math.abs(o.y - q.y) + Math.abs(o.z - q.z))),
            ),
        )
      : 0;
  return {
    flags,
    area,
    free,
    used,
    cables,
    power,
    cost: sum(S.objs.map((o) => o.cost * o.qty)),
    products: sum(a.filter((o) => o.cat === 3).map((o) => o.qty)),
    fixtures: sum(a.filter((o) => o.cat < 3).map((o) => o.qty)),
    staff: table.length ? Math.min(...table.map((o) => box7(o).y)) : 0,
  };
}
let media7 = new Map(),
  map7 = new Map(),
  movie7 = false;
async function texture7(o, w, h) {
  let key = JSON.stringify([
    o.key,
    o.im?.id,
    o.im?.page,
    o.video,
    o.text,
    o.fit,
    o.margin,
    o.cropX,
    o.cropY,
    w,
    h,
    o.color,
    light,
  ]);
  if (map7.has(key)) return map7.get(key);
  let s = Math.min((light ? 400 : 960) / Math.max(w, h), 6),
    c = canvas(w * s, h * s),
    g = c.getContext("2d"),
    m = Math.min(o.margin * s, c.width * 0.47, c.height * 0.47);
  if (o.video) {
    let v = media7.get(o.video);
    if (!v) {
      v = document.createElement("video");
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.src = urlOf(o.video);
      await new Promise((yes, no) => {
        v.onloadeddata = yes;
        v.onerror = () => no(Error("영상 코덱이 지원되지 않아요."));
      });
      media7.set(o.video, v);
    }
    v.width = v.videoWidth;
    v.height = v.videoHeight;
    place(g, v, m, m, c.width - 2 * m, c.height - 2 * m, o.fit === "채우기", o.cropX / 100, o.cropY / 100);
  } else if (o.im)
    place(
      g,
      await raster(o.im, light ? 480 : 1200),
      m,
      m,
      c.width - 2 * m,
      c.height - 2 * m,
      o.fit === "채우기",
      o.cropX / 100,
      o.cropY / 100,
    );
  if (o.text) {
    if (!o.im) {
      g.fillStyle = o.type === "cloth" ? o.color : "#faf8f4";
      g.fillRect(0, 0, c.width, c.height);
    }
    let lines = o.text.split("|"),
      fs = Math.min(
        c.height / (lines.length * 1.55),
        (c.width / Math.max(3, ...lines.map((t) => t.length))) * 0.98,
      );
    g.fillStyle = o.type === "cloth" ? "#ffffff" : "#131416";
    g.font = "740 " + fs + "px P";
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach((t, i) =>
      g.fillText(t, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * fs * 1.22, c.width * 0.91),
    );
  }
  if (map7.size > (light ? 16 : 54)) map7.delete(map7.keys().next().value);
  if (!o.video) map7.set(key, c);
  return c;
}
async function textureList7(ls) {
  let m = new Map();
  for (let o of ls)
    if (o.text || o.im || o.video)
      m.set(o.key, await texture7(o, o.w, ["card", "book", "pin", "table"].includes(o.type) ? o.d : o.h));
  return m;
}
