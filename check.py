"""Build and verify the offline book, fitted actors and both recording timelines."""
from base64 import b64decode
from pathlib import Path
import hashlib
import json
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import zipfile
import zlib

from residents import pack

root = Path(__file__).resolve().parent
title = '桃花源记·武陵春'
recording = root / 'recording'
assets = root / 'assets'


def run(*commands):
    subprocess.run([sys.executable, '-B', *map(str, commands)], cwd=root, check=True)


def load(file):
    return json.loads(file.read_text(encoding='utf-8'))


def verify_archive(page):
    with zipfile.ZipFile(root / '成品' / (title+'-离线体验.zip')) as archive:
        assert len(archive.namelist()) == len(set(archive.namelist())) == 14
        assert not archive.testzip()
        assert archive.read(f'{title}/{title}.html') == page
        for name in archive.namelist():
            folder, file = name.split('/')
            assert folder == title
            src = root / ('成品' if file.endswith('.html') else '.') / file
            assert src.read_bytes() == archive.read(name), file
        assert (title+'.html#people').encode() in archive.read(f'{title}/寻访桃源人.html')


def verify_people(page):
    text = page.decode('utf-8')
    marker = 'window.payload='
    payload, _ = json.JSONDecoder().raw_decode(text, text.index(marker) + len(marker))
    faces, people = pack((assets/'faces.dat').read_bytes())
    assert zlib.decompress(b64decode(payload['heads'])) == zlib.decompress(faces)
    assert b64decode(payload['cameos']) == (assets/'company/cameos.jpg').read_bytes()
    assert len(payload['residents']) == len(people) == 18
    for i, person in people.items():
        assert payload['residents'][str(i)] == person
        mesh = zlib.decompress(b64decode(person['scalp']))
        nv, nt = struct.unpack_from('<II', mesh)
        assert nt == person['data']['tris'] and len(mesh) == 8 + 14 * nv + 6 * nt
        assert max(struct.unpack_from('<' + str(nt * 3) + 'H', mesh, 8 + nv * 14)) < nv
    for layer in ['scalp', 'hair', 'skin']:
        assert len({p[layer] for p in people.values()}) == 18
    assert len({hashlib.sha256((assets/f'company/p{i:02}.shape').read_bytes()).digest() for i in people}) == 18
    elder = zlib.decompress(b64decode(payload['elderRig']))
    assert elder == (assets/'elder/shanweng.glb').read_bytes()
    manifest = json.loads(elder[20:20+struct.unpack_from('<I', elder, 12)[0]])
    assert len(manifest['skins'][0]['joints']) == 26
    assert len({v for m in manifest['meshes'] for v in m.get('extras', {}).get('targetNames', [])}) == 16
    for bank, folder, count in [('dialogue', 'elder', 10), ('lines', 'company', 19)]:
        lines = load(assets/folder/'dialogue.json')
        assert len(lines) == count and lines.keys() == payload[bank].keys()
        for key, cue in lines.items():
            assert b64decode(payload[bank][key]) == (assets/folder/(key+'.mp3')).read_bytes()
            if key == 'reply':
                # The player replies in first person. Do not animate the host's lips.
                assert folder == 'elder' and not cue['motion']
                continue
            assert cue['motion'] and len(cue['motion']) % 8 == 0
            assert abs(len(cue['motion']) / 480 - cue['duration']) < .1, key
    return load(assets/'company/dialogue.json'), load(assets/'elder/dialogue.json')


def verify_visits(sha, company, elder):
    reel = load(recording/'people.json')
    assert reel['sha'] == sha and [reel[k] for k in ['count','fps','w','h']] == [3480,30,1920,1080]
    shots = reel['chapters']
    entries = (recording/'people.zh.srt').read_text(encoding='utf-8').strip().split('\n\n')
    assert len(shots) == len(entries) == 20
    assert {s['person'] for s in shots} == set(range(19))
    assert {s['cue'] for s in shots} == set(company) | {'ask'}
    end = 0
    for i, (shot, entry) in enumerate(zip(shots, entries), 1):
        assert shot['start'] == end and end <= shot['speech'] < shot['end']
        number, times, quote = entry.splitlines()
        assert int(number) == i
        line = (company if shot['person'] else elder)[shot['cue']]
        assert quote == shot['role'] + '　' + line['text']
        h, m, s, ms = map(int, re.split('[:,]', times.split(' --> ')[0]))
        start = h * 3600 + m * 60 + s + ms / 1000
        assert abs(start - shot['speech'] / reel['fps']) <= .001
        assert start + line['duration'] <= shot['end'] / reel['fps']
        end = shot['end']
    assert end == reel['count']


def verify_walk(sha, elder):
    trace = load(recording/'timeline.json')
    if trace['sha'] != sha:
        raise SystemExit('新构建与全篇录像使用的 HTML 不一致。若已修改代码，请重新录制并核对时间线。')
    assert [trace[k] for k in ['fps','w','h']] == [30,1920,1080]
    assert [r[1] for r in trace['rows']] == list(range(21))
    assert trace['trail']['found'] == 3 and not trace['trail']['abbreviated']
    assert len(trace['speech']) == len(elder)
    assert {q['name'] for q in trace['speech']} == set(elder)
    for q in trace['speech']:
        assert q['start'] + elder[q['name']]['duration'] <= (q['end'] + 1) / trace['fps']
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        shutil.copyfile(recording/'timeline.json', folder/'full.json')
        run('recording/package_walk.py', '--trace', folder/'full', '--dest', folder, '--plan')
        assert (folder/'full.srt').read_bytes() == (recording/'wuling-spring.zh.srt').read_bytes()


if __name__ == '__main__':
    run('build.py', 'game')
    run('package.py')
    html = (root/'成品'/(title+'.html')).read_bytes()
    sha = hashlib.sha256(html).hexdigest()
    verify_archive(html)
    company, elder = verify_people(html)
    verify_visits(sha, company, elder)
    verify_walk(sha, elder)
    print('已核对 14 个离线包文件、19 人、20 场相遇、29 条对白、21 处原文、40 条原文字幕及 3 处留记。')
