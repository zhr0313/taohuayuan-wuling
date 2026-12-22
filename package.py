"""Build and round-trip the standalone offline reading package."""
from zipfile import ZipFile, ZIP_DEFLATED
from pathlib import Path as P
from hashlib import sha256
from html import escape
from shutil import copyfile
import json

base = P(__file__).resolve().parent
release = base / "成品"
release.mkdir(exist_ok=True)
title = "桃花源记·武陵春"
html = title+".html"
shortcuts = {"忽逢桃林": "mist", "开篇回望": "upstream", "先看出洞": "cave", "桥上相逢": "bridge", "拜访村老": "elder", "寻访桃源人": "people",
             "溪畔浣衣": "wash", "童子追犬": "chase", "沿溪留记": "marks", "雾中寻路": "seek", "雨中渡口": "ford"}
doc = (base/html).read_text()
assert escape((base/"素材与署名.txt").read_text()) in doc
assert doc.endswith("</script></body></html>")
if not (release/html).exists() or (base/html).read_bytes()!=(release/html).read_bytes():
    copyfile(base/html, release/html)
files = [release/html, base/"体验说明.txt", base/"素材与署名.txt"]
for name, key in shortcuts.items():
    link = "./"+html+"#"+key
    p = release/(name+".html")
    p.write_text(f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{name} · {title}</title>
<style>body{{display:grid;place-content:center;min-height:96vh;background:#102721;color:#f9edc7;font:18px/2 serif;text-align:center}}a{{color:inherit;font-size:24px}}</style>
<a href="{link}">{name}　→</a><small>打开本地的《桃花源记》。请把此入口与主网页放在同一个文件夹里。</small>
<script>location.replace({json.dumps(link,ensure_ascii=False)})</script></html>""")
    files.append(p)
out = release/(title+"-离线体验.zip")
with ZipFile(out,"w",compression=ZIP_DEFLATED,compresslevel=6) as archive:
    for p in files:
        archive.write(p, title+"/"+p.name)
scratch = base/"test"/"release"
with ZipFile(out) as archive:
    assert archive.namelist()==[title+"/"+p.name for p in files]
    assert archive.testzip() is None
    archive.extractall(scratch)
    for p in files:
        assert (scratch/title/p.name).read_bytes()==p.read_bytes()
for p in (release/html,out):
    print(p.name,p.stat().st_size,sha256(p.read_bytes()).hexdigest())
