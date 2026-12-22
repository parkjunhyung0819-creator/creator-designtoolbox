let query4 = "",
  filter4 = "전체",
  scale4 = 1;
const selected4 = () => S.items.filter((o) => S.sel.includes(o.key)),
  current4 = () => S.items.find((o) => o.key === S.sel[0]),
  auto4 = () => {
    layout4();
    return refresh();
  };
function input4(fs, side) {
  return job("보드 구성", async () => {
    let imgs = await readImages(fs);
    if (side === "new" || (S.demo && side !== "add")) {
      S.items = [];
      S.pg = 0;
      S.demo = false;
    }
    await import4(imgs);
    layout4();
    fit();
    await refresh();
  });
}
function choose4(o, more = false) {
  if (!more) S.sel = [];
  let list = o.group ? S.items.filter((q) => q.group === o.group) : [o];
  for (let a of list) {
    let i = S.sel.indexOf(a.key);
    if (more && i >= 0) S.sel.splice(i, 1);
    else S.sel.push(a.key);
  }
  S.pg = o.pg;
}
function duplicate4() {
  let ns = clone(selected4());
  S.sel = [];
  for (let q of ns) {
    q.x += 30;
    q.y += 30;
    q.key = uid();
    S.sel.push(q.key);
    S.items.push(q);
  }
  return refresh();
}
function remove4() {
  S.items = S.items.filter((o) => o.lock || !S.sel.includes(o.key));
  S.sel = [];
  S.pg = Math.min(S.pg, pages4() - 1);
  return refresh();
}
function sortZ4(o, j) {
  let i = S.items.indexOf(o);
  S.items.splice(i, 1);
  S.items.splice(clamp(i + j, 0, S.items.length), 0, o);
  return refresh();
}
function align4(i) {
  let a = selected4()
    .filter((q) => !q.lock)
    .sort((a, b) => a.x - b.x);
  if (!a.length) return;
  let l = Math.min(...a.map((q) => q.x)),
    t = Math.min(...a.map((q) => q.y)),
    gap = (Math.max(...a.map((q) => q.x + q.w)) - l - sum(a.map((q) => q.w))) / (a.length - 1 || 1),
    g = uid();
  for (let o of a) {
    if (i === 0) o.x = l;
    if (i === 1) o.y = t;
    if (i === 2) {
      o.x = l;
      l += o.w + gap;
    }
    if (i === 3) o.group = g;
    if (i === 4) o.group = "";
  }
  return refresh();
}
function ui4() {
  let o = current4(),
    p = S.p,
    q = o?.info,
    ls = S.items,
    dups = new Map(),
    groups = [];
  for (let a of ls)
    if (a.info) {
      let t = groups.find((b) => similar4(a.info, b.info) < 48);
      if (!t) groups.push(a);
      let b = ls.find(
        (v) =>
          v !== a &&
          v.info &&
          (a.info.digest === v.info.digest ||
            a.info.hash.split("").filter((z, j) => v.info.hash[j] !== z).length <= 7),
      );
      if (b) dups.set(a, a.info.digest === b.info.digest ? "중복" : "유사");
    }
  let l = block(
    "소재와 레이어  " + ls.length,
    grid(addButton("새 보드", "new"), addButton("추가", "add")) +
      btn("폴더 추가", () => pick("", (files) => input4(files, "add"), true, true), "wide") +
      inp("검색", query4, (v) => {
        query4 = v;
        return refresh(false);
      }) +
      sel("필터", filter4, ["전체", "즐겨찾기", "중복·유사", "현재 페이지"], (v) => {
        filter4 = v;
        return refresh(false);
      }) +
      btn(
        "특징으로 태그 분류",
        () => {
          for (let a of ls)
            if (a.info)
              a.tags = (
                a.tags +
                " #색조" +
                (groups.findIndex((b) => similar4(a.info, b.info) < 48) + 1)
              ).trim();
          return refresh();
        },
        "wide",
      ) +
      hint("색상과 대비 기반 · Shift로 복수 선택") +
      ls
        .map((a, i) => {
          if (
            ![a.name, a.note, a.tags, a.author, a.url]
              .join(" ")
              .toLowerCase()
              .includes(query4.toLowerCase()) ||
            (filter4 === "즐겨찾기" && !a.fav) ||
            (filter4 === "중복·유사" && !dups.has(a)) ||
            (filter4 === "현재 페이지" && a.pg !== S.pg)
          )
            return "";
          return item(
            thumb(a.im) +
              desc(
                i + 1 + ". " + a.name,
                (a.lock ? "잠금 " : "") +
                  (a.fav ? "★ " : "") +
                  "P" +
                  (a.pg + 1) +
                  "  " +
                  (dups.get(a) || "") +
                  "  " +
                  a.tags,
              ),
            (e) => {
              choose4(a, e.shiftKey);
              return refresh(false);
            },
            S.sel.includes(a.key),
          );
        })
        .join(""),
  );
  let r = section(
    "자동 배치",
    L(p, "layout", "레이아웃", boards4, () => layout4()) +
      L(p, "sort", "정렬", sorts4, () => layout4()) +
      L(p, "format", "캔버스", Object.keys(formats4), (v) => {
        if (formats4[v]) [p.w, p.h] = formats4[v];
        layout4();
        fit();
      }) +
      N(p, "cols", "열 수", 1, 24, 1, () => layout4()) +
      N(p, "gap", "간격 px", 0, 200, 1, () => layout4()) +
      N(p, "margin", "여백 px", 0, 400, 1, () => layout4()) +
      N(p, "per", "페이지당", 1, 150, 1, () => layout4()) +
      T(p, "bg", "바탕색", "color") +
      grid(B(p, "crop", "채우기"), B(p, "numbers", "출처 번호")) +
      grid(btn("다시 배치", auto4, "hi"), btn("후보 보기", candidates4)),
  );
  r += section(
    "캔버스 상세",
    N(p, "w", "폭 px", 180, 12000) +
      N(p, "h", "높이 px", 180, 12000) +
      N(p, "lead", "강조 수", 1, 8, 1, () => layout4()) +
      N(p, "random", "편차", 0, 100, 1, () => layout4()) +
      N(p, "seed", "랜덤 시드", 1, 9999, 1, () => layout4()) +
      B(p, "labels", "이름 표시") +
      B(p, "snap", "10 px 스냅"),
    false,
  );
  if (o)
    r += section(
      "선택 항목  " + S.sel.length,
      T(o, "name", "이름·내용") +
        grid(B(o, "lock", "고정"), B(o, "hide", "숨김")) +
        grid(
          btn("복제", duplicate4),
          btn("제거", remove4),
          btn("앞으로", () => sortZ4(o, 1)),
          btn("뒤로", () => sortZ4(o, -1)),
        ) +
        ["x", "y", "w", "h", "angle"]
          .map((k, i) =>
            N(
              o,
              k,
              ["X px", "Y px", "너비 px", "높이 px", "회전 °"][i],
              i < 2 ? -12000 : i === 4 ? -180 : 1,
              i === 4 ? 180 : 12000,
            ),
          )
          .join("") +
        num("페이지", o.pg + 1, 1, Math.min(300, pages4() + 1), 1, (v) => {
          S.pg = o.pg = v - 1;
          return refresh();
        }) +
        (o.im
          ? L(o, "fit", "맞춤", ["보드 설정", "채우기", "전체"]) +
            N(o, "crop", "크롭 %", 100, 500) +
            N(o, "cropX", "초점 X", 0, 100) +
            N(o, "cropY", "초점 Y", 0, 100)
          : T(o, "fill", "색", "color") + N(o, "font", "글자 px", 8, 500)) +
        grid(...["왼쪽", "위쪽", "가로 등간격", "그룹", "그룹 해제"].map((t, i) => btn(t, () => align4(i)))),
    );
  if (q)
    r += section(
      "출처와 이미지 정보",
      T(o, "author", "작가") +
        T(o, "url", "출처 URL") +
        T(o, "note", "메모") +
        T(o, "tags", "태그") +
        B(o, "fav", "즐겨찾기") +
        N(o, "rating", "별점", 0, 5) +
        hint(o.im.w + " × " + o.im.h + " px   /  " + mb(o.im.size)) +
        row(...q.colors.map(chip)) +
        hint(
          "평균 RGB " +
            q.rgb.join(", ") +
            "<br>명도 " +
            fmt(q.bright) +
            " · 채도 " +
            fmt(q.sat * 100) +
            "%<br>온도 지표 R−B " +
            q.warm +
            " · 표준편차 " +
            fmt(q.contrast) +
            " · 복잡도 " +
            fmt(q.edge),
        ) +
        '<div style="display:flex;align-items:end;height:52px">' +
        q.h
          .map(
            (v) =>
              '<i style="background:var(--ink);width:4%;height:' +
              (v / Math.max(1, ...q.h)) * 100 +
              '%"></i>',
          )
          .join("") +
        "</div>" +
        btn("원본 다운로드", () => download(o.im.name, A.get(o.im.id)), "wide"),
    );
  panels(
    l,
    btn(
      "‹",
      () => {
        S.pg = Math.max(0, S.pg - 1);
        return refresh(false);
      },
      "flat",
      "이전 페이지",
    ) +
      '<b class="mono">' +
      (S.pg + 1) +
      " / " +
      pages4() +
      "</b>" +
      btn(
        "›",
        () => {
          S.pg = Math.min(pages4() - 1, S.pg + 1);
          return refresh(false);
        },
        "flat",
        "다음 페이지",
      ) +
      sep +
      ["텍스트", "메모", "컬러칩", "도형", "화살표"]
        .map((t) =>
          btn("+ " + t, () => {
            let q = object4(t);
            if (t === "컬러칩") q.fill = o?.info?.colors[0] || accent;
            ls.push(q);
            choose4(q);
            return refresh();
          }),
        )
        .join(""),
    r,
  );
}
async function candidates4() {
  let before = S,
    h = "";
  try {
    for (let t of ["편집 디자인", "Masonry", "저스티파이드", "중앙 강조", "콜라주", "책 펼침면"]) {
      S = clone(before);
      layout4(t);
      let c = await board4(S.pg, false, 300);
      h += btn(
        '<img style="max-width:54%;height:82px;object-fit:contain" src="' + c.toDataURL() + '">' + t,
        () => {
          layout4(t);
          return refresh();
        },
      );
    }
  } finally {
    S = before;
  }
  modal("배치 후보", h);
}
async function draw4(n) {
  if (!S.items.length) return empty("여러 장을 한 번에 놓아보세요");
  let c = await board4(S.pg, true, light ? 900 : 2080);
  if (renderN !== n) return;
  scale4 = c.width / S.p.w;
  show(c);
  status(
    S.p.w + " × " + S.p.h + " px   ·   " + S.items.length + "개   /   선택 " + S.sel.length + "개",
    S.p.layout + "   ·   모서리 드래그로 크기 조절",
  );
}
function exports4() {
  let rows = [
    ["번호", "제목", "파일", "저자", "출처", "태그", "메모", "별점", "페이지"],
    ...S.items.map((o, i) => [
      i + 1,
      o.name,
      o.im?.name,
      o.author,
      o.url,
      o.tags,
      o.note,
      o.rating,
      o.pg + 1,
    ]),
  ];
  return (
    ["png", "jpg"]
      .map((t) =>
        btn("현재 페이지 " + t.toUpperCase(), () =>
          job("보드 저장", async () => png(await board4(S.pg), "보드." + t)),
        ),
      )
      .join("") +
    btn("전체 페이지 PDF", () =>
      job("PDF 저장", async () => {
        let d = await docNew();
        for (let i = 0; i < pages4(); i++) {
          progress("페이지 생성", i, pages4());
          let c = await board4(i);
          await pageImage(d, c, (c.width * 25.4) / 300, (c.height * 25.4) / 300);
        }
        await pdfSave(d, "보드");
      }),
    ) +
    btn("출처와 메모 CSV", () => download("출처.csv", csv(rows))) +
    btn("출처 목록 TXT", () =>
      download(
        "출처.txt",
        rows
          .slice(1)
          .map((r) => r.slice(0, 5).join("  "))
          .join("\n"),
      ),
    ) +
    btn("전체 컬러 팔레트 JSON", () =>
      download("팔레트.json", JSON.stringify(S.items.map((o) => [o.name, o.info?.colors]))),
    ) +
    btn("원본 포함 프로젝트 ZIP", saveProject)
  );
}
start({
  init: () => ({ p: prefs4(), items: [], pg: 0, sel: [], demo: false }),
  sample: async () => {
    await sample4();
    S.demo = true;
  },
  input: input4,
  ui: ui4,
  draw: draw4,
  duplicate: duplicate4,
  remove: remove4,
  exports: exports4,
  prefs: () => S.p,
  apply: (p) => {
    S.p = p;
    layout4();
  },
  down(x, y, e, d) {
    x /= scale4;
    y /= scale4;
    let o = S.items
      .slice()
      .reverse()
      .find((a) => a.pg === S.pg && !a.hide && inside4(a, x, y));
    if (!o) return;
    if (!S.sel.includes(o.key) || e.shiftKey) choose4(o, e.shiftKey);
    let [lx, ly] = inside4(o, x, y);
    d.resize = !o.lock && Math.abs(lx - o.w) < 17 / zoom / scale4 && Math.abs(ly - o.h) < 17 / zoom / scale4;
    d.o = o;
    d.w = o.w;
    d.h = o.h;
    d.ls = selected4()
      .filter((o) => !o.lock)
      .map((o) => [o, o.x, o.y]);
    return true;
  },
  move(x, y, e, d) {
    let dx = (x - d.x) / scale4,
      dy = (y - d.y) / scale4,
      snap = (t) => (S.p.snap ? Math.round(t / 10) * 10 : t);
    if (d.resize) {
      let a = rad(d.o.angle);
      [dx, dy] = [dx * Math.cos(a) + dy * Math.sin(a), dy * Math.cos(a) - dx * Math.sin(a)];
      d.o.w = Math.max(10, snap(d.w + dx));
      d.o.h = Math.max(10, snap(d.h + dy));
    } else
      for (let [o, a, b] of d.ls) {
        o.x = snap(a + dx);
        o.y = snap(b + dy);
      }
    if (!d.busy) {
      d.busy = true;
      requestAnimationFrame(async () => {
        await draw4(renderN);
        d.busy = false;
      });
    }
  },
  up: () => {
    if (S.p.format === "자동 확장") {
      let lx = Math.min(0, ...S.items.map((o) => o.x)),
        ly = Math.min(0, ...S.items.map((o) => o.y));
      for (let o of S.items) {
        o.x -= lx;
        o.y -= ly;
      }
      S.p.w = Math.ceil(Math.max(S.p.w - lx, ...S.items.map((o) => o.x + o.w)));
      S.p.h = Math.ceil(Math.max(S.p.h - ly, ...S.items.map((o) => o.y + o.h)));
      fit();
    }
    return refresh();
  },
});

function inside4(a, x, y) {
  let dx = x - a.x - a.w / 2,
    dy = y - a.y - a.h / 2,
    t = rad(a.angle),
    u = dx * Math.cos(t) + dy * Math.sin(t) + a.w / 2,
    v = dy * Math.cos(t) - dx * Math.sin(t) + a.h / 2;
  return u >= -5 && u <= a.w + 10 && v >= -5 && v <= a.h + 10 ? [u, v] : false;
}
