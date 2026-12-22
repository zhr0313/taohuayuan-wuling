"""Offline fiducial fitting for the 18 original portraits. Run in the separate fit environment."""
from pathlib import Path
import json, os, sys
os.environ.setdefault('MPLCONFIGDIR',str(Path('work/company/cache').resolve()))
os.environ.setdefault('GLOG_minloglevel','2')
import cv2, numpy as np
import mediapipe as mp
fm=mp.solutions.face_mesh
art=Path('art/company')
work=Path('work/company')
def detect(mesh,img):
    n=img.shape[1]
    h=img.shape[0]
    for e in (0,.12,.3,-.09):
        b=int(min(n,h)*e)
        pic=cv2.copyMakeBorder(img,b,b,b,b,cv2.BORDER_CONSTANT,value=(250,250,250)) if b>0 else img[-b:h+b,-b:n+b]
        result=mesh.process(np.ascontiguousarray(pic[:,:,::-1]))
        if result.multi_face_landmarks:
            f=result.multi_face_landmarks[0]
            a=np.array([[l.x*(n+2*b)-b,l.y*(h+2*b)-b,l.z*(n+2*b)] for l in f.landmark])
            return np.round(a,3)
def run():
    sculpt=len(sys.argv)>1
    dest=work/'sculpt.json' if sculpt else art/'landmarks.json'
    data=json.loads(dest.read_text()) if dest.exists() else {}
    for_write=[]
    with fm.FaceMesh(static_image_mode=True,max_num_faces=1,refine_landmarks=True,min_detection_confidence=.38) as mesh:
        for i in (map(int,sys.argv[1:]) if sculpt else range(1,19)):
            fn=(work/f's{i:02}.jpg' if sculpt else art/f'p{i:02}.png')
            if not fn.exists():continue
            im=cv2.imread(str(fn))
            a=detect(mesh,im)
            if a is None:
                print(i,'no detection')
                continue
            data[str(i)]=a.tolist()
            d=np.linalg.norm(a[468,:2]-a[473,:2])
            print(i,round(d,2),round((a[152,1]-a[168,1])/d,3),round((a[14,1]-a[13,1])/d,3))
            for g in [fm.FACEMESH_LIPS,fm.FACEMESH_LEFT_EYE,fm.FACEMESH_RIGHT_EYE,fm.FACEMESH_RIGHT_IRIS,fm.FACEMESH_LEFT_IRIS,fm.FACEMESH_FACE_OVAL,fm.FACEMESH_LEFT_EYEBROW,fm.FACEMESH_RIGHT_EYEBROW]:
                for u,v in g:cv2.line(im,a[u,:2].round().astype(int),a[v,:2].round().astype(int),(100,235,70),1,cv2.LINE_AA)
            for_write.append(cv2.resize(im,(178,178),interpolation=cv2.INTER_AREA))
    dest.write_text(json.dumps(data,separators=(',',':')))
    if not sculpt:
        cv2.imwrite(str(work/'actors.jpg'),np.vstack([np.hstack(for_write[j:j+6]) for j in range(0,18,6)]))
        t=list(fm.FACEMESH_TESSELATION)
        # Each triangle in the original triangulation has three directed edges.
        graph={i:set() for i in range(468)}
        for i,j in t:graph[i].add(j);graph[j].add(i)
        tris={(i,j,k) for i in graph for j in graph[i] if j>i for k in graph[i]&graph[j] if k>j}
        (art/'facets.json').write_text(json.dumps(sorted(tris),separators=(',',':')))
if __name__=='__main__':run()
