let hits5 = [],
  query5 = "",
  filter5 = 0,
  sort5 = "폴더",
  append5 = false;
const current5 = () => S.list.find((o) => o.id === S.sel),
  included5 = (o) => o.include && !((o.cache && S.p.skipCache) || (o.sys && S.p.skipSys)),
  events5 = (o) => [
    ...o.events,
    ...o.events
      .filter((v) => v.t === 1 && v.to && included5(o) && !included5(S.list.find((a) => a.id === v.to) || {}))
      .map((v) => ({ t: 2, msg: "복사본에서 제외된 연결 · " + v.msg, to: v.to })),
  ],
  tag5 = (o) => [2, 4, 6, 3, 7, 5, 1].find((t) => events5(o).some((v) => v.t === t)) || 5;
function input5(fs) {
  return job("프로젝트 검사", async () => {
    await scan5(fs, append5 && !S.demo);
    S.demo = false;
    filter5 = 0;
    query5 = "";
    S.pg = 0;
    fit();
    await refresh();
  });
}
function pick5(id) {
  S.sel = id;
  return refresh(false);
}
function filterList5() {
  let a = S.list.filter(
    (o) =>
      o.path.toLowerCase().includes(query5.toLowerCase()) &&
      (!filter5 || events5(o).some((v) => v.t === filter5)),
  );
  a.sort(
    sort5 === "용량"
      ? (a, b) => b.size - a.size
      : sort5 === "상태"
        ? (a, b) => tag5(a) - tag5(b)
        : (a, b) => a.path.localeCompare(b.path),
  );
  return a;
}
function groups5(key) {
  let m = new Map();
  for (let o of S.list) {
    let k = key(o);
    m.set(k, (m.get(k) || 0) + o.size);
  }
  return [...m].sort((a, b) => b[1] - a[1]);
}
function tree5(list) {
  let lines = [],
    prev = [];
  for (let o of list.slice().sort((a, b) => a.path.localeCompare(b.path))) {
    let path = split5(o.path),
      i = 0;
    while (i < prev.length && path[i] === prev[i]) i++;
    for (; i < path.length; i++)
      if (path[i]) lines.push("  ".repeat(i) + path[i] + (i < path.length - 1 ? "/" : ""));
    prev = path.slice(0, -1);
  }
  return lines.join("\n");
}
function ui5() {
  let fs = filterList5(),
    o = current5(),
    a = S.list.filter(included5),
    p = S.p,
    max = Math.max(1, Math.ceil(fs.length / 120)),
    pg = Math.min(max - 1, S.pg),
    summary = tags5.map((t, i) => S.list.filter((o) => !i || events5(o).some((e) => e.t === i)).length);
  let l = block(
    "검사 범위",
    grid(
      btn("+ 폴더", () => pick("", input5, true, true), "hi"),
      addButton("파일·ZIP", null, ""),
    ) +
      check("현재 목록에 추가", append5, (v) => (append5 = v)) +
      inp("검색", query5, (v) => {
        query5 = v;
        S.pg = 0;
        return refresh(false);
      }) +
      sel("검사 상태", tags5[filter5], tags5, (v) => {
        filter5 = tags5.indexOf(v);
        S.pg = 0;
        return refresh(false);
      }) +
      sel("정렬", sort5, ["폴더", "상태", "용량"], (v) => {
        sort5 = v;
        return refresh(false);
      }),
  );
  l += block(
    "파일 트리  /  " + fs.length,
    (max > 1
      ? row(
          btn("이전", () => set(S, "pg")(Math.max(0, pg - 1))),
          pg + 1 + " / " + max,
          btn("다음", () => set(S, "pg")(Math.min(max - 1, pg + 1))),
        )
      : "") +
      fs
        .slice(pg * 120, pg * 120 + 120)
        .map((q) =>
          item(
            '<i style="height:24px;width:4px;flex:none;background:' +
              colors5[tag5(q)] +
              '"></i>' +
              desc(
                (included5(q) ? "" : "− ") + (base(q.path) || q.path),
                (folder5(q.path) || "루트") + " · " + mb(q.size),
              ),
            () => pick5(q.id),
            o === q,
            q.path,
          ),
        )
        .join(""),
  );
  let r = block(
    "패키지",
    stat(mb(sum(a.map((o) => o.size))), a.length + " / " + S.list.length + "개 포함") +
      B(p, "skipSys", "시스템 파일 제외") +
      B(p, "skipCache", "캐시 후보 제외") +
      btn("선택 복사본 ZIP 만들기", package5, "hi wide"),
  );
  if (o)
    r += section(
      "선택 항목",
      hint(esc(o.path)) +
        B(o, "include", "복사본에 포함") +
        hint(o.cat + " · " + mb(o.size)) +
        events5(o)
          .map((e) =>
            item(
              '<i style="width:7px;height:26px;background:' +
                colors5[e.t] +
                '"></i><span class="grow"><b>' +
                tags5[e.t] +
                "</b><br>" +
                esc(e.msg) +
                "</span>",
              () =>
                modal(
                  tags5[e.t],
                  hint(esc(o.path)) +
                    "<p>" +
                    esc(e.msg) +
                    "</p><hr>" +
                    hint(fix5[e.t]) +
                    (e.to ? btn("관련 파일로 이동", () => pick5(e.to)) : ""),
                ),
            ),
          )
          .join("") +
        hint("SHA-256 · " + o.hash),
    );
  r += section(
    "검사 현황 · 중복 집계",
    tags5
      .slice(1)
      .map((t, i) =>
        item(chip(colors5[i + 1]) + t + grow + summary[i + 1], () => {
          filter5 = i + 1;
          return refresh(false);
        }),
      )
      .join(""),
  );
  r += section(
    "전달 메모",
    T(p, "software", "프로그램·버전") +
      T(p, "env", "작업 환경") +
      T(p, "fonts", "폰트") +
      T(p, "message", "메모") +
      N(p, "pathLimit", "경로 경고 길이", 50, 512) +
      btn(
        "범위 다시 검사",
        () =>
          job("재검사", async () => {
            await scan5([], true);
            await refresh();
          }),
        "wide",
      ),
  );
  for (let [t, key] of [
    ["폴더 용량", (o) => folder5(o.path) || "/"],
    ["확장자 용량", (o) => ext(o.path)],
    ["종류별", (o) => o.cat],
  ])
    r += section(
      t,
      groups5(key)
        .map(([k, v]) =>
          row(
            '<span class="clip grow">' + esc(k) + "</span>",
            S.list.filter((o) => key(o) === k).length + "개",
            mb(v),
          ),
        )
        .join(""),
      false,
    );
  panels(
    l,
    choose(S, "view", ["검사 결과", "용량 지도", "의존 관계", "폴더 트리"]) +
      btn("필터 해제", () => {
        filter5 = 0;
        query5 = "";
        return refresh(false);
      }),
    r,
  );
}
function draw5() {
  hits5 = [];
  let fs = filterList5(),
    o = current5();
  if (!S.list.length) return empty("폴더 또는 ZIP을 놓아보세요");
  let g = size(V, 1140, 900, "#fafaf8"),
    rect = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    },
    txt = (s, x, y, size = 19, col = "#222", w = 1100) => {
      g.fillStyle = col;
      g.font = "610 " + size + "px P";
      g.fillText(s, x, y, w);
    };
  txt(S.view, 36, 61, 35);
  txt(S.list.length + "개  /  " + mb(sum(S.list.map((o) => o.size))), 810, 60, 24);
  rect(36, 86, 1068, 2, "#1d1d1b");
  if (S.view === "용량 지도") {
    let a = fs.sort((a, b) => b.size - a.size).slice(0, 500);
    function tile(a, x, y, w, h) {
      if (!a.length) return;
      if (a.length === 1) {
        let o = a[0];
        rect(x, y, w - 2, h - 2, colors5[tag5(o)]);
        hits5.push([x, y, w, h, o.id]);
        if (w > 65 && h > 54) {
          txt(base(o.path), x + 10, y + 26, 20, "#fff", w - 22);
          txt(mb(o.size), x + 10, y + 49, 18, "#fff", w - 20);
        }
        return;
      }
      let total = sum(a.map((t) => t.size + 1)),
        k = 0,
        j = 0;
      while (k < total / 2 && j < a.length - 1) k += a[j++].size + 1;
      let s = k / total;
      if (w > h) {
        tile(a.slice(0, j), x, y, w * s, h);
        tile(a.slice(j), x + w * s, y, w * (1 - s), h);
      } else {
        tile(a.slice(0, j), x, y, w, h * s);
        tile(a.slice(j), x, y + h * s, w, h * (1 - s));
      }
    }
    tile(a, 36, 116, 1068, 740);
  } else if (S.view === "의존 관계" && o) {
    let list = events5(o).filter((e) => e.to || [2, 7].includes(e.t)),
      parents = S.list.filter((q) => q.events.some((e) => e.to === o.id));
    rect(410, 434, 320, 92, "#1c1d1a");
    txt(base(o.path), 429, 488, 24, "white", 280);
    for (let [j, ls] of [parents, list].entries()) {
      let x = j ? 800 : 32;
      for (let [i, a] of ls.slice(0, 11).entries()) {
        let y = 482 + (i - (Math.min(ls.length, 11) - 1) / 2) * 65;
        g.strokeStyle = "#666";
        g.beginPath();
        g.moveTo(j ? 730 : 410, 482);
        g.lineTo(j ? 800 : 338, y);
        g.stroke();
        let col = colors5[j ? a.t : tag5(a)];
        rect(x, y - 24, 306, 48, col);
        txt(j ? a.msg : base(a.path), x + 10, y + 7, 17, "white", 285);
        hits5.push([x, y - 24, 306, 48, j ? a.to : a.id]);
      }
    }
    txt("이 파일을 참조", 34, 128);
    txt("연결 대상", 800, 128);
    if (!list.length) txt("확인된 연결 없음", 810, 482);
  } else if (S.view === "폴더 트리") {
    tree5(fs)
      .split("\n")
      .slice(0, 31)
      .forEach((t, i) => txt(t, 48, 131 + 24 * i, 20));
  } else {
    let counts = tags5.map((_, i) => S.list.filter((o) => events5(o).some((e) => e.t === i)).length);
    for (let [i, j] of [2, 3, 4, 6].entries()) {
      let x = 36 + i * 270;
      rect(x, 125, 254, 128, "#ededea");
      rect(x, 125, 254, 7, colors5[j]);
      txt(tags5[j], x + 14, 167, 21);
      txt(counts[j] + "", x + 14, 228, 52);
      hits5.push([x, 125, 254, 128, -j]);
    }
    txt("파일명", 40, 305);
    txt("검사 상태", 422, 305);
    txt("검사 내역  /  항목을 눌러 확인", 632, 305);
    rect(36, 323, 1068, 2, "#333");
    fs.slice(0, 11).forEach((q, i) => {
      let y = 329 + 46 * i,
        t = tag5(q);
      if (o === q) rect(36, y, 1068, 46, "#ffe1ca");
      txt(base(q.path), 42, y + 30, 19, "#202020", 336);
      rect(423, y + 16, 12, 12, colors5[t]);
      txt(tags5[t], 449, y + 30, 18);
      txt(events5(q).find((v) => v.t === t)?.msg || "", 632, y + 30, 17, "#333", 450);
      hits5.push([36, y, 1068, 46, q.id]);
    });
    txt("선택 범위 내에서만 검사합니다. 전체 내역은 왼쪽 목록과 보고서에서 확인하세요.", 38, 875, 18, "#555");
  }
  status(
    fs.length + "개 표시  ·  " + S.list.filter(included5).length + "개 포함",
    "원본 읽기 전용  /  SHA-256",
  );
}
function docs5() {
  let ls = S.list.filter(included5),
    rows = S.list.map((o) => [
      o.path,
      o.size,
      o.cat,
      included5(o) ? "포함" : "제외",
      o.hash,
      ...events5(o).map((e) => tags5[e.t] + " " + e.msg),
    ]),
    missing = S.list.flatMap((o) =>
      events5(o)
        .filter((e) => e.t === 2)
        .map((e) => [o.path, e.msg]),
    ),
    p = S.p;
  return {
    "README.txt": [
      "프로젝트 전달 기록",
      p.env,
      p.software,
      p.fonts,
      p.message,
      "폰트 파일 후보",
      ...ls.filter((o) => o.cat === "폰트").map((o) => o.path),
      "검사 범위는 사용자가 제공한 파일입니다. 미검사 형식은 원본 앱에서 확인하세요.",
      "포함 " + ls.length + "개 · 연결 누락 후보 " + missing.length + "건",
    ].join("\n"),
    "파일목록.csv": csv([["경로", "바이트", "종류", "포함 여부", "SHA-256", "검사 내역…"], ...rows]),
    "선택범위누락.csv": csv([["기준 파일", "찾지 못한 참조"], ...missing]),
    "폴더트리.txt": tree5(ls),
    "SHA256SUMS.txt": ls
      .filter((o) => !o.path.endsWith("/"))
      .map((o) => o.hash + "  " + o.path)
      .join("\n"),
    "검사.json": JSON.stringify(rows, null, 2),
  };
}
function package5() {
  return job("복사본 생성", async () => {
    let z = Object.create(null),
      ls = S.list.filter(included5);
    if (!ls.length) fail("포함할 파일을 선택하세요.");
    for (let o of ls) {
      if (o.path in z) fail("경로가 완전히 같습니다. 하나를 제외하세요. " + o.path);
      z[o.path] = A.get(o.id);
    }
    let dir = "_전달자료";
    while (ls.some((o) => o.path.startsWith(dir))) dir += "_";
    for (let [p, f] of Object.entries(docs5())) z[dir + "/" + p] = f;
    await packFiles("전달용_복사본.zip", z);
  });
}
start({
  init: () => ({ p: env5(), list: [], sel: null, view: "검사 결과", pg: 0, demo: true }),
  sample: sample5,
  input: input5,
  ui: ui5,
  draw: draw5,
  prefs: () => S.p,
  apply: (p) => (S.p = p),
  exports: () =>
    btn("선택 복사본 + 검사 기록 ZIP", package5) +
    btn("검사 보고서만 ZIP", () => job("기록 저장", () => packFiles("검사기록.zip", docs5()))) +
    btn("시각화 PNG", () => png(V, "검사.png")) +
    btn("파일 목록 CSV", () => download("목록.csv", docs5()["파일목록.csv"])) +
    hint("제외한 파일 이름과 검사 내역도 보고서에 남습니다. 전달 전 검토하세요."),
  down(x, y) {
    let id = hits5.find(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h)?.[4];
    if (id) {
      if (id < 0) filter5 = -id;
      else S.sel = id;
      return true;
    }
  },
  up: () => refresh(false),
});
