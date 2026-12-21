"""Retarget CMU Graphics Lab source channels. Right-handed, +Z forward, +X subject's left."""
from pathlib import Path
import numpy as np,math,json,re
def euler(r):
 x,y,z=np.deg2rad(r)
 s,t,u=np.sin([x,y,z]);c,d,e=np.cos([x,y,z])
 return np.array([[d*e,s*t*e-c*u,c*t*e+s*u],[d*u,s*t*u+c*e,c*t*u-s*e],[-t,d*s,d*c]])
def load(T):
 f=Path('tools',T.split('_')[0]+'.asf').read_text()
 bones={}
 for b in f.split(':bonedata')[1].split(':hierarchy')[0].split('begin')[1:]:
  info={line[0]:line[1:] for l in b.splitlines() if (line:=l.split())}
  v=np.array(info['direction'],float)*float(info['length'][0])
  bones[info['name'][0]]=v,euler(np.array(info['axis'][:3],float)),['rx ry rz'.split().index(x) for x in info.get('dof',[])]
 link=[]
 for rel in f.split(':hierarchy')[1].splitlines():
  if row:=rel.split():link.extend([(row[0],c) for c in row[1:]])
 xyz=[]
 for fr in re.split(r'\n\d+\s*\n',Path('tools',T+'.amc').read_text())[1:]:
  motion={w[0]:np.array(w[1:],float) for l in fr.splitlines() if (w:=l.split())}
  P={'root':motion['root'][:3]};R={'root':euler(motion['root'][3:])}
  for p,c in link:
   direction,axis,dof=bones[c]
   rot=np.zeros(3)
   if dof:rot[dof]=motion[c]
   R[c]=R[p]@axis@euler(rot)@axis.T
   P[c]=P[p]+R[c]@direction
  P["look"]=P["head"]+R["head"]@np.array([0,0,7])
  xyz.append(P)
 raw={j:np.array([p[j] for p in xyz])*.056444 for j in xyz[0]}
 root=raw['root']
 delta=root[-1]-root[0]
 yaw=math.atan2(delta[0],delta[2])
 W=euler([0,-math.degrees(yaw),0])
 return {j:((r-root[0])@W.T) for j,r in raw.items()}
def report(tag):
 d=load(tag)
 print(tag,len(d['root']))
 for k,v in d.items():print(k, v[20].round(3))
 print('frame  root-z    L ankle y/z toe y/z   R ankle y/z toe y/z')
 ground=min(d['ltoes'][:,1].min(),d['rtoes'][:,1].min())
 for i in range(0,len(d['root']),12):
  vals=[d['root'][i,2]]+[f for j in ['ltibia','ltoes','rtibia','rtoes'] for f in [d[j][i,1]-ground,d[j][i,2]-d['root'][i,2]]]
  print('%4d'%i,' '.join('%5.2f'%x for x in vals))
if __name__=='__main__':report('07_01')
def retarget(tag,start,period):
 p=load(tag)
 mid=lambda k:p[k][start:start+period+1].copy()
 def remove_slope(x):
  u=np.arange(len(x))/(len(x)-1)
  x=x-u*(x[-1]-x[0])
  return x-x[:-1].mean()
 root=mid('root')
 def axis(k,i=0):
  a=mid('l'+k)-mid('r'+k)
  return np.arctan2(-a[:,2] if i==0 else a[:,1],a[:,0])
 def wob(a):return a-np.mean(a)
 def el(v):return np.arctan2(v[:,2],-v[:,1])
 shoulder=axis('clavicle')
 # actual asymmetries, leg timing and upper-body counterrotation
 out=dict(sway=remove_slope(root[:,0]),bob=remove_slope(root[:,1]),advance=remove_slope(root[:,2]),pelvis=wob(axis('hipjoint')),roll=wob(axis('hipjoint',1)),twist=wob(shoulder),rock=wob(axis('clavicle',1)),nod=wob((mid('head')-mid('thorax'))[:,2]/.29),lean=wob((mid('thorax')-root)[:,2]/.38))
 for side in ['l','r']:
  hip,knee,ankle,ball,toe,sh,elbow,hand,knuckles=[mid(side+n) for n in ['hipjoint','femur','tibia','foot','toes','clavicle','humerus','wrist','hand']]
  v=ball-ankle
  tilt=np.arctan2(-v[:,1],v[:,2]);tilt-=np.percentile(tilt,41)
  plane=np.minimum(mid('ltoes')[:,1],mid('rtoes')[:,1])
  ground=np.polyval(np.polyfit(np.arange(len(plane)),plane,1),np.arange(len(plane)))
  footAlt=ankle[:,1]-ground
  footAlt-=np.percentile(footAlt,22)
  footAlt=np.maximum(0,footAlt)
  vec=elbow-sh
  out.update({side+k:a for k,a in dict(foot=tilt,alt=footAlt,reach=(ankle-root)[:,2],step=wob((ankle-root)[:,0]),knee=el(knee-hip),upper=el(vec),armX=wob(vec[:,0]),fore=el(hand-elbow),flex=el(knuckles-hand),handX=wob((hand-sh)[:,0])).items()})
 # Smooth without erasing heel strikes, blend the seam by periodic Fourier interpolation
 out2={}
 for k,y in out.items():
  n=period;v=np.arange(n)
  edge=np.exp(-(np.minimum(v,n-v)/9)**2)
  m=y[:-1]+(y[-1]-y[0])*.5*edge*np.where(v<n/2,1,-1)
  data=np.fft.rfft(m)/n
  f=np.arange(1,9)
  out2[k]=(np.ones(64)*data[0].real+2*np.real(np.exp(2j*np.pi*np.outer(np.arange(64)/64,f))@data[f])).round(5).tolist()
 return out2
def prep():
 samples=[retarget('02_01',4,132),retarget('07_01',56,131),retarget('123_08',554,141)]
 Path('src/cycle.json').write_text(json.dumps(samples,separators=(',',':')))
 for out in samples:
  for k,v in out.items():print('%8s'%k, ' '.join('%6.3f'%w for w in (min(v),np.mean(v),max(v))))
