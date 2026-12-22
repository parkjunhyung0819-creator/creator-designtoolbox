let P3,
  src3,
  cKey3 = "";
function import3(fs, side) {
  return job("원본 추가", async () => {
    let a = await readImages(fs);
    S.fs = side === "add" ? S.fs.concat(a) : a;
    S.i = S.fs.length - a.length;
    fit();
    await refresh();
  });
}
async function process3(f, full = false) {
  let max = full ? Math.max(f.w, f.h) : light ? 600 : 1400;
  if (full && f.w * f.h > 18000000) fail("원본 출력은 18 MP까지 지원합니다.");
  let c = await raster(f, max),
    b = pixels(c),
    r = await cpu(print3, { w: c.width, h: c.height, data: b, p: S.p, k: c.width / f.w }, [], [b.buffer]);
  return [r, c];
}
function ink3(d, i, marks = false) {
  let { w, h, plates } = d,
    p = plates[i],
    pad = marks ? Math.round((S.p.ppi * 6) / 25.4) : 0,
    c = canvas(w + 2 * pad, h + 2 * pad, "white"),
    g = c.getContext("2d"),
    a = g.createImageData(w, h);
  for (let j = 0; j < p.length; j++) {
    let x = j * 4;
    a.data[x] = a.data[x + 1] = a.data[x + 2] = 255 - p[j];
    a.data[x + 3] = 255;
  }
  g.putImageData(a, pad, pad);
  if (pad) {
    g.lineWidth = Math.max(1, pad / 48);
    for (let x of [pad / 2, w + 1.5 * pad])
      for (let y of [pad / 2, h + 1.5 * pad]) {
        let r = pad * 0.33;
        g.beginPath();
        g.moveTo(x - r, y);
        g.lineTo(x + r, y);
        g.moveTo(x, y - r);
        g.lineTo(x, y + r);
        g.stroke();
        g.beginPath();
        g.arc(x, y, r * 0.65, 0, 7);
        g.stroke();
      }
  }
  return c;
}
function display3() {
  let { w, h, color } = P3,
    c = fromData(color, w, h);
  if (S.view === "원본") c = src3;
  if (S.view === "분판") c = ink3(P3, S.ch);
  if (S.view === "전후") {
    let g = c.getContext("2d");
    g.beginPath();
    g.rect(0, 0, (w * S.mix) / 100, h);
    g.clip();
    g.drawImage(src3, 0, 0);
  }
  show(c);
}
async function draw3(n) {
  let f = S.fs[S.i];
  if (!f) {
    P3 = src3 = null;
    return empty("인쇄할 그림을 선택하세요");
  }
  let key = JSON.stringify([f.id, f.page, S.p, light]);
  if (key !== cKey3 || !P3) {
    status("색판 계산 중…");
    let [d, c] = await process3(f);
    if (n !== renderN) return;
    P3 = d;
    src3 = c;
    cKey3 = key;
    toolUI();
    ui3();
  }
  display3();
  status(
    f.w +
      " × " +
      f.h +
      " px  /  " +
      fmt((f.w * 25.4) / S.p.ppi) +
      " × " +
      fmt((f.h * 25.4) / S.p.ppi) +
      " mm    ·    망점 주기 " +
      fmt(S.p.ppi / S.p.lpi) +
      " px",
    P3.w === f.w ? "원본 미리보기" : "축소 미리보기 · 원본 출력 별도",
  );
  flag(S.view === "분판" ? "판 " + (S.ch + 1) + "  /  검정 = 잉크" : "화면 합성  ·  ICC 미적용");
}
function ui3() {
  let p = S.p,
    ch = p.channels[S.ch],
    saved = get("recipes", []);
  let left = block(
    "원본  " + S.fs.length,
    grid(addButton("열기"), addButton("추가", "add")) +
      S.fs
        .map((f, i) =>
          item(
            thumb(f) + desc(f.name, f.w + " × " + f.h),
            () => {
              S.i = i;
              return refresh();
            },
            S.i === i,
          ),
        )
        .join("") +
      btn("선택 제거", remove3, "wide"),
  );
  left += section(
    "인쇄 프리셋",
    sel("저장본", "", ["선택", ...saved.map((v, i) => i + 1 + " " + v.name)], (v) => {
      if (parseInt(v)) {
        S.p = saved[parseInt(v) - 1];
        S.ch = 0;
        return refresh();
      }
    }) +
      btn(
        "현재 조합 저장",
        () => {
          let s = prompt("프리셋 이름", p.name);
          if (s) {
            saved.push({ ...p, name: s });
            put("recipes", saved);
            return refresh(false);
          }
        },
        "wide",
      ) +
      recipes3
        .map(([t], i) =>
          item(
            '<small class="mono">' + String(i + 1).padStart(2, "0") + "</small>" + t,
            () => {
              S.p = preset3(i);
              S.ch = 0;
              S.view = "합성";
              return refresh();
            },
            t === p.name,
          ),
        )
        .join(""),
  );
  let r = block(
    "색판  /  " + p.n,
    L(p, "mode", "분리", ["CMYK", "단색", "별색"], (v) => {
      let q = preset3(v === "CMYK" ? 23 : v === "단색" ? 3 : 0);
      p.n = q.n;
      p.channels = q.channels;
      S.ch = 0;
    }) +
      (p.mode === "별색" ? N(p, "n", "잉크 수", 1, 6, 1, () => (S.ch = 0)) : "") +
      row(
        ...p.channels.slice(0, p.n).map((c, i) =>
          btn(
            chip(c.ink) + (c.on ? (p.mode === "CMYK" ? "CMYK"[i] : i + 1) : "×"),
            () => {
              S.ch = i;
              S.view = "분판";
              return refresh();
            },
            S.ch === i ? "on" : "",
          ),
        ),
      ) +
      grid(T(ch, "ink", "잉크", "color"), B(ch, "on", "사용")) +
      sel("잉크 예시", "", ["선택", ...Object.keys(inks3)], (v) => inks3[v] && set(ch, "ink")(inks3[v])) +
      N(ch, "density", "농도 %", 0, 200) +
      N(ch, "angle", "망각 °", -180, 180, 0.5) +
      row("총 잉크량", grow, "최대 " + fmt(P3?.peak || 0, 1) + "%") +
      hint("스크린 전 데이터 기준 · ICC 없는 근사 분리"),
  );
  r += section(
    "망점 · 디더링",
    L(p, "dot", "망점", dots3) +
      N(p, "lpi", "LPI", 3, 180, 0.1, null, 24) +
      num("주기 px", p.ppi / p.lpi, p.ppi / 180, p.ppi / 3, 0.01, (v) => set(p, "lpi")(p.ppi / v)) +
      N(p, "ppi", "출력 PPI", 36, 2400) +
      N(p, "radius", "크기 %", 10, 240) +
      N(p, "gain", "점 확대 %", -45, 60) +
      B(p, "invert", "판 반전") +
      L(p, "dither", "디더링", dithers3) +
      N(p, "threshold", "임곗값 %", 0, 100) +
      N(p, "cell", "픽셀 크기", 1, 30) +
      hint("오차 확산은 연속톤에서 적용하세요. 주기 4px 미만은 계단 현상이 큽니다."),
  );
  r += section(
    "정합 · 용지",
    N(ch, "x", "X px", -200, 200) +
      N(ch, "y", "Y px", -200, 200) +
      N(ch, "rot", "판 회전 °", -10, 10, 0.05) +
      N(p, "black", "CMYK K %", 0, 100) +
      N(p, "opacity", "잉크 중첩 %", 0, 100) +
      T(p, "paper", "바탕색", "color") +
      B(p, "marks", "분판에 6mm 여백과 정합표 추가"),
  );
  r += section(
    "합성 효과 레이어",
    sel("추가", "선택", ["선택", ...effects3], (t) => {
      if (effects3.includes(t)) {
        p.layers.push(layer3(t));
        return refresh();
      }
    }) +
      N(p, "seed", "시드", 0, 99999) +
      btn("새 시드", () => set(p, "seed")(Math.floor(Math.random() * 100000)), "wide") +
      p.layers
        .map(
          (o, i) =>
            "<hr>" +
            row(
              B(o, "on", esc(o.name)),
              grow,
              ...[-1, 1].map((k) =>
                btn(k === 1 ? "↓" : "↑", () => {
                  let j = i + k;
                  if (p.layers[j]) {
                    [p.layers[j], p.layers[i]] = [o, p.layers[j]];
                    return refresh();
                  }
                }),
              ),
              ic("trash", "효과 삭제", () => {
                p.layers.splice(i, 1);
                return refresh();
              }),
            ) +
            N(o, "power", "강도", 0, 100) +
            N(o, "pct", "불투명 %", 0, 100) +
            L(o, "mode", "혼합", ["일반", "곱하기", "스크린", "차이"]),
        )
        .join("") +
      hint("위에서 아래 순서로 합성 이미지에만 적용됩니다."),
  );
  panels(
    left,
    choose(S, "view", ["합성", "원본", "전후", "분판"]) +
      sep +
      T(p, "paper", "종이", "color") +
      btn("효과 ↓", () => $("#right").scrollTo(0, $("#right").scrollHeight)),
    r,
  );
}
function remove3() {
  S.fs.splice(S.i, 1);
  S.i = 0;
  return refresh();
}
function svg3(c) {
  let b = pixels(c),
    paths = [],
    w = c.width,
    h = c.height;
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      while (x < w && b[(y * w + x) * 4] >= 128) x++;
      let s = x;
      while (x < w && b[(y * w + x) * 4] < 128) x++;
      if (x > s) paths.push("M" + s + " " + y + "h" + (x - s) + "v1H" + s + "Z");
      if (paths.length > 1000000) fail("경로 수가 너무 많아요. 망점을 키우거나 이미지 크기를 줄이세요.");
    }
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    (w * 25.4) / S.p.ppi +
    'mm" height="' +
    (h * 25.4) / S.p.ppi +
    'mm" viewBox="0 0 ' +
    w +
    " " +
    h +
    '"><path d="' +
    paths.join("") +
    '"/></svg>'
  );
}
function output3(type) {
  return job("원본 해상도 처리", async () => {
    let f = S.fs[S.i],
      p = S.p,
      list = type === "batch" ? S.fs : [f],
      files = { "인쇄설정.json": JSON.stringify(p, null, 2) },
      d = await docNew();
    for (let [j, f] of list.entries()) {
      progress("인쇄 처리 " + (j + 1) + " / " + list.length, j, list.length);
      let [r] = await process3(f, true),
        c = fromData(r.color, r.w, r.h);
      if (type === "png" || type === "jpg") return png(c, "합성." + type);
      if (type === "pdf") {
        await pageImage(d, c, (c.width * 25.4) / p.ppi, (c.height * 25.4) / p.ppi, 0, true);
        return pdfSave(d, "합성");
      }
      if (type === "svg") return download("색판.svg", svg3(ink3(r, S.ch, p.marks)));
      if (type === "plate") return png(ink3(r, S.ch, p.marks), "분판_" + (S.ch + 1) + ".png");
      if (type === "batch") files[j + 1 + "_합성.png"] = await blob(c);
      else
        for (let i = 0; i < p.n; i++)
          if (p.channels[i].on) {
            let q = ink3(r, i, p.marks);
            files["분판_" + (i + 1) + "_" + p.channels[i].ink + ".png"] = await blob(q);
            await pageImage(d, q, (q.width * 25.4) / p.ppi, (q.height * 25.4) / p.ppi, 0, true);
          }
    }
    if (d.getPageCount()) files["분판.pdf"] = await d.save();
    await packFiles("인쇄_" + type + ".zip", files);
  });
}
function export3() {
  return !P3
    ? "원본을 여세요."
    : hint("합성 이미지 · 색상 및 후가공 시뮬레이션") +
        ["png", "jpg", "pdf", "batch"]
          .map((t, i) =>
            btn(["원본 크기 PNG", "원본 크기 JPG", "지정 PPI 크기 PDF", "전체 이미지 합성 ZIP"][i], () =>
              output3(t),
            ),
          )
          .join("") +
        "<hr>" +
        hint("분판 · 검정이 인쇄되는 부분입니다. 후가공 효과는 제외합니다.") +
        ["plate", "svg", "zip"]
          .map((t, i) =>
            btn(["선택 판 흑백 PNG", "선택 판 SVG · 50% 이진화", "활성 분판 PNG + PDF + 설정 ZIP"][i], () =>
              output3(t),
            ),
          )
          .join("");
}
start({
  init: () => ({ p: preset3(), fs: [], i: 0, ch: 0, view: "합성", mix: 50 }),
  sample: sample3,
  ui: ui3,
  draw: draw3,
  remove: remove3,
  input: import3,
  exports: export3,
  prefs: () => S.p,
  apply: (p) => {
    S.p = p;
    S.ch = 0;
  },
  down: () => S.view === "전후" && !!P3,
  move: (x) => {
    S.mix = clamp((100 * x) / V.width, 0, 100);
    display3();
  },
  up: () => refresh(),
});
