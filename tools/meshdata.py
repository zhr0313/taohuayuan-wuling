from pathlib import Path as P
import json,math
import numpy as np
meta=json.loads(P('src/faces.json').read_text())
buf=P('assets/faces.dat').read_bytes()
def arr(key,dim=3):
 k,n,d=meta['index'][key]
 x=np.frombuffer(buf,d,offset=k,count=n).reshape(-1,dim)
 return x.astype(float)/125 if d=='<i2' else x
def pts(i):return arr('P'+str(i))
uv=arr('faceUv',2)/65535
tri=arr('faceF').astype('i')
def out(i):
 a=pts(i)
 ex,ey,ez,h=np.array(meta['roles'][i][1])*1000
 print(i,*np.round([ex,ey,ez,h],3))
 for k,rows in meta['lids'].items():
  ix=rows[1]
  q=a[ix]-[ex,ey,ez]
  print(k,'x y z in mm')
  for v in np.round(q.T,2): print(' '.join('%5.2f'%x for x in v))
  r=np.sqrt(q[:,0]**2+q[:,1]**2+(q[:,2]+15.34)**2)
  print('gap',np.round(r-14.65,2))
 print('lip ctr',a[550].round(3))
 data=np.where((abs(a[:,0])<1.8)&(abs(a[:,1]-a[550,1])<13)&(a[:,2]>a[550,2]-22))[0]
 print('slice lip',' '.join(f'{k}:{a[k,1]:.1f},{a[k,2]:.1f}' for k in data))
if __name__=='__main__':out(17)
