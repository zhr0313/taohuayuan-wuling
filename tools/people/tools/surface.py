"""3D mesh utilities for registering and baking a fixed UV atlas."""
from pathlib import Path
import ctypes as ct
import numpy as np,trimesh
from scipy import ndimage
from scipy.interpolate import RBFInterpolator
import os, subprocess, sys
def raster(v,f,w,h=None):
    if not h:h=w
    mac = sys.platform == 'darwin'
    path = Path('work/raster.dylib' if mac else 'work/raster.so')
    source = Path(__file__).with_name('raster.cpp')
    if not path.is_file() or path.stat().st_mtime < source.stat().st_mtime:
        link = ['-dynamiclib'] if mac else ['-fPIC','-shared']
        subprocess.run([os.environ.get('CXX','c++'),'-std=c++17','-O3',*link,str(source),'-o',str(path)],check=True)
    lib=ct.CDLL(str(path.resolve()))
    lib.raster.argtypes=[ct.c_int]*3+[ct.c_void_p]*5
    lib.raster.restype=None
    v=np.ascontiguousarray(v,dtype='f')
    f=np.ascontiguousarray(f,dtype='i')
    hit=np.full((h,w),-1,'i')
    bc=np.zeros((h,w,2),'f')
    z=np.full((h,w),-10000.,'f')
    lib.raster(w,h,len(f),*(a.ctypes.data for a in (v,f,hit,bc,z)))
    return z,hit,bc
def bary(f,hit,bc,var,mask=None):
    if mask is None:mask=hit>=0
    a,b,c=np.moveaxis(var[f[hit[mask]]],1,0)
    t=bc[mask]
    if a.ndim==1: return a + t[:,0]*(b-a)+t[:,1]*(c-a)
    return a+t[:,0:1]*(b-a)+t[:,1:]*(c-a)
def unit(x,axis=-1):
    return x/np.maximum(np.linalg.norm(x,axis=axis,keepdims=True),1e-9)
def smooth(a,b,x):
    w=np.clip((x-a)/(b-a),0.,1.)
    return w*w*(3-2*w)
def rows(mat):return np.ascontiguousarray(mat,'f')
def orient(v,angle):
    a=np.deg2rad(angle)
    return v@rows([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
def camera(v,angle,n=1024,scale=1):
    x,y,z=orient(v,angle).T
    return rows(np.stack([(x*scale+.5)*n-.5,(.5-y*scale)*n-.5,z],-1))
def normalized(v):
    lo=v.min(0);hi=v.max(0)
    return (v-(lo+hi)*.5)/(hi[1]-lo[1])
def sample(arr,u,v):
    import cv2
    a=np.ascontiguousarray(u,'f').reshape(-1)
    b=np.ascontiguousarray(v,'f').reshape(-1)
    if len(a)==0:return np.zeros((0,)+arr.shape[2:],dtype=arr.dtype)
    # OpenCV uses short coordinate pairs internally, so split into tiles.
    k=320
    count=(len(a)+k-1)//k*k
    x,y=(np.pad(t,(0,count-len(a)),mode='edge').reshape(-1,k) for t in [a,b])
    if len(x)>=32000:raise ValueError('split baking in smaller parts')
    return cv2.remap(arr,x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape((count,)+arr.shape[2:])[:len(a)].reshape(u.shape+arr.shape[2:])
