"""Fit and trim TripoSG scalp, knots and headwear. Baked colours and
grazing reflections stay attached as the head turns, including at the nape."""
from material import *
import zlib,struct
from scipy.interpolate import PchipInterpolator
from scipy.sparse import coo_matrix,csgraph
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
from scan import path
# Hair roots are curves on the forehead, not a clipping plane. Curves
# meet behind the ears. Keep the rear knot of the grandmother intact.
HEM={
1:[63,56,45,31,17,5,-5,6,13,9,-16,-38,-56],
2:[58,56,51,44,31,17,-7,7,13,10,-11,-33,-52],
3:[62,57,51,42,31,13,-9,3,15,11,-15,-43,-55],
4:[61,60,58,52,40,19,-6,5,15,7,-13,-36,-44],
5:[36,35,33,31,23,14,-8,6,13,8,-10,-32,-45],
6:[45,44,40,36,34,19,-5,7,16,12,-6,-31,-51],
7:[38,38,37,33,29,16,-7,6,15,11,-10,-33,-50],
8:[67,67,62,54,39,17,-8,5,14,8,-12,-36,-53],
9:[52,50,43,36,23,13,-11,3,15,8,-15,-35,-52],
10:[49,48,46,42,32,17,-6,6,14,8,-15,-34,-51],
11:[35,43,44,36,27,11,-4,4,14,6,-8,-29,-45],
12:[62,51,44,32,26,7,-6,3,12,10,-12,-35,-53],
13:[60,59,54,45,28,12,-9,7,14,9,-10,-38,-52],
14:[59,58,53,47,31,13,-8,4,13,8,-13,-40,-53],
15:[67,67,64,52,40,15,-8,5,16,11,-12,-37,-51],
16:[61,56,47,32,21,11,-7,4,13,9,-9,-39,-56],
17:[51,49,45,38,28,15,-5,7,14,9,-13,-35,-51],
18:[59,57,54,43,27,11,-12,4,12,7,-17,-45,-57]}
ANGLES=np.array([0,.25,.482,.73,.965,1.133,1.246,1.384,1.53,1.72,1.935,2.18,2.59,3.145])
CURVES={i:PchipInterpolator(ANGLES,heights+[heights[-1]+1.8]) for i,heights in HEM.items()}
CLOTH=[2,5,6,7,9,10,17]
def hem(i,angle):
    v=abs(angle)
    h=CURVES[i](v)
    a=angle
    front=1-S(.971,1.386,v)
    h+=front*(np.sin(a*8.6+i)*1.14+np.cos(a*16.7-i)*.53)
    if i==11:h+=front*(np.sin(a*23.)*3.4+np.cos(a*31.41)*2.7-6*G(a-.26,.17))
    if i in [1,3,12,13,16,18]:
        s={1:-1,3:-1,12:-1,13:-1,16:1,18:1}[i]
        h+=s*np.sin(a*2.32)*5.6*front
    return h
def components(v,f,spec=100):
    M=coo_matrix((np.ones(f.size,'B'),(f.ravel(),np.roll(f,-1,1).ravel())),shape=(len(v),len(v)))
    n,labels=csgraph.connected_components(M,directed=False)
    keep=np.bincount(labels)
    good=keep[labels[f[:,0]]]>=min(spec,keep.max())
    ids,indices=np.unique(f[good].ravel(),return_inverse=True)
    return rows(v[ids]),indices.reshape(-1,3).astype('i')
