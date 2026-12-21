from heads import *
def project(points,tris,w,h,wrap=False):
 # barycentric projection for attachment roots; thin forehead triangles get a nearest-depth fallback
 a=points[tris]
 lo=np.floor(a.min(1)[:,:2]).astype(int)
 hi=np.ceil(a.max(1)[:,:2]).astype(int)
 lo=np.maximum(lo,[0,0]);hi=np.minimum(hi,[w-1,h-1])
 size=np.maximum(0,hi-lo+1)
 count=size.prod(1)
 valid=(count<2400)
 count*=valid
 ids=np.repeat(np.arange(len(a)),count)
 loc=np.arange(len(ids))-np.repeat(np.cumsum(count)-count,count)
 x=lo[ids,0]+loc%size[ids,0];y=lo[ids,1]+loc//size[ids,0]
 v0,v1,v2=np.swapaxes(a[ids],0,1)
 v1=v1-v0;v2=v2-v0
 det=v1[:,0]*v2[:,1]-v1[:,1]*v2[:,0]
 s=x-v0[:,0];t=y-v0[:,1]
 with np.errstate(invalid='ignore',divide='ignore'):
  u=(s*v2[:,1]-t*v2[:,0])/det;b=(v1[:,0]*t-v1[:,1]*s)/det
  z=v0[:,2]+u*v1[:,2]+b*v2[:,2]
  mask=(u>=-.0001)&(b>=-.0001)&(u+b<=1.0001)&(abs(det)>1e-10)
 result=np.zeros((h,w))
 np.maximum.at(result,(y[mask],x[mask]),z[mask])
 for k in range(8):
  m=result>0
  if m.all():break
  avg=lambda a:sum(np.roll(a.astype(float),j,axis=i) for i in (0,1) for j in (-1,1))
  result=np.where(m,result,avg(result)/np.maximum(1,avg(m)))
 return result
def fields(P):
 n,m=104,49
 o=np.array([0.,.016,-.018])
 t=P-o
 r=np.linalg.norm(t,axis=1)
 az=np.arctan2(t[:,0],t[:,2]);el=np.arctan2(t[:,1],np.hypot(t[:,0],t[:,2]))
 A=np.stack([(az+np.pi)/(2*np.pi)*n,(el+.95)/(np.pi*.5+.95)*(m-1),r],1)
 idx=head.tris[np.ptp(A[head.tris,0],axis=1)<n*.5]
 cap=project(A,idx,n,m)
 aa,hh=np.meshgrid(np.arange(n)*2*np.pi/n-np.pi,np.arange(m)*(np.pi*.5+.95)/(m-1)-.95)
 # remove ear shapes from around the temples
 cap-=smooth(.9,1.54,np.abs(aa))*smooth(2.4,1.82,np.abs(aa))*smooth(.32,-.09,hh)*np.maximum(cap-.076,0.)
 cap[0]=cap[1];cap[-1]=cap[-2].mean()
 for _ in range(4):
  q=(2*cap+np.roll(cap,1,axis=1)+np.roll(cap,-1,axis=1)+np.vstack([cap[:1],cap[:-1]])+np.vstack([cap[1:],cap[-1:]]))/6
  cap=q*.75+np.maximum(q,cap)*.25
 # face in mm x [-82,82], y[-129,50]
 front=project((P+[.082,.129,0])*1000,head.tris,165,180)
 return np.concatenate([cap.flatten()*1000,front.flatten()])
if __name__=='__main__':
 desc=json.loads(P('src/faces.json').read_text());index=desc['index']
 a=bytearray(P('assets/faces.dat').read_bytes()[:index['A18'][0]+index['A18'][1]])
 from toolfit import tool_hand
 if len(a)%2:a.append(0)
 tool=intPos(tool_hand()-hand.eval(fingers(0)))
 index['hand_tool']=[len(a),tool.size,'<i2']
 a.extend(tool.tobytes())
 from pinch import pinch
 shape=intPos(pinch()-hand.eval(fingers(0)))
 index['hand_pinch']=[len(a),shape.size,'<i2']
 a.extend(shape.tobytes())
 for k in range(19):
  j,n,_=index['P'+str(k)]
  hp=np.frombuffer(a,dtype='<i2',offset=j,count=n).astype(float).reshape(-1,3)/125000
  f=fields(hp)
  if len(a)%2:a.append(0)
  index['field'+str(k)]=[len(a),len(f),'<u2']
  a.extend(np.round(np.maximum(f,0)*200).astype('<u2').tobytes())
  if k in [0,12,17]:
   cap=f[:104*49].reshape(49,104)
   print(k,cap.min(),cap.max(),cap[20,52])
 # Keep face fields together in the serialized v1 index. Offsets stay unchanged.
 for key in ('hand_tool','hand_pinch'):
  index[key]=index.pop(key)
 P('assets/faces.dat').write_bytes(a)
 P('src/faces.json').write_text(json.dumps(desc))
