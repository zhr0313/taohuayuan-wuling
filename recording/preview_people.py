"""Extract the README's character GIFs from the WebGL recordings."""
from pathlib import Path
import argparse
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('reel', type=Path, nargs='?', default=Path('成品/武陵春·寻访桃源人·实机.mp4'))
parser.add_argument('--cinema', type=Path, help='Also update the four wide shots from the full film')
args = parser.parse_args()
out = Path('previews')
out.mkdir(exist_ok=True)


def extract(source, name, start, length, scale):
    dest = out / f'{name}.gif'
    graph = ('fps=12,scale=416:234:flags=lanczos,split[x][y];'
             '[x]palettegen=max_colors=256:stats_mode=full[p];'
             f'[y][p]paletteuse=dither=bayer:bayer_scale={scale}:diff_mode=rectangle')
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', str(start), '-t', str(length),
                    '-i', source, '-an', '-vf', graph, '-loop', '0', dest], check=True)
    print(dest, dest.stat().st_size)


for person, at in [('boy', 21.40), ('flower', 29.27), ('silk', 46.16), ('elder', 67.86)]:
    extract(args.reel, 'people-' + person, at, 4.14, 3)

if args.cinema:
    for scene, at, duration in [('bridge-meeting', 66.50, 4.50), ('village-life', 76.20, 4.15),
                                ('village-welcome', 97.25, 4.55), ('family-table', 115.40, 4.90)]:
        extract(args.cinema, scene, at, duration, 4)
