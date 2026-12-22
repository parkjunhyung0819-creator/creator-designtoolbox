let D = null,
  diffKey = "",
  results = {},
  areaTool = false,
  filterChange = false,
  side1 = "A",
  clock1;
function pairUp() {
  filterChange = false;
  let u = S.b.map((v, i) => i),
    pairs = [];
  for (let [i, a] of S.a.entries()) {
    let j =
      S.match === "파일명"
        ? u.find((k) => S.b[k].name === a.name && S.b[k].page === a.page)
        : S.match === "페이지 내용"
          ? u.find((k) => a.thumb === S.b[k].thumb || (a.text?.trim() && a.text === S.b[k].text))
          : i;
    if (j == null && S.match === "페이지 내용") {
      let rest = S.a.slice(i + 1);
      j = u.find(
        (k) => !rest.some((t) => t.thumb === S.b[k].thumb || (t.text?.trim() && t.text === S.b[k].text)),
      );
    }
    pairs.push([i, j != null && S.b[j] ? j : -1]);
    u = u.filter((v) => v !== j);
  }
  S.pairs = pairs.concat(u.map((j) => [-1, j]));
  S.i = 0;
  results = {};
}
function current1(i = S.i) {
  let [a, b] = S.pairs[i] || [];
  return [S.a[a], S.b[b]];
}
const label1 = (a) => (a ? a.name + (a.page ? " · p." + a.page : "") : "없음"),
  key1 = (i) =>
    JSON.stringify([
      current1(i).map((a) => [a?.id, a?.page, a?.w]),
      { ...S.p, mode: 0, mix: 0, blink: 0 },
      light,
    ]);
