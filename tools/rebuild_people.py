"""Regenerate the final character meshes, expression channels and rig data."""
from pathlib import Path
import os
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
if __name__ == '__main__':
    location = Path(os.environ.get('MPFB_DATA', ROOT / 'inputs/mpfb2/src/mpfb/data')).resolve()
    if not (location/'3dobjs/base.obj').is_file():
        raise SystemExit('请让 MPFB_DATA 指向 MPFB2 的 src/mpfb/data 目录。')
    env = {**os.environ, 'MPFB_DATA': str(location)}
    for module in ('heads', 'fields', 'sculpt', 'expressions', 'tissue', 'seams', 'hull'):
        print('Building', module, flush=True)
        subprocess.run([sys.executable, '-B', ROOT/'tools'/(module+'.py')], cwd=ROOT, env=env, check=True)
