let category7 = 0,
  query7 = "",
  listquery7 = "";
const u7 = () => ({ mm: 1, cm: 10, m: 1000 })[S.p.unit],
  num7 = (q, k, t, lo = 1, hi = 30000, fn) =>
    num(t + " " + S.p.unit, q[k] / u7(), lo / u7(), hi / u7(), 0.1 / u7(), (v) => {
      if (fn) fn(v * u7());
      else q[k] = v * u7();
      return refresh();
    });
function libraryPanel7() {
  let p = S.p,
    own = get("own", []),
    a = [...bank7, own],
    ls = (query7 ? listing7.concat(own) : a[category7]).filter((o) =>
      o.name.toLowerCase().includes(query7.toLowerCase()),
    );
  return (
    block(
      "공간 · 시작안",
      sel("규격", "선택", ["선택", ...rooms7], (v) => {
        if (v !== "선택") {
          room7(rooms7.indexOf(v));
          return refresh();
        }
      }) +
        btn("예제 프로젝트  05", samples, "wide") +
        hint("행사별로 다른 예시 치수입니다."),
    ) +
    section(
      "오브젝트 라이브러리",
      inp("검색", query7, (v) => {
        query7 = v;
        return refresh(false);
      }) +
        sel("분류", [...cats7, "내 프리셋"][category7], [...cats7, "내 프리셋"], (v) => {
          category7 = [...cats7, "내 프리셋"].indexOf(v);
          query7 = "";
          return refresh(false);
        }) +
        '<div style="max-height:202px;overflow:auto" id="bank">' +
        ls
          .map((o) => item(desc(o.name, [o.w, o.d, o.h].join(" × ")) + icon("add"), () => make7(o)))
          .join("") +
        "</div>",
    ) +
    section(
      "오브젝트  " + S.objs.length,
      inp("찾기", listquery7, (v) => {
        listquery7 = v;
        return refresh(false);
      }) +
        row(
          btn("전체 선택", () => {
            S.sel = visible7().map((o) => o.key);
            return refresh(false);
          }),
          btn("해제", () => {
            S.sel = [];
            return refresh(false);
          }),
        ) +
        S.objs
          .filter((o) => o.name.includes(listquery7))
          .map((o) =>
            item(
              '<i style="margin-left:' +
                Math.min(25, parents7(o).length * 9) +
                "px;background:" +
                esc(o.color) +
                ';width:10px;height:22px;flex:none"></i>' +
                desc(
                  (o.parent ? "└ " : "") + o.name,
                  (o.hidden ? "숨김 " : "") +
                    (o.locked ? "잠금 " : "") +
                    (o.parent ? get7(o.parent)?.name || "" : "") +
                    "  " +
                    o.qty +
                    "개",
                ),
              (e) => {
                select7(o, e.shiftKey);
                S.tab = "속성";
                return refresh(false);
              },
              S.sel.includes(o.key),
            ),
          )
          .join(""),
    )
  );
}
function props7(o) {
  let p = S.p,
    a = picked7();
  let h = block(
    "선택  " + a.length + "개",
    grid(addButton("표면 적용", "texture", imageTypes + ",video/*"), addButton("새 판넬", "new")) +
      grid(
        btn("복제", () => duplicate7()),
        btn("삭제", remove7),
        btn("그룹", () => {
          let id = uid();
          a.forEach((o) => (o.group = id));
          return refresh();
        }),
        btn("그룹 해제", () => {
          a.forEach((o) => (o.group = ""));
          return refresh();
        }),
      ),
  );
  if (!o) return h + hint("목록이나 도면에서 항목을 선택하세요. Shift로 여러 개를 선택합니다.");
  let familySet = new Set(family7([o]));
  let names = Object.fromEntries([
    ["", "상위 없음"],
    ...S.objs.filter((q) => !familySet.has(q)).map((q, i) => [q.key, i + 1 + " · " + q.name]),
  ]);
  h += section(
    "선택 속성",
    T(o, "name", "이름") +
      grid(B(o, "locked", "잠금"), B(o, "hidden", "숨김")) +
      L(o, "parent", "상위", names) +
      T(o, "color", "색상", "color") +
      L(o, "mat", "재질", ["무광", "유광", "금속", "투명"]) +
      (o.type === "door" ? L(o, "hinge", "경첩", ["왼쪽", "오른쪽"]) : "") +
      L(p, "unit", "단위", ["mm", "cm", "m"]) +
      ["x", "y", "z"]
        .map((k, i) =>
          num7(o, k, k.toUpperCase(), -30000, 30000, (v) => {
            let d = [0, 0, 0];
            d[i] = v - o[k];
            shift7(edited7(), ...d);
          }),
        )
        .join("") +
      ["w", "d", "h"]
        .map((k, i) =>
          num7(o, k, ["폭", "깊이", "높이"][i], 0.1, 30000, (v) => {
            if (k === "h" && support7(o))
              for (let q of family7([o])) if (q !== o && q.z >= o.z + o.h - 0.1) q.z += v - o.h;
            o[k] = v;
          }),
        )
        .join("") +
      num("회전 °", o.angle, -180, 180, 0.5, (v) => {
        rotate7(edited7(), v - o.angle);
        return refresh();
      }) +
      grid(
        btn("받침 위로", () => {
          edited7().forEach(top7);
          return refresh();
        }),
        btn("바닥으로", () => {
          for (let q of edited7()) {
            shift7([q], 0, 0, -q.z);
            q.parent = "";
          }
          return refresh();
        }),
      ),
  );
  h += section(
    "표면과 글자",
    T(o, "text", "문구") +
      hint("가격표·안내판에 | 로 줄바꿈") +
      L(o, "fit", "이미지", ["전체", "채우기"]) +
      N(o, "margin", "여백 mm", 0, 200) +
      N(o, "cropX", "초점 X %", 0, 100) +
      N(o, "cropY", "초점 Y %", 0, 100) +
      (o.video ? btn(movie7 ? "영상 일시정지" : "영상 재생", play7, "wide") : "") +
      btn(
        "작업물 제거",
        () => {
          o.im = null;
          o.video = null;
          return refresh();
        },
        "wide",
      ) +
      btn(
        "치수와 소재를 프리셋으로 저장",
        () => {
          let { name, type, w, d, h, color, mat, cat } = o;
          put("own", [...get("own", []), { name, type, w, d, h, color, mat, cat }]);
          category7 = 7;
          return refresh(false);
        },
        "wide",
      ),
  );
  h += section(
    "배열 복제",
    N(p, "copies", "복제 수", 1, 60) +
      num7(p, "dx", "X 간격", -5000, 5000) +
      num7(p, "dy", "Y 간격", -5000, 5000) +
      btn("선택 배열 복제", () => duplicate7(p.copies), "wide"),
  );
  return h;
}
function spacePanel7() {
  let p = S.p;
  return (
    section(
      "공간 크기",
      T(S, "sceneName", "배치 이름") +
        L(p, "unit", "단위", ["mm", "cm", "m"]) +
        L(p, "shape", "형태", ["직사각형", "L자", "다각형"]) +
        (p.shape === "다각형"
          ? T(p, "poly", "꼭짓점") +
            hint(
              "mm 단위. 0,0;3000,0;2800,2000;0,2200 처럼 입력하세요. 유효점 3개 미만은 직사각형으로 표시합니다.",
            )
          : "") +
        ["w", "d", "h", "floorH", "thick"]
          .map((k, i) =>
            num7(
              p,
              k,
              ["폭", "깊이", "천장", "바닥 단차", "벽 두께"][i],
              i < 3 ? 100 : 0,
              i < 3 ? 40000 : 1000,
            ),
          )
          .join("") +
        L(p, "walls", "배경 벽", ["없음", "뒤벽", "3면"]) +
        L(p, "surface", "바닥", ["콘크리트", "나무", "단색"]) +
        T(p, "floor", "바닥색", "color") +
        T(p, "wall", "벽색", "color") +
        grid(
          btn("벽 그리기", () => useTool7("벽 그리기")),
          btn("거리 측정", () => useTool7("거리 측정")),
        ),
    ) +
    section(
      "도면 축척",
      addButton("도면 이미지", "plan") +
        (S.plan
          ? num7(p, "ref", "기준 길이") +
            btn("기준선을 드래그해 보정", () => useTool7("축척 보정"), "wide") +
            num7(S.plan, "x", "도면 X", -30000) +
            num7(S.plan, "y", "도면 Y", -30000) +
            N(p, "opacity", "불투명 %", 0, 100) +
            btn("도면 제거", () => {
              S.plan = null;
              return refresh();
            })
          : hint("원본 도면에서 길이를 아는 구간을 지정하세요.")),
    ) +
    section(
      "화면과 스냅",
      N(p, "snap", "격자 mm", 0, 250) +
        B(p, "edges", "물체와 벽 스냅") +
        B(p, "dims", "치수 표시") +
        B(p, "labels", "이름 표시") +
        B(p, "grid", "그리드") +
        B(p, "shadow", "그림자") +
        B(p, "persp", "자유 3D 원근") +
        N(p, "pitch", "고도 °", -25, 89) +
        N(p, "yaw", "회전 °", -180, 180) +
        num7(p, "eye", "카메라 높이", 100, 8000) +
        num7(p, "camX", "시점 X", -10000) +
        num7(p, "camY", "시점 Y", -10000) +
        N(p, "heading", "시선 °", -360, 360) +
        N(p, "scale", "도면 1 /", 1, 200),
    )
  );
}
function checksPanel7(c) {
  let p = S.p,
    o = current7(),
    a = picked7(),
    b = a[1],
    box = o && box7(o),
    table = a.find(support7) || S.objs.find((q) => q.type === "table"),
    prod = a.find((q) => q.cat === 3) || S.objs.find((q) => q.cat === 3);
  return (
    block(
      "공간 분석",
      stat(fmt(c.area / 1e6) + " m²", "바닥 면적") +
        row("점유율 근사", grow, fmt((100 * c.used) / c.area) + "%") +
        row("테이블 여유 면적", grow, fmt(c.free / 1e6, 3) + " m²") +
        row("진열 상품 / 집기", grow, c.products + " / " + c.fixtures) +
        row("배치 케이블", grow, fmt(c.cables / 1000) + " m") +
        row("배선 추정", grow, c.power ? fmt(c.power / 1000) + " m" : "기기·콘센트 필요") +
        row("뒤벽~테이블", grow, fmt(c.staff) + " mm") +
        row("재고 상자", grow, sum(S.objs.filter((o) => o.name.includes("재고")).map((o) => o.qty)) + "개") +
        hint("점유율은 바닥 외곽 면적 합산치입니다. 겹침은 중복 산입됩니다."),
    ) +
    (o
      ? section(
          "선택 치수",
          hint(esc(o.name) + " · mm") +
            row("바닥 / 중심 높이", grow, fmt(o.z) + " / " + fmt(o.z + o.h / 2)) +
            row("좌 · 우 벽", grow, fmt(box.x) + " / " + fmt(p.w - box.X)) +
            row("뒤 · 앞 벽", grow, fmt(box.y) + " / " + fmt(p.d - box.Y)) +
            (b
              ? row("중심 거리", grow, fmt(Math.hypot(o.x - b.x, o.y - b.y, o.z + o.h / 2 - b.z - b.h / 2)))
              : "") +
            (table && prod
              ? hint(
                  esc(table.name) +
                    " 위 " +
                    esc(prod.name) +
                    " 최대 " +
                    Math.max(
                      0,
                      Math.floor(table.w / (prod.w + p.gap)) * Math.floor(table.d / (prod.d + p.gap)),
                    ) +
                    "개 · 단층 격자 예시<br>상품 1개당 " +
                    fmt((prod.w * prod.d) / 100) +
                    " cm²",
                )
              : "") +
            btn("거리 재기", () => useTool7("거리 측정"), "wide"),
        )
      : "") +
    section(
      "검토 항목  " + c.flags.length,
      num7(p, "pass", "통로 기준", 0, 4000) +
        num7(p, "staff", "판매자 여유", 0, 4000) +
        hint(
          "통로·휠체어 접근은 직접 지정한 폭과 비교하세요. 법적 적합성 또는 안전 인증을 제공하지 않습니다.",
        ) +
        (c.flags
          .slice(0, 180)
          .map((f) =>
            item('<span style="white-space:normal">' + esc(f.text) + "</span>", () => {
              select7(get7(f.key));
              return refresh(false);
            }),
          )
          .join("") || hint("현재 검사 조건에 해당하는 항목 없음")),
    )
  );
}
function layoutPanel7() {
  let p = S.p;
  return (
    section(
      "배치안",
      btn("현재 안과 저장안 비교", comparePlans7, "wide") +
        btn(
          "현재 배치안 복제 저장",
          () => {
            let name = prompt("배치안 이름", S.sceneName + " " + (S.variants.length + 1));
            if (name) {
              S.variants.push(clone({ sceneName: name, p: S.p, objs: S.objs, plan: S.plan }));
              return refresh();
            }
          },
          "wide",
        ) +
        S.variants
          .map((v, i) =>
            row(
              btn(
                esc(v.sceneName),
                () => {
                  Object.assign(S, clone(v));
                  S.sel = [];
                  fit();
                  return refresh();
                },
                "grow clip",
              ),
              ic("trash", "배치안 제거", () => {
                S.variants.splice(i, 1);
                return refresh();
              }),
            ),
          )
          .join("") +
        hint("저장된 안을 열면 현재 배치를 교체합니다. 실행 취소로 돌아갈 수 있습니다."),
    ) +
    section(
      "자동 정렬",
      num7(p, "gap", "간격", 0, 2000) +
        num7(p, "center", "중심 높이", 0, 5000) +
        L(p, "wallSide", "대상 벽", ["뒤", "앞", "왼쪽", "오른쪽"]) +
        N(p, "shelf", "선반 단수 · 0 맨 위", 0, 4) +
        B(p, "reserve", "바닥 배치 시 판매자 공간") +
        B(p, "aisle", "바닥 배치 시 관객 통로") +
        grid(
          ...["등간격", "중심 높이", "벽면", "테이블", "면적순", "바닥", "가격표"].map((m, i) =>
            btn(
              [
                "X 간격 통일",
                "중심 높이",
                "벽면 배치",
                "상품 격자",
                "깊이순 격자",
                "바닥 배치",
                "가격표 생성",
              ][i],
              () => arrange7(m),
            ),
          ),
        ) +
        hint(
          "선택한 받침과 상품을 우선합니다. 상품 선택이 비어 있으면 잠금 해제된 상품 전체를 행 단위로 배치합니다. 최적해를 보장하지 않습니다.",
        ),
    )
  );
}
function managePanel7(o, c) {
  return (
    block(
      "예상 비용",
      stat("₩ " + str(c.cost), S.objs.filter((o) => o.done).length + " / " + S.objs.length + " 항목 준비됨"),
    ) +
    (o
      ? section(
          esc(o.name),
          N(o, "qty", "수량", 1, 10000) +
            N(o, "cost", "단가 원", 0, 50000000) +
            L(o, "state", "조달", ["구매", "대여", "보유", "미정"]) +
            T(o, "who", "담당자") +
            T(o, "memo", "메모") +
            T(o, "link", "링크") +
            N(o, "order", "설치 순서", 1, 1000) +
            B(o, "done", "준비 완료") +
            B(o, "install", "설치 완료") +
            B(o, "remove", "철수 완료"),
        )
      : "") +
    section(
      "설치 순서",
      S.objs
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((a) =>
          item(
            desc(
              a.order + "  " + a.name,
              a.who +
                " · " +
                (a.done ? "준비 ✓ " : "") +
                (a.install ? "설치 ✓ " : "") +
                (a.remove ? "철수 ✓" : ""),
            ),
            () => set(S, "sel")([a.key]),
          ),
        )
        .join(""),
    )
  );
}
function useTool7(t) {
  S.view = "평면";
  tool7 = t;
  measure7 = null;
  hidePanels();
  return refresh();
}
function ui7() {
  let o = current7(),
    p = S.p,
    c = (checkData7 = check7()),
    tabs = ["속성", "공간", "배치", "검사", "관리"],
    i = tabs.indexOf(S.tab),
    right =
      block("", row(choose(S, "tab", tabs))) +
      [() => props7(o), spacePanel7, layoutPanel7, () => checksPanel7(c), () => managePanel7(o, c)][i]();
  let st = $("#bank")?.scrollTop || 0;
  panels(
    libraryPanel7(),
    L(S, "view", "", views7, () => {
      tool7 = "선택";
      fit();
    }) +
      choose(S, "view", ["평면", "정면", "등각", "자유 3D"]) +
      sep +
      btn("측정", () => useTool7("거리 측정")) +
      btn("검사 " + c.flags.length, () => {
        body.classList.remove("nor");
        return set(S, "tab")("검사");
      }),
    right,
  );
  $("#bank").scrollTop = st;
}
start({
  init: () => ({
    objs: [],
    p: defaults7(),
    view: "평면",
    tab: "속성",
    sel: [],
    sceneName: "새 공간",
    variants: [],
    plan: null,
  }),
  sample: sample7,
  examples: examples7,
  ui: ui7,
  draw: draw7,
  input: input7,
  down: down7,
  move: move7,
  up: up7,
  key: key7,
  remove: remove7,
  duplicate: () => duplicate7(),
  exports: exports7,
  prefs: () => S.p,
  apply: (p) => (S.p = p),
  clean: () => {
    for (let [k, v] of media7)
      if (!A.has(k)) {
        v.pause();
        v.removeAttribute("src");
        media7.delete(k);
      }
    if (!S.objs?.length) {
      map7.clear();
      movie7 = false;
      measure7 = null;
      tool7 = "선택";
    }
  },
});

async function comparePlans7() {
  let orig = S,
    bodyHTML = "";
  try {
    for (let [i, v] of [S, ...S.variants].entries()) {
      S = { ...orig, ...v, sel: [], tab: "검사", view: "평면" };
      let c = check7(),
        pic = reduce(await drawing7("평면", false), 460);
      bodyHTML += btn(
        '<img style="width:46%" alt="" src="' +
          pic.toDataURL() +
          '">' +
          desc(
            (i ? "안 " + i : "현재") + " · " + S.sceneName,
            "₩ " + str(c.cost) + " · 검토 " + c.flags.length + "건",
          ),
        () => {
          if (i) {
            Object.assign(S, clone(v));
            S.sel = [];
            fit();
            return refresh();
          }
        },
      );
    }
  } finally {
    S = orig;
  }
  modal("배치안 비교", bodyHTML + hint("열 배치안을 고르세요. 현재 안을 보관하려면 먼저 복제 저장하세요."));
}