def wash(i):
    """Close submillimetre cuts and remove disconnected fragments BEFORE
    transfer. Resample only the exterior of the inferred surface in 3D."""
    dest=work/f'floor{i:02}.npz'
    if dest.exists() and (not path(i).exists() or path(i).stat().st_mtime<=dest.stat().st_mtime):return
    raw=np.load(path(i))
    V=raw['v'];lo=V.min(0);hi=V.max(0)
    # Original coordinates are normalised to 640px by the clay pass.
    scale=640/(hi[1]-lo[1])
    V=(V-.5*(lo+hi))*scale
    pitch=2.67
    lo=V.min(0)-12.
    cube=np.ceil((V.max(0)+12.-lo)/pitch).astype(int)
    vol=np.zeros(cube,'B')
    ids=np.rint((V-lo)/pitch).astype(int)
    vol[tuple(ids.T)]=1
    # A gentle 3D closing removes isolated double shells in the SDF.
    # A few SG outputs have a second surface inside an otherwise solid head.
    # Close through the interior along all three axes before filling holes.
    core=np.ones_like(vol,dtype=bool)
    for ax in range(3):
        core&=np.maximum.accumulate(vol,axis=ax)>0
        core&=np.flip(np.maximum.accumulate(np.flip(vol,axis=ax),axis=ax),axis=ax)>0
    vol|=ndimage.minimum_filter(core,5)
    d=ndimage.maximum_filter(vol,3)
    d=ndimage.binary_fill_holes(d)
    d=ndimage.minimum_filter(d,3)
    d=gaussian_filter(d.astype('f'),.916)
    v,f,_,_=marching_cubes(d,.469,allow_degenerate=False)
    v,f=components(v*pitch+lo,f,580)
    mesh=trimesh.Trimesh(vertices=v,faces=f,process=False)
    if mesh.volume<0:mesh.invert()
    mesh=reduce(mesh,108000)
    print('surface',i,len(mesh.faces),round(mesh.volume/1.e6,3),flush=True)
    np.savez(dest,v=rows(mesh.vertices),f=np.array(mesh.faces,'i'))
def polar(v):
    x,y,z=v.T
    a=np.arctan2(x,z+12.)
    r=np.hypot(x,z+12.)
    return a,y,r
def profile(v,f,k=2.01):
    a,y,r=polar(v)
    # A radius map at fixed height. It is not a texture and never enters the player.
    u=(a/np.pi+1.)*383.5
    b=378-y*2.05
    P=np.column_stack([u,b,r])
    fi=f[np.ptp(u[f],axis=1)<296]
    Z=raster(P,fi,768,602)[0]
    mask=Z>0.
    smooth=lambda g:gaussian_filter(g,(k,k*1.67),mode=('nearest','wrap'))
    Z=smooth(np.where(mask,Z,0.))/np.maximum(smooth(mask.astype('f')),.001)
    return lambda a,y:sample(Z,(a/np.pi+1.)*383.5,378-y*2.05)
