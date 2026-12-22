function pick(accept, fn, multi = true, folder = false) {
  let input = document.createElement("input");
  input.type = "file";
  input.multiple = multi;
  input.accept = accept;
  if (folder) input.webkitdirectory = true;
  input.onchange = () => {
    if (input.files.length) run(() => fn([...input.files]));
  };
  input.click();
}
async function entries(entry, path = "") {
  if (!entry) return [];
  if (entry.isFile) {
    let f = await new Promise((r, j) => entry.file(r, j));
    f.path = path + f.name;
    return [f];
  }
  let d = entry.createReader(),
    all = [];
  for (;;) {
    let list = await new Promise((r, j) => d.readEntries(r, j));
    if (!list.length) break;
    for (let e of list) all.push(...(await entries(e, path + entry.name + "/")));
  }
  if (!all.length && ID === 5) {
    let f = new File([], "empty");
    f.path = path + entry.name + "/";
    all.push(f);
  }
  return all;
}
window.ondragover = (e) => {
  e.preventDefault();
  body.classList.add("drop");
};
window.ondragleave = (e) => {
  if (!e.relatedTarget) body.classList.remove("drop");
};
window.ondrop = (e) => {
  e.preventDefault();
  body.classList.remove("drop");
  if (working) return;
  let fs = [...e.dataTransfer.files],
    list = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean),
    target = e.target.closest("[data-side]")?.dataset.side;
  run(async () => {
    if (list.some((i) => i.isDirectory)) {
      fs = [];
      for (let v of list) fs.push(...(await entries(v)));
    }
    if (fs.length) await app.input(fs, target);
  });
};
window.onpaste = (e) => {
  let fs = [...e.clipboardData.files];
  if (fs.length && !working) run(() => app.input(fs));
};
function asset(f) {
  let id = uid();
  A.set(id, f);
  return id;
}
function urlOf(id) {
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(A.get(id)));
  return urls.get(id);
}
function canvas(w, h, color) {
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  if (w * h > 48000000 || w > 16384 || h > 16384 || !Number.isFinite(w * h))
    fail("캔버스 한도(48 MP, 한 변 16,384px)를 넘어요. 출력 크기를 줄여 주세요.");
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  if (color) {
    let g = c.getContext("2d");
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
  }
  return c;
}
function size(c, w, h, bg) {
  if (c.width !== Math.round(w)) c.width = Math.round(w);
  if (c.height !== Math.round(h)) c.height = Math.round(h);
  let g = c.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
  }
  return g;
}
function show(c) {
  size(V, c.width, c.height).drawImage(c, 0, 0);
  position();
}
function empty(msg) {
  let g = size(V, 840, 520, "#efefed");
  g.strokeStyle = "#8c8c88";
  g.setLineDash([7, 5]);
  g.strokeRect(20, 20, 800, 480);
  g.setLineDash([]);
  g.textAlign = "center";
  g.fillStyle = accent;
  g.font = "400 76px P";
  g.fillText("+", 420, 240);
  g.fillStyle = "#222";
  g.font = "650 24px P";
  g.fillText(msg, 420, 300);
  g.font = "500 18px P";
  g.fillText("파일을 끌어 놓거나 상단에서 예제를 열어보세요", 420, 337);
  g.textAlign = "start";
  status("빈 작업");
  fit();
}
function place(g, im, x, y, w, h, cover = false, dx = 0.5, dy = 0.5) {
  let k = (cover ? Math.max : Math.min)(w / im.width, h / im.height);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.drawImage(im, x + (w - im.width * k) * dx, y + (h - im.height * k) * dy, im.width * k, im.height * k);
  g.restore();
}
function reduce(c, cap) {
  let k = Math.min(1, cap / Math.max(c.width, c.height));
  if (k === 1) return c;
  let v = canvas(c.width * k, c.height * k),
    g = v.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(c, 0, 0, v.width, v.height);
  return v;
}
function pixels(c) {
  return c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
}
function fromData(b, w, h) {
  let c = canvas(w, h);
  c.getContext("2d").putImageData(
    new ImageData(new Uint8ClampedArray(b.buffer, b.byteOffset, w * h * 4), w, h),
    0,
    0,
  );
  return c;
}
const blob = (c, m = "image/png") =>
  new Promise((r, j) =>
    c.toBlob((b) => (b ? r(b) : j(Error("이미지 인코딩 실패 · 크기를 줄여보세요."))), m, 0.96),
  );
