function list7() {
  return [
    [
      "이름",
      "수량",
      "구분",
      "단가(원)",
      "소계(원)",
      "X(mm)",
      "Y(mm)",
      "바닥 Z(mm)",
      "중심 높이(mm)",
      "폭",
      "깊이",
      "높이",
      "각도",
      "상위",
      "담당",
      "준비",
      "설치",
      "철수",
      "순서",
      "메모",
      "링크",
      "표기",
      "숨김",
    ],
    ...S.objs
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((o) => [
        o.name,
        o.qty,
        o.state,
        o.cost,
        o.qty * o.cost,
        ...[o.x, o.y, o.z, o.z + o.h / 2, o.w, o.d, o.h, o.angle].map((x) => fmt(x, 3)),
        get7(o.parent)?.name || "",
        o.who,
        o.done,
        o.install,
        o.remove,
        o.order,
        o.memo,
        o.link,
        o.text,
        o.hidden,
      ]),
  ];
}
async function drawingPDF7(wall) {
  let d = await docNew(),
    p = S.p,
    old = p.dims;
  p.dims = true;
  try {
    for (let [i, t] of (wall ? ["정면", "후면", "좌측", "우측"] : ["평면", "정면"]).entries()) {
      progress("도면 출력 " + t, i, wall ? 4 : 2);
      let c = await drawing7(t, false, wall),
        W = ["좌측", "우측"].includes(t) ? p.d : p.w,
        H = t === "평면" ? p.d : p.h,
        k = Math.min((light ? 1270 : 2150) / W, (light ? 900 : 1490) / H),
        w = W / p.scale,
        h = H / p.scale,
        pad = 102 / k / p.scale;
      if (w + pad * 2 > 5080 || h + pad * 2 > 5080) fail("도면 출력 축척의 분모를 키워 주세요.");
      let pg = d.addPage([pt(w + 2 * pad), pt(h + 2 * pad)]),
        im = await d.embedPng(await (await blob(c)).arrayBuffer());
      pg.drawImage(im, { x: 0, y: 0, width: pt(w + 2 * pad), height: pt(h + 2 * pad) });
      pg.drawRectangle({
        x: pt(pad),
        y: pt(pad),
        width: pt(w),
        height: pt(h),
        borderWidth: 0.28,
        borderColor: PDFLib.rgb(0.25, 0.3, 0.3),
      });
      pg.drawText("1/" + p.scale + "    " + W + " x " + H + " mm", {
        x: pt(pad),
        y: pt(pad * 0.1),
        size: Math.max(2, Math.min(8, pt(pad * 0.18))),
      });
    }
  } finally {
    p.dims = old;
  }
  await pdfSave(d, wall ? "벽면별_설치" : "배치도_1대" + p.scale);
}
function exports7() {
  let p = S.p,
    ls = S.objs.slice().sort((a, b) => a.order - b.order),
    c = check7();
  return (
    ["평면", "정면", "등각", "현재 시점"]
      .map((t) =>
        btn(t + " PNG", () =>
          job("렌더링", async () => {
            let view = t === "현재 시점" ? S.view : t;
            try {
              await png(flat7(view) ? await drawing7(view) : await buildScene7(view, false), t + ".png");
            } finally {
              await draw7(renderN);
            }
          }),
        ),
      )
      .join("") +
    "<hr>" +
    hint("공간 패널에서 축척 변경 · 100% 인쇄용 사용자 정의 판형") +
    btn("평면·정면 PDF  1/" + p.scale, () => job("도면 저장", () => drawingPDF7(false))) +
    btn("벽면별 설치 PDF  1/" + p.scale, () => job("입면 저장", () => drawingPDF7(true))) +
    btn("물품·견적·중심좌표 CSV", () => download("물품_좌표.csv", csv(list7()))) +
    btn("견적서 PDF", () =>
      report("예상 견적서", [
        "총 합계  ₩ " + str(c.cost),
        ...ls.map(
          (o) =>
            o.name +
            "     " +
            o.state +
            "     " +
            o.qty +
            " × " +
            str(o.cost) +
            " 원     =    " +
            str(o.cost * o.qty) +
            " 원",
        ),
      ]),
    ) +
    btn("준비·설치·철수 체크리스트 PDF", () =>
      report(
        "설치와 철수",
        ls.map(
          (o) =>
            o.order +
            "    " +
            o.name +
            "   × " +
            o.qty +
            "    " +
            o.who +
            "     " +
            ["준비", "설치", "철수"]
              .map((t, i) => ([o.done, o.install, o.remove][i] ? "[V] " : "[   ] ") + t)
              .join("     ") +
            "   " +
            o.memo,
        ),
      ),
    ) +
    btn("에셋과 배치안 포함 프로젝트 ZIP", saveProject)
  );
}
