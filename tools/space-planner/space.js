// Three.js 장면 좌표는 X 오른쪽, Y 높이, Z 앞쪽. 모든 길이는 mm.
const TH = THREE,
  PI = Math.PI;
let renderer3D,
  activeScene,
  camera3D,
  origin3D,
  failed3D = false;
function scene3D(w, h, shadow = true) {
  if (failed3D) fail("WebGL 2를 사용할 수 없어요. 2D 보기로 돌아가거나 그래픽 가속을 켜세요.");
  if (!renderer3D) {
    let el = canvas(2, 2),
      gl = el.getContext("webgl2", { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) {
      failed3D = true;
      fail("WebGL 2를 사용할 수 없어요. 평면 보기를 이용하세요.");
    }
    renderer3D = new TH.WebGLRenderer({
      canvas: el,
      context: gl,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
  }
  if (activeScene)
    activeScene.traverse((o) => {
      o.geometry?.dispose();
      for (let m of [o.material].flat())
        if (m) {
          m.map?.dispose();
          m.dispose();
        }
      o.shadow?.dispose();
    });
  renderer3D.setSize(w, h, false);
  renderer3D.setClearColor(0, 0);
  renderer3D.shadowMap.enabled = shadow && !light;
  renderer3D.shadowMap.type = TH.PCFSoftShadowMap;
  activeScene = new TH.Scene();
  activeScene.add(new TH.HemisphereLight(0xffffff, 0xe4e3e0, 1.94));
  return activeScene;
}
function finish3D(
  center,
  span,
  yaw = 28,
  pitch = 26,
  persp = false,
  eye = null,
  aim = null,
  transparent = false,
) {
  let ren = renderer3D,
    w = ren.domElement.width,
    h = ren.domElement.height,
    ratio = w / h,
    [x, y, z] = center,
    l = new TH.DirectionalLight(0xfff8ec, 2.08);
  l.position.set(x - span * 0.56, y + span * 1.55, z + span * 0.82);
  l.target.position.set(x, y, z);
  activeScene.add(l, l.target);
  l.castShadow = true;
  Object.assign(l.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 0.01,
    far: span * 5,
  });
  l.shadow.mapSize.set(2048, 2048);
  l.shadow.bias = -0.00018;
  l.shadow.normalBias = span * 0.0006;
  let c =
      persp || eye
        ? new TH.PerspectiveCamera(eye ? 61 : 36, ratio, Math.max(0.01, span / 20000), span * 15)
        : new TH.OrthographicCamera(
            (-span * ratio) / 2,
            (span * ratio) / 2,
            span / 2,
            -span / 2,
            0.01,
            span * 15,
          ),
    r = persp ? span * 1.62 : span * 2;
  c.position.set(
    ...(eye || [
      x + r * Math.sin(rad(yaw)) * Math.cos(rad(pitch)),
      y + r * Math.sin(rad(pitch)),
      z + r * Math.cos(rad(yaw)) * Math.cos(rad(pitch)),
    ]),
  );
  c.lookAt(...(aim || center));
  camera3D = c;
  c.updateProjectionMatrix();
  ren.render(activeScene, c);
  return ren.domElement;
}
function group3(parent, x = 0, y = 0, z = 0) {
  let g = new TH.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function mesh3(parent, geo, col, x, y, z, opt = {}) {
  let map = opt.map ? new TH.CanvasTexture(opt.map) : null;
  if (map) {
    map.colorSpace = TH.SRGBColorSpace;
    map.anisotropy = 4;
  }
  let opts = {
      color: col,
      map,
      side: TH.DoubleSide,
      transparent: (opt.alpha || 1) < 1 || !!map,
      opacity: opt.alpha ?? 1,
      depthWrite: (opt.alpha ?? 1) > 0.7,
      alphaTest: 0.01,
    },
    mat = opt.flat
      ? new TH.MeshBasicMaterial(opts)
      : new TH.MeshStandardMaterial({
          ...opts,
          roughness: opt.gloss ? 0.21 : 0.81,
          metalness: opt.metal ? 0.55 : 0,
        }),
    m = new TH.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = (opt.alpha ?? 1) > 0.5 && !opt.flat;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function box3(parent, w, h, d, x, y, z, col, op = {}) {
  return mesh3(parent, new TH.BoxGeometry(w, h, d), col, x, y, z, op);
}
function cyl3(p, r, h, x, y, z, c, o = {}) {
  return mesh3(p, new TH.CylinderGeometry(r, r, h, 32), c, x, y, z, o);
}
function orb3(p, w, h, d, x, y, z, c) {
  let m = mesh3(p, new TH.SphereGeometry(1, 18, 12), c, x, y, z);
  m.scale.set(w / 2, h / 2, d / 2);
  return m;
}
function face3(p, im, w, h, x, y, z, back = false, alpha = 1) {
  let m = mesh3(p, new TH.PlaneGeometry(w, h), "#ffffff", x, y, z, { map: im, flat: true, alpha });
  if (back) m.rotation.y = PI;
  return m;
}
function line3(p, pts, col, loop = false) {
  let g = new TH.BufferGeometry().setFromPoints(pts.map((a) => new TH.Vector3(...a))),
    m = new TH.LineBasicMaterial({ color: col }),
    l = loop ? new TH.LineLoop(g, m) : new TH.Line(g, m);
  p.add(l);
  return l;
}
function hit3(x, y) {
  let ray = new TH.Raycaster();
  ray.setFromCamera(new TH.Vector2((2 * x) / V.width - 1, 1 - (2 * y) / V.height), camera3D);
  let hits = ray.intersectObjects(activeScene.children, true);
  for (let hit of hits) {
    let obj = hit.object;
    while (obj) {
      if (obj.userData.key) return obj.userData.key;
      obj = obj.parent;
    }
  }
}
function mouseFloor(x, y, height) {
  let ray = new TH.Raycaster();
  ray.setFromCamera(new TH.Vector2((2 * x) / V.width - 1, 1 - (2 * y) / V.height), camera3D);
  return ray.ray.intersectPlane(new TH.Plane(new TH.Vector3(0, 1, 0), -height), new TH.Vector3());
}
// 알파 마스크의 경계 격자를 따라 가장 큰 외곽선을 추적한다.
function contour3(im, w, h, margin = 0) {
  let c = reduce(im, 144),
    a = pixels(c),
    W = c.width,
    H = c.height,
    step = W + 1,
    inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[4 * (y * W + x) + 3] > 48,
    edges = new Map();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (inside(x, y)) {
        let i = y * step + x;
        if (!inside(x, y - 1)) edges.set(i, i + 1);
        if (!inside(x + 1, y)) edges.set(i + 1, i + step + 1);
        if (!inside(x, y + 1)) edges.set(i + step + 1, i + step);
        if (!inside(x - 1, y)) edges.set(i + step, i);
      }
  let best = [];
  while (edges.size) {
    let start = edges.keys().next().value,
      i = start,
      a = [];
    while (edges.has(i)) {
      a.push([
        ((i % step) / W - 0.5) * (w + 2 * margin),
        (0.5 - Math.floor(i / step) / H) * (h + 2 * margin),
      ]);
      let k = i;
      i = edges.get(i);
      edges.delete(k);
    }
    if (i === start && a.length > best.length) best = a;
  }
  if (best.length < 3) return null;
  let shape = new TH.Shape();
  best.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
}
function slab3(p, w, h, t, col, op = {}, im = null, r = 0, hole = 0) {
  let s = im && contour3(im, w, h);
  if (!s) {
    s = new TH.Shape();
    let a = w / 2,
      b = h / 2;
    r = Math.min(r, a, b);
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.quadraticCurveTo(a, -b, a, -b + r);
    s.lineTo(a, b - r);
    s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b);
    s.quadraticCurveTo(-a, b, -a, b - r);
    s.lineTo(-a, -b + r);
    s.quadraticCurveTo(-a, -b, -a + r, -b);
  }
  if (hole) {
    let path = new TH.Path();
    path.absarc(0, h / 2 - hole * 2, hole, 0, Math.PI * 2);
    s.holes.push(path);
  }
  return mesh3(
    p,
    new TH.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 12 }),
    col,
    0,
    0,
    -t / 2,
    op,
  );
}
function dimension(g, x, y, X, Y, label, size = 18, color = "#333") {
  g.save();
  g.translate(x, y);
  let a = Math.atan2(Y - y, X - x),
    w = Math.hypot(X - x, Y - y);
  g.rotate(a);
  g.strokeStyle = g.fillStyle = color;
  g.lineWidth = size * 0.067;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, 0);
  for (let j of [0, w]) {
    g.moveTo(j, -size * 0.35);
    g.lineTo(j, size * 0.35);
    g.moveTo(j - size * 0.24, size * 0.24);
    g.lineTo(j + size * 0.24, -size * 0.24);
  }
  g.stroke();
  g.font = "620 " + size + "px P";
  g.textAlign = "center";
  g.fillText(label, w / 2, -size * 0.44);
  g.restore();
}
const paperList = [
  [
    "A",
    [
      [841, 1189],
      [594, 841],
      [420, 594],
      [297, 420],
      [210, 297],
      [148, 210],
      [105, 148],
      [74, 105],
    ],
  ],
  [
    "ISO B",
    [
      [1000, 1414],
      [707, 1000],
      [500, 707],
      [353, 500],
      [250, 353],
      [176, 250],
      [125, 176],
      [88, 125],
    ],
  ],
  [
    "JIS B",
    [
      [1030, 1456],
      [728, 1030],
      [515, 728],
      [364, 515],
      [257, 364],
      [182, 257],
      [128, 182],
      [91, 128],
    ],
  ],
];
