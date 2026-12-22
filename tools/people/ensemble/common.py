from pathlib import Path
import sys,json,os
import numpy as np
import cv2
from scipy import ndimage
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
sys.path.insert(0,'tools')
from surface import raster,bary,sample,smooth as S,unit,rows,orient
from compact import largest,reduce
import trimesh
np.set_printoptions(suppress=True,precision=2)
cv2.setNumThreads(3)
dst=Path('../..')
work=Path('work/company')
art=Path('art/company')
out=Path('work/rendered')
out.mkdir(exist_ok=True,parents=True)
kit=json.loads((dst/'src/faces.json').read_text())
raw=(dst/'assets/faces.dat').read_bytes()
def field(k):
    a,n,f=kit['index'][k]
    return np.frombuffer(raw,dtype=f,count=n,offset=a)
F=field('faceF').reshape(-1,3).astype('i')
def P(i):return field('P'+str(i)).reshape(-1,3).astype(float)/125.
def draw(v,f=F,ang=0,n=672,u=2,c=(0.,5.),bg=187,style='grey',extra=None):
    p=orient(v,ang)
    pp=p.copy()
    pp[:,:2]=(p[:,:2]-c)*[u,-u]+n/2
    z,hit,b=raster(pp,f,n)
    inside=hit>=0
    m=trimesh.Trimesh(vertices=p,faces=f,process=False)
    norm=bary(f,hit,b,np.array(m.vertex_normals,'f'))
    shade=np.clip(.52+.28*norm[:,2]+.36*norm[:,1]-.115*norm[:,0],.18,1.)
    canvas=np.ones((n,n,3),'f')*bg
    if extra is not None:canvas[inside]=extra(hit,b,inside,shade,norm)
    else:canvas[inside]=np.expand_dims(211*shade,1)
    return np.clip(canvas,0,255).astype('B')
def facemesh(i):
    a=json.loads((art/'landmarks.json').read_text())[str(i)]
    return np.array(a)
def G(v,w):return np.exp(-(v/w)**2)
def read(i):return cv2.imread(str(art/f'p{i:02}.png'))[:,:,::-1].astype('f')
def blend(a,b,t):
    if a.ndim>t.ndim:t=t[...,None]
    return a+(b-a)*t
def at(v,f=F,scale=3):
    a=v.copy()
    a[:,0]=a[:,0]*scale+384
    a[:,1]=384-a[:,1]*scale
    z=raster(a,f,768)[0]
    return lambda x,y:sample(z,x*scale+384,384-y*scale)
if __name__=='__main__':
    for i in (1,2,11,18):
        v=P(i)
        print(i,v.min(0),v.max(0),v[550],v[v[:,2].argmax()])
    for k,item in kit['lids'].items():
        print(k,item[1][::4],P(1)[item[1][::4]])
    a=np.hstack([draw(P(i),ang=ang,n=296,u=1.34,c=(0,0)) for i in [1,17,11] for ang in [0,65]])
    cv2.imwrite(str(work/'cage.jpg'),a)
