function model7(scene, o, im, selection) {
  let { w, d, h, type: t, color: c } = o,
    p = group3(scene, o.x, o.z, o.y),
    ink = "#344044",
    pale = "#efece5",
    skin = "#d5b599",
    mat = {
      metal: o.mat === "금속",
      alpha: o.mat === "투명" ? 0.34 : 1,
      gloss: ["금속", "유광", "투명"].includes(o.mat),
    };
  p.rotation.y = -rad(o.angle);
  p.userData.key = o.key;
  const B = (a = 1, b = 1, e = 1, x = 0, y = 0.5, z = 0, col = c, opt = mat) =>
      box3(p, w * a, h * b, d * e, w * x, h * y, d * z, col, opt),
    C = (r, b, x, y, z, col = c, opt = mat) =>
      cyl3(p, Math.min(w, d) * r, h * b, w * x, h * y, d * z, col, opt),
    O = (a, b, e, x, y, z, col = c) => orb3(p, w * a, h * b, d * e, w * x, h * y, d * z, col),
    front = (x = 0, y = 0.5, z = 0.5, a = 1, b = 1) => {
      if (im) return face3(p, im, w * a, h * b, w * x, h * y, d * z + 0.3);
    },
    top = (y = 1, a = 1, b = 1) => {
      if (im) {
        let m = face3(p, im, w * a, d * b, 0, h * y + 0.18, 0);
        m.rotation.x = -PI / 2;
      }
    },
    both = (fn) => {
      for (let i of [-1, 1]) fn(i);
    },
    legs = (height = 0.94) =>
      both((i) =>
        both((j) =>
          box3(
            p,
            Math.min(w, d) * 0.059,
            h * height,
            Math.min(w, d) * 0.059,
            i * w * 0.418,
            (h * height) / 2,
            j * d * 0.402,
            ink,
          ),
        ),
      ),
    disc = (r, l, x, y, z, col) => {
      let m = mesh3(p, new TH.CylinderGeometry(r, r, l, 28), col, x * w, y * h, z * d);
      m.rotation.x = PI / 2;
      return m;
    },
    wheel = (r, i, y, z) => {
      let m = mesh3(p, new TH.CylinderGeometry(r, r, w * 0.064, 28), ink, i * w * 0.459, y * h, z * d);
      m.rotation.z = PI / 2;
      return m;
    };
  if (t === "table" || t === "bench") {
    legs();
    B(1, 0.064, 1, 0, 0.968, 0);
    both((i) => B(0.045, 0.05, 0.85, i * 0.409, 0.27, 0, ink));
    top();
  } else if (["round", "stool", "drum", "bin"].includes(t)) {
    if (t === "drum" || t === "bin") {
      C(0.5, 1, 0, 0.5, 0);
      if (t === "bin") C(0.43, 0.01, 0, 1, 0, ink);
    } else {
      C(0.5, 0.09, 0, 0.955, 0);
      C(0.07, 0.88, 0, 0.46, 0, ink);
      C(0.32, 0.04, 0, 0.02, 0, ink);
    }
    top();
  } else if (t === "chair") {
    legs(0.51);
    B(1, 0.08, 0.94, 0, 0.54, 0);
    B(1, 0.43, 0.1, 0, 0.785, -0.45);
    front(0, 0.79, -0.397, 1, 0.38);
  } else if (["rack", "cart", "bookshelf", "hanger"].includes(t)) {
    both((i) => both((j) => B(0.044, 0.99, 0.072, i * 0.465, 0.5, j * 0.447, ink)));
    if (t === "hanger") B(1, 0.04, 0.12, 0, 0.98, 0, ink);
    else for (let j = 0; j < 4; j++) B(1, 0.04, 1, 0, 0.06 + (0.92 * j) / 3, 0);
    if (t === "bookshelf") {
      B(1, 1, 0.06, 0, 0.5, -0.47);
      B(0.035, 0.96, 1, 0.07, 0.5, 0);
    }
    if (t === "cart") both((i) => both((j) => wheel(h * 0.05, i, 0.055, j * 0.41)));
  } else if (t === "drawer") {
    B();
    for (let i = 0; i < 3; i++) {
      B(0.93, 0.285, 0.025, 0, 0.17 + 0.328 * i, 0.5, pale);
      B(0.27, 0.028, 0.06, 0, 0.17 + 0.328 * i, 0.525, ink);
    }
  } else if (["crate", "basket", "glass", "carton"].includes(t)) {
    B(1, 0.08, 1, 0, 0.04, 0, ink, {});
    both((i) => {
      B(0.032, 0.955, 1, i * 0.482, 0.52, 0);
      B(1, 0.955, 0.04, 0, 0.52, i * 0.48);
    });
    if (t === "glass" || t === "carton") B(1, 0.04, 1, 0, 0.98, 0);
    if (t === "carton") B(0.14, 0.008, 1, 0, 1, 0, "#e3c189");
    front(0, 0.5, 0.505);
  } else if (t === "cloth") {
    B(1, 0.016, 1, 0, 0.995, 0);
    B(1, 1, 0.005, 0, 0.5, 0.5);
    both((i) => B(0.004, 1, 1, i * 0.5, 0.5, 0));
    front(0, 0.5, 0.505);
  } else if (t === "curtain") {
    for (let j = 0; j < 25; j++) B(0.044, 1, 0.56, (j - 12) * 0.04, 0.5, j % 2 ? 0.19 : -0.19);
  } else if (["mesh", "peg"].includes(t)) {
    if (t === "peg") B(1, 0.96, 0.18, 0, 0.52, 0);
    let nx = Math.min(30, Math.ceil(w / 54)),
      ny = Math.min(32, Math.ceil(h / 54));
    for (let i = 0; i <= nx; i++) {
      let x = i / nx - 0.5;
      if (t === "mesh") B(0.007, 0.99, 0.033, x, 0.5, 0);
      else for (let j = 0; j < ny; j++) disc(5, 3, x * 0.92, 0.08 + (0.89 * j) / ny, 0.1, ink);
    }
    if (t === "mesh") for (let i = 0; i <= ny; i++) B(1, 0.006, 0.03, 0, i / ny, 0);
    both((i) => {
      B(0.023, 1, 0.085, i * 0.487, 0.5, 0);
      B(0.045, 0.027, 1, i * 0.42, 0.014, 0);
    });
    front(0, 0.52, 0.07, 0.94, 0.91);
  } else if (["hook", "clip", "headphone"].includes(t)) {
    let m = mesh3(
      p,
      new TH.TorusGeometry(w * 0.37, w * 0.06, 8, 30, t === "clip" ? 6.28 : 4.3),
      c,
      0,
      h * 0.59,
      0,
      mat,
    );
    m.rotation.z = -0.55;
    if (t === "headphone") both((i) => O(0.21, 0.39, 1, i * 0.38, 0.25, 0));
    else B(0.17, 0.5, 0.95, 0, 0.25, 0);
  } else if (t.startsWith("steps")) {
    let n = +t.at(-1);
    for (let j = 0; j < n; j++) {
      let y = (n - j) / n,
        z = (j + 0.5) / n - 0.5;
      B(1, 0.035, 1 / n, 0, y - 0.0175, z);
      B(1, 1 / n, 0.018, 0, y - 0.5 / n, z + 0.49 / n);
      both((i) => B(0.03, y, 1 / n, i * 0.482, y / 2, z));
    }
  } else if (["holder", "slant", "sign", "banner", "stativ", "arm"].includes(t)) {
    B(1, 0.06, 1, 0, 0.03, 0, ink);
    if (["holder", "slant"].includes(t)) {
      B(1, 0.23, 0.045, 0, 0.13, 0.47);
      let m = B(1, 0.93, 0.06, 0, 0.525, -0.16);
      m.rotation.x = 0.27;
      let f = front(0, 0.525, -0.1, 1, 0.9);
      if (f) f.rotation.x = 0.27;
    } else if (["arm", "stativ"].includes(t)) {
      B(0.09, 0.89, 0.12, 0, 0.49, 0, ink);
      B(1, 0.08, 0.09, 0, 0.94, 0, ink);
    } else {
      B(1, 0.94, 0.07, 0, 0.53, 0);
      front(0, 0.53, 0.04, 0.97, 0.91);
    }
  } else if (t === "rotate") {
    C(0.04, 1, 0, 0.5, 0, ink);
    for (let i of [0.04, 0.38, 0.69, 0.98]) C(0.5, 0.038, 0, i, 0);
  } else if (["tripod", "easel", "asign"].includes(t)) {
    both((i) => {
      let m = B(0.055, 0.98, 0.08, i * 0.21, 0.5, 0.36, ink);
      m.rotation.z = (i * 0.43 * w) / h;
    });
    B(0.07, 0.98, 0.06, 0, 0.5, -0.15, ink).rotation.x = (0.59 * d) / h;
    if (t !== "tripod") {
      B(1, 0.62, 0.03, 0, 0.6, 0.312);
      B(0.96, 0.045, 0.13, 0, 0.282, 0.37, ink);
      front(0, 0.6, 0.34, 0.97, 0.59);
    }
  } else if (["acrylic", "key", "stand"].includes(t)) {
    if (t === "stand") C(0.5, 0.035, 0, 0.017, 0, "#9dcee2", { alpha: 0.8 });
    let g = group3(p, 0, h * 0.48, 0),
      depth = t === "stand" ? Math.min(4, d) : d,
      hh = h * (t === "key" ? 0.8 : 0.93);
    slab3(g, w, hh, depth, c, { alpha: 0.58, gloss: true }, im, 3);
    if (im) face3(g, im, w, hh, 0, 0, depth * 0.5 + 0.15);
    if (t === "key") mesh3(p, new TH.TorusGeometry(w * 0.125, w * 0.022, 8, 20), ink, 0, h * 0.9, 0);
  } else if (t === "card" || t === "book") {
    B(1, 1, 1, 0, 0.5, 0, pale);
    B(0.04, 1, 1, -0.48, 0.5, 0);
    if (!im) B(1, 0.13, 1, 0, 0.94, 0);
    top();
  } else if (["mug", "tape", "pin"].includes(t)) {
    C(0.49, 1, 0, 0.5, 0);
    if (t !== "pin") C(0.36, 0.008, 0, 1, 0, ink);
    if (t === "mug") mesh3(p, new TH.TorusGeometry(h * 0.24, h * 0.048, 8, 26), c, w * 0.26, h * 0.5, 0);
    top();
  } else if (t === "bear") {
    O(0.74, 0.54, 0.91, 0, 0.35, 0);
    O(0.88, 0.53, 1, 0, 0.693, 0);
    both((i) => {
      O(0.28, 0.233, 0.55, i * 0.297, 0.87, 0);
      O(0.27, 0.35, 0.46, i * 0.36, 0.34, 0);
      O(0.31, 0.23, 0.6, i * 0.214, 0.123, 0.125);
      O(0.072, 0.065, 0.076, i * 0.16, 0.72, 0.453, ink);
    });
    O(0.37, 0.17, 0.22, 0, 0.625, 0.432, pale);
    O(0.105, 0.052, 0.062, 0, 0.655, 0.54, ink);
    front(0, 0.343, 0.478, 0.44, 0.23);
  } else if (t === "pillow") {
    O(1, 1, 1, 0, 0.5, 0);
    front(0, 0.5, 0.51, 0.68, 0.7);
  } else if (t === "bag" || t === "shirt") {
    B(0.93, 0.738, 0.96, 0, 0.38, 0);
    if (t === "bag") mesh3(p, new TH.TorusGeometry(w * 0.237, w * 0.025, 8, 32), ink, 0, h * 0.74, 0);
    else B(1, 0.23, 1, 0, 0.875, 0);
    front(0, 0.38, 0.5, 0.84, 0.66);
  } else if (["monitor", "screen", "laptop", "window"].includes(t)) {
    let z = t === "laptop" ? -0.454 : 0,
      b = t === "laptop" ? 0.05 : 1;
    if (t === "laptop") B(1, 0.055, 1, 0, 0.03, 0);
    B(1, 1, b, 0, 0.5, z, ink);
    B(0.95, 0.92, 0.012, 0, 0.51, z + b / 2, t === "window" ? "#9ec4d6" : "#172228");
    front(0, 0.51, z + b / 2 + 0.014, 0.947, 0.92);
  } else if (["cam", "projector", "speaker", "tower", "router", "power", "reader"].includes(t)) {
    B();
    if (["cam", "projector", "speaker"].includes(t))
      for (let j of t === "speaker" ? [0.28, 0.73] : [0.5]) {
        let x = t === "projector" ? 0.21 : 0;
        disc(Math.min(w, h) * 0.345, d * 0.08, x, j, 0.516, "#182029");
        disc(Math.min(w, h) * 0.19, d * 0.05, x, j, 0.57, "#527282");
      }
    if (t === "router") both((i) => B(0.035, 1, 0.03, i * 0.42, 0.5, -0.4, ink));
    if (t === "tower") for (let j = 0; j < 7; j++) B(0.66, 0.026, 0.012, 0, 0.13 + j * 0.058, 0.505, ink);
    if (t === "power")
      for (let i = 0; i < 4; i++) disc(Math.min(h, w / 4) * 0.33, 4, (i - 1.5) * 0.24, 0.5, 0.54, ink);
    if (t === "reader") B(0.8, 0.1, 0.6, 0, 0.96, 0, "#99cfc8");
  } else if (["spot", "light", "lamp"].includes(t)) {
    if (t === "lamp") {
      C(0.38, 0.03, 0, 0.02, 0, ink);
      C(0.035, 0.81, 0, 0.43, 0, ink);
      C(0.5, 0.18, 0, 0.91, 0, pale);
    } else if (t === "light") B(1, 1, 1, 0, 0.5, 0, "#ffefb7");
    else C(0.4, 0.73, 0, 0.61, 0, ink).rotation.x = -0.5;
    let l = new TH.PointLight(0xffecba, 95000, 2000);
    l.position.y = -h * 0.3;
    p.add(l);
  } else if (person7(o) || t === "stroller") {
    let sit = ["sit", "wheel", "stroller"].includes(t),
      f = sit ? -0.14 : 0;
    if (t !== "stroller") {
      O(0.49, 0.177, 0.57, 0, 0.91, f, skin);
      O(0.73, sit ? 0.37 : 0.389, 0.74, 0, 0.675, f, c);
      both((i) => {
        O(0.192, 0.344, 0.37, i * 0.405, 0.658, f, c);
        O(0.153, 0.114, 0.29, i * 0.408, 0.478, f, skin);
        if (sit) B(0.24, 0.128, 0.49, i * 0.17, 0.438, 0.081, ink);
        B(0.249, sit ? 0.35 : 0.45, 0.29, i * 0.17, sit ? 0.25 : 0.258, sit ? 0.31 : 0, ink);
        O(0.27, 0.084, 0.46, i * 0.17, 0.044, sit ? 0.341 : 0.13, ink);
      });
      if (t === "backpack") B(0.72, 0.36, 0.32, 0, 0.63, -0.34, ink);
      if (t === "seller") B(0.59, 0.28, 0.065, 0, 0.6, 0.342, pale);
    }
    if (["wheel", "stroller"].includes(t)) {
      both((i) => {
        wheel(h * 0.23, i, 0.235, -0.158);
        wheel(h * 0.075, i, 0.083, 0.34);
      });
      B(0.84, 0.07, 0.68, 0, 0.37, -0.06, ink);
      B(0.79, 0.395, 0.07, 0, 0.558, -0.403, ink);
      if (t === "stroller") O(0.95, 0.42, 0.74, 0, 0.6, 0);
    }
  } else if (t === "queue") {
    both((i) => {
      C(0.36, 0.05, i * 0.435, 0.03, 0, ink);
      C(0.06, 1, i * 0.435, 0.5, 0, ink);
    });
    B(0.87, 0.09, 0.06, 0, 0.87, 0);
  } else if (t === "door") {
    let a = o.hinge === "왼쪽" ? 1 : -1;
    both((j) => B(0.055, 1, 1, j * 0.473, 0.5, 0));
    B(1, 0.04, 1, 0, 0.98, 0);
    let gr = group3(p, -w * 0.445 * a, 0, 0);
    gr.rotation.y = -a * 0.9;
    box3(gr, w * 0.88, h * 0.95, d * 0.55, w * 0.44 * a, h * 0.475, 0, c, { alpha: 0.38 });
  } else if (t === "arrow" || t === "enter") {
    let g = group3(p);
    let pts = [
        [-0.12, 0.5],
        [0.12, 0.5],
        [0.12, -0.07],
        [0.41, -0.07],
        [0, -0.5],
        [-0.41, -0.07],
        [-0.12, -0.07],
      ].map(([x, y]) => new TH.Vector2(x * w, -y * d)),
      m = mesh3(g, new TH.ShapeGeometry(new TH.Shape(pts)), c, 0, 8, 0, { flat: true });
    m.rotation.x = -PI / 2;
  } else if (t === "reach") C(0.5, 1, 0, 0.5, 0, c, { alpha: 0.3 });
  else if (area7(o)) B(1, 1, 1, 0, 0.5, 0, c, { alpha: 0.32 });
  else {
    if (t === "frame" || t === "scroll") {
      B(1, 1, 1, 0, 0.5, 0, ink);
      B(0.95, 0.96, 0.03, 0, 0.5, 0.51, pale);
      front(0, 0.5, 0.53, 0.89, 0.9);
    } else if (t === "hang") {
      both((i) => B(0.006, 0.44, 0.05, i * 0.402, 0.78, 0, ink));
      B(1, 0.57, 1, 0, 0.285, 0);
      front(0, 0.285, 0.5, 1, 0.57);
    } else {
      B();
      front(0, 0.5, 0.505);
    }
  }
  if (selection) {
    let geo = new TH.EdgesGeometry(new TH.BoxGeometry(w + 4, h + 4, d + 4)),
      m = new TH.LineBasicMaterial({ color: "#01999f", depthTest: false, transparent: true, opacity: 0.92 }),
      l = new TH.LineSegments(geo, m);
    l.position.y = h / 2;
    l.renderOrder = 12;
    p.add(l);
  }
  return p;
}
