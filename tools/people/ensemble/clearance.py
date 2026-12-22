"""Compare the inner and outer crown surfaces away from baby hairs and ears."""
from crown import *
def measure(i):
    raw=(out/f'p{i:02}.shape').read_bytes()
    x=np.frombuffer(raw, '<i2', count=len(field('P'+str(i)))).reshape(-1,3)/125.
    src=zlib.decompress((out/f'p{i:02}.crown').read_bytes())
    nv,nt=struct.unpack_from('<II',src)
    y=np.frombuffer(src,'<i2',offset=8,count=nv*3).reshape(-1,3)/110.
    f=np.frombuffer(src,'<u2',offset=8+14*nv).reshape(-1,3).astype('i')
    a=np.arange(-1.215,1.215,.0138)
    h=hem(i,a)[None,:]+np.arange(2.5,52.,.65)[:,None]
    a=np.broadcast_to(a,h.shape)
    skin=profile(x,F,.76)(a,h)
    hair=profile(y,f,.77)(a,h)
    z=hair-skin
    good=(skin>46.)&(h<92)
    mask=good&(z<.56)
    iy,ix=np.unravel_index(np.argmin(np.where(good,z,1.e5)),a.shape)
    print(i,round(mask.sum()/good.sum()*100,2),round(z[iy,ix],2),'theta/h',round(a[iy,ix],3),round(h[iy,ix],1),'r',round(skin[iy,ix],1),round(hair[iy,ix],1))
if __name__=='__main__':
    for i in sorted(int(q.stem[1:]) for q in out.glob('p*.shape')):
        measure(i)
