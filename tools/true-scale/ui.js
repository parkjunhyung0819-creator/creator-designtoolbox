"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  body = document.body,
  ID = +body.dataset.id,
  title = document.title,
  accent = body.style.getPropertyValue("--a"),
  V = $("#view"),
  stage = $("#stage"),
  dlg = $("dialog"),
  A = new Map(),
  cache = new Map(),
  urls = new Map(),
  pdfDocs = new Map(),
  fmt = (v, n = 2) => +Number(v).toFixed(n),
  str = (v) => Number(v).toLocaleString("ko-KR"),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  clone = (v) => JSON.parse(JSON.stringify(v)),
  sum = (a) => a.reduce((v, b) => v + b, 0),
  rad = (a) => (a * Math.PI) / 180,
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (k) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[k],
    ),
  uid = () => "a" + Math.random().toString(36).slice(2, 12),
  base = (s) => s.split(/[\\/]/).pop().normalize("NFC"),
  ext = (s) => base(s).split(".").pop().toLowerCase(),
  safe = (s) => {
    let n = base(s).replace(/[<>:"|?*\x00-\x1f]/g, "_"),
      p = n.lastIndexOf("."),
      tail = p > 0 && n.length - p <= 14 ? n.slice(p) : "";
    let t = p > 0 && tail ? n.slice(0, p) : n;
    return [...t].slice(0, 58).join("") + tail || "파일";
  },
  mb = (n) => (n > 1048575 ? fmt(n / 1048576) + " MB" : n > 1023 ? fmt(n / 1024, 1) + " KB" : n + " B"),
  imageTypes = "image/*,.tif,.tiff,.pdf",
  tick = () => new Promise((r) => setTimeout(r, 0)),
  fail = (m) => {
    throw Error(m);
  },
  get = (k, v) => {
    try {
      return JSON.parse(localStorage.getItem("design" + ID + k)) ?? v;
    } catch {
      return v;
    }
  },
  put = (k, v) => {
    try {
      localStorage.setItem("design" + ID + k, JSON.stringify(v));
    } catch {
      toast("저장 공간이 부족해요. 프로젝트 ZIP을 저장하세요.");
    }
  };
let S = {},
  app = {},
  hist = [],
  future = [],
  last = "",
  dirty = false,
  working = false,
  abort = false,
  currentWorker,
  act = [],
  openState = {},
  zoom = 1,
  autoFit = true,
  panX = 0,
  panY = 0,
  drag = null,
  spaceKey = false,
  tt,
  light = get("lite", false),
  bg = get("bg", ""),
  renderN = 0;
const paths = {
  undo: "M9 5 3 11l6 6M4 11h10q7 0 7 8",
  redo: "m15 5 6 6-6 6M20 11H10q-7 0-7 8",
  open: "M3 20V4h7l2 3h9v4M3 20l3-9h16l-3 9Z",
  save: "M4 3h13l4 4v14H4ZM8 3v7h8V3M8 21v-7h9v7",
  export: "M4 16v5h16v-5M12 16V3m-5 5 5-5 5 5",
  add: "M12 4v16M4 12h16",
  minus: "M4 12h16",
  fit: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  left: "M2 4h20v16H2ZM9 4v16",
  right: "M2 4h20v16H2Zm13 0v16",
  sun: "M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 5v14M15 6v12M18 9v6",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "m5 5 14 14M19 5 5 19",
  trash: "M3 6h18M6 6l1 15h10l1-15M10 3h4",
  copy: "M3 3h12v4M3 3v12h4M8 8h13v13H8Z",
  sample: "M4 4h16v16H4ZM4 16l6-7 5 6 2-2 3 4",
  reset: "M5 5v6h6M5 11a8 8 0 1 1 2 7",
};
const icon = (k) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[k] +
    '"/></svg>',
  bind = (fn) => act.push(fn) - 1,
  btn = (label, fn, c = "", tip = "", extra = "") =>
    '<button class="' +
    c +
    '" data-act="' +
    bind(fn) +
    '" ' +
    (tip ? 'title="' + esc(tip) + '" aria-label="' + esc(tip) + '"' : "") +
    " " +
    extra +
    ">" +
    label +
    "</button>",
  ic = (key, tip, fn, c = "flat", label = "") => btn(icon(key) + label, fn, c, tip),
  row = (...x) => '<div class="row">' + x.join("") + "</div>",
  grid = (...x) => '<div class="grid">' + x.join("") + "</div>",
  grow = '<span class="grow"></span>',
  sep = '<i class="sep"></i>',
  hint = (s) => "<p>" + s + "</p>",
  stat = (v, t) => '<div class="stat">' + v + "</div><small>" + t + "</small>",
  section = (t, h, o = true) =>
    '<details data-section="' +
    esc(t) +
    '" ' +
    ((openState[t] ?? o) ? "open" : "") +
    "><summary>" +
    t +
    "</summary>" +
    h +
    "</details>",
  block = (t, h) => "<article>" + (t ? "<h3>" + t + "</h3>" : "") + h + "</article>",
  item = (h, fn, sel = false, tip = "") => btn(h, fn, "item " + (sel ? "sel" : ""), tip),
  desc = (t, s = "") =>
    '<span class="grow"><span class="clip">' + esc(t) + "</span><small>" + esc(s) + "</small></span>",
  chip = (c) => '<i class="chip" style="background:' + esc(c) + '"></i>',
  thumb = (a) => (a?.thumb ? '<img alt="" src="' + esc(a.thumb) + '">' : ""),
  tabs = (arr, v, fn) => arr.map((t, i) => btn(t, () => fn(i), i === v ? "on" : "")).join(""),
  lab = (t, h) => (t ? '<div class="lab"><span>' + t + "</span>" + h + "</div>" : h),
  sel = (t, v, ls, fn) =>
    lab(
      t,
      '<select aria-label="' +
        esc(t || "보기") +
        '" data-in="' +
        bind((e) => fn(e.target.value)) +
        '">' +
        (Array.isArray(ls) ? ls.map((s) => [s, s]) : Object.entries(ls))
          .map(
            ([k, s]) =>
              '<option value="' + esc(k) + '" ' + (v == k ? "selected" : "") + ">" + esc(s) + "</option>",
          )
          .join("") +
        "</select>",
    ),
  inp = (t, v, fn, type = "text") =>
    lab(
      t,
      '<input type="' +
        type +
        '" aria-label="' +
        esc(t) +
        '" value="' +
        esc(v) +
        '" data-in="' +
        bind((e) => fn(e.target.value)) +
        '">',
    ),
  check = (t, v, fn) =>
    '<label class="lab"><span>' +
    t +
    "</span><input type=checkbox " +
    (v ? "checked" : "") +
    ' data-in="' +
    bind((e) => fn(e.target.checked)) +
    '"></label>',
  num = (t, v, lo, hi, step, fn, def) => {
    let key = ID + "-" + t;
    if (!initialValues.has(key)) initialValues.set(key, def ?? v);
    let id = bind((e) => fn(clamp(e.target.value === "" ? v : +e.target.value, lo, hi))),
      atts =
        ' title="두 번 눌러 첫 값 복원" aria-label="' +
        esc(t) +
        '" min="' +
        lo +
        '" max="' +
        hi +
        '" step="' +
        step +
        '" value="' +
        fmt(v, 5) +
        '" data-in="' +
        id +
        '"';
    return lab(
      t,
      '<input type="range"' +
        atts +
        '><input type="number"' +
        atts +
        ">" +
        (def != null ? btn("↺", () => fn(def), "flat", "기본값으로 복원") : ""),
    );
  },
  set = (obj, key, after) => (v) => {
    obj[key] = v;
    after?.(v);
    return refresh();
  },
  N = (obj, key, t, lo, hi, step = 1, after, def) =>
    num(t, obj[key], lo, hi, step, set(obj, key, after), def),
  B = (obj, key, t, after) => check(t, obj[key], set(obj, key, after)),
  T = (obj, key, t, type, after) => inp(t, obj[key], set(obj, key, after), type),
  L = (obj, key, t, ls, after) => sel(t, obj[key], ls, set(obj, key, after)),
  choose = (obj, key, list) =>
    list.map((v) => btn(v, () => set(obj, key)(v), obj[key] === v ? "on" : "")).join("");
function toast(m) {
  clearTimeout(tt);
  $("#toast").textContent = m;
  tt = setTimeout(() => ($("#toast").textContent = ""), 5200);
}
function status(m, n = "로컬 작업 · 원본 보존") {
  $("#status").textContent = m;
  $("#note").textContent = n;
}
function flag(m = "") {
  $("#flag").textContent = m;
}
function modal(t, h) {
  dlg.innerHTML = "<h3>" + t + ic("close", "닫기", () => dlg.close()) + "</h3><article>" + h + "</article>";
  if (!dlg.open) dlg.showModal();
}
function error(e) {
  if (e.message?.includes("zip data")) e = Error("올바른 ZIP이 아니거나 파일이 손상됐습니다.");
  if (e.name === "AbortError" || e.message === "중단") return toast("처리를 취소했어요.");
  toast("처리할 수 없어요. " + (e.message || e));
  status("입력 형식과 파일 크기를 확인해 주세요.");
}
async function run(f) {
  try {
    await f();
  } catch (e) {
    error(e);
  }
}
document.addEventListener("click", (e) => {
  let el = e.target.closest("[data-act]");
  if (!el) return;
  let fn = act[+el.dataset.act];
  if (el.closest("dialog") && !el.matches(".keep")) dlg.close();
  if (fn) run(() => fn(e));
});
document.addEventListener("change", (e) => {
  let fn = act[e.target.dataset.in];
  if (fn) run(() => fn(e));
});
document.addEventListener("dblclick", (e) => {
  if (e.target.matches("input[type=number],input[type=range]")) {
    let a = e.target,
      k = ID + "-" + a.getAttribute("aria-label"),
      v = initialValues.get(k);
    if (v != null) {
      a.value = v;
      a.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
});
const initialValues = new Map();
document.addEventListener("input", (e) => {
  if (e.target.type === "range") {
    e.target.nextElementSibling.value = e.target.value;
    app.slide?.(e.target);
  }
});
document.addEventListener(
  "toggle",
  (e) => {
    if (e.target.dataset?.section && e.target.isConnected)
      openState[e.target.dataset.section] = e.target.open;
  },
  true,
);
function progress(text, i = 0, n = 1) {
  if (abort) fail("중단");
  $("#progress span").textContent = text;
  let p = $("progress");
  p.max = n || 1;
  p.value = i;
  if (!n) p.removeAttribute("value");
}
async function job(name, fn) {
  if (working) return toast("진행 중인 처리가 끝난 후 다시 시도하세요.");
  working = true;
  abort = false;
  $("#progress").hidden = false;
  $("main").inert = true;
  $("header").inert = true;
  progress(name, 0, 0);
  await tick();
  let old = JSON.stringify(S);
  let historySize = hist.length,
    prev = last,
    redoBefore = future;
  try {
    await fn();
    if (abort) fail("중단");
  } catch (e) {
    S = JSON.parse(old);
    if (hist.length > historySize) hist.pop();
    last = prev;
    future = redoBefore;
    abort = false;
    collect();
    if (prev) await refresh(false);
    throw e;
  } finally {
    working = false;
    abort = false;
    $("#progress").hidden = true;
    $("main").inert = false;
    $("header").inert = false;
  }
}
$("#progress button").onclick = () => {
  abort = true;
  currentWorker?.();
};
function cpu(fn, data, libs = [], transfer = []) {
  return new Promise((resolve, reject) => {
    let code =
        libs.map((f) => f.toString()).join("\n") +
        "\nonmessage=e=>{try{postMessage((" +
        fn.toString() +
        ")(e.data))}catch(e){postMessage({$error:e.message})}}",
      url = URL.createObjectURL(new Blob([code], { type: "text/javascript" })),
      w;
    try {
      w = new Worker(url);
    } catch {
      URL.revokeObjectURL(url);
      resolve(fn(data));
      return;
    }
    let stop = () => {
        w.terminate();
        URL.revokeObjectURL(url);
        if (currentWorker === cancel) currentWorker = null;
      },
      cancel = () => {
        stop();
        reject(Error("중단"));
      };
    currentWorker = cancel;
    w.onmessage = (e) => {
      stop();
      e.data?.$error ? reject(Error(e.data.$error)) : resolve(e.data);
    };
    w.onerror = (e) => {
      stop();
      reject(Error(e.message || "연산 오류"));
    };
    w.postMessage(data, transfer);
  });
}
function mobile() {
  return innerWidth <= 940;
}
function toggle(side) {
  if (mobile()) body.classList.add(side === "l" ? "nor" : "nol");
  body.classList.toggle("no" + side);
}
function hidePanels() {
  if (mobile()) body.classList.add("nol", "nor");
}
function panels(l, b, r) {
  let u = $("#left"),
    v = $("#right"),
    a = u.scrollTop,
    c = v.scrollTop,
    z = $("#bar").scrollLeft;
  u.innerHTML = l;
  v.innerHTML = r;
  u.scrollTop = a;
  v.scrollTop = c;
  $("#bar").innerHTML =
    ic("left", "소재 및 목록 열기·닫기", () => toggle("l")) +
    sep +
    b +
    grow +
    ic("right", "속성 열기·닫기", () => toggle("r"));
  $("#bar").scrollLeft = z;
}
function historyPush() {
  let now = JSON.stringify(S);
  if (now === last) return;
  if (last) {
    hist.push(last);
    let total = 0;
    while (hist.length > 35) hist.shift();
    for (let i = hist.length - 1; i >= 0; i--) {
      total += hist[i].length;
      if (total > 20000000) {
        hist.splice(0, i + 1);
        break;
      }
    }
    future = [];
    dirty = true;
  }
  if (last) queueBackup();
  last = now;
  collect();
}
function collect() {
  let all = [JSON.stringify(S), ...hist, ...future].join("");
  for (let id of A.keys())
    if (!all.includes(id)) {
      A.delete(id);
      if (urls.has(id)) URL.revokeObjectURL(urls.get(id));
      urls.delete(id);
      pdfDocs.get(id)?.destroy();
      pdfDocs.delete(id);
      for (let k of cache.keys()) if (k.startsWith(id)) cache.delete(k);
    }
  app.clean?.();
}
async function undo(back = true) {
  let a = back ? hist : future,
    b = back ? future : hist;
  if (!a.length) return;
  b.push(JSON.stringify(S));
  S = JSON.parse((last = a.pop()));
  dirty = true;
  queueBackup();
  await refresh(false);
}
function toolUI() {
  act = [];
  let opt = (t) => '<span class="optional">' + t + "</span>";
  $("#tools").innerHTML =
    ic("undo", "실행 취소 · Ctrl/⌘ Z", () => undo(), hist.length ? "flat" : "flat off") +
    ic("redo", "다시 실행 · Ctrl/⌘ Shift Z", () => undo(false), future.length ? "flat" : "flat off") +
    sep +
    ic("sample", "예제 불러오기", () => samples(), "flat", opt("예제")) +
    ic("open", "프로젝트 ZIP 열기", () => pick(".zip", loadProject, false), "flat", opt("열기")) +
    ic("save", "원본 포함 프로젝트 ZIP 저장 · Ctrl/⌘ S", saveProject, "", opt("저장")) +
    ic("sun", "밝게 · 어둡게", () => {
      body.classList.toggle("dark");
      put("dark", body.classList.contains("dark"));
      app.theme?.();
    }) +
    ic("menu", "설정 · 전체 초기화 · 설명서", menu) +
    ic("export", "내보내기", () => modal("내보내기", app.exports()), "hi", "내보내기");
  $$(".off").forEach((b) => (b.disabled = true));
  $("#zoom").innerHTML =
    ic("minus", "축소", () => magnify(0.8)) +
    '<span id="ratio"></span>' +
    ic("add", "확대", () => magnify(1.25)) +
    sep +
    ic("fit", "화면에 맞춤 · 0", fit, "flat", "맞춤") +
    btn("100%", () => exact(1), "flat", "그림 1px을 화면 1 CSS px로") +
    grow +
    inp(
      "",
      bg || (body.classList.contains("dark") ? "#38393b" : "#d9d9d6"),
      (v) => {
        bg = v;
        put("bg", bg);
        stage.style.backgroundColor = bg;
      },
      "color",
    ) +
    ic("reset", "전체 초기화", reset);
}
function menu() {
  modal(
    "작업 설정",
    btn("빈 작업으로 초기화", reset) +
      btn("예제 불러오기", samples) +
      btn("설정 JSON 저장", () =>
        download(
          "설정.json",
          JSON.stringify(
            { id: ID, prefs: app.prefs?.() ?? {}, bg, light, dark: body.classList.contains("dark") },
            null,
            2,
          ),
        ),
      ) +
      btn("설정 JSON 불러오기", () =>
        pick(
          ".json",
          async ([f]) => {
            let o = JSON.parse(await f.text());
            if (o.id !== ID) fail("다른 도구의 설정이에요.");
            light = !!o.light;
            put("lite", light);
            stage.style.backgroundColor = bg = o.bg;
            put("bg", bg);
            body.classList.toggle("dark", !!o.dark);
            put("dark", !!o.dark);
            app.apply?.(o.prefs);
            await refresh();
          },
          false,
        ),
      ) +
      btn(light ? "● 경량 모드 사용 중 · 끄기" : "경량 모드 켜기", () => {
        light = !light;
        put("lite", light);
        cache.clear();
        return refresh(false);
      }) +
      btn("작업 영역 배경 복원", () => {
        stage.style.backgroundColor = bg = "";
        put("bg", "");
        return refresh(false);
      }) +
      btn("실행 기록 비우기 · 메모리 정리", () => {
        hist = [];
        future = [];
        cache.clear();
        collect();
        return refresh(false);
      }) +
      backupMenu() +
      '<hr><a class="wide" href="사용설명서.html" target="_blank" rel="noopener">사용설명서 ↗</a>' +
      hint(
        "Ctrl/⌘ S 저장 · Z 실행 취소 · Shift Z 다시 실행 · 스페이스 드래그로 이동 · 휠로 확대 · Tab 패널 전환",
      ),
  );
}
function confirmDo(t, fn) {
  modal(
    t,
    hint("현재 작업은 바뀝니다. 파일 원본은 유지됩니다.") +
      grid(
        btn("취소", () => {}),
        btn("계속", fn, "hi"),
      ),
  );
}
function reset() {
  confirmDo("빈 작업으로 초기화할까요?", () =>
    job("초기화", async () => {
      S = app.init();
      fit();
      await refresh();
    }),
  );
}
function samples() {
  let use = (i) =>
    job("예제 구성", async () => {
      S = app.init();
      await app.sample(i);
      hidePanels();
      fit();
      await refresh();
    });
  if (app.examples)
    modal(
      "예제 선택",
      app.examples.map((t, i) => btn(esc(t), () => use(i))).join("") +
        hint("예제를 열어도 실행 취소로 돌아갈 수 있어요."),
    );
  else return use(0);
}
async function refresh(record = true) {
  if (record) historyPush();
  let n = ++renderN;
  toolUI();
  flag();
  app.ui();
  position();
  await app.draw(n);
  if (renderN === n) position();
}
function position() {
  let k = Math.min((stage.clientWidth - 42) / V.width, (stage.clientHeight - 42) / V.height);
  if (autoFit) zoom = Math.max(0.001, k);
  V.style.width = zoom * V.width + "px";
  V.style.height = zoom * V.height + "px";
  V.style.left = (stage.clientWidth - zoom * V.width) / 2 + panX + "px";
  V.style.top = (stage.clientHeight - zoom * V.height) / 2 + panY + "px";
  $("#ratio") && ($("#ratio").textContent = fmt(zoom * 100, 1) + "%");
  V.style.imageRendering = zoom > 2.4 ? "pixelated" : "auto";
  app.position?.();
}
function fit() {
  autoFit = true;
  panX = panY = 0;
  position();
}
function exact(k) {
  autoFit = false;
  zoom = k;
  panX = panY = 0;
  position();
}
function magnify(m, x = 0, y = 0) {
  let z = clamp(zoom * m, 0.001, 150);
  panX = x - ((x - panX) * z) / zoom;
  panY = y - ((y - panY) * z) / zoom;
  autoFit = false;
  zoom = z;
  position();
}
function focusRect(x, y, w, h) {
  exact(Math.min(stage.clientWidth / (w + 40), stage.clientHeight / (h + 40), 20));
  panX = (V.width / 2 - x - w / 2) * zoom;
  panY = (V.height / 2 - y - h / 2) * zoom;
  position();
}
function xy(e) {
  let r = V.getBoundingClientRect();
  return [(e.clientX - r.x) / zoom, (e.clientY - r.y) / zoom];
}
stage.onwheel = (e) => {
  e.preventDefault();
  let r = stage.getBoundingClientRect();
  magnify(e.deltaY > 0 ? 0.86 : 1 / 0.86, e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2);
};
stage.onpointerdown = (e) => {
  if (working) return;
  hidePanels();
  stage.setPointerCapture(e.pointerId);
  let [x, y] = xy(e);
  drag = { x, y, px: e.clientX, py: e.clientY, ox: panX, oy: panY };
  if (spaceKey || e.button !== 0 || !app.down?.(x, y, e, drag)) drag.pan = true;
};
stage.onpointermove = (e) => {
  let [x, y] = xy(e);
  if (!drag) return app.hover?.(x, y, e);
  if (drag.pan) {
    panX = drag.ox + e.clientX - drag.px;
    panY = drag.oy + e.clientY - drag.py;
    position();
  } else app.move?.(x, y, e, drag);
};
stage.onpointercancel = stage.onpointerup = (e) => {
  let d = drag;
  drag = null;
  if (d && !d.pan) run(() => app.up?.(...xy(e), e, d));
};
stage.oncontextmenu = (e) => e.preventDefault();
window.addEventListener("keydown", (e) => {
  if (working || dlg.open) return;
  if (e.target.matches("input,textarea,select")) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      e.target.blur();
      run(saveProject);
    }
    return;
  }
  let k = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey,
    fn = mod
      ? {
          z: () => undo(!e.shiftKey),
          y: () => undo(false),
          s: saveProject,
          o: () => pick(".zip", loadProject, false),
          d: app.duplicate,
        }[k]
      : {
          " ": () => (spaceKey = true),
          0: fit,
          1: () => exact(1),
          tab: () => {
            let b = !body.classList.contains("nol") || !body.classList.contains("nor");
            body.classList.toggle("nol", b);
            body.classList.toggle("nor", b || mobile());
          },
          delete: app.remove,
          backspace: app.remove,
          escape: hidePanels,
        }[k];
  if (fn) {
    e.preventDefault();
    run(fn);
  } else app.key?.(e);
});
window.addEventListener("keyup", (e) => {
  if (e.key === " ") spaceKey = false;
});
window.onblur = () => (spaceKey = false);
window.addEventListener("beforeunload", (e) => {
  if (dirty || working) {
    e.preventDefault();
    e.returnValue = "";
  }
});
new ResizeObserver(position).observe(stage);

// 로컬 자동 복구는 명시적으로 켰을 때만 쓴다. 여러 앱은 독립된 DB를 사용한다.
let backupClock = 0;
function recovery7db(action, value) {
  return new Promise((resolve, reject) => {
    let q = indexedDB.open("studio-recovery-" + ID, 1);
    q.onupgradeneeded = () => q.result.createObjectStore("cache");
    q.onerror = () =>
      reject(Error("이 브라우저에서는 로컬 복구 저장소가 차단되었습니다. 프로젝트 ZIP을 저장하세요."));
    q.onsuccess = () => {
      let db = q.result,
        tx = db.transaction("cache", action === "get" ? "readonly" : "readwrite"),
        os = tx.objectStore("cache"),
        r = action === "put" ? os.put(value, "last") : os[action]("last");
      tx.oncomplete = () => {
        db.close();
        resolve(r.result);
      };
      tx.onabort = () => {
        db.close();
        reject(Error("브라우저 저장소가 부족해요. ZIP 저장을 사용하세요."));
      };
    };
  });
}
function queueBackup() {
  clearTimeout(backupClock);
  if (!get("backup", false)) return;
  backupClock = setTimeout(
    () =>
      run(async () => {
        if (working) return queueBackup();
        let text = JSON.stringify(S),
          files = [...A].filter(([key]) => text.includes(key));
        if (!files.length && !S.objs?.length && !S.items?.length) return;
        if (sum(files.map(([, v]) => v.size)) > 72000000)
          return toast("자동 복구 72 MB 한도 초과 · ZIP으로 저장하세요.");
        await recovery7db("put", { text, files, when: Date.now() });
      }),
    1800,
  );
}
async function recoverLocal() {
  let q = await recovery7db("get");
  if (!q) return toast("저장된 복구본이 없어요.");
  confirmDo(new Date(q.when).toLocaleString("ko-KR") + " 복원", () =>
    job("복원", async () => {
      for (let [id, f] of q.files) {
        let k = asset(f);
        q.text = q.text.replaceAll('"' + id + '"', '"' + k + '"');
      }
      S = JSON.parse(q.text);
      fit();
      await refresh();
    }),
  );
}
function backupMenu() {
  return (
    "<hr>" +
    btn(get("backup", false) ? "자동 복구 끄기" : "이 기기에서 자동 복구 켜기", async () => {
      let v = !get("backup", false);
      if (v) await recovery7db("get");
      put("backup", v);
      queueBackup();
      toast(v ? "로컬 자동 복구를 켰어요." : "자동 복구를 껐어요.");
    }) +
    grid(
      btn("복구본 열기", recoverLocal),
      btn("복구본 지우기", () =>
        confirmDo("기기 복구본을 지울까요?", async () => {
          put("backup", false);
          clearTimeout(backupClock);
          await recovery7db("delete");
          toast("기기 복구본을 지웠어요.");
        }),
      ),
    ) +
    hint(
      "기본 꺼짐 · 켜면 이 브라우저에 최근 작업 한 개와 원본(72 MB까지)이 남아요. 공용 기기에서는 사용 후 지워 주세요.",
    )
  );
}
