const cats7 = ["가구·구조", "전시 집기", "판매 집기", "상품", "미디어", "사람·동선", "건축 요소"];
const examples7 = [
  "일러스트페어 · 1800 테이블",
  "개인 졸업전시",
  "퍼리 행사 · 동아리 부스",
  "미디어아트 전시",
  "화이트큐브 단체전",
];
const rooms7 = [
  "900×600 반 테이블",
  "1200×600 테이블",
  "1500×600 테이블",
  "1800×600 테이블",
  "1800×750 테이블",
  "1800×900 테이블",
  "2인 공동 부스",
  "테이블 2개 일렬",
  "L자 부스",
  "ㄷ자 부스",
  "코너 부스",
  "2×2 m 부스",
  "3×3 m 부스",
  "3×6 m 부스",
  "조립식 전시 부스",
  "1 m 개인 벽면",
  "1.5 m 개인 벽면",
  "2 m 개인 벽면",
  "3 m 개인 벽면",
  "이동식 전시 가벽",
  "학교 복도 전시",
  "강의실",
  "화이트큐브 갤러리",
  "소형 독립 공간",
  "졸업전시 개인 공간",
  "중앙 섬 전시",
  "암실",
  "미디어아트 부스",
  "프로젝션 전시",
  "책상 위 개인전",
];
const defaults7 = () => ({
  w: 3200,
  d: 2800,
  h: 2700,
  floorH: 0,
  thick: 80,
  floor: "#deddd8",
  wall: "#faf9f7",
  surface: "콘크리트",
  shape: "직사각형",
  poly: "",
  walls: "없음",
  unit: "mm",
  snap: 25,
  edges: true,
  grid: true,
  dims: true,
  labels: true,
  shadow: true,
  persp: true,
  yaw: 28,
  pitch: 29,
  eye: 1540,
  camX: 1600,
  camY: 2700,
  heading: 0,
  pass: 900,
  staff: 650,
  center: 1450,
  gap: 40,
  reserve: true,
  aisle: true,
  copies: 3,
  dx: 150,
  dy: 0,
  scale: 20,
  ref: 1000,
  opacity: 55,
  wallSide: "뒤",
  shelf: 0,
});
const catalog7 = [
  "접이식 테이블/table/1800 600 740|사각 테이블/table/1200 700 740|원형 테이블/round/800 800 730|접이식 의자/chair/450 490 810|스툴/stool/360 360 450|벤치/bench/1300 420 440|선반/rack/820 360 1300|책장/bookshelf/900 310 1780|서랍장/drawer/760 460 870|수납박스/crate/540 380 320|테이블보/cloth/1800 600 735|파티션/panel/1200 60 1800|전시 가벽/wall/2400 110 2400|조립식 부스 벽/panel/1000 55 2500|커튼/curtain/1800 60 2250|가림막/panel/950 65 1580|행거/hanger/980 480 1650|이동식 카트/cart/750 440 900|짐 보관 공간/zone/800 700 30|쓰레기통/bin/260 260 390",
  "전시용 판넬/print/900 15 1800|폼보드/print/594 5 841|포맥스 판넬/print/600 3 900|액자/frame/640 40 850|캔버스/frame/500 35 720|족자/scroll/500 28 1300|패브릭 포스터/scroll/500 8 750|현수막/print/2400 3 600|이젤/easel/650 670 1600|철제 이젤/easel/580 650 1520|삼각 거치대/tripod/660 610 1320|와이어 행잉/hang/600 15 1550|천장 행잉/hang/800 40 1900|바닥형 배너/banner/650 280 1600|X배너/banner/600 420 1800|롤업 배너/banner/850 220 2000|입간판/sign/540 290 1100|A형 입간판/asign/620 670 1100|전시 좌대/block/480 480 900|직육면체 좌대/block/720 500 750|원기둥 좌대/drum/470 470 920|계단형 좌대/steps3/1000 800 920|유리 진열장/glass/920 480 1060|아크릴 케이스/glass/420 400 400|캡션/label/150 3 70|작품 설명 패널/label/320 4 430|도록 거치대/holder/350 280 360",
  "철망 네트망/mesh/600 35 760|타공판/peg/510 45 620|메쉬망/mesh/450 40 600|철망 스탠드/mesh/600 190 750|철망 연결 파츠/clip/42 28 43|S자 고리/hook/28 12 55|집게/clip/28 14 46|단일 후크/hook/24 85 55|키링 걸이/mesh/410 115 500|아크릴 2단 진열대/steps2/320 184 120|아크릴 3단 진열대/steps3/360 255 195|아크릴 4단 진열대/steps4/440 320 300|아크릴 5단 진열대/steps5/500 390 360|원목 계단식 진열대/steps3/420 320 240|사선 진열대/slant/440 280 320|엽서 거치대/holder/350 140 173|명함 거치대/holder/105 70 55|포토카드 진열대/holder/340 130 120|회전식 진열대/rotate/420 420 680|와이어 바구니/basket/330 220 120|패브릭 바구니/crate/350 260 205|플라스틱 바구니/crate/360 230 160|스티커 바인더/book/260 340 60|스티커 진열판/print/460 12 340|뱃지 진열판/peg/300 45 320|인형 진열대/steps2/550 400 310|책 거치대/holder/240 180 245|책꽂이/rack/480 190 285|가격표/label/104 4 55|가격표 홀더/sign/105 50 70|메뉴판/sign/300 115 420|QR코드 안내판/sign/145 75 205|계좌번호 안내판/sign/210 90 160|카드단말기/reader/90 170 75|현금함/drawer/320 230 90|포장 공간/zone/520 390 6|재고 박스/carton/520 355 320|쇼핑백/bag/285 110 370|택배 박스/carton/400 320 250",
  "아크릴 키링/key/60 4 80|아크릴 스탠드/stand/95 60 143|코롯토/acrylic/86 10 98|아크릴 블록/acrylic/70 20 80|핀버튼/pin/58 58 7|금속 배지/pin/35 35 4|스티커/card/75 88 0.3|스티커 시트/card/148 210 0.4|엽서/card/100 148 0.4|포토카드/card/55 85 0.4|명함/card/90 50 0.3|A5 소책자/book/148 210 6|A4 회지/book/210 297 13|일러스트북/book/220 280 20|만화책/book/128 182 12|마스킹테이프/tape/54 54 15|인형/bear/182 143 242|봉제 키링/bear/65 55 97|쿠션/pillow/410 185 410|에코백/bag/355 65 440|티셔츠/shirt/480 12 655|머그컵/mug/119 85 99|사용자 굿즈/block/100 100 100",
  "세로 디스플레이/monitor/372 65 626|모니터 받침대/bench/520 230 105|모니터 암/arm/420 120 520|TV 스탠드/stativ/880 570 1480|태블릿/monitor/248 12 171|태블릿 거치대/holder/200 170 155|노트북/laptop/355 246 245|데스크톱 본체/tower/210 440 465|프로젝터/projector/310 245 123|프로젝터 스크린/screen/2500 70 1460|스피커/speaker/196 213 380|헤드폰/headphone/204 92 215|웹캠/cam/92 54 59|카메라/cam/143 126 110|삼각대/tripod/650 640 1550|센서/cam/180 70 68|공유기/router/225 145 185|멀티탭/power/360 60 42|케이블/cable/1900 14 14|케이블 보호대/cable/1000 120 28|조명/spot/160 155 185|스포트라이트/spot/120 170 195|LED 바/light/970 35 38|스탠드 조명/lamp/340 340 1600",
  "서 있는 관객/person/460 290 1700|앉아 있는 관객/sit/470 610 1260|판매자/seller/470 295 1720|대기 중인 관객/person/450 300 1630|키가 다른 사람/person/400 260 1520|휠체어 사용자/wheel/700 1150 1310|유모차/stroller/620 970 1100|가방을 멘 관객/backpack/520 450 1700|사람의 접근 범위/reach/1500 1500 8|관람 방향/arrow/340 520 8|전시 동선 화살표/arrow/450 1230 8|대기줄/queue/1600 280 930|입구/enter/1000 350 10|출구/enter/1000 350 10|접근 금지 영역/ban/900 900 10",
  "직선 벽/wall/1500 90 2300|기둥/block/400 400 2700|출입문/door/900 65 2100|창문/window/1250 55 1240|콘센트/power/145 28 86|천장등/light/540 310 76|배치 금지 구역/ban/850 850 10",
];
function lib7() {
  let a = catalog7.map((s, j) =>
    s.split("|").map((r) => {
      let [name, type, dims] = r.split("/"),
        [w, d, h] = dims.split(" ").map(Number);
      return { name, type, w, d, h, cat: j };
    }),
  );
  for (let [label, ls] of paperList.slice(0, 2))
    ls.slice(0, 7).forEach(([w, h], i) =>
      a[1].push({ name: label + i + " 포스터", type: "print", w, d: 2, h, cat: 1 }),
    );
  for (let inch of [16, 21, 24, 27, 32, 43, 55, 65]) {
    let unit = (inch * 25.4) / Math.hypot(16, 9);
    a[4].push({
      name: inch + "인치 모니터",
      type: "monitor",
      w: Math.round(unit * 16 + 18),
      d: 53,
      h: Math.round(unit * 9 + 18),
      cat: 4,
    });
  }
  return a;
}
const bank7 = lib7(),
  listing7 = bank7.flat(),
  by7 = (name) => listing7.find((q) => q.name === name),
  person7 = (o) => ["person", "sit", "wheel", "seller", "backpack"].includes(o.type),
  area7 = (o) => ["zone", "arrow", "ban", "enter", "reach"].includes(o.type),
  support7 = (o) =>
    [
      "table",
      "round",
      "rack",
      "bookshelf",
      "block",
      "bench",
      "cart",
      "drawer",
      "drum",
      "glass",
      "stool",
      "carton",
    ].includes(o.type) || o.type.startsWith("steps");
