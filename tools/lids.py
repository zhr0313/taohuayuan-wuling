"""Identify the outer eyelid rims on the uniformly subdivided head."""
import numpy as np
def edges(h,neutral):
 p=h.eval(neutral)
 def project(id):
  return int(np.flatnonzero(h.pick==np.searchsorted(h.id,id))[0])
 def both(ids):
  pos=np.array([project(i) for i in ids])
  negative=[int(np.argmin(np.linalg.norm(p-p[i]*[-1.,1.,1.],axis=1))) for i in pos]
  assert abs(p[pos]*[-1,1,1]-p[negative]).max()<.001
  return [negative,pos.tolist()]
 return {
   'lash':both([6848,6884,6845,6842,6839,6787,6786,6791,6794,6797,6800,6803,6806]),
   'rim':both([6847,6886,6844,6841,6838,6785,6784,6790,6793,6796,6799,6802,6805]),
   'wet':both([6853,6856,6837,6834,6831,6828,6825,6820,6817,6814,6811,6808])
 }
if __name__=='__main__':
 from heads import head,rest,profiles
 h=edges(head,rest)
 print(h)
 for k,ids in h.items():
  p=head.eval(profiles[0][1])[ids[1]]*1000
  print(k,p.round(2))
