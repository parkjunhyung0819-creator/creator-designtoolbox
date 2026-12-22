async function sample7(i) {
  let imgs = [];
  for (let j of [0, 1, 2, 3, 4, 5, -1, -2, -4]) imgs.push(await demo(j));
  S.sceneName = examples7[i];
  let p = S.p;
  p.w = 3000;
  p.d = 2450;
  let put = place7;
  if (i === 0 || i === 2) {
    let t = put("접이식 테이블", 1500, 1240, 0, { d: 750, cost: 25000, state: "대여" }),
      top = (name, x, y, j, opt = {}) => put(name, x, y, 740, { parent: t.key, im: imgs[j], ...opt });
    top("테이블보", 1500, 1240, -1, {
      z: 2,
      h: 735,
      d: 750,
      color: i === 2 ? "#4d5198" : "#126f70",
      text: i === 2 ? "홍복실    /    FUR CLUB" : "형태 연구소    /    FORM LAB",
    });
    let m = top("철망 스탠드", 1000, 993, -1, { w: 680, h: 700 });
    for (let r = 0; r < 3; r++)
      for (let j = 0; j < 5; j++)
        put("아크릴 키링", 752 + 124 * j, 1030, 870 + 175 * r, {
          w: 83,
          h: 110,
          parent: m.key,
          im: imgs[6 + ((j + r) % 3)],
          qty: 4,
          cost: 1200,
        });
    let step = top("아크릴 3단 진열대", 1660, 1070, -1, { w: 508, d: 324, h: 240, color: "#dde5e5" });
    for (let j = 0; j < 3; j++)
      for (let b = 0; b < 3; b++)
        put("아크릴 스탠드", 1500 + j * 160, 962 + b * 108, 980 - b * 80, {
          parent: step.key,
          im: imgs[6 + ((j + b) % 3)],
          qty: 3,
        });
    for (let a = 0; a < 2; a++)
      top(i === 2 ? "인형" : "A5 소책자", 2050 + 202 * a, 1104, i === 2 ? -1 : a, {
        color: a ? "#f4994c" : "#ffcfa3",
        qty: 6,
      });
    for (let a = 0; a < 4; a++) top(i === 2 ? "포토카드" : "엽서", 710 + 135 * a, 1398, a, { qty: 12 });
    top("A4 회지", 1350, 1412, 4, { qty: 10, cost: 4100 });
    top(i === 2 ? "스티커 시트" : "일러스트북", 1610, 1415, 3, { qty: 6 });
    top("메뉴판", 2178, 1415, -1, { text: i === 2 ? "홍복실" : "PRINT SHOP", w: 302, h: 320 });
    for (let [j, n] of ["₩ 4,000", "₩ 7,000", "₩ 10,000"].entries())
      top("가격표 홀더", 929 + j * 470, 1572, -1, { text: n, w: 170, h: 88 });
    put("재고 박스", 975, 1200, 0, { qty: 2 });
    put("재고 박스", 1945, 1200);
    if (i === 2) for (let x of [1020, 1960]) put("판매자", x, 485);
  } else if (i === 1) {
    p.w = 4000;
    p.d = 3440;
    let wall = put("전시 가벽", 2000, 165, 0, { w: 3420, h: 2450 });
    for (let j = 0; j < 3; j++) {
      let x = 973 + j * 1020;
      put("A1 포스터", x, 223, 1090, { im: imgs[j], parent: wall.key });
      put("캡션", x, 224, 925, { text: "연구 " + (j + 1) + "  ·  2026", parent: wall.key, w: 270 });
    }
    let b = put("전시 좌대", 1990, 1390, 0, { w: 1060, d: 580 });
    put("A5 소책자", 1900, 1390, 900, { im: imgs[0], parent: b.key });
    put("스포트라이트", 1970, 680, 2410);
  } else if (i === 3) {
    p.w = 5600;
    p.d = 5400;
    p.h = 3300;
    p.walls = "3면";
    p.floor = "#373b42";
    p.wall = "#292b30";
    put("프로젝터 스크린", 2800, 120, 670, { w: 3250, h: 1850, im: imgs[2], fit: "채우기" });
    put("프로젝터", 2800, 3780, 2770, { angle: 180 });
    put("데스크톱 본체", 656, 722);
    put("센서", 2800, 312, 243);
    for (let x of [1040, 4560]) put("스피커", x, 700);
    for (let y of [2200, 3950]) put("전시 동선 화살표", 2800, y);
    put("콘센트", 340, 98, 320);
    put("케이블", 1560, 330);
  } else {
    p.w = 8200;
    p.d = 6400;
    p.walls = "3면";
    p.h = 3350;
    for (let j = 0; j < 4; j++)
      put("액자", 1370 + 1820 * j, 28, 890, { w: 950, h: 1350, im: imgs[j], who: "작가 " + (j + 1) });
    for (let n of [-1, 1])
      for (let i = 0; i < 2; i++)
        put("캔버스", 4100 + n * 4075, 1700 + i * 2400, 970, {
          angle: n * 90,
          w: 800,
          h: 1100,
          im: imgs[i + 4],
        });
    put("직육면체 좌대", 4080, 2900, 0, { w: 2350, d: 1130 });
    put("사람의 접근 범위", 4000, 4750);
    put("서 있는 관객", 1790, 2050, 0, { angle: 180 });
    put("휠체어 사용자", 5740, 4280, 0, { angle: 140 });
  }
  p.camX = p.w / 2;
  p.camY = p.d - 60;
  S.sel = [S.objs[0]?.key];
  S.view = "등각";
  p.yaw = 24;
  p.pitch = 24;
}
