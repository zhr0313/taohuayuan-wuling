from heads import *
from pathlib import Path
import sys
# Fit a second, live grip to a round handle, independent of the salute / relaxed hand.
# Directions are the three segments of each digit, from the base out.
def rig(i):
 wt=json.load(open(DATA/'rigs/standard/weights.default.json'))['weights']
 weights=np.zeros((len(local),3))
 for j in range(3):
  splat=np.array(wt['finger%d-%d.L'%(i+1,j+1)]);weights[splat[:,0].astype(int),j]=splat[:,1]
 return weights
def turn(a,b):
 a=norm(a);b=norm(b)
 x,y,z=np.cross(a,b)
 k=np.array([[0.,-z,y],[z,0.,-x],[-y,x,0.]])
 return np.eye(3)+k+(k@k)/(1+np.dot(a,b))
def directions(i,params):
 if not i:
  v=np.array(params)
  return [[-.75,-.55,v[0]],[-.73,-.68,v[1]],[v[2],-.82,v[3]]]
 angles=np.deg2rad(params)
 return np.stack([-np.sin(angles),-np.cos(angles),[[-.099,-.036,-.001],[.014,.011,.008],[-.042,-.013,-.004],[-.092,-.063,-.02]][i-1]],1)
def limb(i):
 weights=rig(i)
 use=np.empty_like(weights[:,0],bool);use[:]=False
 use[hand.id]=True
 subset=np.where((weights.sum(1)>.0001)&use)[0]
 w=weights[subset]
 base=local[subset]*1000
 joints=J[i]*1000
 def cloud(theta):
  targets=directions(i,theta)
  current=joints[0].copy()
  R=np.eye(3)
  result=base.copy()
  for j in range(3):
   src=joints[j+1]-joints[j]
   R=turn(R@src,targets[j])@R
   result+=((base-joints[j])@R.T+current-base)*w[:,j:j+1]
   current=current+R@src
  return result
 return subset,cloud
def radial(pts,dx=32.2,dy=94,sx=.042,sy=.119):
 x,y,z=pts.T
 return np.hypot(x+dx+sx*z,y+dy+sy*z)
def stats(pts):
 z=pts[:,2]
 return np.round([radial(pts[(z>=q)&(z<=q+8)]).min(initial=99) for q in np.arange(-43,43,8)],1)
def prep():
 rng=np.random.default_rng(11)
 start=[[.446,.001,.034,-.63],[41,107,160],[40,112,171],[41,103,163],[34,73,133]]
 shapes=[]
 for i,theta in enumerate(start):
  ids,cloud=limb(i)
  def objective(t):
   pts=cloud(t);dist=radial(pts)
   dif=np.maximum(0,12.28-dist)
   if i:
    p=np.array([dist[np.clip(pts[:,0]>-20,0,1).astype(bool)].min(),dist[(pts[:,0]<-20)&(pts[:,0]>-40)].min(initial=30),dist[pts[:,0]<-40].min(initial=40)])
    clipped=np.maximum(0,np.diff(t)-87)
    ang=np.sum(clipped**2)*.025
    pen=np.sum(np.square((t-np.asarray(theta))/30))*.65
   else:
    p=np.array([dist.min()]);ang=0
    pen=np.sum(np.square((t-np.asarray(theta))/.24))*.29
    # Keep the thumb on the outside of the bent forefinger.
    pen+=np.mean(np.maximum(0,-pts[:,1]-97)**2)*.046
   return np.mean(np.minimum(8,np.maximum(0,p-13.1))**2)*.23+dif.max(initial=0)**2*1.33+np.sum(dif*dif)*.08+pen+ang
  best=np.array(theta);loss=objective(best)
  print(i,len(ids),round(loss,2),stats(cloud(best)))
  for j in range(1300):
   attempt=best+rng.normal(size=len(theta))*(6 if i else .113)*np.exp(-j/680)
   score=objective(attempt)
   if score<loss:loss=score;best=attempt
  print('  fit',best.round(4),round(loss,2),stats(cloud(best)))
  shapes.append(best.tolist())
 Path('tools/grip.json').write_text(json.dumps(shapes))
def tool_hand():
 q=local.copy()
 for i,theta in enumerate(json.loads(Path('tools/grip.json').read_text())):
  indices,cloud=limb(i)
  q[indices]+=cloud(theta)*.001-local[indices]
 return hand.eval(q)
if __name__=='__main__':
 if not sys.argv[1:]:prep()
 q=tool_hand()*1000
 print('minimum radius mm',stats(q))
