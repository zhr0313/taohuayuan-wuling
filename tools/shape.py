"""Extract a consistently indexed MPFB2 head, hand and blendshape basis, in metres (+Y up)."""
from pathlib import Path as P
import io,gzip,json,math,warnings
from functools import lru_cache
import numpy as np
import os
DATA=P(os.environ.get('MPFB_DATA','inputs/mpfb2/src/mpfb/data'))
groups={}
xyz=[];uv=[]
for line in (DATA/'3dobjs/base.obj').read_text().splitlines():
 if line.startswith('v '):xyz.append(list(map(float,line.split()[1:4])))
 if line.startswith('vt '):uv.append(list(map(float,line.split()[1:3])))
 if line.startswith('g '):g=line.split()[1];groups[g]=[]
 if line.startswith('f '):groups[g].append([[int(k)-1 for k in tok.split('/')[:2]] for tok in line.split()[1:]])
base=np.array(xyz)/10
uv=np.array(uv)
def joint(x,n):return x[np.unique(np.array(groups['joint-'+n])[:,:,0])].mean(axis=0)
@lru_cache(None)
def target(name):
 path=DATA/'targets'/(name+'.target.gz')
 a=np.zeros_like(base)
 with warnings.catch_warnings():
  warnings.simplefilter("ignore")
  entries=np.loadtxt(path)
 if entries.size:
  q=entries.reshape((-1,4));a[q[:,0].astype(int)]=q[:,1:]/10
 return a
@lru_cache(None)
def macro(agesex,weight='average',muscle='average'):
 return target('macrodetails/asian-'+agesex)+target('macrodetails/universal-'+agesex+'-'+muscle+'muscle-'+weight+'weight')
if __name__=='__main__':
 print('N',len(base),len(uv),len(groups['body']),{len(f) for f in groups['body']})
 for n in ['male-young','female-young','male-old','female-child']:
  x=base+macro(n)
  e=joint(x,'l-eye')
  print(n,e,x[:13380,1].min(),x[:13380,1].max(),x[0]-e)
  if n=='male-young':
   print([(k,(joint(x,k[6:])-joint(x,'l-hand')).round(3)) for k in groups if k.startswith('joint-l-finger')])
   print('head',joint(x,'head')-e,'lid',joint(x,'l-upperlid')-e,joint(x,'l-lowerlid')-e)
   print('hand',joint(x,'l-hand'),joint(x,'l-hand-2'),joint(x,'l-hand-3'))
 for k in ['eye-left-closure','eye-right-closure','mouth-corner-puller','mouth-parling','mouth-open','mouth-elevation']:
  off=target('expression/units/asian/'+k)
  jj=np.where(np.linalg.norm(off,axis=1)>.001)[0]
  print(k,off.min(0),off.max(0),len(jj))