def coif(fit):
    i=fit.i
    # Use the continuous remesh of the same SG surface for the crown.
    wash(i)
    clean=np.load(work/f'floor{i:02}.npz')
    V=fit.warp_scan(clean['v'].astype(float));F0=clean['f']
    # Align the posterior skull and the height of the bun within the live
    # figure. Preserve silhouettes, low bells and pins, even above the cap.
    az,y,r=polar(V)
    reach=fit.v[:,1].max()
    maxTop=np.clip(fit.head_height,reach+20,reach+64)
    if i in [5,6,7]:maxTop=max(maxTop,reach+43)
    if i==18:maxTop=reach+21
    if i==15:maxTop=min(maxTop,reach+27)
    if i==11:maxTop=max(maxTop,reach+45)
    V[:,1]=y*(1.+S(3.,83.,y)*(maxTop/np.max(y)-1.))
    # Regulate width and depth while keeping each individual's profile.
    faceW=np.quantile(abs(V[(V[:,1]>26)&(V[:,1]<66),0]),.977)
    side=np.clip((81.4 if not fit.child else 78.5)/faceW,.77,1.168)
    V[:,0]*=side
    rear=V[:,2].min()
    expected=np.min(fit.v[:,2])-17.-(27 if i in [1,3,8,16,18] else 5.)
    V[:,2]*=1+(np.clip(expected/rear,.775,1.22)-1)*S(1,-73,V[:,2])
    a,y,r=polar(V)
    H=hem(i,a)
    gap=y-H
    if i==18:gap+=S(75.,110.,-V[:,2])*S(2.08,2.57,abs(a))*24
    keep=(gap> -8.4)&(y> (-74 if i==18 else -64.1))
    V,f=components(V,F0[keep[F0].all(axis=1)],310)
    base=profile(fit.v,F,2.16)
    scan=profile(V,f,4.2)
    a,y,r=polar(V);H=hem(i,a)
    gap=y-H
    if i==18:gap+=S(75.,110.,-V[:,2])*S(2.08,2.57,abs(a))*24
    shell=base(a,y)
    # Never inflate the actual ears into a second horizontal crest.
    overlap=S(.933,1.46,abs(a))*(1.-S(1.54,1.866,abs(a)))*(1.-S(7,32,y))
    shell=np.minimum(shell,119.-overlap*47.2)
    target=scan(a,y)
    ridges=np.clip(r-target,-9,8)
    # Furrows along the part and the small secondary tufts catch rim light.
    flow=np.sin(23*a+.059*y+1.7*np.cos(a*5-.046*y))+np.sin(57*a+.094*y+.41*np.sin(.38*y))*.415
    seam=-3.97+6.18*S(-6.,3.22,gap)+6.37*S(1.53,21.,gap)+.689*flow
    if i in CLOTH:seam+=.86*S(-1,3,gap)
    integrated=seam+shell+(.205+.571*S(5,24,gap))*ridges
    mix=S(11,43,gap)
    strong=np.maximum(shell+3.+.38*flow,r)
    strong=blend(strong,r,S(reach-18,reach+1,y))
    radius=blend(integrated,strong,mix)
    # Above the crown, let the full overhang of every knot remain concave.
    radius=blend(radius,r,S(reach-15,reach+13,y))
    radius=blend(radius,r,S(100,125,r)*S(6,18,gap))
    radius=np.maximum(2.,radius)
    V[:,0]=radius*np.sin(a);V[:,2]=radius*np.cos(a)-12
    # Smooth a few jagged tips in the scanned hair instead of smoothing
    # the more legible broad angular ridges and bindings at the forehead.
    from trimesh.smoothing import filter_taubin
    mesh=trimesh.Trimesh(V,f,process=False)
    filter_taubin(mesh,lamb=.444,nu=.406,iterations=6)
    mesh=reduce(mesh,19200 if i in [1,5,8,11,12,16,18] else 15700)
    V=rows(mesh.vertices)
    f=np.array(mesh.faces,'i')
    a,y,r=polar(V);H=hem(i,a)
    # A final fit after decimation. Keep the hair above the brow surface
    # from the moment the roots turn opaque, including on a raised brow.
    shell=base(a,y)
    front=(1.-S(1.153,1.268,abs(a)))*(1.-S(reach-10,reach+1,y))
    R=r+front*S(-.763,3.45,y-H)*np.maximum(0,shell+1.85-r)
    V[:,0]=R*np.sin(a);V[:,2]=R*np.cos(a)-12.
    # Thin under-comb along the leading edge. The neural surface can
    # have a rolled undercut. Where the face angles beyond it, the small
    # opening must show dark roots rather than the wearer's bare scalp.
    if i==13:
        az=np.linspace(-1.22,1.22,126)
        A=np.broadcast_to(az,(22,126))
        h=hem(i,A)+np.linspace(.61,27.,22)[:,None]
        r=base(A,h)+.84
        v0=np.stack([r*np.sin(A),h,r*np.cos(A)-12.],axis=2).reshape(-1,3)
        j=np.arange(A.size).reshape(A.shape)[:-1,:-1].ravel()[:,None]
        ix=len(V)+np.vstack([j+[0,1,126],j+[1,127,126]])
        V=rows(np.vstack([V,v0]))
        f=np.asarray(np.vstack([f,ix]),'i')
    # A varying contact shadow along the fitted hairline on the underlying
    # face also prevents an edge seam appearing on a very wide open mouth.
    b,h,_=polar(fit.v)
    cover=h-hem(i,b)
    AO=np.asarray(field('A'+str(i)),float)
    AO*=1.-S(-8.1,2.5,cover)*(.39 if i==18 else .597)
    # Sink the covered portion of the control cage. Leave the temples and
    # every vertex used by the lips, eyes and ears in their original space.
    crown=S(7,37,cover)*S(10,55,h)
    fit.v[:,0]*=1-.18*crown
    fit.v[:,2]=(fit.v[:,2]+12.)*(1-.178*crown)-12.
    fit.v[:,1]-=crown*8.
    return V,f,np.clip(AO,12,255).astype('B')

