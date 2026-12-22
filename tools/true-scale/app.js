const libs2 = () => ({ ...library2(), "내 규격": get("own", []) }),
  cur2 = () => S.objs.find((o) => o.key === S.sel),
  is3 = () => ["등각", "자유 3D"].includes(S.p.view),
  sig2 = () => [devicePixelRatio, screen.width, screen.height, visualViewport?.scale || 1].join("/"),
  cal2 = () => get("cal", null);
let lastView2 = "",
  cat2 = "문구",
  meas2 = cal2()?.ratio || 96 / 25.4,
  ref2 = "ID-1 카드",
  diag2 = 14,
  rw2 = 1920,
  rh2 = 1080;
function calibration() {
  let W = calibrants[ref2],
    control = (t, x, a, b, fn) =>
      lab(
        t,
        '<input type="number" min="' +
          a +
          '" max="' +
          b +
          '" value="' +
          x +
          '" data-in="' +
          bind((e) => fn(clamp(+e.target.value, a, b))) +
          '">',
      );
  modal(
    "실물 크기 보정",
    sel("기준 물체", ref2, Object.keys(calibrants), (v) => {
      ref2 = v;
      calibration();
    }) +
      hint("실물을 화면에 대고 양 끝을 맞추세요. 폭이 잘리면 짧은 기준을 선택하세요.") +
      '<div style="overflow:auto;padding:16px 0"><div id="calBar" style="border:2px solid var(--a);background:var(--wash);height:60px;width:' +
      meas2 * W +
      'px"></div></div>' +
      num("너비 px", meas2 * W, 20, 2400, 0.1, (v) => {
        meas2 = v / W;
        calibration();
      }) +
      hint("CSS px/mm  " + fmt(meas2, 5)) +
      btn(
        "이 보정값 적용",
        () => {
          put("cal", { ratio: meas2, sig: sig2() });
          return trueSize2();
        },
        "hi",
      ) +
      "<hr>" +
      hint("대각선과 실제 화면 해상도로 추정 · 전체 화면 기준") +
      control("인치", diag2, 1, 200, (v) => (diag2 = v)) +
      control("가로 px", rw2, 100, 32000, (v) => (rw2 = v)) +
      control("세로 px", rh2, 100, 32000, (v) => (rh2 = v)) +
      btn(
        "해상도로 추정하기",
        () => {
          meas2 = Math.hypot(rw2, rh2) / diag2 / 25.4 / devicePixelRatio;
          calibration();
        },
        "keep",
      ),
  );
  let range = dlg.querySelector("[type=range]");
  range.oninput = () => {
    meas2 = range.value / W;
    $("#calBar").style.width = range.value + "px";
  };
}
async function trueSize2() {
  if (!cal2() || cal2().sig !== sig2()) return calibration();
  S.p.view = "정면";
  await refresh();
  if (coord2) {
    exact(cal2().ratio / coord2.k);
    let o = cur2();
    if (o) {
      panX = (V.width / 2 - (o.x - coord2.left) * coord2.k) * zoom;
      panY = (V.height / 2 - (o.y - coord2.top) * coord2.k) * zoom;
      position();
    }
  }
}
function badge2() {
  if (!S.p || !S.objs?.length) return;
  let cal = cal2();
  flag(
    is3()
      ? "입체 미리보기 · 실물 배율 아님"
      : cal?.sig && cal.sig !== sig2()
        ? "화면 조건 변경 · 재보정 필요"
        : S.p.view === "정면" && cal && coord2 && Math.abs(zoom * coord2.k - cal.ratio) < 0.0001
          ? "실물 1∶1 · 보정 적용"
          : (autoFit ? "화면 맞춤" : "자유 확대") + (cal ? "" : " · 보정 전"),
  );
}
window.addEventListener("resize", badge2);
visualViewport?.addEventListener("resize", badge2);
async function draw2(n) {
  if (!S.objs.length) return empty("비교할 물건이나 작업물을 추가하세요");
  if (lastView2 !== S.p.view) {
    fit();
    lastView2 = S.p.view;
  }
  let c;
  try {
    c = is3() ? await model2() : await flat2(S.objs, S.p.view, S.p.lines, true);
  } catch (e) {
    if (!failed3D) throw e;
    S.p.view = "정면";
    c = await flat2(S.objs, "정면", S.p.lines, true);
    toolUI();
    ui2();
    toast("WebGL 2 미지원 · 정면도로 전환했어요.");
  }
  if (n !== renderN) return;
  show(c);
  badge2();
  let o = cur2();
  status(
    o ? o.name + "  /  " + [o.w, o.h, o.t * o.count].map((v) => fmt(v, 3)).join(" × ") + " mm" : "항목 선택",
    S.objs.length + "개  ·  " + (cal2() ? "보정값 저장됨" : "초기값 96 CSS ppi"),
  );
}
function add2(o) {
  let x = S.objs.length ? bounds2(S.objs, "정면").r + o.w / 2 + S.p.gap : 0,
    a = obj2({ ...o, x, y: 0, key: uid() });
  S.objs.push(a);
  S.sel = a.key;
  fit();
}
function duplicate2() {
  if (cur2()) {
    add2(clone(cur2()));
    return refresh();
  }
}
function remove2() {
  S.objs = S.objs.filter((o) => o.key !== S.sel || o.locked);
  S.sel = S.objs[0]?.key;
  fit();
  return refresh();
}
function input2(fs, side) {
  return job("작업물 추가", async () => {
    let fs2 = await readImages(fs),
      o = cur2();
    if (side && o) {
      o[side] = fs2[0];
      if (side === "back") o.print = "양면";
    } else
      for (let f of fs2)
        add2({
          w: (f.w * 25.4) / 300,
          h: (f.h * 25.4) / 300,
          t: 3,
          name: f.name,
          type: "acrylic",
          spec: "300 PPI 환산",
          im: f,
          mat: "투명",
          outline: true,
        });
    await refresh();
  });
}
function ui2() {
  let p = S.p,
    o = cur2(),
    cat = libs2(),
    l = block(
      "비교 대상  " + S.objs.length,
      addButton("작업물 열기") +
        S.objs
          .map((a) =>
            item(
              a.im
                ? thumb(a.im) + desc(a.name, fmt(a.w) + " × " + fmt(a.h) + " mm")
                : chip(a.color) + desc(a.name, fmt(a.w) + " × " + fmt(a.h) + " mm"),
              () => set(S, "sel")(a.key),
              a === o,
            ),
          )
          .join("") +
        grid(btn("복제", duplicate2), btn("제거", remove2)),
    );
  l += section(
    "사물 라이브러리",
    sel("분류", cat2, Object.keys(cat), (v) => {
      cat2 = v;
      return refresh(false);
    }) +
      hint("규격은 가로·세로 기준입니다. 두께와 재질은 예시입니다.") +
      cat[cat2]
        .map((a) =>
          item(desc(a.name, a.w + " × " + a.h + " · " + a.spec) + icon("add"), () => {
            add2(a);
            return refresh();
          }),
        )
        .join(""),
  );
  let r = block(
    "화면 보정",
    grid(btn("보정하기", calibration), btn("실물 1∶1", trueSize2, "hi")) +
      hint(
        cal2()
          ? "저장값 " + fmt(cal2().ratio, 5) + " CSS px/mm · 화면 이동 후 재보정"
          : "자 또는 카드로 먼저 화면을 맞춰주세요.",
      ),
  );
  if (o) {
    let u = units2[p.unit],
      b = S.objs.find((a) => a !== o),
      linear = (k, t, max = 3000, min = 0.01) =>
        num(t + " " + p.unit, o[k] / u, min / u, max / u, 0.001, (v) => {
          if (o.ratio && ["w", "h"].includes(k)) o[k === "w" ? "h" : "w"] *= (v * u) / o[k];
          o[k] = v * u;
          fit();
          return refresh();
        });
    r += section(
      "대상 치수",
      T(o, "name", "이름") +
        L(p, "unit", "단위", Object.keys(units2)) +
        linear("w", "가로") +
        linear("h", "세로") +
        B(o, "ratio", "가로세로 비율 고정") +
        N(o, "t", "두께 mm", 0.01, 600, 0.01) +
        N(o, "count", "쌓는 수", 1, 1000) +
        (o.type === "body"
          ? num("키 cm", o.h / 10, 150, 190, 1, (v) => {
              o.w *= (10 * v) / o.h;
              o.h = 10 * v;
              return refresh();
            })
          : "") +
        (o.type === "paper"
          ? N(o, "gram", "평량 g/m²", 10, 1500) +
            hint("평량과 두께는 독립 값입니다. 캘리퍼 실측값을 입력하세요.")
          : "") +
        hint("누적 높이 " + fmt(o.t * o.count, 3) + " mm · " + esc(o.spec || "사용자값")) +
        (o.im
          ? hint(o.im.w + " × " + o.im.h + " px") +
            num("가로 PPI", (25.4 * o.im.w) / o.w, 1, 4800, 1, (v) => {
              o.w = (25.4 * o.im.w) / v;
              if (o.ratio) o.h = (25.4 * o.im.h) / v;
              return refresh();
            })
          : "") +
        btn(
          "치수 프리셋 저장",
          () => {
            let { im, back, ...spec } = o;
            put("own", [...cat["내 규격"], { ...spec, spec: "사용자" }]);
            cat2 = "내 규격";
            return refresh(false);
          },
          "wide",
        ),
    );
    r += section(
      "표면과 인쇄",
      grid(addButton("앞면", "im"), addButton("뒷면", "back")) +
        L(o, "print", "인쇄", ["앞면", "뒷면", "양면"]) +
        L(o, "mat", "재료", ["투명", "반투명", "불투명", "유색", "홀로그램"]) +
        T(o, "color", "소재색", "color") +
        L(o, "finish", "표면", ["유광", "무광"]) +
        N(o, "margin", "여백 mm", 0, 60, 0.1) +
        N(o, "radius", "모서리 mm", 0, 50, 0.5) +
        B(o, "trim", "투명 여백 잘라내기") +
        B(o, "outline", "알파 외곽 입체화") +
        B(o, "hole", "키링 구멍과 고리") +
        B(o, "white", "백색 받침 인쇄 근사"),
    );
    r += section(
      "위치와 비교",
      B(o, "locked", "드래그 잠금") +
        N(o, "rot", "회전 °", -180, 180) +
        linear("x", "X", 10000, -10000) +
        linear("y", "Y", 10000, -10000) +
        N(p, "gap", "간격 mm", 0, 100) +
        grid(
          ...["상단", "중앙", "하단", "겹치기"].map((s, i) =>
            btn(s, () => {
              let x = 0;
              for (let q of S.objs) {
                if (!q.locked) {
                  q.y = i === 0 ? q.h / 2 : i === 2 ? -q.h / 2 : 0;
                  q.x = i === 3 ? 0 : x + q.w / 2;
                }
                x += q.w + p.gap;
              }
              fit();
              return refresh();
            }),
          ),
        ) +
        (b
          ? hint(
              esc(b.name) +
                " 대비 폭 " +
                fmt((o.w / b.w) * 100) +
                "% · 중심 거리 " +
                fmt(Math.hypot(b.x - o.x, b.y - o.y)) +
                " mm · 수평 간격 " +
                fmt(Math.abs(b.x - o.x) - (b.w + o.w) / 2) +
                " mm",
            )
          : ""),
    );
  }
  r += section(
    "표시 옵션",
    B(p, "lines", "치수선") +
      B(p, "rule", "가로 · 세로 눈금") +
      B(p, "desk", "3D 책상") +
      B(p, "shadow", "그림자") +
      B(p, "persp", "원근 카메라") +
      N(p, "yaw", "회전 °", -180, 180) +
      N(p, "pitch", "고도 °", -89, 89),
  );
  panels(
    l,
    choose(p, "view", ["정면", "뒷면", "측면", "평면", "등각", "자유 3D"]) + btn("1∶1", trueSize2, "hi"),
    r,
  );
}
async function test2() {
  let o = cur2(),
    w = Math.max(210, o.w + 30),
    h = Math.max(297, o.h + 65),
    d = await docNew(),
    pg = d.addPage([pt(w), pt(h)]),
    c = await surface2(o),
    im = await d.embedPng(await (await blob(c)).arrayBuffer());
  pg.drawImage(im, { x: pt(15), y: pt(h - 15 - o.h), width: pt(o.w), height: pt(o.h) });
  pg.drawRectangle({
    x: pt(15),
    y: pt(h - 15 - o.h),
    width: pt(o.w),
    height: pt(o.h),
    borderWidth: 0.3,
    borderColor: PDFLib.rgb(0.4, 0.4, 0.4),
  });
  for (let i = 0; i <= 100; i++)
    pg.drawLine({
      start: { x: pt(15 + i), y: pt(22) },
      end: { x: pt(15 + i), y: pt(i % 10 ? 24 : 27) },
      thickness: 0.4,
    });
  pg.drawLine({ start: { x: pt(15), y: pt(22) }, end: { x: pt(115), y: pt(22) }, thickness: 0.5 });
  pg.drawText("100 mm    /    100%    /    " + fmt(o.w, 3) + " x " + fmt(o.h, 3) + " mm", {
    x: pt(15),
    y: pt(14),
    size: 10,
  });
  await pdfSave(d, "실물테스트");
}
function exports2() {
  return !S.objs.length
    ? "대상을 추가하세요."
    : btn("현재 보기 PNG", () => png(V, "비교.png")) +
        btn("투명 3D 목업 PNG", async () => png(await model2(true), "목업.png")) +
        btn("치수 사양서 PDF", async () =>
          report(
            "제작 사양서",
            S.objs.map(
              (o) =>
                o.name +
                "   " +
                [o.w, o.h, o.t].map((v) => fmt(v, 3)).join(" × ") +
                " mm   /   " +
                o.count +
                "개   /   적층 " +
                fmt(o.count * o.t) +
                " mm",
            ),
            [await flat2(S.objs, "정면", true)],
          ),
        ) +
        btn("선택 대상 1∶1 테스트 PDF", test2) +
        hint("배율 100%로 인쇄 후 100 mm 검증선을 재세요. 큰 대상은 A4보다 큰 페이지로 생성됩니다.");
}
start({
  init: () => ({
    objs: [],
    sel: null,
    p: {
      view: "정면",
      unit: "mm",
      gap: 12,
      lines: true,
      rule: true,
      desk: true,
      shadow: true,
      persp: false,
      yaw: 32,
      pitch: 15,
    },
  }),
  ui: ui2,
  sample: sample2,
  draw: draw2,
  input: input2,
  position: badge2,
  exports: exports2,
  duplicate: duplicate2,
  remove: remove2,
  prefs: () => S.p,
  apply: (p) => (S.p = p),
  down(x, y, e, d) {
    if (is3()) {
      d.a = S.p.yaw;
      d.b = S.p.pitch;
      return true;
    }
    if (!coord2) return;
    let { k, left, top, ls } = coord2,
      q = ls
        .slice()
        .reverse()
        .find((q) => Math.abs(q.x - x / k - left) <= q.w / 2 && Math.abs(q.y - y / k - top) <= q.h / 2);
    if (q) {
      S.sel = q.o.key;
      d.o = q.o;
      d.X = q.x;
      d.Y = q.y;
      d.k = k;
      return true;
    }
  },
  move(x, y, e, d) {
    if (d.o) {
      if (!d.o.locked) {
        d.o.x = d.X + (x - d.x) / d.k;
        d.o.y = d.Y + (y - d.y) / d.k;
      }
    } else {
      S.p.view = "자유 3D";
      S.p.yaw = ((d.a + (x - d.x) * 0.2 + 540) % 360) - 180;
      S.p.pitch = clamp(d.b + (y - d.y) * 0.2, -88, 88);
    }
    if (!d.drawing) {
      d.drawing = true;
      requestAnimationFrame(() =>
        run(async () => {
          await draw2(renderN);
          d.drawing = false;
        }),
      );
    }
  },
  up: () => refresh(),
});