function remember(key, c) {
  cache.delete(key);
  cache.set(key, c);
  let used = 0;
  for (let [k, im] of [...cache].reverse()) {
    used += im.width * im.height;
    if (used > (light ? 8000000 : 36000000) && key !== k) cache.delete(k);
  }
  return c;
}
async function pdfOpen(id) {
  if (!pdfDocs.has(id)) {
    let pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(await A.get(id).arrayBuffer()),
      isEvalSupported: false,
      disableAutoFetch: true,
      useSystemFonts: true,
      useWorkerFetch: false,
      CMapReaderFactory: class {
        async fetch({ name }) {
          if (!cmaps[name]) throw Error("문자표 없음");
          return {
            cMapData: Uint8Array.from(atob(cmaps[name]), (s) => s.charCodeAt(0)),
            isCompressed: true,
            compressionType: 1,
          };
        }
      },
    }).promise;
    pdfDocs.set(id, pdf);
  }
  return pdfDocs.get(id);
}
async function raster(a, cap = 1600) {
  let key = a.id + "-" + (a.page || 0) + "-" + a.w + "-" + cap;
  if (cache.has(key)) return cache.get(key);
  let f = A.get(a.id),
    c;
  if (!f) fail("원본 파일을 다시 불러와 주세요.");
  if (a.page) {
    let p = await (await pdfOpen(a.id)).getPage(a.page),
      v = p.getViewport({ scale: 1 }),
      k = Math.min(a.dpi / 72, cap / Math.max(v.width, v.height));
    v = p.getViewport({ scale: k });
    c = canvas(v.width, v.height);
    await p.render({ canvasContext: c.getContext("2d"), viewport: v }).promise;
    p.cleanup();
  } else if (["tif", "tiff"].includes(ext(f.name))) {
    let b = await f.arrayBuffer(),
      ifd = UTIF.decode(b)[0];
    if (!ifd || ifd.t256?.[0] * ifd.t257?.[0] > 40000000) fail("TIFF 형식 또는 크기 한도 오류");
    UTIF.decodeImage(b, ifd);
    a.w = ifd.width;
    a.h = ifd.height;
    c = reduce(fromData(rgbaTiff(ifd), a.w, a.h), cap);
  } else {
    let im = new Image();
    im.src = urlOf(a.id);
    try {
      await im.decode();
    } catch {
      fail(base(f.name) + " · 이미지 디코딩 실패. PNG나 JPG로 변환해 보세요.");
    }
    a.w = im.naturalWidth;
    a.h = im.naturalHeight;
    let k = Math.min(1, cap / Math.max(a.w, a.h));
    c = canvas(a.w * k, a.h * k);
    let g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(im, 0, 0, c.width, c.height);
  }
  return remember(a.id + "-" + (a.page || 0) + "-" + a.w + "-" + cap, c);
}
async function readImages(fs, dpi = 144) {
  let out = [],
    bad = [];
  for (let [i, f] of fs.entries()) {
    progress("불러오는 중 " + base(f.name), i, fs.length);
    let id = asset(f);
    try {
      let a = { id, name: base(f.name), size: f.size };
      if (ext(f.name) === "pdf" || f.type === "application/pdf") {
        let doc = await pdfOpen(id);
        for (let j = 1; j <= doc.numPages; j++) {
          progress("PDF " + j + " / " + doc.numPages, j, doc.numPages);
          let p = await doc.getPage(j),
            v = p.getViewport({ scale: dpi / 72 }),
            t = ID === 1 ? await p.getTextContent().catch(() => null) : null;
          let q = {
            ...a,
            page: j,
            dpi,
            w: Math.round(v.width),
            h: Math.round(v.height),
            text: ID === 1 ? t?.items.map((s) => s.str).join(" ") : undefined,
          };
          q.thumb = (await raster(q, 104)).toDataURL("image/png");
          out.push(q);
        }
      } else {
        let c = await raster(a, light ? 600 : 1120);
        a.thumb = reduce(c, 104).toDataURL();
        out.push(a);
      }
    } catch (e) {
      if (abort) throw e;
      bad.push(base(f.name));
    }
    if (!(i % 3)) await tick();
  }
  if (bad.length) {
    let msg =
      "읽지 못한 파일 " +
      bad.length +
      "개 · " +
      bad.slice(0, 3).join(", ") +
      " 형식, 암호, 손상을 확인하세요.";
    if (!out.length) fail(msg);
    toast(msg);
  }
  if (!out.length) fail("사용 가능한 이미지가 없어요.");
  return out;
}
function addButton(t, side, accept = imageTypes) {
  return btn(
    icon("add") + t,
    () => pick(accept, (fs) => app.input(fs, side)),
    "wide",
    "파일 선택 또는 끌어 놓기",
    side ? 'data-side="' + side + '"' : "",
  );
}
function download(name, b, mime = "application/octet-stream") {
  let link = document.createElement("a");
  link.href = URL.createObjectURL(b instanceof Blob ? b : new Blob([b], { type: mime }));
  link.download = safe(name);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  status(name + " · 내보내기 요청됨");
}
const csv = (rows) =>
  "\ufeff" +
  rows
    .map((r) =>
      r
        .map(
          (t) =>
            '"' +
            String(t ?? "")
              .replace(/^[=+@\-\t\r]/, (s) => (typeof t === "number" ? s : "'" + s))
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
const png = async (c, name = "작업물.png") =>
  download(name, await blob(c, /\.jpe?g$/i.test(name) ? "image/jpeg" : "image/png"));
function validPath(path) {
  return !/^(?:\/|\\|[A-Za-z]:)|(?:^|[\\/])\.\.?(?:[\\/]|$)|\0|(?:^|[\\/])(?:__proto__|constructor|prototype)(?:[\\/]|$)/.test(
    path,
  );
}
async function packFiles(name, files) {
  let parts = [],
    z = new fflate.Zip((err, data, final) => {
      if (err) throw err;
      parts.push(data);
    }),
    list = Object.entries(files);
  if (sum(list.map(([, f]) => f.size ?? f.length ?? 0)) > 1500 * 1024 * 1024)
    fail("ZIP 1.5 GB 한도입니다. 파일을 나눠 저장하세요.");
  for (let [i, [path, f]] of list.entries()) {
    if (!validPath(path)) fail("안전하지 않은 경로 · " + path);
    progress("묶는 중 " + (i + 1) + " / " + list.length, i, list.length);
    let part = new fflate.ZipPassThrough(path);
    z.add(part);
    if (f instanceof Blob && f.size) {
      for (let j = 0; j < f.size; j += 2097152) {
        if (abort) fail("중단");
        part.push(new Uint8Array(await f.slice(j, j + 2097152).arrayBuffer()), j + 2097152 >= f.size);
      }
    } else
      part.push(typeof f === "string" ? fflate.strToU8(f) : f instanceof Blob ? new Uint8Array() : f, true);
    if (i % 20 === 0) await tick();
  }
  z.end();
  download(name, new Blob(parts, { type: "application/zip" }));
}
async function unpack(f) {
  if (f.size > 700 * 1024 * 1024) fail("ZIP 입력 한도 700 MB입니다. 압축을 풀어 입력하세요.");
  let bytes = new Uint8Array(await f.arrayBuffer()),
    total = 0,
    seen = new Set();
  return fflate.unzipSync(bytes, {
    filter: (o) => {
      total += o.originalSize;
      if (total > 1024 ** 3 || !validPath(o.name) || seen.has(o.name) || seen.size > 20000)
        fail("압축 해제 크기, 경로 중복 또는 파일 이름을 확인하세요.");
      seen.add(o.name);
      return true;
    },
  });
}
function saveProject() {
  return job("프로젝트 저장", async () => {
    let text = JSON.stringify(S),
      map = {},
      files = {};
    let totalBytes = 0;
    for (let [id, f] of A)
      if (text.includes(id)) {
        let p = "assets/" + id + "/" + safe(f.name);
        map[id] = [p, f.name, f.type, f.lastModified];
        totalBytes += f.size;
        files[p] = f;
      }
    files["project.json"] = JSON.stringify({ app: ID, version: 1, state: S, map });
    if (
      totalBytes + fflate.strToU8(files["project.json"]).length + Object.keys(files).length * 560 >
      700 * 1024 * 1024
    )
      fail("다시 열 수 있는 프로젝트는 700 MB까지예요. 원본을 나눠 저장하세요.");
    await packFiles(title + "_프로젝트.zip", files);
    dirty = false;
  });
}
function loadProject([f]) {
  return job("프로젝트 복원", async () => {
    let u = await unpack(f);
    if (!u["project.json"]) fail("상단 열기에는 이 도구에서 저장한 프로젝트 ZIP을 선택하세요.");
    let o = JSON.parse(fflate.strFromU8(u["project.json"]));
    if (o.app !== ID || o.version !== 1 || !o.state) fail("다른 프로그램이거나 지원하지 않는 버전입니다.");
    let t = JSON.stringify(o.state);
    for (let [id, [path, name, type, time]] of Object.entries(o.map)) {
      if (!/^a[a-z0-9]{6,12}$/.test(id) || !u[path]) fail("에셋 오류 · " + name);
      let newId = asset(new File([u[path]], name, { type, lastModified: time }));
      t = t.replaceAll('"' + id + '"', '"' + newId + '"');
    }
    S = JSON.parse(t);
    fit();
    hidePanels();
    await refresh();
    dirty = false;
    toast("프로젝트를 복원했어요.");
  });
}
const pt = (mm) => (mm * 72) / 25.4,
  docNew = () => PDFLib.PDFDocument.create(),
  pdfSave = async (d, name) => download(name + ".pdf", await d.save(), "application/pdf");
async function pageImage(d, c, w = 210, h = 297, pad = 0, lossless = false) {
  if (w <= 0 || h <= 0 || Math.max(w, h) > 5080) fail("PDF 한 변은 0 초과 5080mm 이하로 지정하세요.");
  let pg = d.addPage([pt(w), pt(h)]),
    b = await (await blob(c, lossless ? "image/png" : "image/jpeg")).arrayBuffer(),
    im = lossless ? await d.embedPng(b) : await d.embedJpg(b),
    s = Math.min((w - 2 * pad) / c.width, (h - 2 * pad) / c.height),
    W = c.width * s,
    H = c.height * s;
  pg.drawImage(im, { x: pt((w - W) / 2), y: pt((h - H) / 2), width: pt(W), height: pt(H) });
  return pg;
}
async function report(name, lines, images = []) {
  let d = await docNew(),
    i = 0,
    j = 0;
  do {
    let c = canvas(1440, 2037, "#fff"),
      g = c.getContext("2d");
    g.fillStyle = accent;
    g.fillRect(72, 74, 60, 60);
    g.fillStyle = "#141414";
    g.font = "760 49px P";
    g.fillText(name, 154, 123, 1190);
    g.fillRect(72, 168, 1296, 3);
    let y = 220;
    if (images[j]) {
      let im = images[j++];
      place(g, im, 72, 220, 1296, 920);
      y = 1210;
    }
    g.font = "510 26px P";
    for (; i < lines.length && y < 1900; i++, y += 44) g.fillText(String(lines[i]), 72, y, 1296);
    g.fillRect(72, 1940, 1296, 2);
    g.font = "560 21px P";
    g.fillText(String(d.getPageCount() + 1).padStart(2, "0"), 72, 1982);
    await pageImage(d, c);
  } while (i < lines.length || j < images.length);
  await pdfSave(d, name);
}
function start(config) {
  app = config;
  hidePanels();
  body.classList.toggle("dark", get("dark", false));
  stage.style.backgroundColor = bg;
  document.fonts
    .load("700 20px P")
    .catch(() => {})
    .then(() =>
      run(() =>
        job("예제 불러오는 중", async () => {
          S = app.init();
          await app.sample(0);
          await refresh();
          dirty = false;
          body.dataset.ready = "1";
        }),
      ),
    );
}

// 인덱스 색 TIFF는 행별 패딩과 팔레트 길이를 비트 깊이로 해석한다.
function rgbaTiff(o) {
  let b = o.t258?.[0] || 1,
    t = o.t262?.[0] ?? 2,
    w = o.width,
    h = o.height;
  if (o.t284?.[0] === 2 || o.t274?.[0] > 1) fail("평면 분리 또는 회전된 TIFF는 PNG로 변환하세요.");
  if (t === 3 || ([0, 1].includes(t) && b <= 8)) {
    if (![1, 2, 4, 8].includes(b) || (o.t277?.[0] || 1) !== 1) fail("이 인덱스 TIFF는 지원하지 않습니다.");
    let stride = Math.ceil((w * b) / 8),
      n = 2 ** b,
      mask = n - 1,
      buf = new Uint8ClampedArray(w * h * 4),
      palette = o.t320;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let j = 4 * (y * w + x),
          code = (o.data[stride * y + ((x * b) >> 3)] >> (8 - b - ((x * b) % 8))) & mask;
        for (let z = 0; z < 3; z++)
          buf[j + z] =
            t === 3
              ? Math.round(palette[z * n + code] / 257)
              : Math.round(((t === 0 ? mask - code : code) * 255) / mask);
        buf[j + 3] = 255;
      }
    return buf;
  }
  if (!((t === 1 && b === 16) || (t === 2 && [8, 16].includes(b)) || (t === 5 && b === 8)))
    fail("지원하지 않는 TIFF 색공간입니다.");
  return UTIF.toRGBA8(o);
}