async function import1(fs, side) {
  return job("비교본 불러오기", async () => {
    let t = side || side1,
      ls = await readImages(fs, S.p.dpi);
    if (!side && fs.length === 2 && ls[0].id !== ls[ls.length - 1].id) {
      S.a = ls.filter((q) => q.id === ls[0].id);
      S.b = ls.filter((q) => q.id !== ls[0].id);
    } else {
      S[t.toLowerCase()] = ls;
      side1 = t === "A" ? "B" : "A";
    }
    pairUp();
    S.p.rect = null;
    areaTool = false;
    fit();
    await refresh();
  });
}
async function calc1(i, full = false) {
  let [a, b] = current1(i),
    p = S.p,
    ref = a || b;
  if (!ref) return;
  let W = p.correct && p.fit !== "원본" ? ref.w : Math.max(a?.w || 0, b?.w || 0),
    H = p.correct && p.fit !== "원본" ? ref.h : Math.max(a?.h || 0, b?.h || 0);
  let k = Math.min(
    1,
    (full ? 16000 : light ? 1000 : p.cap === "원본" ? 16000 : +p.cap) / Math.max(W, H),
    Math.sqrt((full ? 16000000 : 12000000) / (W * H)),
  );
  if (full && k < 1) fail("전체 비교는 16 MP까지 가능합니다. PDF 해상도를 줄여주세요.");
  let w = Math.round(W * k) || 1,
    h = Math.round(H * k) || 1,
    cs = [];
  for (let f of [a, b]) {
    let c = canvas(w, h);
    if (f) {
      let im = await raster(f, Math.ceil(Math.max(f.w, f.h) * k)),
        g = c.getContext("2d"),
        corr = p.correct && f === b,
        r = corr ? ((p.fit === "비율 맞춤" ? Math.min(W / f.w, H / f.h) : 1) * p.scale) / 100 : 1,
        x = f.w * r,
        y = f.h * r,
        anchor = p.correct ? p.anchor : "좌상단",
        ax = anchor === "중앙" ? 0.5 : anchor.includes("우") ? 1 : 0,
        ay = anchor === "중앙" ? 0.5 : anchor.includes("하") ? 1 : 0;
      g.scale(k, k);
      g.translate((W - x) * ax + x / 2 + (corr ? p.x : 0), (H - y) * ay + y / 2 + (corr ? p.y : 0));
      g.rotate(corr ? rad(p.angle) : 0);
      g.drawImage(im, -x / 2, -y / 2, x, y);
    }
    cs.push(c);
  }
  let aa = pixels(cs[0]),
    bb = pixels(cs[1]),
    r = await cpu(diffEngine, { a: aa, b: bb, w, h, p, k }, [], [aa.buffer, bb.buffer]);
  return {
    ...r,
    cs,
    w,
    h,
    k,
    info: !a
      ? "B에만 있음"
      : !b
        ? "A에만 있음"
        : a.w !== b.w || a.h !== b.h
          ? "크기 다름"
          : r.total
            ? "변경"
            : "동일 조건에서 차이 0",
    names: [label1(a), label1(b)],
  };
}
function render1(d, mode = S.p.mode, guide = false) {
  let {
      w,
      h,
      m,
      cs: [a, b],
    } = d,
    p = S.p,
    gap = Math.max(2, (w * 0.02) | 0),
    c = canvas(mode === "나란히" ? 2 * w + gap : w, mode === "상하" ? 2 * h + gap : h),
    g = c.getContext("2d"),
    mix = p.mix / 100;
  if (["나란히", "상하", "중첩", "슬라이더", "원본 A", "수정 B", "깜빡임"].includes(mode)) {
    if (["수정 B", "깜빡임"].includes(mode)) g.drawImage(b, 0, 0);
    else g.drawImage(a, 0, 0);
    if (mode === "나란히") g.drawImage(b, w + gap, 0);
    if (mode === "상하") g.drawImage(b, 0, h + gap);
    if (mode === "중첩") {
      g.globalAlpha = mix;
      g.drawImage(b, 0, 0);
      g.globalAlpha = 1;
    }
    if (mode === "슬라이더") {
      let x = Math.round(mix * w);
      g.save();
      g.beginPath();
      g.rect(x, 0, w - x, h);
      g.clip();
      g.clearRect(0, 0, w, h);
      g.drawImage(b, 0, 0);
      g.restore();
      let r = Math.max(2, Math.min(w, h) * 0.029);
      g.fillStyle = accent;
      g.fillRect(x - r * 0.06, 0, r * 0.12, h);
      g.beginPath();
      g.arc(x, h / 2, r, 0, 7);
      g.fill();
      g.strokeStyle = "white";
      g.lineWidth = r * 0.09;
      g.stroke();
      g.fillStyle = "white";
      g.font = "bold " + r + "px P";
      g.textAlign = "center";
      g.fillText("‹  ›", x, h / 2 + r * 0.33);
    }
    if (p.channel !== "RGBA" && p.channel !== "색차") {
      let f = pixels(c);
      for (let j = 0; j < f.length; j += 4) {
        let v =
          p.channel === "명도"
            ? 0.299 * f[j] + 0.587 * f[j + 1] + 0.114 * f[j + 2]
            : f[j + ["R", "G", "B", "알파"].indexOf(p.channel)];
        f[j] = f[j + 1] = f[j + 2] = v;
        f[j + 3] = 255;
      }
      g.putImageData(new ImageData(f, c.width, c.height), 0, 0);
    }
  } else {
    g.drawImage(b, 0, 0);
    let src = pixels(b),
      f = src;
    if (mode === "배경 흐림") {
      g.filter = "blur(5px)";
      g.drawImage(b, 0, 0);
      g.filter = "none";
      f = pixels(c);
    }
    for (let i = 0; i < m.length; i++) {
      let x = i * 4,
        v = m[i],
        edge = v && (!m[i - 1] || !m[i + 1] || !m[i + w] || !m[i - w]);
      if (mode === "픽셀 차이") {
        f[x] = f[x + 1] = f[x + 2] = v;
        f[x + 3] = 255;
      } else if (mode === "배경 흐림") {
        if (v) for (let j = 0; j < 4; j++) f[x + j] = src[x + j];
        else f[x + 3] = 100;
      } else if (mode === "변경만") {
        if (!v) f[x + 3] = 0;
        else if (!f[x + 3]) {
          f[x] = 255;
          f[x + 3] = 255;
        }
      } else if ((mode === "히트맵" && v) || (mode === "윤곽선" && edge)) {
        f[x] = 255;
        f[x + 1] = mode === "히트맵" ? 210 - 0.65 * v : 30;
        f[x + 2] = 24;
        f[x + 3] = 255;
      } else if (mode === "히트맵") {
        let t = (f[x] + f[x + 1] + f[x + 2]) / 12 + 180;
        f[x] = f[x + 1] = f[x + 2] = t;
      }
    }
    g.putImageData(new ImageData(f, w, h), 0, 0);
    if (mode === "윤곽선") {
      g.strokeStyle = accent;
      g.lineWidth = Math.max(1, w / 500);
      for (let r of d.regions.slice(0, 500)) g.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
    }
  }
  if (p.rect && guide) {
    let [x, y, X, Y] = p.rect.map((t) => t * d.k);
    g.lineWidth = w / 300;
    g.strokeStyle = p.exclude ? "#ff1958" : "#1b60ff";
    g.setLineDash([w / 90, w / 150]);
    g.strokeRect(x, y, X - x, Y - y);
  }
  return c;
}
function show1() {
  clearInterval(clock1);
  if (!D) return;
  show(render1(D, S.p.mode, true));
  if (S.p.mode === "깜빡임") {
    let flip = 0;
    clock1 = setInterval(() => {
      if (D) show(render1(D, (flip ^= 1) ? "원본 A" : "수정 B", true));
    }, S.p.blink);
  }
}
async function draw1(n) {
  if (!S.pairs.length) {
    areaTool = filterChange = false;
    D = null;
    clearInterval(clock1);
    return empty("A와 B를 각각 선택하세요");
  }
  let key = key1(S.i);
  if (key !== diffKey || !D) {
    status("픽셀 차이 계산 중…");
    let d = await calc1(S.i);
    if (n !== renderN) return;
    D = d;
    diffKey = key;
    results[key] = { info: d.info, total: d.total };
    toolUI();
    ui1();
  }
  show1();
  status(
    D.info +
      "  ·  " +
      D.w +
      " × " +
      D.h +
      " px  ·  " +
      (D.k < 1 ? "축소 분석 " + fmt(100 * D.k) + "%" : "전체 픽셀") +
      "  ·  " +
      (S.p.correct ? "보정 적용" : "원본 좌표"),
    areaTool ? "드래그로 검사 영역 지정" : "A 이전본   /   B 수정본",
  );
  if (S.p.mode === "슬라이더") flag("A  이전본     ↔     B  수정본");
}
function ui1() {
  let p = S.p,
    [a, b] = current1(),
    d = diffKey === key1(S.i) ? D : null;
  let l = block(
    "비교 파일",
    grid(addButton("A 이전본", "A"), addButton("B 수정본", "B")) +
      sel("붙여넣기", side1, ["A", "B"], (v) => (side1 = v)) +
      L(S, "match", "짝 맞추기", ["입력 순서", "파일명", "페이지 내용"], pairUp) +
      sel("PDF · dpi", p.dpi, [72, 96, 144, 200, 300], async (v) =>
        job("PDF 다시 렌더링", async () => {
          p.dpi = +v;
          for (let f of [...S.a, ...S.b])
            if (f.page) {
              let pg = (await (await pdfOpen(f.id)).getPage(f.page)).getViewport({ scale: p.dpi / 72 });
              Object.assign(f, { dpi: p.dpi, w: Math.round(pg.width), h: Math.round(pg.height) });
            }
          await refresh();
        }),
      ),
  );
  l += block(
    "비교 쌍  " + S.pairs.length,
    btn("전체 검사", () => batch1("check"), "wide") +
      check("변경된 쌍만", filterChange, (v) => {
        filterChange = v;
        return refresh(false);
      }) +
      S.pairs
        .map((_, i) => {
          let [a, b] = current1(i),
            r = results[key1(i)];
          return filterChange && r?.info.startsWith("동일")
            ? ""
            : item(
                thumb(b || a) +
                  desc(
                    i + 1 + "   " + label1(a || b),
                    r ? r.info + " · " + str(r.total) + " px" : "검사 대기",
                  ),
                () => {
                  S.i = i;
                  fit();
                  return refresh(false);
                },
                S.i === i,
                label1(a) + " / " + label1(b),
              );
        })
        .join(""),
  );
  if (a || b)
    l += section(
      "짝 직접 바꾸기",
      ["a", "b"]
        .map((k, j) =>
          sel(
            k.toUpperCase(),
            S.pairs[S.i][j],
            Object.fromEntries(S[k].map((a, i) => [i, label1(a)])),
            (v) => {
              S.pairs[S.i][j] = +v;
              return refresh();
            },
          ),
        )
        .join("") + hint(esc(label1(a)) + "<br>" + esc(label1(b))),
    );
  let r = block(
    "검사 결과",
    d
      ? stat(fmt(d.percent, 4) + "%", "변경 픽셀 비율") +
          '<div class="meter" style="height:5px"><b style="width:' +
          d.percent +
          '%;background:var(--a)"></b></div>' +
          row("변경 픽셀", grow, str(d.total) + " px") +
          row("영역 수", grow, str(d.count) + "개") +
          row("평균 변화량", grow, fmt(d.mean) + " / 255") +
          row("SSIM · 명도", grow, d.ssim == null ? "—" : fmt(d.ssim, 6)) +
          hint(esc(d.info) + " · " + (d.k === 1 ? "원본" : "축소본") + " 기준")
      : "—",
  );
  r += section(
    "비교 방식",
    L(p, "mode", "보기", modes1) +
      L(p, "channel", "채널", ["RGBA", "명도", "색차", "R", "G", "B", "알파"]) +
      N(p, "tol", "허용 오차", 0, 255, 1, null, 0) +
      B(p, "jpeg", "JPEG 잡음 완화 · 최소 14") +
      N(p, "min", "최소 px", 1, 5000) +
      N(p, "gap", "병합 거리 px", 1, 60) +
      L(p, "cap", "분석 긴 변", ["원본", "2000", "1200"]) +
      (["중첩", "슬라이더"].includes(p.mode)
        ? N(p, "mix", "혼합·위치 %", 0, 100)
        : p.mode === "깜빡임"
          ? N(p, "blink", "주기 ms", 100, 2000)
          : ""),
  );
  r += section(
    "검사 영역",
    grid(
      btn(
        areaTool ? "지정 중" : "영역 지정",
        () => {
          areaTool = !areaTool;
          return refresh(false);
        },
        areaTool ? "on" : "",
      ),
      btn("영역 해제", () => set(p, "rect")(null)),
    ) +
      B(p, "exclude", "선택 영역 제외") +
      (p.rect ? hint(p.rect.join(" · ")) : ""),
  );
  r += section(
    "정렬과 보정",
    B(p, "correct", "보정 적용") +
      L(p, "fit", "크기", ["원본", "비율 맞춤"]) +
      L(p, "anchor", "기준", ["좌상단", "중앙", "우상단", "좌하단", "우하단"]) +
      ["x", "y", "scale", "angle"]
        .map((k, j) =>
          N(
            p,
            k,
            ["X px", "Y px", "크기 %", "회전 °"][j],
            [-5000, -5000, 1, -180][j],
            [5000, 5000, 500, 180][j],
            j > 1 ? 0.1 : 1,
            () => (p.correct = true),
          ),
        )
        .join("") +
      btn("평행 이동 자동 추정", align1, "wide") +
      btn(
        "비교 설정 초기화",
        () => {
          S.p = { ...comparePrefs(), dpi: S.p.dpi };
          return refresh();
        },
        "wide",
      ),
    false,
  );
  if (d)
    r += section(
      "변경 위치 · 상위 100",
      d.regions
        .slice(0, 100)
        .map((q, i) =>
          item(desc(i + 1 + "   x " + q.x + "   y " + q.y, q.w + " × " + q.h + " px · " + q.px + " px"), () =>
            focusRect(q.x, q.y, q.w, q.h),
          ),
        )
        .join("") || "—",
    );
  if (a?.page || b?.page)
    r += section(
      "PDF 추출 문구",
      a?.text && b?.text ? diffWords1(a.text, b.text) : hint("추출 불가 · 시각 비교만 사용"),
    );
  panels(l, choose(p, "mode", ["슬라이더", "나란히", "중첩", "히트맵", "윤곽선", "깜빡임"]), r);
}
function align1() {
  if (!current1().every(Boolean)) return toast("두 파일이 필요합니다.");
  return job("정렬 추정", async () => {
    Object.assign(S.p, { correct: false, x: 0, y: 0, angle: 0, scale: 100, fit: "원본", anchor: "좌상단" });
    let d = await calc1(S.i),
      [a, b] = d.cs.map((c) => reduce(c, 200)),
      w = a.width,
      h = a.height,
      u = pixels(a),
      v = pixels(b),
      best = Infinity,
      dx = 0,
      dy = 0;
    for (let i = -20; i <= 20; i++)
      for (let j = -20; j <= 20; j++) {
        let s = 0;
        for (let y = 21; y < h - 21; y += 2)
          for (let x = 21; x < w - 21; x += 2) {
            let k = (y * w + x) * 4,
              r = k - 4 * (j * w + i);
            s += Math.abs(u[k] - v[r]) + Math.abs(u[k + 1] - v[r + 1]) + Math.abs(u[k + 2] - v[r + 2]);
          }
        s += 0.001 * (i * i + j * j);
        if (s < best) {
          best = s;
          dx = i;
          dy = j;
        }
      }
    Object.assign(S.p, {
      x: Math.round((dx * d.w) / w / d.k),
      y: Math.round((dy * d.h) / h / d.k),
      correct: true,
    });
    await refresh();
  });
}
function batch1(type) {
  return job("비교", async () => {
    let rows = [["쌍", "A", "B", "판정", "픽셀", "비율 %", "영역", "SSIM", "배율"]],
      data = [],
      files = {},
      lines = [];
    for (let i = 0; i < S.pairs.length; i++) {
      progress("검사 " + (i + 1) + " / " + S.pairs.length, i, S.pairs.length);
      let d = await calc1(i);
      results[key1(i)] = { info: d.info, total: d.total };
      let row = [i + 1, ...d.names, d.info, d.total, d.percent, d.count, d.ssim, d.k];
      rows.push(row);
      data.push({ summary: row, regions: d.regions });
      lines.push([i + 1, ...d.names, d.info, fmt(d.percent, 4) + "%", d.count + "개"].join("  /  "));
      if (type === "zip") files[i + 1 + "_강조.png"] = await blob(render1(d, "윤곽선"));
    }
    await refresh(false);
    if (type === "pdf") await report("변경 사항", lines, D ? [render1(D, "윤곽선")] : []);
    if (type === "zip") {
      files["요약.csv"] = csv(rows);
      files["영역.json"] = JSON.stringify({ settings: S.p, data });
      await packFiles("변경_보고.zip", files);
    }
    if (type === "csv") download("변경.csv", csv(rows));
    if (type === "json") download("변경.json", JSON.stringify({ settings: S.p, data }));
  });
}
function export1() {
  if (!D) return "비교 파일을 선택하세요.";
  return (
    ["윤곽선", "나란히", S.p.mode]
      .map((m, i) =>
        btn((i === 2 ? "현재 보기" : m) + " PNG", () =>
          job("원본 출력", async () => png(render1(await calc1(S.i, true), m), m + ".png")),
        ),
      )
      .join("") +
    btn("변경 영역별 A·B PNG 묶음", () =>
      job("영역 추출", async () => {
        let files = {};
        for (let [i, r] of D.regions.slice(0, 200).entries()) {
          let c = canvas(2 * (r.w + 24) + 4, r.h + 24, "#dadada"),
            g = c.getContext("2d");
          for (let t = 0; t < 2; t++) {
            g.save();
            g.beginPath();
            g.rect(t * (r.w + 28), 0, r.w + 24, r.h + 24);
            g.clip();
            g.drawImage(D.cs[t], t * (r.w + 28) + 12 - r.x, 12 - r.y);
            g.restore();
          }
          files[i + 1 + "_" + r.x + "_" + r.y + ".png"] = await blob(c);
        }
        if (!Object.keys(files).length) fail("변경 영역이 없습니다.");
        await packFiles("영역.zip", files);
      }),
    ) +
    ["pdf", "csv", "json", "zip"]
      .map((v, i) =>
        btn(["변경 보고서 PDF", "페이지 요약 CSV", "영역 JSON", "전체 강조 PNG + 데이터 ZIP"][i], () =>
          batch1(v),
        ),
      )
      .join("") +
    hint("보고서와 영역별 출력은 현재 분석 해상도 기준입니다. 영역 PNG는 면적순 200개까지입니다.")
  );
}
function drag1(x, y, e, d) {
  if (!D) return false;
  if (areaTool) {
    d.roi = true;
    return true;
  }
  if (S.p.mode === "슬라이더") {
    slide1(x, y, e, d);
    return true;
  }
  return false;
}
function slide1(x, y, e, d) {
  if (d.roi) {
    S.p.rect = [Math.min(x, d.x), Math.min(y, d.y), Math.max(x, d.x), Math.max(y, d.y)].map((t) =>
      Math.round(Math.max(0, t) / D.k),
    );
  } else S.p.mix = clamp((x / D.w) * 100, 0, 100);
  show1();
}
start({
  init: () => ({ a: [], b: [], pairs: [], i: 0, p: comparePrefs(), match: "입력 순서" }),
  sample: sample1,
  input: import1,
  ui: ui1,
  draw: draw1,
  down: drag1,
  move: slide1,
  up: () => {
    areaTool = false;
    return refresh();
  },
  exports: export1,
  prefs: () => S.p,
  apply: (p) => (S.p = p),
});

function diffWords1(a, b) {
  let i = 0,
    j = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a === b) return hint("추출 문구 동일") + hint(esc(a));
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return (
    hint("처음 다른 문자 " + (i + 1) + "번째부터 · 공통 앞뒤를 제외한 구간") +
    ["A", "B"]
      .map((t, k) => {
        let v = k ? b : a;
        return hint(
          t +
            "  " +
            esc(v.slice(0, i)) +
            "<mark>" +
            esc(v.slice(i, v.length - j) || "∅") +
            "</mark>" +
            esc(v.slice(v.length - j)),
        );
      })
      .join("")
  );
}
