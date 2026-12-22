// 이 시리즈를 위해 그린 벡터 도형과 글자 조합. 폰트 로드 후 원본 PNG 생성.
const schemes = [
  ["#f4efe2", "#162858", "#ff4924", "#e7b5d3"],
  ["#ff633b", "#201c21", "#f3ecce", "#3926ee"],
  ["#242423", "#d5ee5e", "#efede2", "#704fd3"],
  ["#b9cdff", "#2037ae", "#f94619", "#fcf7ed"],
  ["#eed7db", "#8c2347", "#e9592b", "#ffd78c"],
  ["#f8f7e8", "#114739", "#8fbca2", "#ef4c38"],
  ["#e7dcce", "#262424", "#a36a40", "#dbad66"],
  ["#e2e1e4", "#111214", "#808489", "#fff"],
];
function poster(i = 0, b = false, w = 960, h = 1280) {
  let [p, k, a, l] = schemes[i % 8],
    c = canvas(w, h, p),
    g = c.getContext("2d");
  g.scale(w / 720, h / 960);
  function txt(t, x, y, s, col = k, weight = 760) {
    g.font = weight + " " + s + "px P";
    g.fillStyle = col;
    g.fillText(t, x, y);
  }
  function rect(x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
  function ball(x, y, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  function star(x, y, r, col, n = 12) {
    g.save();
    g.translate(x, y);
    for (let j = 0; j < n; j++) {
      g.rotate(Math.PI / n);
      rect(-r, -r / 10, 2 * r, r / 5, col);
    }
    g.restore();
  }
  if (i % 6 === 0) {
    txt("형태 연구", 39, 122, 102);
    txt("FORM", 526, 75, 46);
    txt("STUDY", 526, 116, 46);
    rect(44, 151, 632, 4, k);
    g.save();
    g.beginPath();
    g.rect(44, 185, 632, 588);
    g.clip();
    rect(44, 185, 632, 588, l);
    ball(254, 401, 217, k);
    ball(254, 401, 106, l);
    rect(44, 407, 214, 367, k);
    star(b ? 487 : 457, 573, 281, a, 11);
    ball(457, 573, 58, p);
    if (b) ball(580, 257, 45, k);
    g.restore();
    rect(44, 804, 632, 4, k);
    txt("형태와 리듬을 위한 그래픽 실험", 44, 858, 28);
    txt("EXHIBITION   /   SEOUL", 44, 912, 25, k, 530);
    txt(b ? "09. 28" : "09. 21", 483, 910, 64);
  }
  if (i % 6 === 1) {
    txt("Orbit", 30, 183, 207);
    for (let j = 0; j < 14; j++) {
      g.beginPath();
      g.ellipse(360, 498, 302, 122, j * 0.21, 0, Math.PI * 2);
      g.lineWidth = 9;
      g.strokeStyle = j < 10 ? k : a;
      g.stroke();
    }
    ball(360, 498, 75, l);
    txt("궤도와 파장", 41, 909, 67);
    txt("VOL. 02", 520, 906, 40);
  }
  if (i % 6 === 2) {
    for (let j = 0; j < 10; j++) {
      rect(40 + j * 64, 180 + j * 32, 53, 520 - j * 15, j % 3 === 0 ? a : k);
    }
    txt("Interval", 34, 141, 149);
    txt("시각적 간격", 43, 914, 78);
    star(557, 224, 92, l);
  }
  if (i % 6 === 3) {
    for (let j = 0; j < 4; j++)
      for (let o = 0; o < 3; o++) {
        ball(145 + o * 214, 148 + j * 205, 101, [a, k, l][(o + j) % 3]);
        ball(156 + o * 214, 128 + j * 205, 38, p);
      }
    txt("DOT   /   점과 면", 40, 916, 62);
  }
  if (i % 6 === 4) {
    txt("Bloom", 34, 156, 151);
    for (let j = 0; j < 10; j++) {
      ball(360 + 185 * Math.sin(j * 0.628), 483 + 185 * Math.cos(j * 0.628), 116, j % 2 ? k : a);
    }
    ball(360, 483, 121, l);
    star(360, 483, 98, k, 8);
    txt("계절의 모양", 35, 907, 87);
  }
  if (i % 6 === 5) {
    rect(44, 44, 632, 634, k);
    g.save();
    g.translate(358, 360);
    for (let j = 0; j < 12; j++) {
      g.rotate(0.255);
      g.scale(0.92, 0.92);
      rect(-310, -310, 620, 620, [p, a, l, k][j % 4]);
    }
    g.restore();
    txt("SPIN", 36, 879, 196);
    txt("회전", 501, 876, 86);
  }
  return c;
}
function mascot(i = 0) {
  let c = canvas(600, 660),
    g = c.getContext("2d"),
    [p, k, a, l] = schemes[i % 8];
  g.translate(300, 330);
  g.lineWidth = 13;
  g.lineJoin = "round";
  g.strokeStyle = k;
  function shape(d, col) {
    let path = new Path2D(d);
    g.fillStyle = col;
    g.fill(path);
    g.stroke(path);
  }
  shape(
    "M-115 180 Q-260 246 -264 91 Q-207 166 -120 94 M-90 45 Q-177 155 -151 261 L-31 261 L0 204 L27 261 L148 261 Q154 121 93 52Z",
    a,
  );
  shape(
    "M-217 -56 L-223 -258 L-90 -184 Q-14 -222 89 -184 L224 -258 L210 -46 L263 27 Q225 123 0 130 Q-199 125 -265 27Z",
    p,
  );
  shape("M-218 49 Q-136 -65 -33 28 L0 59 L35 28 Q130 -65 213 49 Q150 138 0 137 Q-125 138 -218 49", l);
  for (let j of [-1, 1]) {
    g.fillStyle = k;
    g.beginPath();
    g.ellipse(96 * j, -57, 21, 41, 0, 0, 7);
    g.fill();
  }
  shape("M-29 23 Q0 6 30 23 L0 50Z", k);
  shape("M-52 62 Q-29 92 0 53 Q28 93 52 62", p);
  shape("M-105 146 L-36 150 L0 209 L47 147 L104 145 L4 273Z", k);
  return c;
}
async function sampleFile(c, n) {
  return new File([await blob(c)], n + ".png", { type: "image/png" });
}
async function demo(i = 0, b = false) {
  return (
    await readImages([
      await sampleFile(i < 0 ? mascot(-i - 1) : poster(i, b), "연습_" + (i + 1) + (b ? "_수정" : "")),
    ])
  )[0];
}
