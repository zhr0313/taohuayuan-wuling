"""Prepare the pinned TripoSG checkout in an isolated directory.
The CUDA-only mesh extraction utilities are optional here. We feed RGBA images
and evaluate the original decoders, then extract on the CPU in skimage."""
from pathlib import Path
import sys
from PIL import Image
import numpy as np
def condition(source,which='sg',amount=None):
    im=Image.open(source).convert("RGBA")
    a=np.asarray(im)[:,:,3]
    y,x=np.where(a>128)
    crop=im.crop((x.min(),y.min(),x.max()+1,y.max()+1))
    size=int(round(max(crop.size)/(amount or (1/1.2 if which=='sg' else .85))))
    bg=255 if which=='sg' else 127
    canvas=Image.new("RGB",(size,size),(bg,bg,bg))
    canvas.paste(crop,((size-crop.width)//2,(size-crop.height)//2),crop.getchannel('A'))
    return canvas
def patch(file,old,new):
    f=Path('work')/file
    s=f.read_text()
    if old in s:
        f.write_text(s.replace(old,new))
    elif new not in s: raise RuntimeError('Check pinned checkout for '+file)
def setup(which):
    if which=='sg':
        sys.path.insert(0,'work/TripoSG')
        patch('TripoSG/triposg/inference_utils.py','from diso import DiffDMC','## CUDA-only DiffDMC is replaced by skimage in tools/sg.py.')
