let coord7 = null,
  tool7 = "선택",
  measure7 = null,
  active7 = null,
  checkData7 = null;
function project7(o, v) {
  let a = box7(o),
    p = S.p;
  if (v === "평면") return { x: o.x, y: o.y, w: o.w, h: o.d, rot: o.angle, s: o.z + o.h };
  let left = v === "좌측",
    side = left || v === "우측",
    back = v === "후면";
  return {
    x: side ? (left ? o.y : p.d - o.y) : back ? p.w - o.x : o.x,
    y: p.h - o.z - o.h / 2,
    w: side ? a.d : a.w,
    h: o.h,
    rot: 0,
    s: side ? (left ? -o.x : o.x) : back ? -o.y : o.y,
  };
}
function drawObject7(g, o, im, v, k, edit, bad, p) {
  let { x, y, w, h, rot } = project7(o, v),
    top = v === "평면",
    t = o.type,
    ink = "#3e494c",
    col = o.color,
    r = 1 / k;
  g.save();
  g.translate(x, y);
  g.rotate(rad(rot));
  let rect = (x = -0.5, y = -0.5, W = 1, H = 1, c = col) => {
      g.fillStyle = c;
      g.fillRect(x * w, y * h, w * W, h * H);
      g.strokeRect(x * w, y * h, w * W, h * H);
    },
    oval = (x, y, W, H, c = col) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x * w, y * h, (W * w) / 2, (H * h) / 2, 0, 0, 7);
      g.fill();
      g.stroke();
    },
    draw = (arr) => {
      g.beginPath();
      arr.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
      g.stroke();
    },
    map = (a = 1, b = 1) => {
      if (im) g.drawImage(im, (-w * a) / 2, (-h * b) / 2, w * a, h * b);
    };
  g.strokeStyle = ink;
  g.lineWidth = 1.18 * r;
  if (area7(o)) {
    g.globalAlpha = 0.54;
    g.setLineDash([8 * r, 4 * r]);
  }
  if (t === "arrow" || t === "enter") {
    let a = new Path2D("M-13 50V-7H-46L0 -50L46 -7H13V50Z");
    g.save();
    g.scale(w / 100, h / 100);
    g.fillStyle = col;
    g.fill(a);
    g.restore();
  } else if (t === "door" && top) {
    rect();
    let s = o.hinge === "왼쪽" ? -1 : 1;
    g.beginPath();
    g.arc(s * w * 0.5, 0, w, s < 0 ? 0 : PI / 2, s < 0 ? PI / 2 : PI);
    g.lineTo(s * w * 0.5, 0);
    g.stroke();
  } else if (person7(o)) {
    if (top) {
      if (t === "wheel") {
        rect();
        for (let i of [-1, 1]) rect(i * 0.45 - 0.032, -0.27, 0.064, 0.54, ink);
      }
      oval(0, 0, 0.99, 0.62);
      oval(0, 0.015, 0.45, 0.51, "#f2d3b0");
      draw([
        [-0.1, 0.18],
        [0, 0.42],
        [0.1, 0.18],
      ]);
    } else {
      oval(0, -0.398, 0.47, 0.19, "#f2d3b0");
      oval(0, -0.102, 0.86, 0.43);
      for (let j of [-1, 1]) rect(j * 0.18 - 0.12, 0.06, 0.24, 0.44, ink);
      if (t === "wheel") oval(0, 0.25, 0.98, 0.5, ink);
    }
  } else if (["round", "bin", "stool", "drum", "pin", "tape", "reach", "mug", "rotate"].includes(t) && top) {
    oval(0, 0, 1, 1);
    if (t === "tape" || t === "mug") oval(0, 0, 0.65, 0.65, "white");
    map();
  } else if (t === "bear") {
    oval(0, 0.135, 0.82, 0.72);
    for (let i of [-1, 1]) oval(i * 0.3, -0.353, 0.29, 0.29);
    oval(0, -0.14, 0.96, 0.59);
    for (let i of [-1, 1]) oval(i * 0.163, -0.175, 0.07, 0.08, ink);
  } else if (t === "table" || t === "bench" || t === "stool" || t === "round") {
    if (top) {
      rect();
      map();
      g.setLineDash([6 * r, 5 * r]);
      g.strokeRect(-w * 0.463, -h * 0.414, w * 0.926, h * 0.828);
    } else {
      rect(-0.5, -0.5, 1, 0.068);
      for (let i of [-0.431, 0.381]) rect(i, -0.433, 0.05, 0.93, ink);
    }
  } else if (t === "mesh" || t === "peg") {
    if (top) {
      rect(-0.5, -0.04, 1, 0.08, ink);
      for (let a of [-0.45, 0.39]) rect(a, -0.5, 0.06, 1, ink);
    } else {
      for (let a = 0; a <= 12; a++) {
        let f = a / 12 - 0.5;
        draw([
          [f, -0.5],
          [f, 0.5],
        ]);
        draw([
          [-0.5, f],
          [0.5, f],
        ]);
      }
      map();
    }
  } else if (t === "stand" || t === "key") {
    if (top && t === "stand") oval(0, 0, 1, 1);
    else if (im) map();
    else rect();
  } else if (t === "cloth" && top) {
    g.strokeRect(-w / 2, -h / 2, w, h);
  } else if (["rack", "cart", "bookshelf"].includes(t) && !top) {
    for (let i of [-0.5, 0.46]) rect(i, -0.5, 0.04, 1, ink);
    for (let j = 0; j < 4; j++) rect(-0.5, -0.5 + 0.306 * j, 1, 0.041);
  } else if (t.startsWith("steps")) {
    let n = +t.at(-1);
    for (let i = 0; i < n; i++) rect(-0.5, i / n - 0.5, 1, 1 / n, i % 2 ? col : "#e6edee");
  } else {
    rect();
    if (top && t === "chair") rect(-0.5, -0.5, 1, 0.12, ink);
    if (top && ["crate", "carton", "ban", "zone", "glass"].includes(t)) {
      draw([
        [-0.5, -0.5],
        [0.5, 0.5],
      ]);
      draw([
        [-0.5, 0.5],
        [0.5, -0.5],
      ]);
    }
    if (!top && t === "frame") rect(-0.47, -0.47, 0.94, 0.94, "#fff");
    if (!top && t === "speaker") {
      oval(0, -0.21, 0.7, 0.34, ink);
      oval(0, 0.2, 0.7, 0.34, ink);
    }
    if ((top && ["book", "card", "table"].includes(t)) || (!top && !["book", "card"].includes(t)))
      map(t === "frame" ? 0.86 : 1, t === "frame" ? 0.86 : 1);
  }
  g.globalAlpha = 1;
  g.setLineDash([]);
  if (p.labels && w * k > 80 && h * k > 29 && (!im || area7(o))) {
    g.font = "620 " + 16 * r + "px P";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffffffdf";
    let ww = Math.min(w * 0.96, g.measureText(o.name).width + 16 * r);
    g.fillRect(-ww / 2, -12 * r, ww, 24 * r);
    g.fillStyle = "#162523";
    g.fillText(o.name, 0, 0, ww - 7 * r);
  }
  if (edit && (S.sel.includes(o.key) || (bad && S.tab === "검사"))) {
    let focus = S.sel.includes(o.key);
    g.strokeStyle = focus ? "#007d82" : "#ed4a18";
    g.lineWidth = (focus ? 3 : 2) * r;
    g.strokeRect(-w / 2 - 2 * r, -h / 2 - 2 * r, w + 4 * r, h + 4 * r);
    if (focus && o.key === S.sel[0]) {
      g.fillStyle = accent;
      g.fillRect(w / 2 - 8 * r, h / 2 - 8 * r, 16 * r, 16 * r);
      if (top) {
        g.beginPath();
        g.moveTo(0, -h / 2);
        g.lineTo(0, -h / 2 - 32 * r);
        g.stroke();
        g.beginPath();
        g.arc(0, -h / 2 - 32 * r, 9 * r, 0, 7);
        g.fill();
      }
    }
  }
  g.restore();
}
async function drawing7(v, edit = false, wallOnly = false) {
  let p = S.p,
    top = v === "평면",
    W = ["좌측", "우측"].includes(v) ? p.d : p.w,
    H = top ? p.d : p.h,
    k = Math.min((light ? 1270 : 2150) / W, (light ? 900 : 1490) / H),
    m = p.dims || wallOnly ? 102 : 8,
    c = canvas(W * k + 2 * m, H * k + 2 * m, "#f6f6f3"),
    g = c.getContext("2d"),
    poly = top
      ? roomPoly7()
      : [
          [0, 0],
          [W, 0],
          [W, H],
          [0, H],
        ],
    a = visible7().sort((a, b) => project7(a, v).s - project7(b, v).s);
  if (wallOnly)
    a = a.filter(
      (o) => ({ 정면: o.y, 후면: p.d - o.y, 좌측: p.w - o.x, 우측: o.x })[v] < Math.max(480, p.thick * 3),
    );
  if (edit) coord7 = { m, k, a, W, H };
  let tex = await textureList7(a);
  g.translate(m, m);
  g.scale(k, k);
  g.beginPath();
  poly.forEach(([x, y]) => g.lineTo(x, y));
  g.closePath();
  g.fillStyle = top ? p.floor : p.wall;
  g.fill();
  g.lineWidth = 3 / k;
  g.strokeStyle = "#586163";
  g.stroke();
  g.save();
  g.clip();
  if (top && S.plan) {
    let im = await raster(S.plan.im, 2400);
    g.globalAlpha = p.opacity / 100;
    g.drawImage(im, S.plan.x, S.plan.y, S.plan.w, S.plan.h);
    g.globalAlpha = 1;
  }
  if (p.grid && !wallOnly) {
    let step = [10, 20, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => s * k >= 24) || 10000;
    g.strokeStyle = "#636c7140";
    g.lineWidth = 1 / k;
    g.beginPath();
    for (let x = step; x < W; x += step) {
      g.moveTo(x, 0);
      g.lineTo(x, H);
    }
    for (let y = step; y < H; y += step) {
      g.moveTo(0, y);
      g.lineTo(W, y);
    }
    g.stroke();
  }
  if (top && p.walls !== "없음") {
    g.fillStyle = "#5f696a";
    g.fillRect(0, -p.thick, W, p.thick);
    if (p.walls === "3면") {
      g.fillRect(-p.thick, 0, p.thick, H);
      g.fillRect(W, 0, p.thick, H);
    }
  }
  g.restore();
  if (S.p.shape !== "직사각형" && top && S.p.walls !== "없음" && edit)
    flag("배경 벽은 직사각형 기준입니다. 개별 벽을 추가하세요.");
  let bad = new Set(checkData7?.flags.map((f) => f.key));
  for (let o of a) drawObject7(g, o, tex.get(o.key), v, k, edit, bad.has(o.key), p);
  if (p.dims || wallOnly) {
    let f = 23 / k;
    dimension(g, 0, -36 / k, W, -36 / k, W + " mm", f);
    dimension(g, -34 / k, H, -34 / k, 0, H + " mm", f);
    if (current7() && edit) {
      let { x, y, w, h } = project7(current7(), v);
      dimension(g, x - w / 2, y + h / 2 + 42 / k, x + w / 2, y + h / 2 + 42 / k, fmt(w) + " mm", f, accent);
    }
    g.font = "650 " + 22 / k + "px P";
    g.textAlign = "start";
    g.fillStyle = "#303635";
    g.fillText(v + "도    /    " + S.sceneName, 0, H + 62 / k, W * 0.72);
    g.textAlign = "right";
    g.fillText("단위 mm", W, H + 62 / k);
  }
  if (top && measure7 && edit) {
    let [x, y, X, Y] = measure7;
    dimension(g, x, y, X, Y, fmt(Math.hypot(x - X, y - Y)) + " mm", 27 / k, "#fd4928");
  }
  return c;
}
function camera7(view = S.view, mock = false) {
  let p = S.p,
    ls = visible7(),
    box = ls.map(box7),
    lo = Math.min(0, ...box.map((a) => a.x)),
    hi = Math.max(p.w, ...box.map((a) => a.X)),
    depth = Math.max(p.d, ...box.map((a) => a.Y)),
    H = Math.max(700, ...ls.map((o) => o.h + o.z), p.walls === "없음" ? 0 : p.h),
    span = Math.max((hi - lo) * 0.87, depth * 0.89, H * 1.2),
    yaw = view === "부스 정면" ? 0 : p.yaw,
    pitch = view === "부스 정면" ? 3 : p.pitch,
    eye = null,
    aim = null;
  if (["관람객", "판매자"].includes(view)) {
    let a = ls.find((o) => o.type === "seller"),
      staff = view === "판매자",
      angle = rad(p.heading + (staff ? 180 : 0));
    eye = staff ? [a?.x ?? p.w / 2, (a?.z || 0) + p.eye, (a?.y ?? 500) + 210] : [p.camX, p.eye, p.camY];
    aim = [eye[0] + Math.sin(angle) * p.d, p.eye - 240, eye[2] - Math.cos(angle) * p.d];
  }
  if (view === "등각") {
    let a = Math.abs(Math.sin(rad(yaw))),
      b = Math.abs(Math.cos(rad(yaw))),
      A = Math.abs(Math.sin(rad(pitch))),
      B = Math.abs(Math.cos(rad(pitch)));
    span = Math.max(
      span,
      (H * B + ((hi - lo) * a + depth * b) * A) * 1.055,
      ((hi - lo) * b + depth * a) * 0.75,
    );
  }
  return finish3D(
    [(hi + lo) / 2, H * 0.5, depth / 2],
    span,
    yaw,
    pitch,
    view !== "등각" && p.persp,
    eye,
    aim,
  );
}
async function buildScene7(view, edit) {
  let p = S.p,
    ls = visible7(),
    tex = await textureList7(ls),
    scene = scene3D(light ? 1080 : 1800, light ? 756 : 1260, p.shadow),
    poly = roomPoly7(),
    shape = new TH.Shape(poly.map(([x, y]) => new TH.Vector2(x, -y)));
  let floor = mesh3(
    scene,
    new TH.ExtrudeGeometry(shape, { depth: Math.max(12, p.floorH), bevelEnabled: false }),
    p.floor,
    0,
    0,
    0,
  );
  floor.rotation.x = -PI / 2;
  floor.position.y = -Math.max(12, p.floorH);
  if (p.surface !== "단색") {
    let step = p.surface === "나무" ? 160 : 600;
    for (let y = step; y < p.d && y / step < 220; y += step) {
      if (p.shape === "다각형") break;
      let L = p.shape === "L자" && y > p.d * 0.56 ? p.w * 0.6 : p.w;
      line3(
        scene,
        [
          [0, 1, y],
          [L, 1, y],
        ],
        p.surface === "나무" ? "#b5a893" : "#abb0ae",
      );
    }
  }
  if (p.walls !== "없음") {
    box3(scene, p.w, p.h, p.thick, p.w / 2, p.h / 2, -p.thick / 2, p.wall);
    if (p.walls === "3면")
      for (let x of [-p.thick / 2, p.w + p.thick / 2])
        box3(scene, p.thick, p.h, p.d, x, p.h / 2, p.d / 2, p.wall, {
          alpha: view === "등각" && x > 0 ? 0.22 : 1,
        });
  }
  active7 = new Map();
  for (let o of ls) {
    let group = model7(scene, o, tex.get(o.key), edit && S.sel.includes(o.key));
    active7.set(o.key, group);
  }
  return camera7(view);
}
async function draw7(n) {
  let c;
  try {
    c = flat7() ? await drawing7(S.view, true) : await buildScene7(S.view, true);
  } catch (e) {
    if (!failed3D) throw e;
    S.view = "평면";
    toolUI();
    ui7();
    c = await drawing7("평면", true);
    toast("WebGL 2를 사용할 수 없어 평면도로 열었어요.");
  }
  if (n !== renderN) return;
  show(c);
  status(
    S.sceneName + "   /   " + S.p.w + " × " + S.p.d + " × " + S.p.h + " mm   ·   " + S.objs.length + "개",
    "기준점  좌상단  ·  Z는 바닥부터 측정",
  );
  flag(
    tool7 !== "선택"
      ? tool7 + " · 두 지점을 드래그하세요"
      : flat7()
        ? "도면  /  " + S.view + "    ·    mm"
        : S.view === "관람객"
          ? "W A S D 이동   ·   ← → 회전"
          : S.view + "   /   빈 곳 드래그로 회전",
  );
}
