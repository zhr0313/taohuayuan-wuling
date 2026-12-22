"""Bake one static albedo per resident in their *rest-mesh* chart.
Sclera, irises and the space between the lips are excluded from the source.
No view projection or view-relative geometry is used by the web player.
"""
from register import *
def rgb(file,data,q=94):
    cv2.imwrite(str(file),np.clip(data[...,::-1],0,255).astype('B'),[cv2.IMWRITE_JPEG_QUALITY,q])
def blur(a,k):
    return cv2.GaussianBlur(a,(0,0),k)
def grayscale(a):
    return a@np.array([.254,.63,.116],'f')
def chart(v,w=1024,h=1024):
    theta=np.arctan2(v[:,0],v[:,2]+12.)
    u=.5+.417*np.arctan(theta*1.09)
    y=.5-(v[:,1]+22)/264.
    # The back seam lives entirely under the tied hair. Skip faces that
    # cross it, so the posterior scalp cannot write over the mouth.
    return np.stack([np.clip(u,.001,.999)*w-.5,np.clip(y,.001,.999)*h-.5,v[:,2]],axis=-1)
def extend(tex,inside,margin=12):
    dist,idmap=ndimage.distance_transform_edt(~inside,return_indices=True)
    valid=(~inside)&(dist<margin)
    tex[valid]=tex[idmap[0,valid],idmap[1,valid]]
    return tex
def toneSource(fit):
    p=fit.marks
    im=fit.im
    n=fit.n
    # Sample only from the skin part of the reference for the complexion.
    tone=[]
    for k in [50,280,116,345,205,425,123,352,101,330,10,9,151]:
        x,y=np.round(p[k]).astype(int)
        tone.append(np.median(im[y-8:y+9,x-9:x+9],axis=(0,1)))
    base=np.median(tone,axis=0)
    # Standardise diffuse exposure without erasing the different tan, blush
    # and sun marks of the older residents or the woodcutter.
    y=grayscale(im)
    mid=grayscale(base)
    albedo=im.copy()
    extend_face=np.zeros((n,n),'B')
    cv2.fillConvexPoly(extend_face,cv2.convexHull(np.round(p[:468]).astype('i')),(1,))
    # Restrict the skin bake to the interior of the conditioning face.
    # Very bright background and parts of ears must never enter the albedo.
    fit.skinConfidence=cv2.distanceTransform(extend_face,cv2.DIST_L2,5)
    eyes=np.zeros_like(y,'B')
    soft=fit.dist/123.
    mask=(extend_face*(y>=.62*mid)*(im[:,:,0]>im[:,:,2]*1.10)).astype('f')
    avg=blur(y*mask,23*soft)/np.maximum(.001,blur(mask,23*soft))
    alt=blur(y,5*soft)
    exposure=np.clip((avg-mid)*-.57+(y-alt)*.18,-18.,21.)
    albedo+=exposure[:,:,None]*S(.47*mid,.89*mid,y)[:,:,None]
    # Neither iris nor any shadow on the original eyelid ever enters
    # the eye opening. Its colours come exclusively from the cornea shader.
    for knots in ([33,160,158,133,153,144,163],[362,385,387,263,373,380]):
        h=cv2.convexHull(np.rint(p[knots]).astype('i'))
        cv2.fillConvexPoly(eyes,h,(1,))
    for ind in (468,473):
        c=np.rint(p[ind]).astype(int)
        cv2.ellipse(eyes,c,(int(soft*11.4),int(soft*7.7)),0,0,360,1,-1)
    dist=cv2.distanceTransform(1-eyes,cv2.DIST_L2,5)
    select=S(soft*7.1,soft*1.3,dist)
    field=S(soft*2.1,soft*6.8,dist)*S(mid*.33,mid*.58,y)
    painted=blur(albedo*field[...,None],soft*9.1)/np.maximum(.001,blur(field,soft*9.1))[...,None]
    painted=np.maximum(painted,base*.74)
    albedo=blend(albedo,painted,select)
    skinTone=base.astype('f')
    out=albedo.astype('f')
    return out,skinTone
