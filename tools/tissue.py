"""Diffuse normal and optical thickness of the subdivided heads and hands.

Bakes the underlying geometry only. The animation rig rotates the lobe with
the surface. One signed normal offset + one unsigned thickness per vertex.
"""
from meshdata import P,meta,arr,buf,pts,json,np
from heads import head,hand,norm,smooth
from fields import project
import time,sys
def profile(p,part,samples=22):
 # Join duplicate UV vertices for the diffusion solve.
 _,first,indices=np.unique(part.pick,return_index=True,return_inverse=True)
 p=p[first]
 n=len(p)
 f=indices[part.tris]
 x,y,z=p.T
 p0,p1,p2=p[f].transpose((1,0,2))
 fn=norm(np.cross(p1-p0,p2-p0))
 e0=p1-p0;e1=p2-p0
 nv=norm(np.cross(e0,e1))
 normals=np.zeros_like(p,dtype=float)
 for k in range(3):
  e0=p[f[:,(k+1)%3]]-p[f[:,k]]
  e1=p[f[:,(k+2)%3]]-p[f[:,k]]
  a=np.arccos(np.clip(np.sum(norm(e0)*norm(e1),axis=1),-1,1))
  vi=f[:,k]
  for d in range(3):normals[:,d]+=np.bincount(vi,weights=nv[:,d]*a,minlength=n)
 normals=norm(normals)
 # Discrete diffusion on the one ring of this surface, never bleed across
 # the open lip, ear or eyelid. Broader than an individual wrinkle.
 s=f.ravel();t=np.roll(f,1,axis=1).ravel()
 w=np.exp(-np.sum((p[s]-p[t])**2,axis=1)/(2*4.3**2))
 w*=.21+.79*smooth(-.17,.69,np.sum(normals[s]*normals[t],axis=1))
 a=np.bincount(s,weights=w,minlength=n)
 def blur(field,count):
  for _ in range(count):
   for c in range(field.shape[1]):
    z=field[:,c]
    field[:,c]=(z*3+np.bincount(s,weights=w*z[t],minlength=n))/(a+3)
  return field
 wide=norm(blur(normals.copy(),5))
 disp=wide-normals
 # Reverse-facing surface depths across a hemisphere, in millimetres.
 # Exclude unrelated cavities using outward normals and visibility.
 thickness=np.zeros(n)
 energy=np.zeros(n)
 scale=.942;res=392
 for i in range(samples):
  q=1-2*(i+.5)/samples
  v=np.array([np.sqrt(1-q*q)*np.cos(i*2.399963),q,np.sqrt(1-q*q)*np.sin(i*2.399963)])
  across=norm(np.cross([0.,1.,0.],v))
  up=np.cross(v,across)
  coord=p@np.stack([across,up,v]).T
  coord[:,:2]=coord[:,:2]*scale+.5*(res-1)
  coord[:,2]+=213
  back=project(coord,f[fn@v<0],res,res)
  address=np.round(coord[:,:2]).astype(int).clip(0,res-1)
  depth=coord[:,2]-back[address[:,1],address[:,0]]
  out=normals@v
  weight=smooth(.18,.95,out)
  rays=np.clip(depth,.57,79)
  tr=np.exp(-rays/5.7)
  tr[depth<-.16]=0
  thickness+=weight*tr
  energy+=weight
 tran=thickness/np.maximum(.22,energy)
 tran=blur(tran[:,None],2)[:,0]
 if part is head:
  # The subconjunctival surface is not exposed to sunlight.
  eye=smooth(24,12,np.abs(y))*smooth(27,12,np.abs(np.abs(x)-30))*smooth(44,69,z)
  tran*=1-.842*eye
 # 2 signed octaves of precision, scaling to 0.6 in each direction.
 packed=np.column_stack([np.clip(disp,-.588,.588)*211+128,255*np.clip(tran,0,1)])
 return np.rint(packed[indices]).astype('u1')
def bake():
 start=time.time()
 b=bytearray(buf)
 def store(key,p,part,samples):
  data=profile(p,part,samples)
  index=meta['index']
  size=data.size
  if key not in index:
    b.extend(bytes((-len(b))%4));index[key]=[len(b),size,'|u1']
  pos,n,fmt=index[key]
  assert n==size
  b[pos:pos+n]=data.tobytes()
  print(key,'thin',np.round(np.percentile(data[:,3],[10,50,90,98,100]),2),flush=True)
 for i in (list(map(int,sys.argv[1:])) or list(range(len(meta['roles'])))):
   store('SS'+str(i),pts(i),head,26)
 store('SSPalm',arr('palm'),hand,20)
 P('assets/faces.dat').write_bytes(b)
 P('src/faces.json').write_text(json.dumps(meta,separators=(',',':')))
 print('geometry',len(b),'sec',round(time.time()-start,2))
if __name__=='__main__':bake()

