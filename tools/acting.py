from motion import *
def normalize(d):return d/np.maximum(1e-8,np.linalg.norm(d,axis=-1,keepdims=True))
def orientation(x,y):
 xx=normalize(x)
 z=normalize(np.cross(xx,y));yy=np.cross(z,xx)
 return np.stack([xx,yy,z],axis=2)
def perform(T):
 p=load(T)
 diff=p['lclavicle']-p['rclavicle']
 up=p['thorax']-p['root']
 basis=orientation(diff,up)
 def local(d):return np.einsum('nij,ni->nj',basis,d)
 def span(a):return a-np.mean(a)
 turn=np.unwrap(np.arctan2(-diff[:,2],diff[:,0]))
 yaw=turn-np.median(turn)
 waist=p['lhipjoint']-p['rhipjoint']
 shift=local(p['root']-.5*(p['ltibia']+p['rtibia']))
 head=local(p['look']-p['head'])
 col=dict(tilt=-basis[:,1,2],twist=yaw,roll=span(basis[:,1,0]),x=span(shift[:,0]),gaze=np.arctan2(head[:,0],head[:,2]),nod=span(-np.arctan2(head[:,1],head[:,2])))
 for sign in ['l','r']:
  q=[p[sign+s]for s in ['clavicle','humerus','wrist','hand']]
  for part,v in zip(['Up','Low','Palm'],[q[1]-q[0],q[2]-q[1],q[3]-q[2]]):
   axis=normalize(local(v))
   for i,l in enumerate('xyz'):col[sign+part+l]=axis[:,i]
 # Low-pass the hand markers and decimate to 24 fps.
 filtered={}
 for name,d in col.items():
  width=6.5 if 'Palm' in name else 3.75
  kernel=np.exp(-.5*(np.arange(-16,17)/width)**2)
  data=np.convolve(np.pad(d,(16,16),mode='edge'),kernel/kernel.sum(),mode='valid')
  filtered[name]=data[::5].round(4).tolist()
 for f in range(0,len(up),50):
  print('%4d'%f,np.round([col[n][f]for n in ('twist','roll','tilt','x','gaze','nod')],2), *(np.round(local(q[t]-q[t-2])[f],2) for t in [2]),np.round(local(p['lwrist']-p['lclavicle'])[f],2))
 return filtered
if __name__=='__main__':
 Path('src/conversation.json').write_text(json.dumps([perform('18_08'),perform('19_08')],separators=(',',':')))
