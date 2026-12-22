"""Orthographic registration of each individual TripoSG reconstruction.
All coordinates after registration are mm in the local head space. A fitted
anatomical cage keeps the lid margins, lip seam and throat in correspondence.
"""
from common import *
# The external, closed 3D face oval in MediaPipe, from temple to chin.
left=[127,234,93,132,58,172,136,150,149,176,148]
right=[356,454,323,361,288,397,365,379,378,400,377]
nose=[168,6,197,195,5,4,1,2,98,327,129,358]
class Warp:
    def __init__(self,source,target,reg=60,limit=235):
        dd=np.arange(-limit,limit+1,2.0)
        xx,yy=np.meshgrid(dd,dd)
        a=RBFInterpolator(source,target-source,smoothing=reg,kernel='thin_plate_spline',degree=1)
        self.map=rows(a(np.stack([xx.ravel(),yy.ravel()],-1)).reshape((*xx.shape,2)))
        self.limit=limit
    def __call__(self,xy):
        return xy+sample(self.map,(xy[:,0]+self.limit)*.5,(xy[:,1]+self.limit)*.5)
def basis(v):
    center=(v[468,:2]+v[473,:2])*.5
    r=v[473,:2]-v[468,:2]
    return center,np.array([r,[r[1],-r[0]]])/np.linalg.norm(r),float(np.linalg.norm(r))
def controls(v,j):
    ex,ey,ez,gap=np.array(kit['roles'][j][1])*1000
    chin=v[(v[:,2]>56)&(abs(v[:,0])<8),1].min()
    lip=v[550,1]
    return ex,ey,ez,gap,chin,lip
def meshwidth(v,y,mode='face'):
    x,d,z=v.T
    valid=(z>24) if mode=='face' else (z>-122)
    val=np.arange(-124,91,.5)
    lo=np.round((d+124)*2).astype(int)
    valid&=(lo>=0)&(lo<len(val))
    envelope=np.zeros_like(val)
    np.maximum.at(envelope,lo[valid],abs(x[valid]))
    envelope=ndimage.gaussian_filter1d(ndimage.maximum_filter1d(envelope,7),2.5)
    return np.interp(y,val,envelope)
