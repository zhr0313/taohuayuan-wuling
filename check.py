"""Reproduce the v1 offline release and validate the recording timeline."""
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import zipfile

root = Path(__file__).resolve().parent
title = '桃花源记·武陵春'
recording = root / 'recording'


def run(*commands):
    subprocess.run([sys.executable, '-B', *map(str,commands)], cwd=root, check=True)


run('build.py', 'game')
run('package.py')
page = (root / '成品' / (title+'.html')).read_bytes()
trace = json.loads((recording/'timeline.json').read_text(encoding='utf-8'))
if hashlib.sha256(page).hexdigest() != trace['sha']:
    raise SystemExit('新构建与 v1.0.0 实录使用的 HTML 不一致。若已主动修改代码，请重新录制并单独验收。')
assert (trace['count'], trace['fps'], trace['w'], trace['h']) == (6782,30,1920,1080)
assert [r[1] for r in trace['rows']] == list(range(21))
assert trace['trail']['found'] == 3 and not trace['trail']['abbreviated']
with zipfile.ZipFile(root / '成品' / (title+'-离线体验.zip')) as archive:
    assert len(archive.infolist()) == 13
    assert archive.read(title + '/' + title + '.html') == page
with tempfile.TemporaryDirectory() as folder:
    folder = Path(folder)
    shutil.copyfile(recording/'timeline.json', folder/'full.json')
    run('recording/package_walk.py','--trace',folder/'full','--dest',folder,'--plan')
    assert (folder/'full.srt').read_text(encoding='utf-8') == (recording/'wuling-spring.zh.srt').read_text(encoding='utf-8')
print('已匹配 v1.0.0 实录网页、13 个离线包文件、21 段原文、40 条字幕及 3 处留记。')
