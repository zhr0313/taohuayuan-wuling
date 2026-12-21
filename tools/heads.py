from shape import *
import struct,zlib
from functools import partial
norm=lambda x: x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-10)
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
def idx_remap(values):
 k,rev=np.unique(values.ravel(),return_inverse=True)
 return k,rev.reshape(values.shape)
F=np.array(groups['body'],dtype=np.int32)
class Subd:
 """One step of Catmull-Clark, including independently averaged texture seams."""
 def __init__(self,faces):
  self.faces=f=faces;self.n=n=f.max()+1
  e=np.stack([f,np.roll(f,-1,axis=1)],-1)
  edges=np.sort(e,axis=-1).reshape(-1,2)
  k,j,count=np.unique(edges,axis=0,return_inverse=True,return_counts=True)
  j=j.reshape(f.shape)
  self.m=m=len(k);self.k=k;self.j=j
  self.count=count
  self.deg=np.bincount(f.ravel()).astype(float)
  self.bd=np.zeros(n,dtype=bool)
  self.bd[k[count==1]]=True
  self.next=np.stack([f,n+j,np.tile(np.arange(len(f))[:,None]+n+m,(1,4)),n+np.roll(j,1,axis=1)],-1).reshape(-1,4)
 def apply(self,x):
  f,k,j,n,m=self.faces,self.k,self.j,self.n,self.m
  center=x[f].mean(1)
  ends=x[k].sum(1)
  edges=ends.copy()
  for i in range(4):np.add.at(edges,j[:,i],center)
  edges*=.25
  edges[self.count==1]=.5*ends[self.count==1]
  vs=np.zeros_like(x)
  for i in range(4):np.add.at(vs,f[:,i],center+ends[j[:,i]])
  vs=(vs/self.deg[:,None]+(self.deg[:,None]-3)*x)/self.deg[:,None]
  vs[self.bd]=x[self.bd]
  return np.vstack([vs,edges,center])
class Part:
 def __init__(self,keep):
  q=F[np.all(keep[F[:,:,0]],axis=1)]
  self.id,t=idx_remap(q[:,:,0]);tuv,u=idx_remap(q[:,:,1])
  self.sub=Subd(t);su=Subd(u)
  pairs,f=np.unique(np.stack([self.sub.next.ravel(),su.next.ravel()],1),axis=0,return_inverse=True)
  self.pick=pairs[:,0];self.uv=su.apply(uv[tuv])[pairs[:,1]]
  self.tris=f.reshape(-1,4)[:,[0,1,2,0,2,3]].reshape(-1,3)
  self.parts=np.unique(np.stack([t.ravel(),u.ravel()],1),axis=0)
 def eval(self,p):return self.sub.apply(p[self.id])[self.pick]
def localized(p):
 # eye level as a common pivot, anatomically aligned eye separation and actual jaw profile preserved
 c=(joint(p,'l-eye')+joint(p,'r-eye'))/2
 return p-c+[0.,0.,.071]
young=base+macro('male-young')
rest=localized(young)
X,Y,Z=rest.T
head=Part((Y>-.197)&(np.abs(X)<.117))
print('head fit',len(head.id),len(head.pick),len(head.tris),'UV',head.uv.min(0),head.uv.max(0))
def expr(k):return target('expression/units/asian/'+k)
def both(name):
 folder=name.split('-')[0]
 folder={'eye':'eyes'}.get(folder,folder)
 return sum(target(folder+'/'+s+'-'+name) for s in ['l','r'])
def shape(sex,t,features,bulk=0,brawn=0):
 def mix(a):
  p=macro(sex+'-'+a)
  return p+abs(bulk)*(macro(sex+'-'+a,'max' if bulk>0 else 'min')-p)+abs(brawn)*(macro(sex+'-'+a,'average','max' if brawn>0 else 'min')-p)
 p=base+(1-abs(t))*mix('young')+abs(t)*mix('child' if t<0 else 'old')
 for name,v in features.items():
  folder=name.split('-')[0]
  if folder in ['cheek','eye']:p+=v*both(name)
  else:p+=v*target(folder+'/'+name)
 p=localized(p)
 # neck tucked inside the collar
 x,y,z=p.T
 back=smooth(-.114,-.168,y)
 z[:]+=back*(-.012-z)*.29
 p[:,0]=x*(1-back*(1-np.minimum(1,.056/np.maximum(.0005,np.abs(x)))))
 p[:,2]=z*(1-back*(1-np.minimum(1,.064/np.maximum(.0005,np.abs(z)))))
 p[:,1]=np.maximum(y,-.174)
 return p
