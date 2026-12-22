const split5 = (s) => s.replaceAll("\\", "/").split("/"),
  folder5 = (s) => split5(s).slice(0, -1).join("/"),
  norm5 = (s) => s.normalize("NFC").toLowerCase(),
  addIssue = (o, t, msg, to = "") => o.events.push({ t, msg, to });
function resolve5(list, from, path) {
  if (/^(data:|blob:|mailto:|tel:|#)/i.test(path) || !path.trim()) return;
  if (/^(https?:|\/\/)/i.test(path))
    return addIssue(from, 7, "외부 주소 · " + path.split(/[?#]/)[0].replace(/\/\/[^/]+@/, "//"));
  if (/[$][{]|[{}*]|^(@|~)/.test(path)) return addIssue(from, 5, "동적 경로 또는 별칭 · " + base(path));
  let parts = split5(from.path).slice(0, -1);
  if (path.startsWith("res://")) {
    let root = list.find((a) => a.path.endsWith("project.godot"));
    parts = root ? split5(root.path).slice(0, -1) : parts.slice(0, 1);
    path = path.slice(6);
  } else if (/^(file:|[a-zA-Z]:|\/|\\)/.test(path))
    return addIssue(from, 5, "절대 경로 · " + base(path.split(/[?#]/)[0]));
  let text = path.split(/[?#]/)[0];
  try {
    text = decodeURIComponent(text);
  } catch {}
  for (let x of split5(text)) {
    if (!x || x === ".") continue;
    if (x === "..") {
      if (!parts.length) return addIssue(from, 5, "선택 범위 밖 · " + base(text));
      parts.pop();
    } else parts.push(x);
  }
  let target = parts.join("/"),
    a = list.find((a) => a.path === target) || list.find((a) => norm5(a.path) === norm5(target));
  addIssue(
    from,
    !a ? 2 : a.path === target ? 1 : 4,
    (a ? (a.path === target ? "연결 확인 · " : "이름 표기 불일치 · ") : "선택 범위에 없음 · ") + target,
    a?.id,
  );
}
async function fonts5(f, o) {
  let d = await PDFLib.PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false }),
    K = PDFLib.PDFName.of,
    n = 0;
  for (let [, a] of d.context.enumerateIndirectObjects()) {
    if (!(a instanceof PDFLib.PDFDict) || String(a.get(K("Type"))) !== "/Font") continue;
    let name = String(a.get(K("BaseFont")) || ""),
      fd = a.lookup(K("FontDescriptor"));
    if (a.get(K("DescendantFonts"))) continue;
    let embedded =
      fd?.lookup &&
      ["FontFile", "FontFile2", "FontFile3"].some((k) => fd.lookup(K(k)) instanceof PDFLib.PDFRawStream);
    n++;
    addIssue(o, embedded ? 1 : 5, (embedded ? "폰트 포함 확인 · " : "포함 확인 불가 · ") + name);
  }
  if (!n) addIssue(o, 5, "식별된 폰트 사전 없음 · 윤곽선 또는 스캔 가능");
  addIssue(o, 6, "PDF 폰트 사전만 확인 · 편집 연결은 미검사");
}
async function inspect5(o, list) {
  let f = A.get(o.id),
    s = o.path,
    x = ext(s),
    ev = (t, m) => addIssue(o, t, m),
    dep = (t) => resolve5(list, o, t),
    head = new Uint8Array(await f.slice(0, 64).arrayBuffer()),
    magic = String.fromCharCode(...head);
  if (!f.size) return ev(s.endsWith("/") ? 5 : 4, s.endsWith("/") ? "빈 폴더" : "0바이트 · 내용 없음");
  let match = magic.startsWith("%PDF-")
    ? "pdf"
    : magic.startsWith("\x89PNG\r\n")
      ? "png"
      : magic.startsWith("\xff\xd8\xff")
        ? "jpg"
        : magic.startsWith("GIF8")
          ? "gif"
          : magic.startsWith("8BPS")
            ? "psd"
            : magic.startsWith("glTF")
              ? "glb"
              : magic.slice(8, 12) === "WEBP"
                ? "webp"
                : magic.startsWith("PK\x03\x04")
                  ? "zip"
                  : "";
  if (
    match &&
    x !== match &&
    !(
      (match === "jpg" && x === "jpeg") ||
      (match === "pdf" && x === "ai") ||
      (match === "zip" && /^(idml|docx|xlsx|pptx|epub|jar|kra|apk|ora|usdz|aepx)$/.test(x)) ||
      (match === "psd" && x === "psb")
    )
  )
    ev(4, "실제 헤더 " + match + " · 확장자 " + x);
  else if (!match && /^(jpe?g|png|gif|webp|pdf|glb|psd|psb)$/.test(x)) ev(4, "헤더 불일치 또는 손상 의심");
  if (/^(jpe?g|png|gif|bmp|webp)$/.test(x)) {
    let im = new Image(),
      url = URL.createObjectURL(f);
    try {
      im.src = url;
      await im.decode();
      o.w = im.naturalWidth;
      o.h = im.naturalHeight;
      let c = canvas(9, 8);
      c.getContext("2d").drawImage(im, 0, 0, 9, 8);
      let b = pixels(c);
      o.imhash = "";
      for (let j = 0; j < 72; j++)
        if (j % 9 < 8) {
          let k = j * 4;
          o.imhash += +(b[k] + b[k + 1] + b[k + 2] > b[k + 4] + b[k + 5] + b[k + 6]);
        }
      ev(1, "이미지 디코딩 " + o.w + " × " + o.h);
    } catch {
      ev(4, "이미지 디코딩 실패");
    } finally {
      URL.revokeObjectURL(url);
    }
    return;
  }
  if ((x === "pdf" || x === "ai") && match === "pdf") {
    if (f.size > 100000000) return ev(6, "PDF 100 MB 초과");
    return fonts5(f, o);
  }
  if (x === "idml") {
    let u = await unpack(f);
    for (let k in u)
      if (k.endsWith(".xml"))
        for (let m of fflate.strFromU8(u[k]).matchAll(/LinkResourceURI="([^"]+)"/g)) dep(m[1]);
    ev(5, "IDML의 LinkResourceURI만 확인");
    return;
  }
  if (x === "glb") {
    if (magic.slice(0, 4) !== "glTF" || head.length < 20 || magic.slice(16, 20) !== "JSON")
      return ev(6, "지원하지 않는 GLB 구조");
    let len = new DataView(head.buffer).getUint32(12, true);
    if (len > 20000000) return ev(6, "GLB 메타데이터 한도 초과");
    let d = JSON.parse(await f.slice(20, 20 + len).text());
    for (let a of [...(d.buffers || []), ...(d.images || [])]) if (a.uri) dep(a.uri);
    ev(1, "GLB JSON 청크 읽음 · 외부 URI 검사");
    return;
  }
  if (
    !/^(html?|css|svg|js|jsx|ts|tsx|mjs|cjs|json|gltf|obj|mtl|xml|fcpxml|aepx|unity|prefab|meta|asset|mat|controller|anim|tscn|tres|godot|gd|shader|txt|md)$/.test(
      x,
    )
  )
    return ev(6, "내부 연결 미지원 · " + x + " / 경로·해시만 검사");
  if (f.size > 25000000) return ev(6, "25 MB 초과 텍스트 · 내부 구조 미검사");
  let t = await f.text();
  if (t.includes("\x00")) return ev(6, "바이너리 · 내부 미검사");
  let scan = (re, n = 1) => {
    for (let m of t.matchAll(re)) dep(m[n].trim());
  };
  if (/^(html?|svg|xml|aepx|fcpxml)$/.test(x)) {
    t = t.replace(/<!--[\s\S]*?-->/g, "");
    scan(/\b(?:src|href|poster|xlink:href|path|fileurl|filepath)\s*=\s*["']([^"']+)["']/gi);
    scan(/<(?:pathurl|path|fileurl)>([^<]+)</gi);
    for (let a of t.matchAll(/\bsrcset=["']([^"']+)/gi))
      for (let b of a[1].split(",")) dep(b.trim().split(/\s/)[0]);
    if (/\b(?:src|href)\s*=\s*[^"'\s]/i.test(t)) ev(5, "따옴표 없는 속성 · 직접 확인");
  }
  if (["css", "html", "htm", "svg"].includes(x)) {
    scan(/\burl\(\s*['"]?([^'")]+)['"]?\s*\)/gi);
    scan(/@import\s*["']([^"']+)["']/gi);
  }
  if (/^(js|mjs|jsx|ts|tsx|cjs|html?)$/.test(x)) {
    for (let m of t.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)) {
      if (/^(?:\.|\/|https?:)/.test(m[1])) dep(m[1]);
      else ev(5, "패키지 또는 별칭 · " + m[1]);
    }
    if (/\$\{|(?:fetch|import|require)\s*\(\s*[^"'\s]|['"]\s*\+/.test(t)) ev(5, "동적 경로 · 실행 시 확인");
    ev(5, "정적 참조만 추적 · 실행 시점 확인 필요");
  }
  if (/^(json|gltf)$/.test(x)) {
    let d = JSON.parse(t);
    if (d.blender_check === 1 && Array.isArray(d.records)) {
      for (let a of d.records) {
        if (a.outside) ev(5, "Blender 외부 · " + base(a.path));
        else dep(a.path);
        if (!a.exists) ev(5, "Blender 당시 미확인 · " + base(a.path));
      }
    } else {
      function visit(v) {
        if (typeof v === "string") {
          if (
            !v.startsWith("data:") &&
            (/^[^<>]*\.[a-z][a-z0-9]{0,7}(?:[?#].*)?$/i.test(v) || /^https?:/.test(v))
          )
            dep(v);
        } else if (v && typeof v === "object") Object.values(v).forEach(visit);
      }
      visit(d);
    }
  }
  if (x === "obj") scan(/^\s*mtllib\s+(.+)$/gim);
  if (x === "mtl") scan(/^\s*(?:map_\w+|bump|disp|decal|refl|norm)\s+(?:-\w+\s+[\d.\s-]+)?(.+)$/gim);
  if (/^(tscn|tres|godot|gd|shader)$/.test(x)) scan(/["'](res:\/\/[^"']+)["']/g);
  if (/^(unity|meta|prefab|asset|mat|controller|anim)$/.test(x)) {
    if (!/guid:|%YAML|fileFormatVersion:/.test(t)) return ev(6, "Unity 텍스트 직렬화 확인 불가");
    let ids = [...t.matchAll(/\bguid:\s*([a-f0-9]{32})/gi)].map((m) => m[1]);
    if (x === "meta") o.guid = ids.shift();
    o.refs = ids.filter((s) => !s.startsWith("0000000000000000"));
  }
  if (!o.events.some((v) => v.t === 1 || v.t === 2 || v.t === 7))
    ev(5, "지원 패턴에서 연결을 찾지 못함 · 내부 전체 검증 아님");
}
async function scan5(fs, append = false) {
  let list = append ? S.list.map((o) => ({ path: o.path, id: o.id, size: o.size, include: o.include })) : [],
    unzip = [];
  for (let f of fs) {
    if (ext(f.name) === "zip" && !f.webkitRelativePath && !f.path) {
      let z = await unpack(f);
      for (let [path, b] of Object.entries(z)) {
        let a = new File([b], base(path));
        a.path = path;
        unzip.push(a);
      }
    } else unzip.push(f);
  }
  for (let f of unzip) {
    let path = (f.path || f.webkitRelativePath || f.name).replaceAll("\\", "/");
    if (!validPath(path)) fail("상대경로를 확인하세요.");
    list.push({ id: asset(f), path, size: f.size, include: true });
  }
  let groups = Object.create(null),
    guid = new Map(),
    seen = new Map(),
    names = new Map(),
    paths = new Map(),
    similar = [];
  for (let [i, o] of list.entries()) {
    let p = o.path,
      f = A.get(o.id);
    o.events = [];
    o.cat = cat5(p);
    o.cache = cache5.test(p);
    o.sys = sys5.test(p);
    progress("검사 " + (i + 1) + " / " + list.length, i, list.length);
    let hasher = sha256.create();
    for (let j = 0; j < f.size; j += 4194304) {
      progress("해시 " + (i + 1) + " / " + list.length, i + j / f.size, list.length);
      hasher.update(new Uint8Array(await f.slice(j, j + 4194304).arrayBuffer()));
    }
    o.hash = Array.from(hasher.digest())
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
    if (f.size && seen.has(o.hash)) {
      let a = seen.get(o.hash);
      addIssue(o, 3, "SHA-256 동일 · " + a.path, a.id);
      addIssue(a, 3, "SHA-256 동일 · " + p, o.id);
    } else seen.set(o.hash, o);
    if (o.sys || o.cache) addIssue(o, 5, o.sys ? "시스템 파일 후보" : "재생성 캐시 후보");
    if (
      p.length > S.p.pathLimit ||
      split5(p).some(
        (x) =>
          /[<>:"|?*\x00-\x1f]|[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(x) ||
          new TextEncoder().encode(x).length > 255,
      )
    )
      addIssue(o, 4, "경로 길이 또는 호환 문자");
    for (let [dict, key] of [
      [paths, norm5(p)],
      [names, norm5(base(p))],
    ]) {
      let a = dict.get(key);
      if (a && key) {
        let reason =
          dict === names
            ? "이름 중복"
            : a.path === p
              ? "동일 경로"
              : a.path.normalize("NFC") === p.normalize("NFC")
                ? "자모 정규화 충돌"
                : "대소문자 충돌";
        addIssue(o, 4, reason + " · " + a.path);
        addIssue(a, 4, reason + " · " + p);
      }
      dict.set(key, o);
    }
    try {
      await inspect5(o, list);
    } catch (e) {
      addIssue(o, 6, "내부 파싱 실패 · 파일 상태와 형식을 확인하세요.");
    }
    if (o.guid) {
      if (guid.has(o.guid)) {
        addIssue(o, 4, "GUID 중복");
        addIssue(guid.get(o.guid), 4, "GUID 중복");
      }
      guid.set(o.guid, o);
    }
    if (o.imhash) {
      let a = similar.find(
        (a) => a.hash !== o.hash && a.imhash.split("").filter((v, i) => v !== o.imhash[i]).length < 5,
      );
      if (a) addIssue(o, 5, "유사 이미지 후보 · " + a.path, a.id);
      if (similar.length < 1200) similar.push(o);
    }
    let m = p.match(/^(.*?)(\d+)(\.\w+)$/);
    if (m && o.cat === "이미지") (groups[m[1] + "|" + m[3]] ??= []).push([+m[2], o]);
    if (i % 8 === 0) await tick();
  }
  for (let o of list) {
    if (/(^|\/)Assets\//.test(o.path) && !o.path.endsWith(".meta") && !paths.has(norm5(o.path + ".meta")))
      addIssue(o, 5, "Unity meta 누락 후보");
    for (let id of new Set(o.refs || [])) {
      let a = guid.get(id);
      addIssue(o, a ? 1 : 2, a ? "GUID 일치 · " + a.path : "선택 범위에 GUID 없음 · " + id, a?.id);
    }
  }
  for (let a of Object.values(groups)) {
    a.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < a.length; i++) {
      let [n, o] = a[i],
        [m, b] = a[i - 1];
      if (n > m + 1) addIssue(o, 4, "시퀀스 공백 후보 " + (m + 1) + "–" + (n - 1));
      if (b.w && o.w && (o.w !== b.w || o.h !== b.h)) addIssue(o, 4, "연속 이미지 해상도 다름");
    }
  }
  S.list = list;
  S.sel = list.find((o) => o.events.some((v) => v.t === 2))?.id || list[0]?.id;
}