class Fit:
    def __init__(self,i):
        self.i=i
        self.child=i in [11,12]
        self.woman=i in [1,3,12,13,16,18]
        self.beard=i in [4,5,7,8,9,14,15,17]
        self.m=P(i)
        self.ex,self.ey,self.ez,gap,self.chin,self.lip=controls(self.m,i)
        self.im=read(i)
        self.n=len(self.im)
        f=facemesh(i)
        c,self.b,self.dist=basis(f)
        # Aim for the measured cranial breadth while preserving differences
        # between younger faces and the proportions of mature adults.
        ipd=2*self.ex
        nominal=ipd/self.dist
        breadth=np.linalg.norm(f[454,:2]-f[234,:2])
        r=meshwidth(self.m,np.array([-16,0])).mean()
        xu=np.clip(1.965*r/breadth,.902*nominal,1.132*nominal)
        sx=.45*nominal+.55*xu
        sy=(self.ey-self.chin)/((f[152,:2]-c)@(-self.b[1]))
        sy=np.clip(sy,.867*sx,1.184*sx)
        self.scale=np.array([sx,sy*.77+sx*.23])
        self.c=c
        self.offset=np.array([0,self.ey])
        self.points=self.toMM(f[:,:2])
        self.head_height=(c[1]-4)*self.scale[1]
        self.raw_lip=np.mean(self.points[[13,14]],0)
        self.marks=f[:,:2]
        self.cagefit()
    def toMM(self,points):
        return (points-self.c)@self.b.T*self.scale+self.offset
    def toPX(self,points):
        return (points-self.offset)/self.scale@self.b+self.c
    def cagefit(self):
        v=self.m
        p=self.points
        self.priors=[]
        ex,ey,ez,rawgap,chin,lip=controls(v,self.i)
        def match(x,y,pt,w=1.,factor=1):
            aim=p[pt] if np.isscalar(pt) else np.asarray(pt)
            q=np.array([x,y])
            self.priors.append([q,aim,np.clip(aim-q,-11.,11.)*np.array(w)*factor])
        for s,(outer,inner,upper,lower,side,corner,bridge,wing) in enumerate([
           (33,133,159,145,left,61,129,98),(263,362,386,374,right,291,358,327)]):
            k=2*s-1
            r=kit['lids']['rim'][s];b=kit['lids']['wet'][s]
            sx=ex*k
            xz=v[r,0]
            match(sx,ey,468+5*s,.045)
            match(*v[r[0],:2],inner,.076)
            match(*v[r[-1],:2],outer,.1)
            match(sx,v[r,1].max(),upper,.088)
            match(sx,v[b,1].min(),lower,.095)
            match(k*12.1,ey+17,107 if s==0 else 336,.266)
            match(k*40,ey+18,105 if s==0 else 334,.27)
            # The neutral oral commissure and tiny cupid's bow are driven
            # by the corner points, independently of the original lip colour.
            width=abs(v[10392,0])+1.63
            match(k*width,v[10392,1],corner,[.70,.74])
            match(k*(width*.58),lip,.59*p[corner]+.41*self.raw_lip,[.32,.37])
            match(k*17.25,v[5454,1]+1.42,wing,.57)
            match(k*14.4,v[5454,1]+8.7,bridge,.32)
            for j in [0,2,4,5,7,9]:
                xy=p[side[j]]
                y=np.clip(xy[1],chin+5,41)
                x=meshwidth(v,[y])[0]
                match(k*x,y,xy,[.62,.14])
            for j in [20,52,82]:
                match(k*min(61.,max(15.,meshwidth(v,[j])[0]-3)),j,[k*min(61.,max(15.,meshwidth(v,[j])[0]-3)),j],0)
        tip=v[v[:,2].argmax(),1]
        match(0,tip,1,[.37,.52])
        match(0,v[5454,1],2,[.42,.6])
        match(0,lip,self.raw_lip,[.39,.835])
        match(0,chin,152,[.15,.52])
        match(0,61,[0,61])
        source,dest,deltas=np.array(self.priors).transpose(1,0,2)
        deformation=Warp(source,source+deltas,reg=15)
        x,y,z=v.T
        out=v.copy()
        delta=deformation(v[:,:2])-v[:,:2]
        fade=S(12,59,z)*S(chin-9,chin+7,y)
        # Protect the two sockets. The cornea, tear line and upper lid keep
        # matched radii during every blink and with every actor's own dimples.
        eyes=G(abs(x)-ex,15.9)*G(y-ey,8.25)
        protect=S(.013,.56,eyes)
        out[:,:2]+=delta*(fade*(1-.989*protect))[:,None]
        self.rest=out
        # Inverse material warp, not a screen-space projection. Avoid the
        # folded neck and no UV seam crosses a lip or eyelid.
        src=source+deltas
        mp=dest.copy()
        # Slightly regularise the triangular face outline where it turns
        # towards the ears. Fit the entire mouth seam with three new knots.
        # Midlines between each Cupid's bow, the philtrum and chin.
        l=out[550,1]
        more_a=np.array([[0,l-8.8],[0,l+7.1],[0,v[5454,1]+deltas[-4,1]-1.]])
        more_b=np.array([p[17],p[0],p[2]-[0,.7]])
        self.material=Warp(np.vstack([src,more_a]),np.vstack([mp,more_b]),reg=4.1)

    def scan(self):
        i=self.i
        model=np.load(work/f'c{i:02}.npz')
        v=model['v'].astype(float);f=model['f']
        index=work/'sculpt.json'
        marks=json.loads(index.read_text()) if index.exists() else {}
        if str(i) not in marks:
            raise RuntimeError(f'{i} needs registration')
        pts=np.array(marks[str(i)])
        c,B,ipd=basis(pts)
        # In the reconstruction, small eyeballs have no irises yet.
        # Centre on the four canthi instead, keeping a fraction of the brow tilt.
        E=np.array([np.mean(pts[lst,:2],0) for lst in [[33,133,159,145],[263,362,386,374]]])
        axis=E[1]-E[0]
        C=.36*c+.64*np.mean(E,axis=0)
        B=unit(np.stack([axis,[axis[1],-axis[0]]]))*.72+B*.28
        xmax=.5*(pts[454,0]-pts[234,0])
        ex=self.ex;ey=self.ey
        scale_x=(.51*(ex*2.035)/np.linalg.norm(axis)+.49*67./xmax)
        target=self.raw_lip[1]
        target=np.clip(target,self.lip-6,self.lip+5)
        sy=(ey-target)/np.mean((pts[[13,14],:2]-C)@(-B[1]))
        scale_y=np.clip(sy,scale_x*.895,scale_x*1.16)*.86+.14*scale_x
        scale_z=(.736*scale_x+.264*scale_y)
        def conv(xy):return (xy-C)@B.T*[scale_x,scale_y]+self.offset
        p=conv(pts[:,:2])
        V=v.copy()
        V[:,:2]=conv(v[:,:2]*[1,-1]+384)
        V[:,2]*=scale_z
        # Register the scan to paired lip corners, malar pads, alar wings,
        # temples and chin. The scan itself supplies the actual depth.
        flow=[]
        for k in [33,133,263,362,1,2,168,98,327,61,291,13,14,234,93,132,58,172,454,323,361,288,397,152,10,67,297]:
            u=p[k];a=self.points[k]
            if k in (13,14):a=self.rest[550,:2]
            if k==1:a=self.rest[self.m[:,2].argmax(),:2]
            if k==2:a=self.rest[5454,:2]
            if k==152 and self.beard:a=np.array([0,self.chin])
            if k in (33,133,263,362):
                s=0 if k in (33,133) else 1
                l=kit['lids']['rim'][s][-1 if k in (33,263) else 0]
                a=self.rest[l,:2]
            flow.append([u,np.clip(a-u,-8.7,8.7)])
        ctrl,delta=np.array(flow).transpose(1,0,2)
        warp=Warp(ctrl,ctrl+delta,reg=74.)
        W=warp(V[:,:2])
        weight=.48+.52*S(-16,55,V[:,2])
        V[:,:2]+=np.clip(W-V[:,:2],-12,12)*weight[:,None]
        front=at(V,f)
        # Average the two orbits separately to remove a tiny scan yaw.
        z_l,z_r=np.array([np.median(front(np.array([k*(ex+o) for o in [-6,0,6]]),np.full(3,ey))) for k in (-1,1)])
        center=(z_l+z_r)*.5
        skew=np.clip((z_r-z_l)/(2*ex),-.071,.071)
        if not np.isfinite(center) or center<5:raise ValueError('bad orientation')
        V[:,2]-=center-(self.ez+1.72)+skew*V[:,0]
        # Minimise a strong perspective enlargement of noses in the scan,
        # and limit the depth of the occiput on frontal references.
        factor=np.clip(98/abs(np.quantile(V[:,2],.018)),.818,1.168)
        V[:,2]*=1+S(72,-66,V[:,2])*(factor-1)
        def remap(vertices):
            V=vertices.copy()
            V[:,:2]=conv(vertices[:,:2]*[1,-1]+384)
            V[:,2]*=scale_z
            W=warp(V[:,:2])
            weight=.48+.52*S(-16,55,V[:,2])
            V[:,:2]+=np.clip(W-V[:,:2],-12,12)*weight[:,None]
            V[:,2]-=center-(self.ez+1.72)+skew*V[:,0]
            V[:,2]*=1+S(72,-66,V[:,2])*(factor-1)
            return V
        self.warp_scan=remap
        self.V=V
        self.F=f
        self.ctrl=warp(p)
        self.src_scaling=[scale_x,scale_y,scale_z]
        self.sculpt()
        return self
    def sculpt(self):
        v=self.rest
        x,y,z=v.T
        ex=self.ex;ey=self.ey
        # Retopologise the facial SDF in a continuous anatomical coordinate
        # system. Fit the low and middle frequencies to the scan. Keep inner
        # nostrils, eyeball sockets and the two independent lips open.
        n=768
        base=v.copy();scaled=self.V.copy()
        for s in [base,scaled]:
            s[:,0]=384+3*s[:,0];s[:,1]=384-3*s[:,1]
        bg=raster(base,F,n)[0];sg=raster(scaled,self.F,n)[0]
        valid=(bg>12)&(sg>19)
        def blur(a,r):return cv2.GaussianBlur(a,(0,0),r)
        def relax(metric,r):
            return blur(np.where(valid,metric,0).astype('f'),r)/np.maximum(.001,blur(valid.astype('f'),r))
        delta=np.clip(sg-bg,-17,17)
        depth=.723*relax(delta,6.4)+.277*relax(delta,15.9)
        proj=sample(depth,base[:,0],base[:,1])
        mouth=G(abs(x),23)*G(y-v[550,1],10.)
        eye=G(abs(x)-ex,17.8)*G(y-ey,9.4)
        cutoff=S(self.chin-9,self.chin+15,y)*S(71,32,y)*S(22,62,z)
        cutoff*=S(72,60,abs(x))
        hold=(1-.993*S(.045,.39,eye))*(1-.834*S(.07,.54,mouth))
        ala=G(abs(x)-9.,14.)*G(y+35.,10.8)
        hold*=1.-.349*ala
        depthfit=(11.5*np.tanh(proj/11.5)*(.775*hold)*cutoff)
        # Restore definition in the ridge, cheek and forehead instead of
        # allowing the reference lighting to create flat planes there.
        detail=sample(relax(delta,2.5)-relax(delta,10.),base[:,0],base[:,1])
        self.v=v.copy()
        self.v[:,2]+=depthfit+np.clip(detail,-2.1,2.1)*cutoff*.38*hold
        # Record metrics independently of the material. Regressions in
        # correspondence can otherwise hide until someone turns sideways.
        mask=(cutoff*hold>.35)
        self.shift=[round(float(q),3) for q in [np.mean(abs(depthfit[mask])),np.percentile(abs(depthfit[mask]),95),np.max(abs(depthfit))]]
if __name__=='__main__':
    for i in (map(int,sys.argv[1:]) if len(sys.argv)>1 else range(1,19)):
        mesh=Fit(i);print(i,'scale',mesh.scale,'lip',mesh.raw_lip.round(1),mesh.rest[550].round(1),'head',round(mesh.head_height))
        if (work/f'c{i:02}.npz').exists() and str(i) in json.loads((work/'sculpt.json').read_text()):
            mesh.scan()
            print('shift',mesh.shift,'scan dims',np.round(np.ptp(mesh.V,axis=0)))
            img=np.hstack([draw(mesh.V,mesh.F,n=325,u=1.12,c=(0,10)),draw(mesh.v,ang=0,n=325,u=1.32),draw(mesh.v,ang=60,n=325,u=1.32)])
            cv2.imwrite(str(work/f'reg{i:02}.jpg'),img)