def profile(name,sex,age,weight,muscle,settings):
 profiles.append((name,shape(sex,age,{k:float(v) for f in settings.split() for k,v in [f.split(':')]},weight,muscle)))
profiles=[]
profile('village elder','male',.94,-.02,-.13,'head-age-incr:.5 cheek-bones-incr:.24 nose-curve-convex:.15 mouth-angles-up:.19')
profile('weaver','female',.12,-.1,.1,'head-oval:.38 cheek-volume-incr:.4 nose-point-up:.22 mouth-angles-up:.48 eye-scale-incr:.26 chin-width-decr:.32')
profile('son','male',.27,.16,.3,'head-square:.8 nose-scale-depth-incr:.46 chin-width-incr:.6 eye-height2-decr:.19 cheek-bones-incr:.5 mouth-angles-up:.37')
profile('hostess','female',.55,.35,0,'head-round:.66 cheek-bones-incr:.6 nose-width1-incr:.5 chin-height-decr:.3 mouth-laugh-lines-in:.45 mouth-angles-up:.53')
profile('guest','male',.66,-.14,-.26,'head-rectangular:.58 nose-hump-incr:.39 eye-bag-incr:.34 cheek-volume-decr:.23 chin-width-decr:.45')
profile('prefect','male',.58,.69,.01,'head-square:.82 head-fat-incr:.25 nose-volume-incr:.53 chin-bones-incr:.6 eye-height1-decr:.19 mouth-scale-horiz-incr:.21')
profile('guard-east','male',.13,-.17,.62,'head-diamond:.6 nose-greek-incr:.3 chin-width-incr:.45 cheek-bones-incr:.55 mouth-scale-horiz-decr:.25')
profile('guard-west','male',.33,.23,.51,'head-rectangular:.59 head-fat-incr:.41 cheek-volume-incr:.36 nose-width2-incr:.45 chin-width-incr:.84')
profile('scholar','male',.74,-.42,.1,'head-oval:.64 cheek-bones-incr:.45 nose-hump-incr:.35 nose-point-down:.39 chin-prominent-incr:.24 eye-bag-incr:.24')
profile('traveller','male',.41,-.3,.45,'head-triangular:.47 nose-point-width-incr:.67 mouth-scale-horiz-incr:.34 chin-width-incr:.15')
profile('guide','male',.18,-.2,.1,'head-round:.75 mouth-angles-up:.23 cheek-volume-incr:.64 nose-point-up:.29 nose-base-up:.21')
profile('boy','male',-.92,.16,0,'head-round:.64 eye-scale-incr:.36 mouth-angles-up:.66 cheek-volume-incr:.46')
profile('girl','female',-.97,.16,0,'head-round:.51 eye-scale-incr:.47 chin-width-decr:.22 cheek-volume-incr:.54 mouth-angles-up:.49')
profile('gatherer','female',.32,.11,.12,'head-diamond:.7 nose-scale-depth-incr:.42 chin-width-decr:.6 mouth-angles-up:.31 cheek-bones-incr:.36 eye-epicanthus-out:.4')
profile('woodman','male',.5,-.12,.4,'head-square:.6 mouth-scale-horiz-incr:.36 nose-volume-incr:.57 chin-prominent-incr:.31 eye-bag-incr:.26')
profile('farmer','male',.61,-.29,.24,'head-rectangular:.82 cheek-bones-incr:.67 nose-width3-incr:.6 chin-prominent-incr:.17 mouth-angles-up:.2')
profile('picker','female',-.13,-.11,0,'head-round:.4 nose-point-up:.3 mouth-angles-up:.42 eye-corner2-up:.24 cheek-volume-incr:.29')
profile('bridge','male',.45,.14,.44,'head-square:.48 cheek-bones-incr:.74 chin-bones-incr:.23 chin-width-incr:.41 nose-volume-incr:.25 nose-width2-incr:.43 mouth-scale-horiz-incr:.34 mouth-angles-up:.23')
profile('grandmother','female',.98,.33,-.18,'head-round:.55 cheek-volume-incr:.22 chin-height-decr:.25 nose-point-down:.24 mouth-angles-up:.62')
O=joint(young,'l-hand')
J=np.array([[joint(young,'l-finger-%d-%d'%(i,j))-O for j in range(1,5)]for i in range(1,6)])
down=norm(.5*(J[2,0]+J[3,0]));right=norm(np.cross(J[1,0]-J[4,0],down));forward=np.cross(right,-down)
M=np.array([right,-down,forward]).T
J=J@M
local=(young-O)@M
x,y,z=local.T
hand=Part((y<.092)&(abs(x)<.14)&(abs(z)<.14))
print('hand',len(hand.id),'UV',hand.uv.min(0),hand.uv.max(0))
def fingers(strength,debug=False,pose=None):
 """Orient the 15 phalanges, independent of the splay of the hand in rest pose.
 Positive strength moves through a relaxed cascade to a closed basket grip."""
 wt=json.load(open(DATA/'rigs/standard/weights.default.json'))['weights']
 new=local.copy()
 def turn(a,b):
  a=norm(a);b=norm(b)
  x,y,z=np.cross(a,b)
  k=np.array([[0.,-z,y],[z,0.,-x],[-y,x,0.]])
  return np.eye(3)+k+(k@k)/(1+np.dot(a,b))
 def vec(deg,v):
  t=np.radians(deg)
  return [-np.sin(t),-np.cos(t),v]
 for i in range(5):
  P=J[i]
  if i:
   # Index leads, ring and little fingers wrap progressively nearer the palm.
   angle=np.array([[5,10,15],[6,12,16],[8,14,19],[9,16,23]][i-1],float)
   relaxed=np.array([[11,26,36],[15,34,46],[19,42,53],[24,49,61]][i-1],float)
   grasp=np.array([[43,107,157],[40,111,170],[44,113,170],[49,111,168]][i-1],float)
   if strength<.5:angles=angle+2*strength*(relaxed-angle)
   else:angles=relaxed+2*(strength-.5)*(grasp-relaxed)
   if pose=='salute':
    angles=np.array([[75,154,204],[78,159,211],[82,164,215],[83,158,202]][i-1])
   if pose=='listen':
    angles=np.array([[5,11,19],[16,36,48],[23,49,62],[28,56,79]][i-1])
   if pose=='cup':
    angles=np.array([[18,36,52],[22,45,61],[26,55,70],[29,56,72]][i-1])
   targets=[vec(deg,slope) for deg,slope in zip(angles,[[-.099,-.036,-.001],[.014,.011,.008],[-.042,-.013,-.004],[-.092,-.063,-.02]][i-1])]
  else:
   light=[[-.47,-.64,.67],[-.42,-.84,.28],[-.17,-.98,.028]]
   tight=[[-.75,-.55,.46],[-.73,-.68,.008],[.14,-.82,-.52]]
   targets=np.array(light)+(np.array(tight)-np.array(light))*(strength**1.6)
   if pose=='salute':
    targets=[[-.64,-.73,.27],[-.88,-.58,-.112],[-.31,-.39,-.85]]
   if pose=='listen':
    targets=[[-.51,-.65,.66],[-.46,-.84,.189],[-.16,-.98,-.008]]
   if pose=='cup':
    targets=[[-.394,-.696,.624],[-.426,-.886,.114],[-.452,-.895,-.031]]
  current=P[0].copy()
  chain=[current.copy()]
  prior=np.eye(3)
  for j in range(3):
   src=P[j+1]-P[j]
   R=turn(prior@src,targets[j])@prior
   splat=np.array(wt['finger%d-%d.L'%(i+1,j+1)]);ids=splat[:,0].astype(int)
   p=local[ids]
   new[ids]+=((p-P[j])@R.T+current-p)*splat[:,1:]
   current=current+R@src;chain.append(current)
   prior=R
  if debug:print(i,np.array(chain).round(3))
 return new