# Local dye recipe. These colours supply the parts that were not visible in
# the single conditioning view. The overlying reference is a fixed UV chart.
coastlines={2:(140,80,57),5:(42,37,40),6:(37,38,44),7:(37,37,37),9:(134,94,54),10:(40,46,60),17:(59,65,82)}
tones={
    1:(50,38,31),3:(46,38,34),4:(85,82,79),8:(86,78,74),11:(55,40,30),12:(48,37,33),
    13:(47,35,28),14:(54,46,39),15:(100,93,85),16:(44,33,29),18:(153,145,133)
}
def pigment(fit,V,f):
    i=fit.i
    a,y,r=polar(V)
    x,y,z=V.T
    H=hem(i,a)
    hemY=y-H
    side=np.abs(a)
    top=V[:,1].max()
    q=fit.im
    colour=np.array(tones.get(i,(51,43,39)),'f')
    dye=np.array(coastlines.get(i,colour),'f')
    # Project one neutral albedo, folding the rear part out of its view.
    # The UV fits the top and both sides independently.
    scale=fit.head_height/top
    ux=x*(1.013-.102*S(68,111,y))
    uy=y*scale
    pos=fit.toPX(np.column_stack([ux,uy]))
    # Hat/kerchief bands and a few of the accessory pins have a separate
    # strip of material from the actual hair in the reference.
    y0=int(max(0,fit.c[1]-fit.head_height/fit.scale[1]-1))
    y1=int(min(fit.n,fit.c[1]+fit.dist*.342))
    x0=0;x1=fit.n
    tex=q[y0:y1].copy()
    skin=(tex[:,:,0]-tex[:,:,2]>37)&(tex[:,:,0]>113)&(tex[:,:,0]>tex[:,:,1]*1.12)
    y2,x2=np.indices(tex.shape[:2])
    white=(tex.min(axis=2)>222)&(tex.max(axis=2)-tex.min(axis=2)<25)
    value=grayscale(tex)
    filterSkin=(np.maximum(skin*1.,white*1.)>.5)
    if i==9:filterSkin&=(value>141)|(y2>fit.c[1]-.83*fit.dist)
    if i==2:filterSkin&=(value>136)|(y2>fit.c[1]-.66*fit.dist)
    if i in (1,5,8):
        filterSkin&=(value>197)|(y2>fit.c[1]-.997*fit.dist)
    if i in [4,11,12,13]:
        filterSkin|=(value>149)&(y2<.548*tex.shape[0])
    mask=blur(filterSkin.astype('f'),2.15)
    cast=S(.5,.2,mask)
    texture=np.maximum(8.,tex)
    tail=np.median(value[~filterSkin])
    texture=blend(np.broadcast_to(dye,tex.shape),texture,cast)
    texture=np.clip(texture,7.,215.)
    uv=np.column_stack([(pos[:,0]-x0)/(x1-x0),1.-(pos[:,1]-y0)/(y1-y0)])
    uq=np.clip(uv,0.,1.)
    mass=(1-S(.78,1.383,side))*S(-19,18,z)
    wear=S(5,24,hemY)
    mass*=.846*S(1.8,14,hemY)*S(.91,.55,sample(mask,pos[:,0],pos[:,1]-y0))
    shadow=.84+.12*S(4,40,hemY)
    if i in CLOTH:
        hat=S(-8,11,hemY)*(1.-S(85,109,y)) if i in [2,9,17] else S(-18,9,hemY)
        hat*=S(3.,27.,y)
        if i==9:
            # A narrow binding around the temples. Above and under the
            # knot the seeker's hair remains exposed in a rear view.
            binding=y-(42.3+26.4*np.cos(a)+2.22*np.sin(3*a)+1.18*np.cos(5*a))
            hat=S(-18.6,-13.1,binding)*(1-S(13.,18.,binding))
    else:hat=np.zeros(len(V))
    base=blend(np.broadcast_to(colour,(len(V),3)),dye,hat)
    # Layered twine, silk binding and modest variations on the grey crops.
    def band(distance,width):return S(width,width*.81,abs(distance))
    if i in [2,17,9]:
        line=binding if i==9 else y-H-18.-4.51*np.sin(a*3)-1.31*np.sin(a*7)
        shade=.71+.32*G(line-3.,16)+.21*np.sin(line*.455+.1*abs(y))+.078*np.cos(.95*line)
        base=base*blend(np.ones_like(line),shade,hat)[:,None]
    if i in [4,13,14,15]:
        D=np.array({4:(120,90,61),9:(82,64,41),13:(169,62,39),14:(138,109,77),15:(198,163,99)}[i])
        delta=y-top+21.92+3.75*np.sin(a)
        base=blend(base,D,band(delta,6.6)*S(76,97,y))
    if i==7:
        base=blend(base,np.array([106,78,54]),band(y-top*.64-2.2*np.cos(a*3.),8.15))
    if i in [11,12]:
        belt=(S(94,113,y)*(1-S(37,54,r))) if i==11 else S(68,84,abs(x))*S(31,77,y)*G(y-87.,24)
        base=blend(base,np.array([132,49,31]),belt*.92)
    if i in [1,5,8]:
        # Warm shafts on the genuine SG pin, only at its measured height.
        high=top*(.82 if i not in [5] else .593)
        pin=S(38.,56.,abs(x))*band(y-high-1.62*np.sin(a+1.16),3.3)*S(-77,-44,z)
        base=blend(base,np.array([168,119,65]),pin)
    rim=G(y-9.3,34.)*G(side-1.5,.56)
    base=base*(1-.188*rim)[:,None]
    cells=.117*np.cos(47.35*a+.048*y+np.sin(.18*y)+i)+.126*np.sin(13*a+.13*y+3.11*np.sin(.028*y+a))
    soft=.080*np.sin(x*.63+y*.029+z*.289)
    base*=np.expand_dims((1+cells+.048*np.sin(y*.9+a)+soft)*shadow,1)
    # Each strand gets a little variation independent of illumination.
    dye=np.clip(base,9,228)
    return texture,uq,np.column_stack([dye,mass*255])
