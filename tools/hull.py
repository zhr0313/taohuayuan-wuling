"""A sparse convex sample from the hand rest pose and each authored finger pose."""
import numpy as np,json
from pathlib import Path
data=Path('assets/faces.dat').read_bytes();index=json.load(open('src/faces.json'))['index']
def read(name):
 i,n,t=index[name]
 return np.frombuffer(data,t,n,offset=i).astype(float).reshape((-1,3))/125000
select=set()
base=read('palm')
N=80
theta=1.9416*np.arange(N)
H=1-2*(np.arange(N)+.5)/N
R=np.sqrt(1-H*H)
vectors=np.column_stack((R*np.sin(theta),H,R*np.cos(theta)))
for i in [None,'curl','grip','hand_listen','hand_tool','hand_salute','hand_pinch']:
 p=base if i is None else base+read(i)
 # Exclude the lower arm inside the sleeve.
 visible=base[:,1]<-.0075
 pts=p@vectors.T
 pts[~visible]=-1
 select.update(pts.argmax(0).tolist())
 for level in [.025,.065,.102,.136,.168]:
  q=pts[:,::10].copy()
  q[abs(base[:,1]+level)>.016]=-1
  select.update(q.argmax(0).tolist())
Path('src/handHull.json').write_text(json.dumps(sorted(select),separators=(',',':')))
print('sample count',len(select))