def intPos(p):return np.round(np.clip(p*125000,-32767,32767)).astype('<i2')
def normal(p,f):
 a,b,c=p[f].transpose(1,0,2)
 n=np.cross(b-a,c-a);N=np.zeros_like(p)
 for col in f.T:np.add.at(N,col,n)
 return norm(N)
def ambient(p,part):
 # low-frequency local self-occlusion in folds, along the nose, under the jaw and around ears
 x,y,z=p.T
 N=normal(p,part.tris);oc=np.zeros(len(p));w=oc.copy()
 for i in range(48):
  angle=i*2.39996322;h=(i+.5)/24-1
  view=np.array([np.sqrt(1-h*h)*np.cos(angle),h,np.sqrt(1-h*h)*np.sin(angle)])
  right=norm(np.cross(view,[0,1,0]));up=np.cross(right,view)
  grid=(np.floor(p@np.stack([right,up]).T*220+64)).astype(int)
  idx=grid[:,0]+128*grid[:,1]
  zbuffer=np.full(128*128,-1.)
  d=p@view;np.maximum.at(zbuffer,idx,d)
  a=np.maximum(0,N@view)
  oc+=a*smooth(.0038,.009,zbuffer[idx]-d)
  w+=a
 oc/=np.maximum(.15,w)
 a,b=part.tris[:,0],part.tris[:,1]
 for _ in range(4):
  s=oc*3;w=np.ones(len(p))*3
  for i in range(3):
   a,b=part.tris[:,i],part.tris[:,i-1]
   np.add.at(s,a,oc[b]);np.add.at(w,a,1)
  oc=s/w
 return np.clip(1-1.24*oc,.26,1)