def surface_guide(fit,V,f):
    """Compact radial guide for the individual fine hairs. Use the exposed
    skin for the roots and the exterior of the sculpt for the length."""
    az=(np.arange(320)/160.-1)*np.pi
    hairline=hem(fit.i,az)
    steps=np.arange(-24,77,2.)
    h=hairline[None,:]+steps[:,None]
    a=np.broadcast_to(az,h.shape)
    scalp=profile(fit.v,F,1.42)(a,h)
    cap=profile(V,f,1.92)(a,h)
    overlap=S(1.016,1.344,abs(a))*(1-S(1.53,1.965,abs(a)))*(1-S(8,30,h))
    scalp=np.minimum(scalp,119.-overlap*47.2)
    # Avoid snagging a strand on a projecting pin or tracing a loop around an ear.
    r=np.maximum(scalp,cap)
    r=np.minimum(r,118.)
    r=np.maximum(r,12.)
    r=gaussian_filter(r,(.416,.592),mode=('nearest','wrap'))
    guide=np.vstack([hairline,r])
    assert guide.shape==(52,320) and np.isfinite(guide).all()
    return np.rint(guide*40.).astype('<i2').tobytes()

def export(fit,V,f,AO):
    i=fit.i
    prefix=out/f'p{i:02}'
    texture,uv,baked=pigment(fit,V,f)
    # Keep the published cloth pattern for the two tied headscarves. Their
    # vertex colours were baked before the seeker's binding was retuned.
    # A changed mesh or an explicit repaint uses the procedural dyes above.
    swatch=work/f'kerchief{i:02}.npz'
    if swatch.is_file() and not os.environ.get('REPAINT'):
        with np.load(swatch,allow_pickle=False) as print_layer:
            if (np.array_equal(print_layer['xyz'],np.rint(V*110.)) and
                    np.array_equal(print_layer['tri'],f)):
                baked[:,:3]=print_layer['rgb']
    rgb(out/f'p{i:02}-hair.jpg',texture,92)
    assert len(V)<65536 and np.max(abs(V))<296 and f.max()<len(V)
    crown=struct.pack('<II',len(V),len(f))+np.rint(V*110.).astype('<i2').tobytes()+np.rint(uv*65535.).astype('<u2').tobytes()+np.rint(baked).astype('B').tobytes()+np.asarray(f,'<u2').tobytes()
    (out/f'p{i:02}.crown').write_bytes(zlib.compress(crown,9))
    atlas=faceAtlas(fit)
    v=fit.v
    # Bind beard roots to the fitted neutral face instead of the previous
    # distance field. The lower dense strip is indexed in 1mm increments.
    depth=field('field'+str(i)).copy()
    pixel=v.copy()
    pixel[:,0]=82+v[:,0]
    pixel[:,1]=129+v[:,1]
    z=raster(pixel,F,165,180)[0]
    depth[104*49:]=np.rint(np.maximum(z,0)*200.).astype('<u2').ravel()
    (out/f'p{i:02}.shape').write_bytes(np.rint(v*125.).astype('<i2').tobytes()+depth.tobytes()+AO.tobytes()+surface_guide(fit,V,f))
    meta=dict(actor=i,source='TripoSG',shift=fit.shift,tone=fit.tone,tris=len(f),height=np.round(float(V[:,1].max()),3))
    (out/f'p{i:02}.json').write_text(json.dumps(meta,separators=(',',':')))
    print(i,meta,flush=True)
    return atlas,texture,uv,baked
