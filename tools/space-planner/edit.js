function select7(o, more = false) {
  if (!more) S.sel = [];
  if (!o) return;
  let a = o.group ? [o, ...S.objs.filter((b) => b !== o && b.group === o.group)] : [o];
  for (let b of a) {
    let i = S.sel.indexOf(b.key);
    if (i < 0) S.sel.push(b.key);
    else if (more) S.sel.splice(i, 1);
  }
}
function edited7() {
  return picked7().filter((o) => !o.locked);
}
function duplicate7(count = 1) {
  let a = family7(edited7()),
    ls = [];
  if (a.length * count + S.objs.length > 650) fail("한 배치안당 최대 650개입니다.");
  for (let j = 1; j <= count; j++) {
    let keys = new Map();
    for (let o of a) keys.set(o.key, uid());
    let groups = {};
    for (let o of a) {
      let q = {
        ...o,
        x: o.x + j * S.p.dx,
        y: o.y + j * S.p.dy,
        key: keys.get(o.key),
        parent: keys.get(o.parent) || o.parent,
        group: o.group ? (groups[o.group] ??= uid()) : "",
        order: S.objs.length + 1,
      };
      S.objs.push(q);
      ls.push(q.key);
    }
  }
  S.sel = ls;
  return refresh();
}
function remove7() {
  let ls = edited7();
  S.objs = S.objs.filter((o) => !ls.includes(o));
  for (let o of S.objs) if (!get7(o.parent)) o.parent = "";
  S.sel = [];
  return refresh();
}
function make7(b) {
  let p = S.p,
    a = current7(),
    support = a && support7(a) && b.cat >= 1 && b.cat <= 4 && !parents7(a).length && b.w <= a.w,
    q = place7(
      b,
      support ? a.x : p.w / 2,
      support ? a.y : p.d / 2,
      support ? supportTop7(a, a.x, a.y, p.shelf) : 0,
      { parent: support ? a.key : "" },
    );
  if (q.type === "light") q.z = p.h - q.h;
  if (q.type === "window") q.z = 900;
  select7(q);
  S.tab = "속성";
  hidePanels();
  return refresh();
}
function top7(a) {
  let b = visible7()
    .filter((o) => support7(o) && !family7([a]).includes(o) && contains7(o, a.x, a.y))
    .sort((a, b) => b.z + b.h - a.z - a.h)[0];
  if (!b) return toast("중심점 아래의 받침을 찾지 못했어요.");
  shift7([a], 0, 0, supportTop7(b, a.x, a.y, S.p.shelf) - a.z);
  a.parent = b.key;
}
function snap7(o, x, y) {
  let p = S.p,
    s = p.snap,
    root = family7(picked7()),
    a = box7(o),
    X = s ? Math.round(x / s) * s : x,
    Y = s ? Math.round(y / s) * s : y;
  if (p.edges) {
    let hit = (v, t) => (Math.abs(v - t) < Math.max(4, s * 0.49) ? t : v);
    for (let q of visible7()) {
      if (root.includes(q)) continue;
      let b = box7(q);
      X = hit(hit(hit(X, q.x), b.x - a.w / 2), b.X + a.w / 2);
      Y = hit(hit(hit(Y, q.y), b.y - a.d / 2), b.Y + a.d / 2);
    }
    X = hit(hit(hit(X, p.w / 2), a.w / 2), p.w - a.w / 2);
    Y = hit(hit(hit(Y, p.d / 2), a.d / 2), p.d - a.d / 2);
  }
  return [X, Y];
}
function point7(x, y) {
  return [(x - coord7.m) / coord7.k, (y - coord7.m) / coord7.k];
}
function down7(x, y, e, d) {
  let o,
    p = S.p,
    a = current7();
  d.view = S.view;
  if (flat7()) {
    let [X, Y] = point7(x, y);
    d.u = X;
    d.v = Y;
    if (tool7 !== "선택" && S.view === "평면") {
      d.tool = tool7;
      return true;
    }
    if (a && !a.locked && S.view === "평면") {
      let [u, v] = local7(a, X, Y),
        m = 15 / zoom / coord7.k;
      if (Math.abs(u - a.w / 2) < m && Math.abs(v - a.d / 2) < m) {
        d.resize = a;
        return true;
      }
      if (Math.hypot(u, v + a.d / 2 + 32 / coord7.k) < m) {
        d.rotate = a;
        return true;
      }
    }
    o = coord7.a
      .slice()
      .reverse()
      .find((a) => {
        let v = project7(a, S.view);
        return S.view === "평면"
          ? contains7(a, X, Y)
          : Math.abs(X - v.x) <= v.w / 2 && Math.abs(Y - v.y) <= v.h / 2;
      });
  } else {
    if (!activeScene) return false;
    o = get7(hit3(x, y));
    if (!o) {
      d.orbit = [p.yaw, p.pitch];
      return true;
    }
    let q = mouseFloor(x, y, o.z);
    if (q) {
      d.u = q.x;
      d.v = q.z;
    }
  }
  if (!o) return false;
  if (!S.sel.includes(o.key) || e.shiftKey) select7(o, e.shiftKey);
  d.o = o;
  d.ox = o.x;
  d.oy = o.y;
  d.oz = o.z;
  return true;
}
function move7(x, y, e, d) {
  let p = S.p;
  if (d.orbit) {
    S.view = "자유 3D";
    p.yaw = ((d.orbit[0] - (x - d.x) * 0.2 + 540) % 360) - 180;
    p.pitch = clamp(d.orbit[1] + (y - d.y) * 0.16, -22, 87);
    show(camera7());
    return;
  }
  if (Math.abs(e.clientX - d.px) + Math.abs(e.clientY - d.py) < 3) return;
  d.moved = true;
  let [X, Y] = flat7() ? point7(x, y) : [0, 0];
  if (d.tool) measure7 = [d.u, d.v, X, Y];
  else if (d.rotate) {
    let a = d.rotate;
    rotate7(edited7(), Math.round((Math.atan2(X - a.x, a.y - Y) * 180) / PI) - a.angle);
  } else if (d.resize) {
    let a = d.resize,
      [u, v] = local7(a, X, Y);
    a.w = Math.max(1, Math.round(2 * u));
    a.d = Math.max(1, Math.round(2 * v));
  } else if (d.o && !d.o.locked && S.sel.includes(d.o.key)) {
    let o = d.o;
    if (!flat7()) {
      let q = mouseFloor(x, y, o.z);
      if (!q || d.u == null) return;
      X = q.x;
      Y = q.z;
    }
    if (S.view === "평면" || !flat7()) {
      let [a, b] = snap7(o, d.ox + X - d.u, d.oy + Y - d.v);
      shift7(edited7(), a - o.x, b - o.y);
    } else {
      let side = ["좌측", "우측"].includes(S.view),
        m = (["후면", "우측"].includes(S.view) ? -1 : 1) * (X - d.u);
      shift7(
        edited7(),
        side ? 0 : d.ox + m - o.x,
        side ? d.oy + m - o.y : 0,
        Math.max(0, Math.round(d.oz + d.v - Y)) - o.z,
      );
    }
  }
  if (!d.busy) {
    d.busy = true;
    requestAnimationFrame(async () => {
      try {
        if (flat7()) await draw7(renderN);
        else {
          for (let o of S.objs) active7?.get(o.key)?.position.set(o.x, o.z, o.y);
          show(camera7());
        }
      } finally {
        d.busy = false;
      }
    });
  }
}
function up7(x, y, e, d) {
  if (d.tool && measure7 && d.moved) {
    let [a, b, X, Y] = measure7,
      l = Math.hypot(X - a, Y - b);
    if (d.tool === "벽 그리기" && l > 10) {
      let o = place7("직선 벽", (a + X) / 2, (b + Y) / 2, 0, {
        w: l,
        angle: (Math.atan2(Y - b, X - a) * 180) / PI,
        h: S.p.h,
        d: S.p.thick,
      });
      select7(o);
      measure7 = null;
    }
    if (d.tool === "축척 보정" && l > 0 && S.plan) {
      let q = S.plan,
        f = S.p.ref / l;
      q.w *= f;
      q.h *= f;
      toast("도면 비율을 보정했어요.");
      measure7 = null;
    }
    tool7 = "선택";
  }
  if (d.o && S.tab === "공간") S.tab = "속성";
  return refresh();
}
function key7(e) {
  let k = e.key.toLowerCase(),
    p = S.p;
  if (S.view === "관람객" && ["w", "a", "s", "d", "arrowleft", "arrowright"].includes(k)) {
    e.preventDefault();
    if (k.startsWith("arrow")) p.heading += k.endsWith("left") ? -5 : 5;
    else {
      let [x, y] = turn7({ a: -120, d: 120 }[k] || 0, { w: -120, s: 120 }[k] || 0, p.heading);
      p.camX += x;
      p.camY += y;
    }
    show(camera7());
    return;
  }
  if (k.startsWith("arrow")) {
    e.preventDefault();
    let t = e.shiftKey ? 100 : 1;
    shift7(
      edited7(),
      k === "arrowleft" ? -t : k === "arrowright" ? t : 0,
      k === "arrowup" ? -t : k === "arrowdown" ? t : 0,
    );
    run(() => refresh());
  }
}
function arrange7(mode) {
  let p = S.p,
    a = edited7(),
    gap = p.gap;
  if (mode === "등간격" || mode === "중심 높이") {
    if (!a.length) return toast("대상을 선택하세요.");
    a.sort((a, b) => a.x - b.x);
    let x = a[0].x - a[0].w / 2;
    for (let q of a) {
      if (mode === "등간격") {
        shift7([q], x + q.w / 2 - q.x, 0);
        x += q.w + gap;
      } else shift7([q], 0, 0, p.center - q.h / 2 - q.z);
    }
  } else if (mode === "벽면") {
    if (!a.length) a = S.objs.filter((o) => ["print", "frame", "screen"].includes(o.type) && !o.locked);
    let side = ["왼쪽", "오른쪽"].includes(p.wallSide),
      w = side ? p.d : p.w,
      x = (w - sum(a.map((o) => o.w)) - (a.length - 1) * gap) / 2;
    if (x < 0) toast("작품 폭이 벽면보다 커요. 간격 또는 크기를 줄이세요.");
    for (let q of a) {
      let u = x + q.w / 2,
        v = q.d / 2 + 1,
        [X, Y, r] = { 뒤: [u, v, 0], 앞: [u, p.d - v, 180], 왼쪽: [v, u, -90], 오른쪽: [p.w - v, u, 90] }[
          p.wallSide
        ];
      rotate7([q], r - q.angle);
      shift7([q], X - q.x, Y - q.y, p.center - q.h / 2 - q.z);
      q.parent = "";
      x += q.w + gap;
    }
  } else if (mode === "가격표") {
    for (let q of a.filter((o) => o.cat === 3))
      place7("가격표 홀더", q.x, box7(q).Y + 31, q.z, {
        parent: q.parent,
        text: q.name + "|₩ " + str(q.cost),
        w: 112,
      });
  } else {
    let b = mode === "바닥" ? null : a.find(support7) || visible7().find((o) => o.type === "table");
    if (mode !== "바닥" && !b) return toast("테이블 또는 진열대를 선택하세요.");
    let goods = a.filter((o) => o.cat === 3);
    if (!goods.length) goods = S.objs.filter((o) => o.cat === 3 && !o.locked);
    if (!goods.length) return toast("상품을 먼저 추가하세요.");
    if (mode === "면적순") goods.sort((a, b) => b.d - a.d);
    let start = p.reserve && !b ? p.staff : 0,
      W = b ? b.w : p.w,
      H = b ? b.d : p.d - start - (p.aisle ? p.pass : 0),
      x = gap,
      y = gap,
      row = 0,
      skipped = 0;
    for (let q of goods) {
      if (q === b || parents7(b).includes(q)) continue;
      if (x + q.w > W) {
        x = gap;
        y += row + gap;
        row = 0;
      }
      if (y + q.d > H || q.w + gap > W) {
        skipped++;
        continue;
      }
      let [X, Y] = b
        ? turn7(x + q.w / 2 - W / 2, y + q.d / 2 - H / 2, b.angle)
        : [x + q.w / 2, start + y + q.d / 2];
      X += b?.x || 0;
      Y += b?.y || 0;
      rotate7([q], (b?.angle || 0) - q.angle);
      shift7([q], X - q.x, Y - q.y, (b ? supportTop7(b, X, Y, p.shelf) : 0) - q.z);
      q.parent = b?.key || "";
      x += q.w + gap;
      row = Math.max(row, q.d);
    }
    toast(skipped ? skipped + "개는 공간이 부족해 기존 위치에 남겼어요." : "행 단위 근사 배치 완료");
  }
  return refresh();
}
function input7(fs, side) {
  return job("작업물 적용", async () => {
    let imgs = fs.filter((f) => !f.type.startsWith("video/")),
      vs = fs.filter((f) => f.type.startsWith("video/")),
      ls = imgs.length ? await readImages(imgs) : [];
    if (side === "plan") {
      if (!ls.length) fail("이미지 도면을 선택하세요.");
      let im = ls[0];
      S.plan = { im, w: S.p.w, h: (S.p.w * im.h) / im.w, x: 0, y: 0 };
      S.view = "평면";
      S.tab = "공간";
    } else {
      let items = S.sel.map(get7).filter(Boolean);
      if (!items.length || side === "new") {
        items = ls.map((f, i) =>
          place7("전시용 판넬", S.p.w / 2 + i * 300, S.p.d / 2, 0, {
            w: 500,
            h: (500 * f.h) / f.w,
            name: f.name,
          }),
        );
        if (!items.length) items = [place7("27인치 모니터", S.p.w / 2, S.p.d / 2)];
        S.sel = items.map((o) => o.key);
      }
      if (vs.length) {
        let id = asset(vs[0]);
        for (let q of items) {
          q.video = id;
          q.im = null;
        }
        await texture7(items[0], items[0].w, items[0].h);
      } else
        items.forEach((o, j) => {
          o.im = ls[j % ls.length];
          o.video = null;
          o.text = "";
        });
      S.tab = "속성";
    }
    await refresh();
  });
}
function play7() {
  if (movie7) {
    movie7 = false;
    for (let v of media7.values()) v.pause();
    return refresh(false);
  }
  if (flat7()) S.view = "자유 3D";
  movie7 = true;
  let step = async () => {
    if (!movie7 || working || flat7()) {
      movie7 = false;
      return;
    }
    await draw7(renderN);
    for (let v of media7.values()) if (v.paused) v.play().catch(() => {});
    setTimeout(() => run(step), 100);
  };
  return refresh(false).then(step);
}