function entity7(src, x, y, z = 0, opt = {}) {
  let b = typeof src === "string" ? by7(src) : src;
  if (!b) fail("집기 정보가 없어요. " + src);
  return {
    ...b,
    key: uid(),
    x,
    y,
    z,
    angle: 0,
    color:
      {
        table: "#d7c5a8",
        mesh: "#363e43",
        rack: "#ac9067",
        carton: "#bc946d",
        bear: "#f28d53",
        key: "#8bbedd",
        print: "#eee9df",
        drum: "#eeeae3",
        seller: "#11787b",
        ban: "#ed6540",
        reach: "#5599cf",
      }[b.type] || ["#dedbd0", "#f5f2e9", "#b8c4c1", "#5d97ac", "#384148", "#689d9e", "#d3d0c8"][b.cat],
    mat: b.type === "glass" ? "투명" : b.type === "mesh" ? "금속" : "무광",
    text: b.type === "label" ? b.name : "",
    fit: "전체",
    margin: 0,
    cropX: 50,
    cropY: 50,
    qty: 1,
    cost: 0,
    state: "보유",
    done: false,
    install: false,
    remove: false,
    who: "",
    memo: "",
    link: "",
    order: S.objs.length + 1,
    parent: "",
    group: "",
    hidden: false,
    locked: false,
    hinge: "왼쪽",
    ...opt,
  };
}
function place7(name, x, y, z = 0, opt = {}) {
  let a = entity7(name, x, y, z, opt);
  S.objs.push(a);
  return a;
}
function room7(i) {
  let p = (S.p = defaults7());
  S.objs = [];
  S.sel = [];
  S.plan = null;
  S.sceneName = rooms7[i];
  S.view = "평면";
  if (i <= 10 || i === 29) {
    let w = [900, 1200, 1500, 1800, 1800, 1800, 1800, 3600, 2400, 3000, 2250][i] || 1500,
      d = [600, 600, 600, 600, 750, 900][i] || 600;
    p.w = w + 900;
    p.d = 2600;
    place7("접이식 테이블", p.w / 2, 1550, 0, { w: [7, 8, 9, 10].includes(i) ? 1800 : w, d });
    if (i === 7) {
      S.objs[0].x -= 900;
      place7("접이식 테이블", p.w / 2 + 900, 1550);
    }
    if ([8, 9, 10].includes(i)) place7("접이식 테이블", p.w / 2 - 600, 700, 0, { angle: 90, w: 1100 });
    if (i === 9) place7("접이식 테이블", p.w / 2 + 600, 700, 0, { angle: 90, w: 1100 });
    if (i === 6) for (let a of [-420, 420]) place7("판매자", p.w / 2 + a, 770);
  } else if (i <= 14) {
    p.w = i === 11 ? 2000 : 3000;
    p.d = i === 13 ? 6000 : p.w;
    p.walls = i === 14 ? "3면" : "뒤벽";
  } else if (i <= 19) {
    p.w = [1000, 1500, 2000, 3000, 2500][i - 15];
    p.d = 2600;
    place7("전시 가벽", p.w / 2, 80, 0, { w: p.w });
  } else {
    p.w = [9200, 8400, 8700, 4500, 3200, 6900, 5100, 4600, 6000][i - 20];
    p.d = [2400, 6400, 6800, 3800, 3000, 5500, 4200, 4200, 5200][i - 20];
    p.walls = "3면";
    if (i >= 26) {
      p.floor = "#34363c";
      p.wall = "#28282c";
      place7("프로젝터 스크린", p.w / 2, 100, 670);
    }
    if (i === 25) place7("전시 좌대", p.w / 2, p.d / 2, 0, { w: 1600, d: 980 });
  }
  p.camX = p.w / 2;
  p.camY = p.d - 100;
  fit();
}
