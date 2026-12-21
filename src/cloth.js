import {T,v,mesh,group,Shapes,K,TAU,PI,cos,sin,clamp,G,S,lerp,sat,max,min,sqrt,abs,rand,organic,paint,textile,attr} from './kit.js'
import {cuffDynamics,hemDynamics} from './drape.js'
import {easeShawl} from './warmth.js'
import {drapedLayers} from './capes.js'
import {bodyFolds,sleeveCuts,shoulderFolds} from './cut.js'
// Cross-collar robes. Local y=0 at the pelvis, +Z at the chest.
const up=v(0,1,0),forward=v(0,0,1),down=v(0,-1,0),horizontal=v(1,0,0)
const sq=x=>x*x
function cubic(points,x){
 let i=0;while(i<points.length-2&&x>points[i+1][0])i++
 let a=points[i],b=points[i+1],l=points[max(0,i-1)],r=points[min(points.length-1,i+2)],t=sat((x-a[0])/(b[0]-a[0]))
 let tangent=(p,q)=>(q[1]-p[1])*(b[0]-a[0])/(q[0]-p[0])
 return lerp(a[1],b[1],t*t*(3-2*t))+t*(1-t)*((1-t)*tangent(l,b)-t*tangent(a,r))
}
const profiles=[
 [[-.01,.162],[.107,.154],[.15,.17],[.199,.163],[.293,.172],[.368,.175],[.421,.169],[.464,.136],[.499,.092],[.535,.059],[.545,.05]],
 [[-.01,.121],[.115,.112],[.162,.12],[.224,.119],[.331,.131],[.38,.122],[.426,.102],[.464,.084],[.511,.057],[.545,.053]]
]
function torsoProfile(s){
 const drape=bodyFolds(s)
 let scale=s.build,waist=s.female?.017:.005
 return (a,y,flat=false)=>{
  let x=sin(a),z=cos(a),dy=y-.16,b=S(.105,.179,y),seed=s.id
  let f=.005*sin(13*a+3*y+sin(y*18+seed))+.0029*cos(28*a-9*y+seed)+.003*sin(42*a+9*y)
  let tuck=sin(8*a+seed)*.012
  let c=G(dy-tuck-.017,.016)*.006-G(dy-tuck-.043,.014)*.004
  const chest=s.female&&!s.kid?.016*G(y-.353,.07):0
  let front=.0032*sin(y*56+a*4+2*sin(a*3-y*4))+.0016*sin(y*102+a*6+2*cos(a*3))
  let w=(cubic(profiles[0],y)-waist*G(dy-.03,.14))*scale
  let d=(cubic(profiles[1],y)+chest-waist*.44*G(dy-.06,.105))*scale
  // Cloth compresses into the knot instead of ending behind an open sash.
  w+=.0102*G(y-.154,.025)*scale
  d+=.0075*G(y-.156,.025)*scale
  const tuckIn=.785+.215*S(.003,.111,y)
  w*=tuckIn;d*=tuckIn
  let wr=b*(1-S(.414,.516,y))
  let ripple=flat?0:drape(a,y)+(f*.324+c*.389+front*.39+.00231*sin(8*a+7*y+.88*cos(2*a+19*y))*G(y-.267,.077))*wr*(1-.43*G(y-.143,.035))
  return [w+ripple,d+ripple*.979,.002-.015*G(y-.462,.144)+.013*G(y-.02,.134)]
 }
}
function modifyUV(g,x,y,from=0){
 let a=g.uv
 for(let j=from;j<a.length;j+=2){a[j]*=x;a[j+1]*=y}
}
export function coatPattern(s){
 let fabric=new Shapes(),details=new Shapes(),body=torsoProfile(s)
 const coat=K(s.coat),edge=K(s.edge),belt=K(s.belt),light=K(s.uniform?0xc9a15f:0xb6a27d),inner=K(s.female?0xe9dac1:0xd2c9ac)
 
 const surface=(a,h)=>{
  let [w,d,t]=body(a,h)
  return v(w*sin(a),h,t+d*cos(a))
 }
 // The continuation around the nape is part of the same band, including both folded edges.
 // The shell terminates inside the lapels; the facing wraps around it without a floating strip.
 // Sleeve armholes are the exact boundary vertices of two elliptical panels.
 const seam=[[],[]],N=56,H=40,div=2,cols=N*div+1
 function shell(i,j){
  let side=i<28?1:-1,dx=i-(side>0?14:42),dy=j-29
  let radius=Math.hypot(dx,dy),square=max(abs(dx),abs(dy))
  let q=lerp(1,square/max(.001,radius),1-S(8,12,square))
  let a=(i+dx*(q-1))*TAU/N,h=lerp(-.006,.531,(j+dy*(q-1))/H)
  let p=surface(a,h)
  let top=S(.45,.532,h)
  p.y-=top*(.021+.012*cos(a))
  p.z-=.008*top
  p.y+=.002*G(h-.473,.06)*sin(a)**2
  if(j>37){
    let b=S(37,H,j)
    p.x=lerp(p.x,.039*sin(a),b)
    p.z=lerp(p.z,.051*cos(a)-.012,b)
  }
  if(p.z>0){
   const v=S(.438,.497,p.y)*(1-S(.023,.041,abs(p.x)))
   p.y-=v*.035
   p.z-=v*.033
  }
  return p
 }
 fabric.grid(N*div,H*div,(u,w,i,j)=>{
  i/=div;j/=div
  let h=lerp(-.006,.531,w),a=TAU*u
  let p=shell(i,j)
  const ix=i<28?14:42,edge=max(abs(i-ix),abs(j-29))
  if(edge===8&&(i%1||j%1)){
    p=shell(Math.floor(i),Math.floor(j)).lerp(shell(Math.ceil(i),Math.ceil(j)),.5)
  }
  const angle=Math.atan2(p.x,p.z),colour=1+.078*cos(6*angle+4.81*w+s.id)
  const r=body(a,h),h0=(r[0]-body(a,h,true)[0])
  return [p,p.z>0&&abs(p.x)<.017+.024*S(.425,.462,p.y)&&p.y>.421?inner:coat,colour*(1-.31*G(h-.126,.033))*(.973+.018*cos(a*13+7*w)+.024*sin(28*a+11*w))*(1+.143*clamp(-1,1,h0*74))]
 },coat,false,(u,w)=>{let i=u*N+.00001,j=w*H+.00001;return (i>=6&&i<22||i>=34&&i<50)&&j>=21&&j<37})
 for(let side of [-1,1]){
  for(let k=0;k<64;k++){
   let x=k<8?-k:k<24?-8:k<40?k-32:k<56?8:64-k
   let y=k<8?8:k<24?16-k:k<40?-8:k<56?k-48:8
   const at=(side>0?14:42)+side*x,up=29+y
    // Store the matching vertex on the coat so light rolls continuously
    // over the shoulder, even when the sleeve is raised.
    const point=shell(at,up)
    point.slot=div*(at+up*cols)
    seam[side>0?1:0].push(point)
  }
 }
 modifyUV(fabric,1.1,.55)
 if([16,1,13].includes(s.id)){
    for(let n=0;n<fabric.uv.length;n+=2)fabric.uv[n]+=s.id===16?17:14
 }
 // Two under-collar layers, including the folded edge just below the throat.
 const facing=(s,t)=>{
   const f=s-.5
   const x=f*(.047+.005*t)+Math.sign(f)*S(.329,.5,abs(f))*.012*S(.748,1,t)
   const top=.461+.031*Math.pow(Math.abs(2*f-.066),1.25)-.004*f
   const h=lerp(.348,top,t),[r,d,z]=body(0,h)
   const p=z+.0068+d*sqrt(max(.001,1-sq(x/r)))+.001*cos(2*PI*s+t)
   const placket=G(f-.113*sin(4*t+.2),.211)*G(t-.316,.326)
   return v(x,h,p-.008*S(.783,.993,t)-.008*S(.787,1,abs(f)*2)+.002*placket-.013*(1.-S(.003,.129,t)))
 }
 fabric.grid(26,19,(s,t)=>[facing(s,t),inner,.857+.06*sin(6*s+t)+.12*G(t-.958,.043)],inner)
 for(let sign of [-1,1]){
   const lip=(e,w)=>{
     const f=e-.5
     const t=w*1.64, u=.5+sign*((t-.263)*.644+f*.151)
     let y=.895+.097*t-.053*f
     let p=facing(clamp(0,1,u),y)
     p.y=lerp(.428,.486,t)-.004*f
     p.x=sign*((t-.262)*.041+.016*f)
     p.z+=.00435+.00144*sin(PI*e)+.0026*sign-.00072*t
     // Continue the fold around the neck. A short, straight cut would
     // leave a sharp end visible in a three-quarter profile.
     if(t>.56){
       const k=S(.56,1.064,t)
       const axis=.971+.029*s.build
       const x=cubic([[.32,-.002],[.654,.016],[.906,.031],[1.174,.047],[1.372,.054],[1.64,.053]],t)
       const z=cubic([[.3,.099],[.61,.077],[.879,.06],[1.153,.044],[1.396,.025],[1.64,.003]],t)
       const h=cubic([[.4,.451],[.811,.475],[1.16,.483],[1.421,.473],[1.64,.438]],t)
       p.lerp(v(sign*(x*axis+.0134*f),h-.0113*f,z+.0019*sign+.0012*sin(PI*e)+.029*(s.build-1)*(1-S(.68,1.29,t))),k)
     }
     return p
   }
   fabric.grid(7,32,(e,t)=>[lip(e,t),inner,(.926+.081*sin(PI*e))*(1-.379*S(.573,1,t))],inner)
   details.tube(t=>lip(.09,t),.00081,inner,5,38)
   details.tube(t=>lip(.786,t),.00048,K(0xbda880),5,38)
 }
 // Wrap the white lining inside the collar. The visible underlap stops under the other fold.
 for(let side of [-1,1]){
  function collar(w,q){
   // The front edge extends from the right hip to the left of the neck.
   // Tuck the short underlap inside as the bands cross.
   w=side<0?lerp(.412,1,w):w
   q*=s.binding
   // Vary the crossing height and bias as well as the width of the band.
   const bw=lerp(.994,s.build,.475)
   const z0=.0629+.0011*q+S(-.216,1,q)*.064*(s.build-1)
   const y0=.481-.014*q
   const x0=.048+.0221*q
   if(w>=.74){
    // Roll each facing smoothly over the trapezius and around the nape.
    let f=(w-.74)/.26
    // The width of the braid is independent from the size of the
    // neckline. Fit the under-collar to a section through this actor's
    // trapezius, and spread the low edge over the garment's shoulder.
    const k=(q/s.binding+1.13)/2.205,opening=S(.0,.236,f)
    const female=s.female&&!s.kid,soft=female&&s.id!==18
    const girth=(soft?.938:s.id===5?1.098:s.id===12?1.056:s.id===18?1.027:s.id===7?1.037:1)
    const band=s.binding*1.075
    const v1=.048+.0221*band
    const warm=soft?.009:female?.008:s.kid?.0018:0
    const wrap=cubic([[-.17,.014],[0,.048-.02497*s.binding],[.17,.044*girth],[.38,.058*girth],[.53,.0556*girth],[.681,soft?.039:.043],[1,0],[1.319,soft?-.039:-.043]],f)
    const rear=.066-warm
    const inside=cubic([[-.17,.082],[0,.0629-.001243*s.binding],[.17,.0405],[.38,-.002],[.53,-.033+warm*.47],[.681,-.056+warm],[1,-rear],[1.319,-.056+warm]],f)
    const cap=cubic([[-.17,.468],[0,.481+.01582*s.binding],[.17,.523],[.38,.538],[.681,.538],[1,.535],[1.319,.538]],f)-.0032*S(1.048,1.118,s.build)*opening
    const back=.0971+.087*(s.build-1)+.002*(s.binding-1)
    const wide=cubic([[-.17,v1-.008],[0,v1],[.174,(.09-.018*(1.-s.binding))*bw],[.388,(.104-.059*(1.-s.binding))*bw],[.545,(.093-.048*(1.-s.binding))*bw],[.69,.073*bw],[1,0],[1.31,-.073*bw]],f)
    const low=cubic([[-.17,.081],[0,.0629+.0011*band+.064*(s.build-1)],[.174,.038],[.388,-.008],[.545,-.044],[.69,-.073-.03*(s.build-1)],[.857,-.0925-.072*(s.build-1)],[1,-back],[1.143,-.0925-.072*(s.build-1)]],f)
    const edge=cubic([[-.17,.438],[0,.481-.014*band],[.142,.469],[.395,.484],[.542,.483],[.65,.474],[.775,.477],[.907,.474],[1,.472],[1.093,.474]],f)+(.013*(s.build-1)-.008*(s.binding-1)+.0025*S(1.047,1.117,s.build))*opening
    const bend=4*k*(1-k)*S(.044,.434,f)
    let x=lerp(wrap,wide,k)+.0033*bend*sin(f*PI)
    let z=lerp(inside,low,k)-.0052*bend*S(.374,.87,f)
    // The farmer's folded band has been washed and pressed flat.
    // The stiffer outer facing of a ceremonial robe can stand higher.
    const turnDown=[.012,.028,.027,.022,.018,.001,.005,.005,.006,.022,.019,.031,.022,.027,.024,.036,.029,.032,.011][s.id]
    const slump=turnDown*S(0,.227,f)*(1-.848*k)*(1.-.687*S(.45,.903,f))
    // The working collar lies lower on the shoulder. Its front edge is
    // continuous with the portion of the facing already on the chest.
    const edgeSet=S(.032,.323,f)*(1.-S(.429,.914,f))
    const lining=s.uniform||s.id===0||s.id===18?0:1
    x+=lining*.003*edgeSet*(.429+.571*k)
    z+=lining*.0048*edgeSet*(1.-k)
    if(!s.uniform)z+=.006*G(f-.125,.104)*sin(PI*f)
    let y=lerp(cap,edge,k)+(.0038+.0027*G(f-.37,.31))*bend-slump
    x+=sin(f*PI)*(.0051+.0052*sin(f*PI))*bend
    z-=.00227*sin(f*PI)*bend
    return v(side*x,y+.0011*sin(f*11+q)*sin(PI*f),z)
   }
   const u=w/.74
   let h=.089+.392*u-q*.014
   const relaxed=s.vest?.018:s.uniform?-.023:s.kid?.014:s.id===16?-.019:s.id===1?.016:0
   h+=sin(PI*u)*relaxed
   let center=cubic([[0,-.092],[.23,-.079],[.46,-.043],[.643,.004],[.895,.038],[1,.048],[1.104,.062]],u)
   center+=([.002,.011,-.014,-.006,.007,-.007,-.004,-.006,.003,.008,.006,.003,.009,.008,.003,-.008,-.009,-.011,.009][s.id])*sin(PI*u)
   let x=side*(center+q*(.027-.0049*S(.68,1,u)))
   let [r,d,z]=body(0,h)
   // Filter the pleats across the width of the stiff linen facing.
   let a=Math.asin(clamp(-.984,.984,x/r))
   r=(cubic(profiles[0],h)-(s.female?.017:.005)*G(h-.19,.14))*s.build
   d=(cubic(profiles[1],h)+(s.female&&!s.kid?.016*G(h-.353,.07):0)-(s.female?.0075:.0022)*G(h-.22,.105))*s.build
   let front=z+d*sqrt(max(.001,1-sq(x/r)))
   let thickness=.0098+.0024*cos(q*2.4)+.00064*sin(q*11+u*5)+.00126*sin(u*26+q)+.00249*G(u-.41,.124)*cos(25*u-3*q)
   // Hide the inner lining exactly where this facing passes underneath
   // the diagonal flap. Different widths and heights cross at different u.
   const coverage=2*center+(1.075*s.binding+q)*(.027-.0049*S(.68,1,u))
   const under=S(-.015,.013,coverage)
   let layer=side>0?.0124*G(u-.621,.174):-.038*(1-under)
   let zz=front+thickness+layer+.012*G(h-.147,.04)-.01*(1-S(.11,.148,h))
   // Keep the trim proud of the individual chest, including the embroidery
   // at the shoulder. A low-pass contact keeps the facing flat over pleats.
   let threshold=side>0?1:under
   let hit=0
   for(const offset of [-.041,0,.041]){
     const [sx,sz,base]=body(a+offset,h)
     const local=base+sz*sqrt(max(.001,1-sq(x/sx)))
     hit=max(hit,local)
   }
   let delta=hit+.0041-zz
   zz+=.5*(delta+sqrt(delta*delta+.000011))*threshold*S(.126,.177,h)
   if(side>0)zz+=.0042*G(u-.751,.113)
   const high=S(.85,1,u)
   zz=lerp(zz,z0+.215*(1-u),high)
   zz+=.0111*G(h-.456,.023)*S(-.19,.79,q)*S(.94,1.105,s.build)*(1-S(.944,1,u))
   return v(x,h,zz)
  }
  // Turn both edges of the facing into the coat. Close the exposed outer
  // edge at the shoulder and continue the white lining inside the neckline.
  for(let q of [-1.13,1.075]){
   const inset=q<0,lining=inset?inner:K(s.coat).multiplyScalar(.81)
   fabric.grid(4,69,(u,w)=>{
    const p=collar(w,q)
    const path=side<0?.412+.588*w:w
    const b=S(.57,.88,path)
    const anchor=inset?S(.603,.758,path):0
    // Curl the cut edge back into the garment. Drawing the lining all
    // the way to the torso would expose a serrated white wedge on a bow.
    const frontWidth=(1-b)*S(0,.761,u)
    p.x*=1-u*b*(inset?.206:.176)
    p.x+=side*frontWidth*(inset?.017:-.013)
    p.z=lerp(p.z,-.014,.28*u*b)
    p.z-=u*(1-b)*.033
    p.y-=u*b*(inset?.022+.019*S(.698,.887,path):.032)
    if(anchor>0){
       // Turn the facing all the way back to the nape. Bind both
       // flaps on the same physical length despite different UV lengths.
       const amount=anchor*S(.124,1,u)
       p.x*=1-.479*amount;p.z*=1-(.244+.257*S(.749,.893,path))*amount
       p.y=lerp(p.y,.419+.077*S(.698,.873,path),amount)
    }
    return [p,inset?lining.clone().lerp(coat,S(.035,.431,u)*(1-.918*S(.629,.751,path))):lining,.85-.413*u]
   },lining,(side>0)!==inset)
  }
  const trim=s.uniform?K(0xa28453):K(s.edge).multiplyScalar(.71)
  for(let [lo,hi,col,n] of [[-1.13,-.892,inner,3],[-.892,-.78,trim,2],[-.78,.785,edge,11],[.785,.94,trim,2],[.94,1.075,coat,2]]){
   let start=fabric.uv.length
   fabric.grid(n,84,(u,w)=>{
    let q=lerp(lo,hi,u),p=collar(w,q)
    return [p,col,(.832+.092*sin(q*6+w*4))*(1-.11*G(q+.947,.173))]
   },col,side<0)
   if(lo===-.78){
     for(let j=start;j<fabric.uv.length;j+=2){
       fabric.uv[j]=2+s.weave+.089+fabric.uv[j]*.822
       fabric.uv[j+1]*=side>0?.728:.469
     }
   }else modifyUV(fabric,(hi-lo)*.036,.72,start)
  }
  for(let q of [-1.104,-.793,.795,1.06]){
   let c=q===-.793||q===.795?(s.uniform?light:trim):q<0?inner:coat
   details.tube(t=>collar(t,q).add(v(0,0,.00086)),q===1.06?.00146:.00093,c,4,68)
  }
  if(s.uniform||s.id===1||s.id===16){
   for(let j=0;j<30;j++){
    let w=(side<0?.416:.685)*j/30+.019
    details.tube(t=>collar(w+.021*t,-.671+.055*sin(TAU*t)).add(v(0,0,.001)),.00063,light,3,5)
   }
  }
 }
 // Tied textile waist sash with compression folds.
 let f=fabric.uv.length
 const bw=s.uniform?.073:s.female?.076:.068,low=.117-bw*.54
 let pnt=(a,u,step)=>{
  let r=(s.female?.158:.166)*s.build+step+.003*sin(PI*u)
  let y=low+u*bw+.005*cos(3*a+s.id)+.003*sin(6*a+4*u)+.0052*sin(2*a+s.id+u*3.5)
  let d=(s.female?.125:.131)*s.build+step+.005*sin(PI*u)+.022*G(sin(.5*a+.303),.218)+.0035*cos(a)+.0043*G(sin(.5*a-.341),.19)
  return v(r*sin(a),y,d*cos(a)+.007)
 }
 fabric.grid(84,16,(u,w)=>{
  let a=TAU*u,r=.0027*cos(w*12+a*2)+.0017*sin(w*19+a)
  return [pnt(a,w,r),belt,.85+.11*cos(4*a+w*9)]
 },belt)
 modifyUV(fabric,1,.068,f)
 for(let i=f;i<fabric.uv.length;i+=2)fabric.uv[i]-=7
 for(let y of [0,1])details.tube(t=>pnt(t*TAU,y,.001),.0038,belt,6,65)
 let downleft=s.id%2===0?1:-1
 let knot=pnt(downleft*.60,.5,.003)
 let bead=s.uniform?0xc59a53:0x916643
 for(let i of [-1,1])details.tube(t=>pnt(lerp(-PI,PI,t),.5+.096*i+.12*sin(TAU*t+s.id),.0036),.0032,s.uniform?bead:K(s.belt).multiplyScalar(1.52),6,68)
 details.ball(knot,[.024,.016,.015],belt,16,10)
 for(let side of [-1,1]){
  let loop=t=>knot.clone().add(v(side*.04*sin(PI*t),.023*sin(PI*t+side*.55)*sin(t*TAU),.012*sin(PI*t)))
  details.tube(loop,.0042,belt,5,16)
 }
 if(s.uniform){
  let o=pnt(0,.5,.008)
  details.ball(o,[.035,.027,.009],bead,16,10);details.ball(o.add(v(0,0,.005)),[.027,.019,.009],0x72927f,16,10)
 }
 const flex=drapedLayers(s,fabric,details,body,modifyUV)
 return {fabric:fabric.geometry(),details:details.geometry(),cols,H,div,knot,seam,flex}
}
export function torso(chest,s,cut){
 const {fabric,details,cols,H,div,knot,seam,flex}=cut||coatPattern(s)
 const panel=mesh(chest,fabric,textile)
 mesh(chest,details,paint)
 for(const ring of seam)for(const p of ring){
   p.shading=v().fromBufferAttribute(panel.geometry.attributes.normal,p.slot)
   p.tint=v().fromBufferAttribute(panel.geometry.attributes.color,p.slot)
 }
 // Soft clavicle skinning on the robe. Use a compact influence over the
 // shoulder and upper ribcage. The lining and waistband keep their shape.
 // The sleeve uses these very same displaced points for its first edge.
 const {position:xyz,normal:norm}=panel.geometry.attributes
 const fixed=panel.geometry.userData.fixed=new Uint8Array(xyz.count)
 panel.geometry.userData.grid={w:cols,h:H*div+1}
 for(const ring of seam)for(let i=0;i<ring.length;i++){
   const slot=ring[i].slot
   fixed[slot]=fixed[(slot+ring[(i+1)%ring.length].slot)/2]=1
 }
 const original=xyz.array.slice(0,flex?undefined:cols*(H*div+1)*3),restN=norm.array.slice(0,original.length)
 const patches=[[],[]],shift=v()
 const wt=(x,y)=>S(.064,.154,abs(x))*S(.185,.361,y)*(1-S(.464,.523,y))
 for(let i=0;i<original.length;i+=3){
   const outer=i>=cols*(H*div+1)*3
   if(outer&&i<flex.start)continue
   const X=original[i],Y=original[i+1],w=outer?wt(X,Y)*.74:wt(X,Y)
   if(w<.0001&&!outer)continue
   let gx=(wt(X+.001,Y)-wt(X-.001,Y))*500,gy=(wt(X,Y+.001)-wt(X,Y-.001))*500
   patches[X<0?0:1].push(i,w,outer?.74*gx:gx,outer?.74*gy:gy)
 }
 for(let side=0;side<2;side++)patches[side]=new Float64Array(patches[side])
 for(const ring of seam)for(const p of ring)p.rest=p.clone()
 function moveArmhole(side,upper,dir){
   const index=side>0?1:0
   const raised=S(-.823,.264,dir.y),front=dir.z
   shift.set(side*(.005*raised-.003*front+.382*s.span),.772*(upper.y-.398)+.024*raised,.69*(upper.z+.014)+.0205*front)
   const X=xyz.array,n=norm.array
   // Keep the inverse-transpose calculation and the seam coordinates
   // identical, but traverse compact, contiguous influence records.
   const patch=patches[index],sx=shift.x,sy=shift.y,sz=shift.z
   for(let k=0;k<patch.length;k+=4){
      const i=patch[k]|0,w=patch[k+1],gx=patch[k+2],gy=patch[k+3]
      X[i]=original[i]+sx*w;X[i+1]=original[i+1]+sy*w;X[i+2]=original[i+2]+sz*w
      let x=restN[i],y=restN[i+1],z=restN[i+2]
      const f=(x*sx+y*sy+z*sz)/max(.35,1+gx*sx+gy*sy)
      x-=gx*f;y-=gy*f
      const inv=1/(sqrt(x*x+y*y+z*z)||1)
      n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv
   }
   xyz.needsUpdate=true;norm.needsUpdate=true
   for(let i=0;i<64;i++){
     const a=seam[index][i].slot,b=seam[index][(i+1)%64].slot
     const mid=(a+b)/2
     for(let j=0;j<3;j++){
        X[mid*3+j]=.5*(X[3*a+j]+X[3*b+j])
        n[mid*3+j]=.5*(n[3*a+j]+n[3*b+j])
     }
   }
   for(const p of seam[index]){
     p.fromBufferAttribute(xyz,p.slot)
     p.shading.fromBufferAttribute(norm,p.slot)
   }
 }
 if(s.id===18)moveArmhole.shawl=easeShawl(flex.start,xyz.array,original)
 return {knot,seam,moveArmhole}
}
// A continuous cloth grid. Each ring shares its seam vertices for smooth light across the back.
class Tube {
 constructor(parent,n,m,col,uvScale=[.6,.62]){
  this.n=n;this.m=m
  let V=(m+1)*n
  this.g=new T.BufferGeometry();this.X=new Float32Array(V*3)
  let color=new Float32Array(V*3),uv=new Float32Array(V*2),ix=[]
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
   let k=j*n+i,l=j*n+(i+1)%n
   if(j<m)ix.push(k,l,k+n,l,l+n,k+n)
   let a=i/n*TAU,q=j/m
   let c=col(q,a,j,i)
   c.toArray(color,k*3);uv[2*k]=i/n*uvScale[0];uv[2*k+1]=q*uvScale[1]
  }
  this.g.userData.tube={n,m}
  this.normal=attr(new Float32Array(3*V))
  this.normal.setUsage(T.DynamicDrawUsage)
  this.g.setAttribute('normal',this.normal)
  this.pos=attr(this.X);this.pos.setUsage(T.DynamicDrawUsage)
  this.g.setAttribute('position',this.pos);this.g.setAttribute('color',attr(color));this.g.setAttribute('uv',attr(uv,2));this.g.setIndex(ix)
  this.o=mesh(parent,this.g,textile);this.o.frustumCulled=false
 }
 // Away from the camera the renderer already retains just the even
 // rings and columns. Evaluate the expensive fabric constraints only on
 // those vertices. Interpolate the unused samples so normals and contact
 // tests always see the complete surface, including after a level change.
 complete(first,last){
   const stride=3*this.n,p=this.X
   for(let row=first;row<=this.m;row+=row<last?2:1){
      const start=stride*row,end=start+stride
      for(let k=start+3;k<end;k+=6){
        const r=k===end-3?start:k+3
        p[k]=.5*(p[k-3]+p[r])
        p[k+1]=.5*(p[k-2]+p[r+1])
        p[k+2]=.5*(p[k-1]+p[r+2])
      }
   }
   for(let row=first+1;row<last;row+=2){
      const start=stride*row,end=start+stride
      for(let k=start;k<end;k++)p[k]=.5*(p[k-stride]+p[k+stride])
   }
 }
 flush(){
  // Area vector of the one-ring. Interior neighbours are ordered
  // R,D,DL,L,U,UR. Their sum of six cross products equals
  // (D-L)x(DL-R) + (U-R)x(UR-L). On a hem substitute the centre
  // for the missing two neighbours. Leaves every vertex and crease intact.
  const p=this.X,n=this.normal.array,width=3*this.n,end=width*this.m
  for(let row=0;row<=end;row+=width){
   const start=row,last=row+width-3
   for(let k=row;k<=last;k+=3){
      let L=k===start?last:k-3,R=k===last?start:k+3
      let D=row===end?k:k+width,DL=row===end?k:L+width
      let U=row===0?k:k-width,UR=row===0?k:R-width
      const ax=p[D]-p[L],ay=p[D+1]-p[L+1],az=p[D+2]-p[L+2]
      const bx=p[DL]-p[R],by=p[DL+1]-p[R+1],bz=p[DL+2]-p[R+2]
      const cx=p[U]-p[R],cy=p[U+1]-p[R+1],cz=p[U+2]-p[R+2]
      const dx=p[UR]-p[L],dy=p[UR+1]-p[L+1],dz=p[UR+2]-p[L+2]
      const x=ay*bz-az*by+cy*dz-cz*dy
      const y=az*bx-ax*bz+cz*dx-cx*dz
      const z=ax*by-ay*bx+cx*dy-cy*dx
      const h=1/sqrt(max(1e-26,x*x+y*y+z*z))
      n[k]=x*h;n[k+1]=y*h;n[k+2]=z*h
   }
  }
  this.pos.needsUpdate=this.normal.needsUpdate=true
 }
}
export function sleeve(parent,s,side,seam,moveArmhole){
 // A worker ties the cuff close at the forearm, a householder wears gathered sleeves,
 // and the elder and scholar wear a length of fabric that hangs below the wrist.
 const worker=(!s.female&&['indigo','straw','twine','wrap'].includes(s.hat))||s.id===13
 const wide=s.id===0||s.id===5||s.id===8||s.id===18
 const tie=s.hat==='cap'||worker
 const dragCuff=cuffDynamics(s,side,wide,tie)
 const W=s.build*(wide?1.03:tie?.953:s.kid?.96:1)
 const n=64,m=62,col=K(s.coat),trim=K(s.edge),cuff=K(0xb9ae96)
 const row=r=>r<=54?r*.5:r-27
 const cloth=new Tube(parent,n,m,(t,a,k)=>{
  const j=row(k)
  t=j/35
  let c=worker&&j===26?col:worker&&j===28?K(s.belt):j>=31?cuff.clone().lerp(col,.287):j>=27?trim:col
  if(s.vest&&j<27){
    const edge=7
    c=j===edge?trim.clone().lerp(col,.52):j===edge+1?col.clone().multiplyScalar(.36):j===edge+2?K(s.vest).multiplyScalar(.624):j>edge?K(s.vest):col
  }
  return c.clone().multiplyScalar((.941+.043*cos(6*a+6*t)+.026*sin(17*a+8*t))*(j===27||j===30?.678:j>=32?.83-.648*S(31,34,j):1))
 })
 for(let i=0;i<n;i++){
  const c=seam[i].tint
  cloth.g.attributes.color.setXYZ(i,c.x,c.y,c.z)
 }
 // Stretched UVs on the cuff are kept separate from the inner lining.
 const uv=cloth.g.attributes.uv
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
   const r=row(j),k=j*n+i
   uv.setXY(k,-2+.49*((i+n/2)%n)/n,r<22?.022*r:.484+.017*(r-22))
 }
 const vestRows=[0,.12,.241,.357,.478,.586,.685,.731,.759,.782]
 const vestShape=[0,0,0,.0002,.0008,.0021,.0037,.0051,.0043,-.002]
 const h=new Float32Array(n*(m+1)*3)
 const pleats=new Float32Array(n*(m+1)*4)
 const interpolate=(table,t)=>t>=9?table[9]:lerp(table[t|0],table[(t|0)+1],t%1)
 const t0=j=>j<9?s.vest?interpolate(vestRows,j):j*.1:j<10?s.vest?lerp(.782,1,j-9):j*.1:1
 const cuffR=worker?.0413:s.kid?.049:wide?.0566:s.female?.0507:.05
 const wristEnd=worker?.0178:wide?-.008:.003
 const sag=wide?.084:tie?.015:s.female?.052:.039
 const directions=[],shoulders=[]
 for(let i=0;i<n;i++){
  let a=i/n*TAU,w=cos(a),z=sin(a),top=S(-.94,.84,w)
  let A=seam[i]
  // The acromion projects outward. The upper contour is almost horizontal
  // for a short length, then follows the deltoid down into the sleeve.
  const shift=A.shading
  let ctrl=v(A.x+side*(.01+(.074+.974*s.span)*top),A.y-(.019-.177*s.span)*top-.0042,A.z+z*(.009+.002*top))
  // Follow the direction of the sewn panel at the shoulder cap. Leave a
  // little excess material to gather naturally along the armpit.
  const correction=ctrl.clone().sub(A).dot(shift)
  ctrl.addScaledVector(shift,-.287*correction*top)
  ctrl.y=Math.min(ctrl.y,A.y-.0013)
  shoulders.push({w,z,top,ctrl,reach:.016+(.124+s.span*.753)*top,crease:sin(8*a+side*2.2)})
 }
 for(let rowIndex=0;rowIndex<=m;rowIndex++)for(let i=0;i<n;i++){
  let j=row(rowIndex),t=j/35,a=i/n*TAU,joint=G(j-16,4.1)
  let r=lerp(.061+.0069*G(j-10,5.6)+.009*G(j-20,7.8),cuffR+.007,S(21,27,j))
  if(s.vest)r+=.0038*G(j-8.34,.851)-.0021*G(j-10.32,1.32)
  if(wide)r+=.009*S(7,19,j)*(1-S(21,28,j))
  if(tie)r-=.0048*G(j-21,7.09)
  const [rest,compression,ridge,tension,cord]=sleeveCuts(s,side,a,j,wide,worker)
  const k=(rowIndex*n+i)*3,o=(rowIndex*n+i)*4
  if(j<10){
    const [basic,tug]=shoulderFolds(s,a,t0(j),side)
    pleats[o]=basic;pleats[o+1]=tug
  }else{
    pleats[o]=compression;pleats[o+1]=ridge;pleats[o+2]=tension;pleats[o+3]=cord
  }
  r+=rest
  const h0=cloth.g.attributes.color.array
  const wrinkle=1+.116*clamp(-1,1,rest*91)
  for(let c=0;c<3;c++)h0[k+c]*=wrinkle
  if(j>=27)r=cuffR*[1.057,1.045,1.024,1.,.912,.835,.781,.523,.093][j-27]
  r*=W
  h[k]=r*cos(a)
  h[k+1]=r*sin(a)
  h[k+2]=r
 }
 // Expand the fixed pattern into a few cloth-space coefficients.
 // During a frame only the arm angle and fabric tension change.
 const pin=new Float32Array(20*n*5),cat=new Float32Array(20*4)
 for(let r=0;r<20;r++){
   const j=row(r),t=t0(j),b=1-t,wave=sin(PI*t)
   cat.set([b*b*b,3*b*b*t,3*b*t*t,t*t*t],4*r)
   for(let i=0;i<n;i++){
      const {w,z,top,crease}=shoulders[i],o=(r*n+i)*4,h=(r*n+i)*5
      const joint=G(z-.89,.409)*G(w+.129,.69)*G(t-.319,.362)*wave
      let fold=pleats[o]+pleats[o+1]*.52+.0012*crease*wave
      fold-=.0072*G(w+.28-.08*side,.24)*G(t-.33,.23)*z*z
      fold+=.003*sin(i*.44+t*5.5)*G(t-.32,.19)*(1-top)
      if(s.vest)fold+=(j<9?interpolate(vestShape,j):lerp(vestShape[9],0,j-9))*(.54+.46*top)
      pin[h]=fold;pin[h+1]=1.36*pleats[o+1]+joint*.0048*sin(w*9.+t*13.13)
      pin[h+2]=.0026*sin(12*t+4*w-1.5*z)*wave
      pin[h+3]=joint*.0068*sin(t*23.11+w*4.87+side*.71)
      pin[h+4]=joint*.0068*cos(t*23.11+w*4.87+side*.71)
   }
 }
 const tmp=v(),cross=v(),depth=v(),tangent=v(),p0=v(),p1=v()
 const center=v(),inner=v(),qTransport=new T.Quaternion(),sideRef=v()
 const scratch=new Float32Array(n*23*3)
 // Only the thin seam needs an additional relaxation pass. Protect the
 // fixed torso boundary, the outside contour and the intended elbow folds.
 const soften=Array.from({length:22*n},(_,j)=>{
   let ring=Math.floor(j/n)*.5,a=TAU*(j%n)/n
   return S(.0,2.,ring)*(1-S(6.71,10.9,ring))*(.213+.572*(1-S(-.53,.321,cos(a))))
 })
 function relaxFold(){
   let x=cloth.X
   for(let rep=0;rep<2;rep++){
     scratch.set(x.subarray(0,scratch.length))
     for(let k=n;k<22*n;k++){
       let b=soften[k]*.25
       const i=3*k,d=3*n,x0=i-(k%n?3:3-d),x1=i+((k+1)%n?3:3-d)
       for(let c=0;c<3;c++){
         x[i+c]+=b*(scratch[x0+c]+scratch[x1+c]+scratch[i+c-d]+scratch[i+c+d]-4*scratch[i+c])
       }
     }
   }
 }
 const ease=Array.from({length:m+1},(_,r)=>row(r)).map(j=>({
  fade:G(j-16.5,3.2),bulge:G(j-22,6),lift:G(j-21,5),
  drop:S(10,23,j)*(1-S(23,33,j)*(wide?.46:tie?1:.69))*(1-S(32,35,j))
 }))
 return function fit(upper,elbow,wrist,flow,seconds){
  p0.copy(elbow).sub(upper)
  p1.copy(wrist).sub(elbow)
  let la=p0.length(),lb=p1.length()
  p0.multiplyScalar(1/la);p1.multiplyScalar(1/lb)
  moveArmhole(side,upper,p0)
  // Parallel-transport the outside of the sleeve from the hanging arm.
  // The horizontal cross product alone becomes undefined on a forward reach.
  qTransport.setFromUnitVectors(down,p0)
  sideRef.copy(horizontal).applyQuaternion(qTransport).multiplyScalar(side)
  inner.subVectors(p1,p0).normalize()
  let bend=max(.0,1-p0.dot(p1)),turn=S(.018,1.34,bend)
  const motion=dragCuff(wrist,elbow,seconds,turn,flow)
  const arc=min(la*.474,lb*.595,.092+.043*turn)
  const reachUp=S(-.771,.317,p0.y)
  const sweep=Math.acos(clamp(-.999,.999,p0.dot(p1)))
  const outer=v().copy(p1).multiplyScalar(p1.dot(down)).multiplyScalar(-1).add(down)
  const length=outer.length();outer.multiplyScalar(1/max(.47,length))
  const step=cloth.o.geometry.userData.fabricStep||1
  for(let rowIndex=20;rowIndex<=m;rowIndex+=rowIndex>=24&&rowIndex<54?step:1){
   let j=row(rowIndex)
   let {fade,bulge,lift:amp,drop}=ease[rowIndex]
   // Link the two straight runs with a quadratic arc and transport the UV frame
   // through the bend. Compress inner folds in proportion to local curvature.
   let a=sat((j-11)/11),b=1-a
   if(bend<.045)tangent.lerpVectors(p0,p1,a).normalize()
   else{
     const angle=lerp(a,S(-.053,1.053,a),.289)
     tangent.copy(p0).multiplyScalar(sin((1-angle)*sweep)).addScaledVector(p1,sin(angle*sweep)).normalize()
   }
   qTransport.setFromUnitVectors(p0,tangent)
   cross.copy(sideRef).applyQuaternion(qTransport)
   depth.crossVectors(cross,tangent).normalize().multiplyScalar(-side)
   center.copy(elbow)
   if(j<11)center.addScaledVector(p0,-arc-(11-j)*.018)
   else if(j<=22)center.addScaledVector(p0,-arc*b*b).addScaledVector(p1,arc*a*a)
   else{
    let end=lb-wristEnd
    let along=j>31?end-[.004,.022,.042,.058][j-32]:lerp(arc,end,(j-22)/9)
    if(j===26&&worker)along+=.003
    center.addScaledVector(p1,along)
   }
   let pass=fade*turn,innerX=cross.dot(inner),innerZ=depth.dot(inner)
   // Pleats spring away from a flexed elbow. A falling sleeve has a
   // larger fold underneath than over the bones on its top surface.
   const pinch=fade*(.0011+.0038*turn),pattern=sin(2.081*j+.69*side+turn*2.97)
   const hanging=sag*drop*(.274+length*.763)
   const breeze=(.0021*side*flow+motion.z+.00137*sin(seconds*2.81+j*.21))*amp
   let gx=cross.dot(outer),gz=depth.dot(outer)
   const stride=rowIndex>=24?step:1
   for(let i=0;i<n;i+=stride){
    let k=(rowIndex*n+i)*3,w=h[k],z=h[k+1],r=h[k+2],o=(rowIndex*n+i)*4
    const inward=(w*innerX+z*innerZ)/r
    let bunch=pinch*pattern*(.16+max(0,inward))*(.87+.46*abs(z)*16)
    const pull=clamp(0,1,inward+.352)
    const hemWave=(gx*w+gz*z)/r
    const below=clamp(.0,1,.667+.833*hemWave)
    bunch+=((.059+.645*pull)*pleats[o]+(.826-.722*pull)*pleats[o+1])*(.492*turn+.651*motion.tension)
    bunch+=pleats[o+2]*(below*length*(wide?.00461:tie?.00232:.00381)-.00081*turn)
    let shrink=1-pass*(.53+.106*S(1.1,1.83,bend))*max(0,inward)+bunch/max(.02,r)
    let fall=hanging*(.489+.461*hemWave+(.023*pleats[o+3]+.012*pleats[o+2])*amp*below)
    const tx=(cross.x*w+depth.x*z)*shrink,ty=(cross.y*w+depth.y*z)*shrink,tz=(cross.z*w+depth.z*z)*shrink
    cloth.X[k]=center.x+tx+.002*side*bulge+outer.x*fall+motion.x*amp*(.311+below*.911)
    cloth.X[k+1]=center.y+ty+outer.y*fall
    cloth.X[k+2]=center.z+tz+outer.z*fall+breeze*(.381+.731*below)
   }
  }
  const flexC=cos(p0.z*2.7),flexS=sin(p0.z*2.7)
  // The body panel and sleeve share a seam, from nape to underarm.
  for(let i=0;i<n;i++){
    let A=seam[i],k=(20*n+i)*3
    let bx=cloth.X[k],by=cloth.X[k+1],bz=cloth.X[k+2]
    let {w,z,ctrl:c,reach,top,crease}=shoulders[i]
    const shrug=upper.y-.403
    const lift=clamp(-.026,.021,(-p0.y-1)*-.035+shrug)
    const open=max(.0,p0.x*side-.146)
    let dx=bx-p0.x*reach+side*(.017*top-.013)
    let dy=min(A.y+.001+lift-.018*top,by-p0.y*reach+.0021*crease-.009*top)
    let dz=bz-p0.z*reach*.69
    dy=lerp(dy,by-p0.y*reach-.005*top,reachUp*.728)
    let cx=c.x+side*.019*open+(A.x-A.rest.x)
    let cy=c.y+lift*.674*top-.009*open+(A.y-A.rest.y)+reachUp*(.014*top+.028*(1-top))
    let cz=c.z+(.029*p0.z+.15*(upper.z+.013))*top+(A.z-A.rest.z)
    const strain=.169+.54*open+.426*abs(p0.z)+turn*.515
    for(let r=0;r<20;r++){
     let q=(r*n+i)*3,k=(r*n+i)*5
     let f0=cat[r*4],f1=cat[r*4+1],f2=cat[r*4+2],f3=cat[r*4+3]
     let fold=pin[k]+turn*pin[k+2]+strain*(pin[k+1]+pin[k+3]*flexC+pin[k+4]*flexS)
     cloth.X[q]=f0*A.x+f1*cx+f2*dx+f3*bx+side*fold*w
     cloth.X[q+1]=f0*A.y+f1*cy+f2*dy+f3*by+.54*fold*w
     cloth.X[q+2]=f0*A.z+f1*cz+f2*dz+f3*bz+fold*z
    }
  }
  relaxFold()
  if(step===2)cloth.complete(24,54)
  if(moveArmhole.shawl)moveArmhole.shawl(side,cloth.X)
  cloth.flush()
  const normals=cloth.g.attributes.normal
  for(let i=0;i<n;i++){
    const p=seam[i].shading
    for(let j=0;j<5;j++){
      const slot=j*n+i,w=1-S(.0,4.78,j)
      tmp.fromBufferAttribute(normals,slot)
      // Opposite winding on the two sleeves.
      if(tmp.dot(p)*side>-.25){
       tmp.multiplyScalar(1-w).addScaledVector(p,w*side).normalize()
       normals.setXYZ(slot,tmp.x,tmp.y,tmp.z)
      }
    }
  }
 }
}
export function boot(parent,s,side){
 const part=new Shapes(),cotton=new Shapes(),sole=K(0x795b3c),shoe=K(s.uniform?0x211d19:0x302824)
 const profile=(u,w,base)=>{
  const a=TAU*u,t=cos(a),y=base?- .076+.019*w:-.058+.076*w
  let curve=.024*G(t-1,.23)
  let r=base?.063+.002*sin(PI*w):.062*(1-.43*w*w)
  let z=(t*(base?.132:.131-.076*w*w))+.052*(base?1:1-w)
  return v(sin(a)*r*(1+.16*t),y+curve*(base?1:1-w)-.02*w*max(t,0)*(base?0:1),z)
 }
 part.grid(34,4,(u,w)=>profile(u,w,true),sole)
 part.grid(34,1,(u,w)=>profile(u,0,true).multiply(v(w,1,w)),sole)
 cotton.grid(34,12,(u,w)=>profile(u,w,false),shoe)
 part.tube(t=>profile(t,1,true),.0026,K(0x957751),5,34)
 part.tube(t=>profile(t,.4,false),.0021,sole,4,34)
 cotton.bake(parent,textile);part.bake(parent,organic)
}
export function leg(upper,calf,s,side){
 let color=K(s.pants),trim=K(s.uniform?0x382d20:0x4b3c2f)
 const leg=new Shapes(),wraps=new Shapes()
 const ring=(out,n,c,r,d)=>{
  out.grid(26,n,(u,w)=>{
   const a=TAU*u,y=-d*w
   let rad=r(w)+.002*cos(7*a+w*11)+.004*sin(3*a-w*18)*sin(PI*w)
   return v(rad*sin(a),y,rad*cos(a))
  },c,true)
  modifyUV(out,.52,d)
 }
 ring(leg,20,color,w=>(.075-.01*w+.003*sin(w*31))*S(.45,.78,w),.439)
 if(!s.female&&!s.uniform&&s.id!==0)leg.bake(upper,textile)
 ring(wraps,25,color,t=>.061-.017*t+.013*G(t-.29,.14)+.004*sin(27*t)*G(t-.25,.22),.416)
 wraps.bake(calf,textile)
 const band=new Shapes()
 for(let j=0;j<5;j++){
  band.grid(24,3,(u,w)=>{
   let a=TAU*u,dist=.18+j*.041+.021*w+.023*(u-.5)+.005*sin(a*2+j)
   let r=.068-.021*(dist/.416)+.0055*(j===0)+.003*sin(PI*w)
   return v(r*sin(a),-dist,r*cos(a))
  },trim,true)
 }
 band.bake(calf,organic)
}
// At a given height and azimuth find the supporting plane of a
// leg segment swept by a sphere. The ends turn smoothly over the knee
// and ankle. This is evaluated in the posed space of the lower garment.
function drapeLimit(a,b,y,nx,nz,r){
 const top=a.y,base=b.y
 if(y<base-r||y>top+r||top-base<.004)return -1.
 const p=nx*a.x+nz*a.z,q=nx*b.x+nz*b.z
 const slope=(p-q)/(top-base),len=sqrt(1+slope*slope)
 const h=y+r*slope/len
 if(h<base)return q+sqrt(max(0,r*r-sq(y-base)))
 if(h>top)return p+sqrt(max(0,r*r-sq(y-top)))
 return p+(y-top)*slope+r*len
}
function legLimit(p,y,x,z){
 const k=p.knee
 if(y>k.y+.101)return drapeLimit(p.hip,k,y,x,z,.087)
 if(y<k.y-.101)return drapeLimit(k,p.ankle,y,x,z,.085)
 return max(drapeLimit(p.hip,k,y,x,z,.087),drapeLimit(k,p.ankle,y,x,z,.085))
}
// Pleated hem. Angular samples are shared so that the underlap, skirt and waistband follow the same waist.
export function skirt(rig,s){
 const n=80,m=32,broad=s.female||s.uniform
 let drop=s.uniform?.664:s.kid?(s.id===12?.463:.319):s.female?(s.id===13?.591:.671):s.id===0?.592:s.id===17?.395:s.id===14?.336:s.id===2?.46:.503
 const field=[2,11,14,15,17].includes(s.id)
 const frontPanel=[3,12,13,15,17,18].includes(s.id)
 if(s.hat==='cap')drop=.446
 let coat=K(s.coat),edge=K(s.edge),season=s.id*7.3
 let tube=new Tube(rig,n,m,(t,a,j)=>{
  const accent=field?j===m:j>m-2||((s.female||s.uniform)&&j===m-3)
  let seam=G(a-.698,.059)
  let c=accent||seam>.48?edge:coat
  if(frontPanel){
   let turn=Math.atan2(sin(a),cos(a)),q=abs(turn)
   let skirt=s.id===3?0xa79577:s.id===13?0x8c5340:s.id===12?0xc15c44:s.id===17?0x665340:s.id===18?0x64463c:0x666446
   if(q<(s.id===17?.912:s.id===13?1.12:.862)&&j<(s.id===12?m-6:m-3)){
    c=K(skirt).multiplyScalar(j===m-5||j===m-7&&s.female?1.35:q>.74?.72:1.)
   }
  }
  if(s.vest&&j>8&&!frontPanel)c=K(s.vest).lerp(coat,.29).multiplyScalar(j===9||j===m?.633:.968)
  if(s.id===17&&j===8&&abs(Math.atan2(sin(a),cos(a)))>1.025)c=edge
  let fold=sin(a*12+season+cos(4*a-.71*season)+t*.803)
  return c.clone().multiplyScalar((.978+.044*fold-.157*G(a-.83,.053))*(j===0?.65:1))
 },[1.48,drop+.13])
 const sweep=hemDynamics(s,drop)
 const uv=tube.g.attributes.uv
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++)uv.setXY(j*n+i,-4+1.48*((i+n/2)%n)/n,(j/m-1)*(drop+.1))
 // Store rest-space quantities once, including the arguments of periodic
 // folds. At runtime only the six time-dependent sin/cos pairs change.
 const rowSize=17,pts=new Float64Array(n*(m+1)*rowSize),seated=new Float32Array(n*(m+1)*3)
 const arc=new Float64Array(n*6)
 for(let i=0;i<n;i++){
    const x=sin(TAU*i/n)
    arc.set([cos(x*3),sin(x*3),cos(2*x-.72),sin(2*x-.72),cos(x*2.4),sin(x*2.4)],i*6)
 }
 for(let j=0;j<=m;j++){
  let t=j/m,radius=(.155+.055*S(0,.43,t)+.015*t+.026*Number(broad)*t)*s.build
  const thick=(.114+.039*S(0,.41,t)+.022*t+.023*Number(broad)*t)*s.build
  for(let i=0;i<n;i++){
   let a=TAU*i/n,x=sin(a),z=cos(a),left=S(-.44,.44,x),toward=S(-.8,.8,z)
   let pleat=.00731*sin(12*a+season+t*1.9)+.003*cos(23*a-.3*t+.52*sin(13*a+season))-.012*G(a-.811,.068)+.01*G(a-.677,.061)
   pleat*=S(.01,.46,t)*(.73+.27*cos(t*5+a))
   let twist=sin(11*a+.75*sin(a*4+season)-t*1.236+season)
   pleat+=.0061*G(t-.23,.19)*sin(23*t+4.3*sin(a*2+season)+sin(9*a+1.4))
   // Long flutes open out from the tied waist. The narrow reverse edge
   // alternates with a much wider outward curve.
   let lobe=16*a+1.673*cos(5*a+season)+1.024*sin(7*a+.45*season)*(1-t)+.873*sin(t*3.36+season+sin(a)*.646)
   let long=.00934*cos(lobe)-.00391*cos(2*lobe+.66)
   pleat+=long*(.312+.648*S(.08,.784,t))+.00547*G(t-.37,.294)*sin(17.25*t+5.649*z+3.346*x)
   pleat+=(.007*twist-.007*G(a-.812,.094)+.011*G(a-.593,.115))*S(0,.67,t)
   if(frontPanel)pleat+=.009*S(.44,.887,z)*(1-S(.86,.97,t))
   // Short creases branch away from the tucked front. The diagonal
   // underlap is pressed flatter over one thigh and loosens at the knee.
   const side=Math.atan2(x,z)
   const narrow=G(t-.221,.161)
   const wide=G(t-.519,.289)
   const dragLine=t+.27*side-.403+.066*side*side+.025*sin(6*side+season)
   const panel=G(side-.116,.891)
   const low=sin(t*4.719+side*2.13+season)
   const back=G(z+.827,.533)
   const tuck=(.0126*G(dragLine,.042)-.0098*G(dragLine+.038,.031)+.007*G(dragLine-.097,.038))*panel
   const pleating=(.00746*sin(25.71*t+5.12*side+2.33*sin(2*side+season))+.0047*sin(45.247*t-2.36*side+season))*narrow
   const gather=.0042*wide*G(abs(side)-1.084,.632)*sin(22.33*t+4.3*side-3.6*z+season)
   const center=G(side+.327+.076*low,.224)*S(.07,.743,t)
   const frontCut=G(side-.686-.16*t,.082)
   const dust=tuck+pleating+gather-.012*center+.0089*frontCut
   pleat=pleat*(.868-.227*wide*panel)+dust*S(.056,.29,t)+.0067*wide*back*sin(17*t+sin(a*3)*4)
   const foldSlope=.0078*G(dragLine+.015,.091)*panel+.0057*sin(19*t+3.46*x+3.683*z+season)*narrow
   // A hanging layer reads as a long, broken fold. The reverse
   // opens towards the hem, losing definition over the moving knee.
   const spine=side+.631-.217*t+.129*sin(2.7*t+season)
   const roll=.0123*G(spine,.116)-.0091*G(spine+.114,.081)
   const band=G(side-.109,.718)*sin(16.18*side-1.19*t+sin(5.923*side+season))
   pleat=pleat*(.839-.286*x*x*G(t-.364,.33))+(roll+.00511*band)*S(0,.47,t)
   let rr=(radius+pleat+.0043*G(t-.336,.166)*sin(8*a+t*6+season))*x
   let y=lerp(.096,-drop,t)+(.006*sin(7*a)+.008*cos(a*3+.3)+.009*sin(5*a+season))*t
   y+=.0097*t*t*twist-.015*t*z-.014*t*sin(a+season)-foldSlope+.0064*t*low
   if(field)y+=.034*t*t*G(a-.775,.272)+.024*t*t*x*x
   let dep=(thick+pleat)*z
   const stress=(G(t-.376,.176)*(.00612*sin(22*t-6.37*side+z)+.00438*cos(17.011*t+3.92*side+season))+.0044*G(t-.657,.24)*sin(24.163*t+5.43*side-2.771*z+season))
   {
    const depth=t*(drop+.131),around=S(-.43,.41,z)
    const cover=around*(.86+.14*z)
    const reach=1.142*depth*cover+(.105+.016*cover)*z
    const knee=.534-.026*x*x+.015*G(abs(x)-.57,.25)+.005*cos(5*x)+.004*x
    const edge=S(knee-.105,knee+.105,reach)
    const foldX=.013*sin(13*x+season+1.88*t)+.009*sin(22*x+season-t*1.7)
    let sy=.096-.023*min(.3,depth)-.052*reach-.017*cos(5*x)*sin(min(PI,depth*6))
    sy+=.012*sin(17*x+7*t+season)*sin(PI*t)+.008*G(abs(x)-.6,.15)
    let sz=min(knee-.011,reach)-.018*G(reach-knee,.07)+.011*edge+foldX*(.37+.68*edge)
    sy-=max(0,reach-knee+.012)*.64+.045*edge
    sy-=depth*(1-cover)*.77
    sz-=.052*S(.4,.85,t)*(1-around)
    seated.set([.016*x*S(.14,.55,t),sy,sz],3*(j*n+i))
   }
   const drag=S(.12,.98,t)
   pts.set([rr,y,dep,x,z,left,stress,S(.06,.7,z),S(-.06,-.7,z),S(.01,.28,t),1-S(.01,.48,t),
      drag,S(.289,.82,-y),S(-.047,.433,-y),S(-.041,-.154,y),drag*(.673+.341*sin(4*x+2*z+1.98*t)),
      drag*(.596+.731*t)],(j*n+i)*rowSize)
  }
 }
 return function fit(chest,pelvis,legs,sit,walk,phase,time,riverside=false){
  let q=v(),seat=sit,angles=[0,0]
  for(let j=0;j<2;j++)angles[j]=clamp(-.38,.5,legs[j].knee.z-legs[j].hip.z)
  let p0=legs[0],p1=legs[1]
  const rise0=max(0,p0.knee.y-p0.hip.y+.414),rise1=max(0,p1.knee.y-p1.hip.y+.414)
  const sway0=p0.knee.x-p0.hip.x,sway1=p1.knee.x-p1.hip.x
  const flutter=sweep(chest,pelvis,sit,walk,phase,time,angles[1]-angles[0])
  const windS=sin(time*1.8),windC=cos(time*1.8),stepS=sin(phase),stepC=cos(phase)
  const drift=.008*walk*sin(phase-.89)
  const stride=tube.o.geometry.userData.fabricStep||1
  for(let j=0;j<=m;j+=stride){
   const t=j/m,s0=sin(phase-.32-t*1.76),c0=cos(phase-.32-t*1.76)
   const s1=sin(phase*.997-1.36-t),s2=sin(phase-2*t)
   for(let col=0;col<n;col+=stride){
   const i=j*n+col,u=i*rowSize,b=col*6
   const rr=pts[u],y=pts[u+1],dep=pts[u+2],x=pts[u+3],z=pts[u+4],left=pts[u+5]
   const stress=pts[u+6],front=pts[u+7],back=pts[u+8],w=pts[u+9],waist=pts[u+10],drag=pts[u+11]
   let lead=lerp(angles[0],angles[1],left),afoot=lerp(p0.ankle.z,p1.ankle.z,left)
   // The swinging leg takes the weight of the front panel. The back
   // follows at the calf. Preserve the small high-frequency pleats.
   const under=pts[u+12]
   const swing=lerp(lead,afoot-pelvis.z,under)
   const travel=pts[u+13]
   const wind=walk*(.008*(s0*arc[b+4]+c0*arc[b+5])+.006*x*s1)
   let twist=flutter.twist*pts[u+16]
   const hem=pts[u+15]
   let dx=rr+.012*x*w*walk+wind*drag*x
   let dz=dep+.005+(.009*s2*x*walk+.003*(windS*arc[b]+windC*arc[b+1]))*drag
   let dy=y+drag*wind*.41
   const fold=stress*(.81*walk+clamp(-1,1,lead*3.74)*z)*(.614+.386*x)
   dx+=fold*x;dz+=fold*z;dy+=.583*fold
   // Secondary motion is applied before projecting against the shins.
   dx+=dep*twist+flutter.dx*hem
   dz-=rr*twist-flutter.dz*hem
   dy+=flutter.dy*hem+.113*twist*x
   dz+=drag*z*wind*.67-.0043*walk*drag
   dz+=travel*(.48*swing+.14*(front*max(0,swing)+back*min(0,swing))+.011*z*walk)
   dy+=travel*(lerp(rise0,rise1,left)*(.29+.28*front)+.014*walk*(stepS*arc[b+2]+stepC*arc[b+3])+.014*abs(lead))
   dx+=.36*travel*lerp(sway0,sway1,left)+drift*drag
   if(y<-.042&&seat<.98){
    const py=dy+pelvis.y
    // Rotate panel normals through the diagonal between the two legs.
    // Project folds out of both legs, never switch from one to the other.
    const across=lerp(angles[1]-angles[0],p1.ankle.z-p0.ankle.z,under)
    let nx=x-z*clamp(-.881,.881,across*2.885)*travel,nz=z
    const len=1/sqrt(nx*nx+nz*nz)
    nx*=len;nz*=len
    const want=max(legLimit(p0,py,nx,nz),legLimit(p1,py,nx,nz))
    const need=want-nx*(dx+pelvis.x)-nz*(dz+pelvis.z)
    const lift=.5*(need+sqrt(need*need+.000631))*pts[u+14]
    dx+=lift*nx;dz+=lift*nz
   }
   if(seat>.001){
    dx+=seat*seated[i*3]
    let sy=seated[i*3+1],sz=seated[i*3+2]
    if(riverside){
      // The lower folds on the wash stool are visible from all sides.
      // Break the straight edges where cloth falls away from the knees.
      const tail=S(.26,.956,t),edge=S(.117,.429,abs(x))
      const fold=sin(5.4*PI*z+2.9*t+1.2*x)+.47*cos(28*x-6.6*t)
      dx+=x*tail*(.013*fold-.021*tail)
      sy-=tail*(.11+.039*edge+.046*fold)*(.29+.71*S(-.982,.771,z))
      sy=max(-.505+.017*fold,sy)
      sz+=tail*(.032*fold-.043*tail)*S(-.46,.992,z)
      // Draped back panel clears the rounded edge of the stool.
      sz-=.051*S(.084,.274,t)*S(-.135,-.887,z)
    }
    dy=lerp(dy,sy,seat);dz=lerp(dz,sz,seat)
   }
   if(waist>0)q.set(rr,y,dep).applyQuaternion(chest.quaternion)
   let h=3*i
   tube.X[h]=pelvis.x+lerp(dx,q.x,waist)
   tube.X[h+1]=pelvis.y+lerp(dy,q.y,waist)
   tube.X[h+2]=pelvis.z+lerp(dz,q.z,waist)
   }
  }
  if(stride===2)tube.complete(0,m)
  tube.flush()
  return tube.X
 }
}
