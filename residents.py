"""Merge the 18 fitted meshes with the MPFB vertex bank used by the worker."""
import base64
import json
from pathlib import Path
import struct
import zlib

ROOT = Path(__file__).resolve().parent
FOLDER = ROOT / 'assets' / 'company'


def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def pack(bank):
    vertices = bytearray(bank)
    index = json.loads((ROOT / 'src/faces.json').read_text(encoding='utf-8'))['index']
    flags = 0
    records = {}
    stride = 52 * 320 * 2
    guides = bytearray(stride * 18)
    for i in range(1, 19):
        name = f'p{i:02}'
        raw = (FOLDER / (name + '.shape')).read_bytes()
        data = json.loads((FOLDER / (name + '.json')).read_text(encoding='utf-8'))
        if data['source'] != 'TripoSG' or data['actor'] != i:
            raise ValueError(f'{name} 的角色编号或来源有误')
        flags |= 1 << i
        for label in ('P', 'field', 'A'):
            start, n, fmt = index[label + str(i)]
            size = n * (1 if fmt == '|u1' else 2)
            if size > len(raw) or start < 0 or start + size > len(bank):
                raise ValueError(f'{name} 的 {label} 记录越界')
            vertices[start:start+size] = raw[:size]
            raw = raw[size:]
        if len(raw) != stride:
            raise ValueError(f'{name} 的发际数据长度有误')
        guides[(i-1)*stride:i*stride] = raw
        records[i] = dict(data=data, scalp=encode(FOLDER / (name + '.crown')),
                          skin=encode(FOLDER / (name + '.jpg')),
                          hair=encode(FOLDER / (name + '-hair.jpg')))
    return zlib.compress(vertices + struct.pack('<I', flags) + guides, 6), records
