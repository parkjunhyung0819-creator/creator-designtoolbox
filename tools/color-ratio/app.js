let R6,
  im6,
  key6 = "",
  tool6 = "스포이드",
  hover6 = -1;
async function video6(f) {
  let v = document.createElement("video"),
    url = URL.createObjectURL(f),
    wait = (t) =>
      new Promise((res, rej) => {
        v["on" + t] = res;
        v.onerror = () => rej(Error("영상 코덱을 지원하지 않습니다."));
        setTimeout(() => rej(Error("영상 탐색 시간 초과")), 12000);
      });
  try {
    v.muted = true;
    let w = wait("loadedmetadata");
    v.src = url;
    await w;
    let fs = [];
    for (let i = 0; i < S.frames; i++) {
      progress("영상 표본 추출", i, S.frames);
      let t = ((i + 0.5) * v.duration) / S.frames;
      let q = wait("seeked");
      v.currentTime = t;
      await q;
      let c = canvas(480, (480 * v.videoHeight) / v.videoWidth);
      c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
      fs.push(await sampleFile(c, fmt(t) + "초"));
    }
    return fs;
  } finally {
    URL.revokeObjectURL(url);
    v.removeAttribute("src");
    v.load();
  }
}
function input6(fs, side) {
  return job("이미지 불러오기", async () => {
    let all = [];
    for (let f of fs) all.push(...(f.type.startsWith("video/") ? await video6(f) : [f]));
    let a = await readImages(all);
    S.series = [];
    S.fs = side === "add" ? S.fs.concat(a) : a;
    S.i = S.fs.length - a.length;
    S.p.roi = null;
    S.view = "원본";
    S.swap = {};
    S.n = 0;
    fit();
    await refresh();
  });
}
const libs6 = [linear6, lab6, de6, hsl6, rgb6];
async function compute6(fs, index, p) {
  let list = [],
    orig,
    cap = Math.min(
      light ? 680 : p.cap === "원본" ? 12000 : +p.cap,
      Math.floor(Math.sqrt(16000000 / fs.length)),
    );
  for (let [i, f] of fs.entries()) {
    let c = await raster(f, cap);
    if (i === index) orig = c;
    list.push({ b: pixels(c), w: c.width, h: c.height });
    if (working) progress("색상 분석", i, fs.length);
  }
  let r = await cpu(
    analyze6,
    { list, p, index },
    libs6,
    list.map((v) => v.b.buffer),
  );
  return [r, orig];
}
function paint6(v = S.view, n = S.n) {
  if (!im6 || !R6?.total) return im6;
  let { width: w, height: h } = im6,
    c = canvas(w, h),
    g = c.getContext("2d"),
    p = S.p;
  if (p.composite) {
    g.fillStyle = p.bg;
    g.fillRect(0, 0, w, h);
  }
  g.drawImage(im6, 0, 0);
  if (v === "그래프") return graph6();
  if (v !== "원본") {
    let bytes = pixels(c),
      pal = R6.pal.map((a, i) => (S.swap[i] ? rgb6(S.swap[i]) : a.rgb));
    for (let [i, k] of R6.ids.entries()) {
      let j = i * 4;
      if (k === 255 || (v === "마스크" && k !== n)) {
        bytes[j + 3] = 0;
        continue;
      }
      if (v === "강조") {
        if (k !== n) bytes[j + 3] = 38;
      }
      if (v === "회색조" || v === "밸류") {
        let t = 0.299 * bytes[j] + 0.587 * bytes[j + 1] + 0.114 * bytes[j + 2];
        if (v === "밸류") t = (Math.round((t * (S.steps - 1)) / 255) * 255) / (S.steps - 1);
        bytes[j] = bytes[j + 1] = bytes[j + 2] = t;
      }
      if ((v === "대표색" || (v === "교체" && S.swap[k])) && pal[k]) bytes.set(pal[k], j);
    }
    g.putImageData(new ImageData(bytes, w, h), 0, 0);
  }
  if (p.roi && v === "원본") {
    let [x, y, r, b] = p.roi;
    g.strokeStyle = accent;
    g.lineWidth = w / 310;
    g.strokeRect(x * w, y * h, (r - x) * w, (b - y) * h);
  }
  return c;
}
function graph6(kind = S.graph) {
  let c = canvas(1200, 900, "#fafaf8"),
    g = c.getContext("2d"),
    { pal, hist, points } = R6,
    txt = (t, x, y, s = 25) => {
      g.font = "650 " + s + "px P";
      g.fillStyle = "#151515";
      g.fillText(t, x, y);
    },
    bar = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    },
    ball = (x, y, r, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
  txt(kind, 56, 72, 39);
  txt(str(R6.total) + " px", 900, 68);
  bar("#222", 56, 104, 1088, 2);
  let f = 0;
  if (kind === "점유율") {
    let h = 595 / Math.min(pal.length, 20);
    pal.forEach((o, i) => {
      let col = hex6(o.rgb);
      bar(col, 56 + f * 10.88, 134, o.pct * 10.88 + 1, 74);
      f += o.pct;
      if (i < 20) {
        let y = 244 + i * h;
        bar(col, 252, y, Math.max(1, o.pct * 7), h * 0.82);
        txt(col, 56, y + h * 0.62, Math.min(h * 0.6, 28));
        txt(fmt(o.pct, 3) + "%", 974, y + h * 0.62, Math.min(h * 0.6, 28));
      }
    });
  } else if (kind === "원형")
    for (let [i, o] of pal.entries()) {
      g.fillStyle = hex6(o.rgb);
      g.beginPath();
      g.moveTo(470, 490);
      g.arc(470, 490, 345, f, (f += (o.pct * Math.PI) / 50));
      g.fill();
      if (i < 16) {
        bar(hex6(o.rgb), 881, 160 + i * 42, 29, 29);
        txt(fmt(o.pct) + "%", 934, 185 + i * 42);
      }
    }
  else if (kind === "색상환") {
    for (let i = 0; i < 360; i++)
      ball(600 + 340 * Math.cos(rad(i)), 490 + 340 * Math.sin(rad(i)), 7, "hsl(" + i + " 88% 52%)");
    for (let o of pal) {
      let [h, s] = hsl6(o.rgb),
        x = 600 + Math.cos(rad(h)) * 310 * s,
        y = 490 + Math.sin(rad(h)) * 310 * s;
      ball(x, y, 8 + Math.sqrt(o.pct) * 6, "#222");
      ball(x, y, 5 + Math.sqrt(o.pct) * 6, hex6(o.rgb));
    }
  } else if (kind === "3D RGB" || kind === "명도·채도") {
    let a = rad(S.rot);
    for (let t of points) {
      let [r, b, z] = t.map((x) => x - 128),
        [, s, l] = hsl6(t),
        x = r * Math.cos(a) + z * Math.sin(a),
        y = r * Math.sin(a) - z * Math.cos(a);
      ball(
        kind === "3D RGB" ? 600 + 2.4 * x : 65 + l * 1060,
        kind === "3D RGB" ? 490 - 1.9 * b + 0.52 * y : 800 - 636 * s,
        7,
        hex6(t),
      );
      g.strokeStyle = "#4446";
      g.stroke();
    }
    txt(kind === "3D RGB" ? "R · G · B   /   " + S.rot + "°" : "명도 →     채도 ↑", 54, 864);
  } else if (["컬러 바코드", "시간별 명도"].includes(kind)) {
    let a = S.series.length ? S.series.map((x) => x.avg) : R6.av;
    a.forEach((o, i) => {
      let h = kind === "컬러 바코드" ? 640 : hsl6(o)[2] * 640;
      bar(hex6(o), 56 + (i * 1088) / a.length, 800 - h, 1088 / a.length + 1, h);
    });
    txt("입력 순서 →", 56, 860);
  } else {
    let is = kind.startsWith("RGB") ? [0, 1, 2] : [graphs6.indexOf(kind) - 1];
    g.globalAlpha = 0.72;
    for (let i of is) {
      let a = hist[i],
        max = Math.max(1, ...a);
      a.forEach((v, j) =>
        bar(
          i === 5
            ? "hsl(" + (j * 360) / 256 + " 80% 45%)"
            : ["#ea3030", "#00aa5d", "#3e55ff"][i] || "#292929",
          56 + j * 4.25,
          805,
          4.3,
          (-v / max) * 640,
        ),
      );
    }
    g.globalAlpha = 1;
    txt("0", 56, 854);
    txt(kind === "색상각" ? "360°" : "255", 1080, 854);
  }
  return c;
}
function select6(i) {
  S.n = i;
  S.view = "마스크";
  return refresh();
}
async function draw6(n) {
  if (!S.fs.length) {
    R6 = im6 = null;
    return empty("이미지나 영상을 추가하세요");
  }
  let fs = S.p.all ? S.fs : [S.fs[S.i]],
    key = JSON.stringify([fs.map((f) => f.id + ":" + f.page), S.i, S.p, light]);
  if (key !== key6 || !R6) {
    status("색상 군집 분석 중…");
    let [r, c] = await compute6(fs, S.p.all ? S.i : 0, S.p);
    if (n !== renderN) return;
    if (S.n >= r.pal.length) S.n = 0;
    R6 = r;
    im6 = c;
    key6 = key;
    toolUI();
    ui6();
  }
  if (!R6.total) {
    show(im6);
    return status("분석할 픽셀이 없어요. 영역이나 제외색을 확인하세요.");
  }
  show(paint6());
  let a = S.fs[S.i];
  status(
    str(R6.total) +
      " px  ·  " +
      R6.pal.length +
      "색  ·  " +
      (S.p.all ? "통합 분석" : "개별 분석") +
      "  ·  " +
      (a.w === im6.width && a.h === im6.height ? "원본" : "축소 표본") +
      " " +
      im6.width +
      " × " +
      im6.height,
    "sRGB  /  D65  ·  CMYK 근사",
  );
}
function ui6() {
  let p = S.p,
    pal = R6?.pal || [],
    o = pal[S.n] || pal[0],
    l = block(
      "이미지  " + S.fs.length,
      grid(
        addButton("열기", "open", imageTypes + ",video/*"),
        addButton("추가", "add", imageTypes + ",video/*"),
      ) +
        B(p, "all", "전체 공통 팔레트") +
        S.fs
          .map((f, i) =>
            item(
              thumb(f) + desc(f.name, f.w + " × " + f.h),
              () => {
                S.i = i;
                S.swap = {};
                S.n = 0;
                return refresh();
              },
              S.i === i,
            ),
          )
          .join("") +
        btn("선택 파일 제거", remove6, "wide"),
    );
  l += section(
    "추출 조건",
    L(p, "method", "방식", ["K-means", "Median Cut", "픽셀 빈도"]) +
      L(p, "space", "색공간", ["OKLAB", "LAB", "RGB"]) +
      N(p, "count", "대표색", 2, 64) +
      N(p, "merge", "병합 ΔE₀₀", 0, 30, 0.5) +
      N(p, "min", "최소 %", 0, 20, 0.1) +
      L(p, "cap", "긴 변 px", ["원본", "1800", "900"]) +
      B(p, "composite", "배경 합성") +
      (p.composite ? T(p, "bg", "배경색", "color") : "") +
      B(p, "ignore", "특정 색 제외") +
      (p.ignore ? T(p, "omit", "제외색", "color") + N(p, "tolerance", "RGB 거리", 0, 442) : "") +
      btn(
        "분석 조건 초기화",
        () => {
          S.p = prefs6();
          return refresh();
        },
        "wide",
      ),
  );
  l += section(
    "시리즈 비교",
    N(S, "frames", "영상 표본 수", 2, 160) +
      T(S, "track", "추적 색상", "color") +
      N(S, "distance", "범위 ΔE₀₀", 0, 100, 0.5) +
      btn("개별 비교 분석", series6, "wide") +
      S.series
        .map((v, i) =>
          item(
            desc(
              i + 1 + "  " + v.name,
              "유사도 " + v.sim + "% · L " + v.l + " S " + v.s + " · 추적 " + v.match + "%",
            ) +
              "<span>" +
              v.pal
                .map((c) => '<i style="display:inline-block;width:9px;height:22px;background:' + c + '"></i>')
                .join("") +
              "</span>",
            () => {
              S.i = i;
              return refresh();
            },
          ),
        )
        .join("") +
      hint("첫 이미지와 평균색 ΔE₀₀ 기반 유사도 · 명도와 채도는 평균색 기준"),
  );
  let r = block(
    "점유율  /  " + pal.length,
    '<div class="meter">' +
      pal.map((a) => '<i style="width:' + a.pct + "%;background:" + hex6(a.rgb) + '"></i>').join("") +
      "</div>" +
      pal
        .map(
          (a, i) =>
            '<div data-color="' +
            i +
            '">' +
            item(
              chip(hex6(a.rgb)) +
                desc(hex6(a.rgb), str(a.n) + " px") +
                '<b class="mono">' +
                fmt(a.pct, 3) +
                "%</b>",
              () => select6(i),
              i === S.n,
            ) +
            "</div>",
        )
        .join("") +
      (p.method === "픽셀 빈도"
        ? hint("기타 " + fmt(100 - sum(pal.map((v) => v.pct))) + "% · 빈도 상위만 표시")
        : ""),
  );
  if (o) {
    let u = info6(o.rgb),
      v = info6(rgb6(S.other)),
      Y = [u.Y, v.Y].sort((a, b) => a - b);
    r += section(
      "선택 색상",
      row(
        chip(u.HEX),
        "<b>" + u.HEX + "</b>",
        grow,
        btn("복사", () => navigator.clipboard.writeText(u.HEX)),
      ) +
        Object.entries(u)
          .slice(1)
          .map(([k, v]) =>
            row(
              "<small>" + k + "</small>",
              grow,
              '<span class="mono">' +
                [v]
                  .flat()
                  .map((x) => fmt(x, 4))
                  .join(" ") +
                "</span>",
            ),
          )
          .join("") +
        T(S, "other", "대조·교체 색", "color") +
        mix6(o) +
        row("ΔE₀₀ " + fmt(de6(u.LAB, v.LAB)), grow, "대비 " + fmt((Y[1] + 0.05) / (Y[0] + 0.05)) + " ∶ 1") +
        grid(
          btn("색 교체", () => {
            S.swap[S.n] = S.other;
            S.view = "교체";
            return refresh();
          }),
          btn("교체 해제", () => {
            S.swap = {};
            return refresh();
          }),
        ),
    );
    r += section(
      "색상 관계",
      hint("주조 · 보조 · 강조 후보   /   60 · 30 · 10과 비교") +
        row(...pal.slice(0, 3).map((o) => chip(hex6(o.rgb)) + fmt(o.pct, 1) + "%")) +
        ["무채색", "따뜻한색", "차가운색", "저채도", "고채도", "어두움", "밝음"]
          .map((t, i) => row(t, grow, fmt(R6.rates[i]) + "%"))
          .join("") +
        ["보색", "유사색", "삼각", "분할 보색", "단색"]
          .map((t, i) =>
            row(
              t,
              grow,
              ...[
                [0, 180],
                [-30, 0, 30],
                [0, 120, 240],
                [0, 150, 210],
                [0, 0, 0],
              ][i].map((x, j) =>
                chip(
                  "hsl(" +
                    (u.HSL[0] + x) +
                    " " +
                    u.HSL[1] +
                    "% " +
                    (i === 4 ? [25, 50, 75][j] : u.HSL[2]) +
                    "%)",
                ),
              ),
            ),
          )
          .join("") +
        hint("배색 참고용 · 작품의 우열을 평가하지 않습니다."),
    );
  }
  r += section(
    "그래프와 도구",
    L(S, "graph", "그래프", graphs6, () => (S.view = "그래프")) +
      N(S, "rot", "RGB 회전 °", 0, 360) +
      sel("밸류 단계", S.steps, [3, 5, 7, 10], (v) => {
        S.steps = +v;
        S.view = "밸류";
        return refresh();
      }) +
      btn("선택 영역 지우기", () => set(p, "roi")(null), "wide"),
  );
  panels(
    l,
    L(S, "view", "", ["원본", "대표색", "마스크", "강조", "회색조", "밸류", "교체", "그래프"]) +
      choose(S, "view", ["원본", "대표색", "그래프"]) +
      sep +
      ["스포이드", "영역"]
        .map((t) =>
          btn(
            t,
            () => {
              tool6 = t;
              S.view = "원본";
              return refresh();
            },
            tool6 === t ? "on" : "",
          ),
        )
        .join(""),
    r,
  );
  $$("[data-color]").forEach((el) => {
    el.onmouseenter = () => {
      if (R6 && im6 && S.view !== "그래프") show(paint6("강조", +el.dataset.color));
    };
    el.onmouseleave = () => {
      if (R6 && im6) show(paint6());
    };
  });
}
async function series6() {
  if (!S.fs.length) return;
  return job("시리즈 비교", async () => {
    S.series = [];
    for (let [i, f] of S.fs.entries()) {
      let [r] = await compute6([f], 0, { ...S.p, cap: "512", count: 5 }),
        avg = r.av[0],
        [h, s, l] = hsl6(avg);
      let match = fmt(
        sum(r.pal.filter((o) => de6(lab6(o.rgb), lab6(rgb6(S.track))) <= S.distance).map((o) => o.pct)),
      );
      S.series.push({
        match,
        name: f.name,
        avg,
        pal: r.pal.map((t) => hex6(t.rgb)),
        l: fmt(l * 100),
        s: fmt(s * 100),
        sim: fmt(Math.max(0, 100 - de6(lab6(avg), lab6(S.series[0]?.avg || avg)))),
      });
    }
    S.view = "그래프";
    S.graph = "컬러 바코드";
    await refresh();
  });
}
function remove6() {
  S.fs.splice(S.i, 1);
  S.i = 0;
  S.n = 0;
  S.series = [];
  S.swap = {};
  return refresh();
}
function exports6() {
  if (!R6?.total) return "분석 결과가 없습니다.";
  let pal = R6.pal,
    colors = pal.map((o) => o.rgb),
    lines = pal.map((o) => hex6(o.rgb) + "    " + str(o.n) + " px     " + fmt(o.pct, 4) + "%"),
    json = pal.map((o) => ({ ...info6(o.rgb), pixels: o.n, percent: o.pct })),
    gpl =
      "GIMP Palette\nName: Palette\nColumns: 4\n#\n" +
      colors.map((c) => c.join(" ") + "  " + hex6(c)).join("\n"),
    ase = ase6(pal);
  return (
    ["그래프", "마스크", "대표색", "교체"]
      .map((t) => btn(t + " PNG", () => png(paint6(t), t + ".png")))
      .join("") +
    btn("컬러칩 PNG", () => {
      let c = canvas(1200, Math.ceil(colors.length / 4) * 246, "white"),
        g = c.getContext("2d");
      colors.forEach((a, i) => {
        let x = (i % 4) * 300,
          y = ((i / 4) | 0) * 246;
        g.fillStyle = hex6(a);
        g.fillRect(x, y, 300, 190);
        g.fillStyle = "black";
        g.font = "22px P";
        g.fillText(hex6(a) + "   " + fmt(pal[i].pct) + "%", x + 12, y + 226);
      });
      return png(c, "컬러칩.png");
    }) +
    btn("Adobe ASE", () => {
      if (JSON.stringify(readAse6(ase)) !== JSON.stringify(colors)) fail("ASE 검증 실패");
      download("palette.ase", ase);
    }) +
    btn("GIMP GPL", () => {
      if (
        JSON.stringify(
          gpl
            .split("\n")
            .slice(4)
            .map((l) => l.split(" ").slice(0, 3).map(Number)),
        ) !== JSON.stringify(colors)
      )
        fail("GPL 검증 실패");
      download("palette.gpl", gpl);
    }) +
    btn("SVG 팔레트", () =>
      download(
        "palette.svg",
        '<svg xmlns="http://www.w3.org/2000/svg" width="' +
          pal.length * 120 +
          '" height="120">' +
          colors
            .map((c, i) => '<rect x="' + i * 120 + '" width="120" height="120" fill="' + hex6(c) + '"/>')
            .join("") +
          "</svg>",
      ),
    ) +
    btn("CSS 변수", () =>
      download(
        "palette.css",
        ":root{\n" + colors.map((c, i) => "  --ink-" + (i + 1) + ": " + hex6(c) + ";").join("\n") + "\n}",
      ),
    ) +
    btn("분석 JSON", () =>
      download("color.json", JSON.stringify({ palette: json, histogram: R6.hist, series: S.series })),
    ) +
    btn("점유율 CSV", () =>
      download("color.csv", csv([Object.keys(json[0]), ...json.map((o) => Object.values(o))])),
    ) +
    btn("분석 보고서 PDF", () => report("색상 점유율", lines, [graph6("점유율")]))
  );
}
start({
  init: () => ({
    p: prefs6(),
    fs: [],
    i: 0,
    n: 0,
    swap: {},
    other: "#ffffff",
    track: "#ff4924",
    distance: 15,
    mix: 50,
    view: "원본",
    steps: 5,
    graph: "점유율",
    rot: 34,
    series: [],
    frames: 18,
  }),
  sample: sample6,
  draw: draw6,
  ui: ui6,
  input: input6,
  remove: remove6,
  exports: exports6,
  prefs: () => S.p,
  apply: (p) => (S.p = p),
  down: (x, y) => !!im6 && S.view !== "그래프" && x >= 0 && y >= 0 && x < V.width && y < V.height,
  move: (x, y, e, d) => {
    if (tool6 === "영역") {
      show(im6);
      let g = V.getContext("2d");
      g.strokeStyle = accent;
      g.lineWidth = 2 / zoom;
      g.strokeRect(d.x, d.y, x - d.x, y - d.y);
    }
  },
  up: (x, y, e, d) => {
    if (tool6 === "영역") {
      if (Math.abs(d.x - x) < 1 || Math.abs(d.y - y) < 1) return;
      S.p.roi = [
        Math.min(x, d.x) / V.width,
        Math.min(y, d.y) / V.height,
        Math.max(x, d.x) / V.width,
        Math.max(y, d.y) / V.height,
      ].map((n) => clamp(n, 0, 1));
    } else {
      S.other = hex6([...im6.getContext("2d").getImageData(d.x, d.y, 1, 1).data.slice(0, 3)]);
      let i = R6.ids?.[Math.floor(d.y) * V.width + Math.floor(d.x)];
      if (R6.pal[i]) S.n = i;
      toast(S.other);
    }
    return refresh();
  },
});

function mix6(a) {
  let b = rgb6(S.other),
    h = hex6(a.rgb.map((x, i) => (x * (100 - S.mix)) / 100 + (b[i] * S.mix) / 100)),
    target = S.swap[S.n] || S.other,
    newSum = sum(
      R6.pal.map((o, i) =>
        i === S.n || hex6(rgb6(S.swap[i] || hex6(o.rgb))) === target.toUpperCase() ? o.pct : 0,
      ),
    );
  return (
    N(S, "mix", "혼합량 %", 0, 100) +
    row(chip(h), h, grow, "sRGB") +
    hint("현재 군집 " + fmt(a.pct, 3) + "% · 교체 후 동일 대표색 합계 " + fmt(newSum, 3) + "%")
  );
}
