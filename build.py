"""Bundle the game, worker and local media into a single offline HTML file."""
import argparse
import base64
from html import escape
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import zlib

from notices import attribution
from residents import pack

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / 'assets'
TITLE = '桃花源记·武陵春'


def bundle(module, fmt):
    # Let npm select the executable for the current system.
    cmd = ROOT / 'node_modules' / '.bin' / ('esbuild.cmd' if os.name == 'nt' else 'esbuild')
    if not cmd.is_file():
        raise SystemExit('请在仓库根目录先执行 npm ci')
    with TemporaryDirectory(dir=ROOT) as tmp:
        output = Path(tmp) / (module + '.js')
        subprocess.run([str(cmd), 'src/' + module + '.js', '--bundle', '--format=' + fmt,
                        '--minify', '--log-level=warning', '--outfile=' + str(output)],
                       cwd=ROOT, check=True)
        return output.read_text(encoding='utf-8')


def encode(blob):
    return base64.b64encode(blob).decode('ascii')


def voices(folder):
    tracks = {f.stem: encode(f.read_bytes()) for f in sorted(folder.glob('*.mp3'))}
    script = json.loads((folder / 'dialogue.json').read_text(encoding='utf-8'))
    if tracks.keys() != script.keys():
        raise ValueError(f'{folder.name} 的对白音轨及台词清单不一致')
    return tracks


def payload():
    heads, residents = pack((ASSETS / 'faces.dat').read_bytes())
    data = {'heads': encode(heads)}
    for name, filename in [('young', 'young.jpg'), ('old', 'old.jpg'), ('spring', 'spring.jpg'),
                           ('autumn', 'autumn.jpg'), ('cottages', 'cottages.z'), ('karst', 'karst.z'),
                           ('land', 'valley.z'), ('vista', 'vista.jpg')]:
        data[name] = encode((ASSETS / filename).read_bytes())
    data['elderRig'] = encode(zlib.compress((ASSETS / 'elder/shanweng.glb').read_bytes(), 6))
    data['residents'] = residents
    data['cameos'] = encode((ASSETS / 'company/cameos.jpg').read_bytes())
    data['tailor'] = bundle('tailor.worker', 'iife')
    data['dialogue'] = voices(ASSETS / 'elder')
    data['lines'] = voices(ASSETS / 'company')
    data['wild'] = {f.stem: encode(f.read_bytes()) for f in sorted(ASSETS.glob('*.mp3'))}
    if len(data['wild']) != 17:
        raise ValueError('assets/ 下应包含 17 段 MP3 环境声')
    return 'window.payload=' + json.dumps(data).replace('</script>', r'<\/script>') + ';'


def build():
    os.chdir(ROOT)
    script = bundle('game', 'esm')
    template = (ROOT / 'src/template.html').read_text(encoding='utf-8')
    notices = attribution()
    if template.count('@@NOTICES@@') != 1:
        raise ValueError('素材署名插入位置有误')
    html = (template.replace('@@NOTICES@@', escape(notices)) + payload()
            + script.replace('</script>', r'<\/script>') + '</script></body></html>')
    (ROOT / '素材与署名.txt').write_bytes(notices.encode('utf-8'))
    output = ROOT / (TITLE + '.html')
    output.write_bytes(html.encode('utf-8'))
    print(output.name, output.stat().st_size)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('target', nargs='?', choices=['game'], default='game')
    parser.parse_args()
    build()