def write():
 data=io.BytesIO();desc={}
 def add(name,a):
  a=np.ascontiguousarray(a)
  if data.tell()%4:data.write(b'\0'*(4-data.tell()%4))
  desc[name]=[data.tell(),a.size,a.dtype.str]
  data.write(a.tobytes())
 for k,part in [('face',head),('hand',hand)]:
  add(k+'Uv',np.round(part.uv*65535).astype('<u2'));add(k+'F',part.tris.astype('<u2'))
 hp=hand.eval(fingers(0))
 add('palm',intPos(hp));add('curl',intPos(hand.eval(fingers(.5))-hp));add('grip',intPos(hand.eval(fingers(1.))-hp));add('palmAO',(ambient(hp,hand)*255).astype('u1'))
 for pose in ['salute','listen','cup']:
  add('hand_'+pose,intPos(hand.eval(fingers(.5,pose=pose))-hp))
 for name,d in [
   ('shut',expr('eye-left-closure')+expr('eye-right-closure')),
   ('listen',expr('eyebrows-left-inner-up')+expr('eyebrows-right-inner-up')),
   ('warm',expr('mouth-corner-puller')*.54+(expr('eye-left-slit')+expr('eye-right-slit'))*.078),
   ('speak',expr('mouth-open')*.17+expr('mouth-parling')*.44)
 ]:
  add(name,intPos(head.eval(d)))
 meta=[]
 for k,(name,p) in enumerate(profiles):
  hp=head.eval(p)
  # proportional width of eye opening. The midpoints refer to the inner edges of the lids.
  hi,lo=p[13352],p[13370]
  cen=(hi+lo)*.5
  ey=[float(x) for x in [cen[0],cen[1],cen[2],hi[1]-lo[1]]]
  meta.append([name,ey])
  add(f'P{k}',intPos(hp))
  add(f'A{k}',(ambient(hp,head)*255).astype('u1'))
  print(k,name, np.round(np.array(ey)*1000,1),np.round(hp[:,1].max()*1000,1))
 from lids import edges
 P('assets/faces.dat').write_bytes(data.getvalue())
 P('src/faces.json').write_text(json.dumps(dict(index=desc,roles=meta,lids=edges(head,rest)),ensure_ascii=False))
if __name__=='__main__':write()