def make(i):
    fit=Fit(i).scan()
    V,f,AO=coif(fit)
    atlas,texture,uv,baked=export(fit,V,f,AO)
    vs=np.vstack([fit.v,V])
    fs=np.vstack([F,f+len(fit.v)])
    u=chart(fit.v)[:,:2]
    hairs=uv*[texture.shape[1],-texture.shape[0]]+[0,texture.shape[0]]
    charts=np.vstack([u,hairs])
    c=np.vstack([np.column_stack([np.zeros_like(fit.v),np.full(len(fit.v),255)]),baked])
    def show(ang):
        def cl(hit,b,mask,light,norm):
            pixels=bary(fs,hit,b,charts,mask)
            co=bary(fs,hit,b,c,mask)
            cap=(hit[mask]>=len(F))
            hue=sample(atlas,pixels[:,0],pixels[:,1])
            hue[cap]=blend(co[cap,:3],sample(texture,pixels[cap,0],pixels[cap,1]),co[cap,3]/255.)
            return (hue*(.61+.39*light)[:,None])[:,::-1]
        return draw(vs,fs,ang=ang,n=341,u=1.14,c=(0,18),bg=91,extra=cl)
    img=np.hstack([show(q) for q in (0,60,145)])
    cv2.imwrite(str(work/f'colour{i:02}.jpg'),img,[cv2.IMWRITE_JPEG_QUALITY,93])
if __name__=='__main__':
    for i in map(int,sys.argv[1:]):
        make(i)
