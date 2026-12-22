"""Prepare the 512^3 SDF isosurfaces for mesh registration. Keep the full outputs intact."""
from common import *
from time import monotonic
def path(i):
    return work/f'p{i:02}-fp-s42t50n2048-512.npz' if i else Path('work/river-fp-s42t50n2048-512.npz')
def review(i):
    lite=work/f'c{i:02}.npz'
    if not lite.exists() or (path(i).exists() and path(i).stat().st_mtime>lite.stat().st_mtime):
        a=np.load(path(i))
        m=largest(a['v'],a['f'],keep=500)
        lo,hi=m.bounds
        m.vertices=(m.vertices-(lo+hi)/2)*640/(hi[1]-lo[1])
        print(i,m.bounds,len(m.faces))
        m=reduce(m,102400)
        v=rows(m.vertices);f=np.array(m.faces,'i')
        np.savez(lite,v=v,f=f)
    else:
        ag=np.load(lite);v=ag['v'];f=ag['f']
    c=draw(v,f,n=768,u=1,bg=228)
    cv2.imwrite(str(work/f's{i:02}.jpg'),c,[cv2.IMWRITE_JPEG_QUALITY,95])
    comp=np.hstack([cv2.resize(c,(312,312),interpolation=cv2.INTER_AREA)]+[draw(v,f,ang=q,n=312,u=312/768,bg=228) for q in [57,-90,180]])
    cv2.imwrite(str(work/f'views{i:02}.jpg'),comp,[cv2.IMWRITE_JPEG_QUALITY,91])
if __name__=='__main__':
    for i in (map(int,sys.argv[1:]) if len(sys.argv)>1 else range(1,19)):
        if path(i).exists() or (work/f'c{i:02}.npz').exists():review(i)
