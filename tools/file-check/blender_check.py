"""Blender 텍스트 편집기에서 실행. 저장한 .blend 옆에 새 JSON만 작성."""
import bpy, pathlib, json, time, os
if not bpy.data.filepath:
    raise RuntimeError("먼저 .blend 파일을 저장하세요.")
src = pathlib.Path(bpy.data.filepath)
records = []
for name in ("images", "libraries", "movieclips", "sounds", "fonts", "cache_files", "volumes"):
    for obj in getattr(bpy.data, name, []):
        path = getattr(obj, "filepath", "")
        if not path or path == "<builtin>" or getattr(obj, "packed_file", None):
            continue
        absolute = pathlib.Path(bpy.path.abspath(path, library=getattr(obj,"library",None)))
        try:
            rel = os.path.relpath(absolute, src.parent).replace("\\","/")
        except ValueError:
            rel = "../" + absolute.name
        records.append({"kind":name, "path":rel if not rel.startswith("../") else "../"+absolute.name, "exists":absolute.is_file(), "outside":rel.startswith("../")})
out = src.with_name(src.stem + "_links_" + str(time.time_ns()) + ".json")
with out.open("x", encoding="utf8") as fp:
    json.dump({"blender_check":1,"source":src.name,"records":records},fp,ensure_ascii=False,indent=2)
print("검사 결과", out.name)