def faceAtlas(fit,write=True):
    n=1024
    v=fit.v
    source,tone=toneSource(fit)
    chartUV=chart(v,n,n)
    faces=F[np.ptp(chartUV[F,0],axis=1)<n*.351]
    z,hit,bc=raster(chartUV,faces,n)
    inside=hit>=0
    p=bary(faces,hit,bc,rows(v))
    x,y,z=p.T
    onPaper=fit.material(p[:,:2])
    uv=fit.toPX(onPaper)
    colours=sample(source,uv[:,0],uv[:,1])
    a=np.abs(x)
    wide=G(y+12.,36)
    t=fit.points
    # The cheeks round into sunlit lateral skin, ears and jaw. Do not
    # transfer the foreign backdrop or the original clothes onto the neck.
    taper=S(fit.chin,fit.chin+18,y)*S(71,39,y)*S(24,64,z)
    confidence=sample(fit.skinConfidence,uv[:,0],uv[:,1])
    edge=S(-.013,.102,confidence/fit.dist)
    taper*=edge
    taper*=S(66.,53.,a)
    taper*=S(233.,207.,grayscale(colours))
    taper*=S(43.,6.,np.maximum(abs(uv[:,0]-fit.n*.5)-fit.n*.388,0.))
    band=G(y+2,36.)*G(z-5.,25.)
    jaw=(1-S(-118.,-69.,y))*S(68,31,z)
    baseline=tone*(1.-.064*jaw[:,None]-.091*band[:,None])
    baseline+=np.array([10.,-3.,-4.])*G(a-76.,10.)[:,None]*G(y+17.,35.)[:,None]
    # The high frequency term is limited around the mouth and eyes; the
    # shader adds dynamic normal and roughness detail after interpolation.
    chroma=grayscale(colours)
    # Remove baked points of off-white enamel. The actual teeth have
    # depth and stay visible only through the animated opening.
    oral=G(y-v[550,1],3.91)*S(25.,15.,a)*S(37.,70.,z)
    enamel=S(.86,1.18,chroma/max(1.,grayscale(tone)))*S(.37,.19,(colours[:,0]-colours[:,1])/np.maximum(colours[:,0],1))
    colours=blend(colours,np.maximum(47.,tone*[.715,.498,.556]),np.clip(oral*enamel*1.6,0,1))
    # Avoid black wedges of hair on temples and clips of the background.
    outside=S(48,65,a)+S(12,45,y)
    spot=(1-S(.28,.66,chroma/max(1,grayscale(tone))))*np.clip(outside,0.,1.)
    taper*=1-spot
    # Keep even the fragmentary tips of the boy's fringe off his movable brow.
    # Only natural variation in the skin and the brows remains on this layer.
    if fit.i in [1,11,12,16]:
        margin=(19.3+5.2*G(a-27.,17.))-13.7*S(38.,65.,a)
        taper*=1.-S(43.,56.,a)*S(-8.,14.,y)
        taper*=1.-S(margin,margin+11.,y)*S(1.07,.73,chroma/max(1.,grayscale(tone)))
    # The wrap itself is 3D. An albedo trace beneath the real edge would
    # give the illusion of a second headband floating over the eyebrows.
    if fit.i in [2,5,6,7,9,10,17]:
        h={2:34.,5:27.8,6:32.,7:28.,9:31.,10:31.,17:32.}[fit.i]-8.*S(34.,66.,a)
        taper*=1.-S(h-6,h+4.,y)
        taper*=1.-S(42.,59.,a)*S(9.,23.,y)
    if fit.i in [3,4,8,13,14,15,18]:
        taper*=1.-S(47.,59.,a)*S(9.,25.,y)
    albedo=blend(baseline,colourLimit(colours,tone),np.clip(taper,0,1))
    # Keep a mottled temple and brow underneath the real hat and replace
    # registration streaks at the edge of the original conditioning view.
    grain=np.random.default_rng(823+fit.i).standard_normal((240,267)).astype('f')
    surface=lambda k: sample(grain,np.mod((x+91.+z*.264)*k,264.),np.mod((y+181.+x*.031)*k,237.))
    weather=1 if fit.i in [4,5,8,9,14,15,17,18] else .53
    fore=S(21.,37.,y)*S(26.,58.,z)
    variation=1.73*surface(.87)+1.03*surface(1.89)+1.89*surface(.205)
    furrow=G(y-35+.081*a+1.12*np.sin(.168*x),.67)+.46*G(y-40.+.07*a,.58)
    crease=(variation-5.21*furrow)*fore*weather
    albedo+=np.expand_dims(crease,1)
    # Stabilise the two different lip materials inside the mouth cavity.
    insideMouth=S(1.6,6.2,v[550,2]-z-.012*a*a)*S(25,18,a)*G(y-v[550,1],9.8)*S(37.,70.,z)
    albedo=blend(albedo,np.array([84,44,37.]),insideMouth)
    # Gentle, continuous variation on the quiet areas of the throat.
    mottled=(np.sin(.52*x+np.sin(.93*z))+.5*np.sin(.27*y+.29*x)+np.cos(.57*y-.83*z))
    albedo+=np.expand_dims((.83+.21*(1-taper))*mottled,1)
    referenceLevel=np.clip(180.-(182.-grayscale(tone))*.69,142.,198.)
    gain=np.clip(referenceLevel/grayscale(tone),.877,1.137)
    albedo*=gain
    atlas=np.empty((n,n,3),'f')
    atlas[:]=tone*gain
    fit.tone=[round(float(q),1) for q in tone*gain]
    atlas[inside]=np.clip(albedo,3,238)
    extend(atlas,inside)
    if write:rgb(out/f'p{fit.i:02}.jpg',atlas,94)
    return atlas
def colourLimit(a,base):
    return np.clip(a,[7.,5.,4.],base+[49.,47.,43.])
def mapped(v,uv,tex,f=F,angle=0,size=429,scale=1.923,centre=(0.,-8.)):
    def shade(hit,b,mask,light,norm):
        pixels=bary(f,hit,b,uv[:,:2],mask)
        hue=sample(tex,pixels[:,0],pixels[:,1])
        return (hue*(.60+.4*light)[:,None])[:,::-1]
    return draw(v,f,ang=angle,n=size,u=scale,c=centre,bg=53,extra=shade)
if __name__=='__main__':
    for i in map(int,sys.argv[1:]):
        fit=Fit(i).scan()
        image=faceAtlas(fit,False)
        canvas=np.hstack([mapped(fit.v,chart(fit.v),image,angle=j) for j in [0,40,81]])
        cv2.imwrite(str(work/f'base{i:02}.jpg'),canvas,[cv2.IMWRITE_JPEG_QUALITY,94])
