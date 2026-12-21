from toolfit import *
# Positions in millimetres in the hand space of the standard MPFB rig.
def pinch():
   q=local.copy()
   angles=[[.675,.012,-.065,-.55],[37.35,86.23,128.74],[23.6,56,78],[31,64,93],[36,73,98]]
   for i,profile in enumerate(angles):
      ids,gen=limb(i)
      q[ids]+=gen(profile)*.001-local[ids]
   return hand.eval(q)
if __name__=='__main__':
 p=pinch()*1000
 center=[-54.3,-104.7]
 print('size',p.shape)
 for z in range(-10,58,5):
   pts=p[(p[:,2]>=z)&(p[:,2]<z+5)]
   d=np.linalg.norm(pts[:,:2]-center,axis=1);j=d.argmin()
   print(z,np.round(pts[j],2),round(d[j],2))
 x,y,*_=p.T
 for c in [[-54.3,-104.7],[-53,-104],[-55,-104.6]]:
   d=np.linalg.norm(p[:,:2]-c,axis=1)
   print(c,d[y<-105].min(),d[y>=-105].min())
