async function sample5() {
  let png = await blob(poster(1, false, 450, 600)),
    f = {
      "전시/index.html":
        '<link href="style.css" rel="stylesheet"><img src="작품/메인.png"><img src="작품/누락.png"><script src="run.js"></script>',
      "전시/style.css": 'body{background:url("작품/메인.png")} @import "https://example.org/web.css";',
      "전시/run.js": 'import "./util.js"; const frame = "./f/"+idx;',
      "전시/작품/메인.png": png,
      "전시/복사/사본.png": png,
      "전시/소품.obj": "mtllib display.mtl",
      "전시/display.mtl": "map_Kd 작품/없는재질.png",
      "전시/미검사.blend": "BLENDER",
      "전시/출력/렌더001.png": await blob(mascot()),
      "전시/출력/렌더003.png": await blob(mascot(2)),
      "전시/.DS_Store": "demo",
      "전시/비어있음.txt": "",
    };
  await scan5(
    Object.entries(f).map(([path, b]) => {
      let file = new File([b], base(path));
      file.path = path;
      return file;
    }),
  );
}
