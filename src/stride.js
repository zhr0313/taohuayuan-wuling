import {clamp,S,G,cos,sin,abs,max,min,lerp,exp,PI} from './kit.js'
const {hypot,atan2}=Math
const diff=(x,y)=>atan2(sin(x-y),cos(x-y))
export function gait(spec){
 let {id,kid,grey}=spec
 const burden=[13,14,15,16,17].includes(id)
 // Relative stride, hip excursion, counter-rotation, arm swing and toe lift.
 const [length,weight,shoulder,hand,lift]=({
  0:[.926,1.132,.931,.87,.893],
  1:[.923,.941,.879,.812,.877],
  2:[1.016,.968,1.049,.94,.971],
  6:[.954,.912,1.075,1.128,1.048],
  7:[.988,.943,.969,1.048,.926],
  8:[.912,1.025,.764,.811,.847],
  9:[.969,1.089,1.064,.961,1.068],
  10:[1.067,.92,1.,.986,1.1],
  11:[.821,1.064,1.128,1.123,.952],
  12:[.91,1.04,1.117,1.02,1.028],
  13:[.935,.997,1.043,.976,.946],
  14:[.98,1.098,.926,.913,.873],
  15:[.941,1.071,.847,.908,.876],
  16:[.895,1.091,.898,.877,.91],
  17:[1,1.076,.878,.961,.892],
  18:[.823,1.173,.66,.728,.696]
 })[id]||[1,1,1,1,1]
 return {length,weight,shoulder,hand,lift,burden}
}
export function movement(ctx,frame,size,walk,angular){
 const {X,D,dt,angle,reset}=frame,cy=cos(angle),sy=sin(angle)
 const skip=reset||!ctx.track||dt<.00001||dt>.184
 const x=skip?0:(X-ctx.track.x)/(dt*size)
 const d=skip?0:(D-ctx.track.d)/(dt*size)
 const speed=hypot(x,d)
 const sideways=x*cy+d*sy,along=x*sy-d*cy
 const rotation=skip?0:clamp(-4,4,diff(angle,ctx.track.angle)/dt)
 const sign=clamp(-1.2,1.2,atan2(sideways,max(.049,along)))
 const beta=skip?0:lerp(ctx.track.beta,sign,1-exp(-24.1*dt))
 const now=(angular*.6+.4*rotation)
 const curve=S(.19,2.83,abs(now))
 const alpha=clamp(-.986,.986,beta+.167*now)
 const reverse=S(-.04,-.614,along)
 const aim=clamp(-.442,.442,.381*beta+.128*now)*walk
 const plane=abs(sideways)
 const track={x:X,d:D,angle,speed,alpha,curve,aim,reverse,beta,rotation:now,sideways,along,plane}
 ctx.track=track
 return track
}
export function landing(part,pose,frame,f,xx,zz,yaw){
 // Lead with the toe that is going to turn. Plan lateral as well as
 // longitudinal travel, especially if the torso is still turning.
 const {path,walk,span}=pose
 const {aim,beta,alpha,curve,reverse,sideways}=path
 const side=part.side
 const amount=walk*(f<.552?1:S(.626,.926,f))
 const crossover=side*alpha
 const space=.009+.023*curve+.031*S(.057,.697,crossover)+.043*S(2.1,3.71,side*path.rotation)
 const fore=.156*span*clamp(-1,1,sin(alpha))+.019*sin(beta)
 const x=xx+amount*(space*side+clamp(-.086,.086,fore))+side*.012*G(f-.759,.131)*curve
 const z=zz+amount*(zz*(cos(alpha*.693)*(1-1.3*reverse)-1)-sin(aim)*side*.086)
 return [x,z,yaw+amount*aim]
}
export function groundLock(part,pose,frame,f,footX,footZ,footYaw,pitch,settle,other){
 // Store a point on the heel, arch or ball of the shoe, not the moving
 // ankle. During a turn the ankle is free to rotate round this contact.
 let {walk,face,size,displaced,sit,path,span}=pose
 let {X,D,dt}=frame
 const cy=cos(face),sy=sin(face),side=part.side
 let z=footZ,x=footX,yaw=footYaw
 const reset=displaced||!part.lock||dt<=0||dt>.154||sit>.006
 if(reset||part.adjust||walk>.49&&f>.646&&f<.889&&!other.adjust)part.limit=null
 let q=part.lock
 const pivot=(pitch<0?-.064:.139)
 const rz=pivot*(cos(pitch)-1)-.071*sin(pitch)
 const assist=S(.31,.94,abs(path.rotation))*(1-S(.31,.987,walk))
 const idle=S(.518,.03,walk)
 const contact=(1-S(.496,.583,f))+S(.978,1,f)
 const step=part.adjust!=null
 const weight=step?0:other.adjust?1:lerp(contact,1,idle)
 const gX=sin(yaw)*rz,gZ=cos(yaw)*rz
 if(!reset&&weight>.001){
   const a=(q.x-X)/size,b=(q.d-D)/size
   let px=a*cy+b*sy,pz=a*sy-b*cy
   let unroll=diff(q.angle,face)
   const turn=clamp(-.618,.618,diff(unroll,yaw))
   const follow=1-S(.368,.819,abs(unroll))
   yaw+=turn*weight*follow
   const inside=side*sin(yaw)
   const toe=inside<0?-.148*inside:.054*inside
   const onCurve=path.curve*S(.461,.899,walk)*(.743+1.924*S(2.64,3.602,abs(path.rotation)))
   const clearance=lerp(.052+toe*.403,.027+toe*.14-onCurve*.04-(other.adjust?.033:0),max(assist,path.curve))
   // A support foot can pass under the centre of mass as the free
   // leg arcs outside it. Never force both shoes to skate apart.
   const late=.022*S(.18,.248,abs(pz))*S(.444,.641,walk)*path.curve
   const lastLimit=part.limit??clearance
   const edge=min(clearance-late,lastLimit+dt*.174)
   part.limit=edge
   px=side*max(edge,side*px)
   // On the inside of an abrupt turn the planted sole passes behind
   // the hip. Spend a little more reach on that leg, then roll out of
   // the contact without snapping the ankle to the edge of a box.
   const startX=.239,endX=.356,startZ=.302+.022*S(.887,1.223,span)+(pose.spec.kid?.031:0)
   const limitZ=startZ+.113
   function yieldAt(k,begin,end){
     const over=max(0,abs(k)-begin)
     const f=over/(end-begin)
     return Math.sign(k)*(min(abs(k),begin)+over/Math.sqrt(1+f*f))
   }
   px=yieldAt(px,startX,endX)
   pz=yieldAt(pz,startZ,limitZ)
   let dx=px-(x+gX),dz=pz-(z+gZ)
   const err=hypot(dx,dz)
   const move=other.adjust?1:1-.422*S(.164+.037*path.curve,.447,err)
   const fade=clamp(0,1,weight*move)
   x+=dx*fade;z+=dz*fade
 }
 const free=step?.197+.803*S(0,.032,settle):1-weight
 if(!reset){
   const base=diff(q.angle,face)
   const bound=dt*(1.14+4.411*free+.394*abs(path.rotation))
   yaw=clamp(-.764,.764,base+clamp(-bound,bound,diff(yaw,base)))
 }
 // The support can be off the nominal stride line after a corner. Roll
 // forward from that footprint, easing out of it as the shin comes through.
 // Ending this correction before the next heel strike avoids skating.
 if(reset||step||other.adjust||f<.467||f>.879||walk<.223)part.rollOff=null
 else if(f>=.478){
   const from=part.rollOff||(part.rollOff={x:q.x,d:q.d})
   const tx=(from.x-X)/size,td=(from.d-D)/size
   const px=tx*cy+td*sy-sin(yaw)*rz,pz=tx*sy-td*cy-cos(yaw)*rz
   const left=1-S(.527,.836,f)
   const advance=span*S(.538,.984,f)
   const outward=side*.016*G(f-.719,.097)
   const w=left*S(.224,.655,walk)
   const baseX=px+advance*sin(path.alpha)*.684+outward
   const projected=pz+advance*cos(path.alpha*.783)
   x+=w*clamp(-.141,.141,baseX-x)
   z+=w*clamp(-.184,.184,projected-z)
 }
 if(!reset&&other.lock&&free>.001){
   // Separate the two projected shoe ellipses. Only the free foot
   // responds, and its approach is softened before the shins cross.
   const prev=other.lock
   const tx=(prev.x-X)/size,td=(prev.d-D)/size
   const px=tx*cy+td*sy,pz=tx*sy-td*cy,b=diff(prev.angle,face)
   const dx=(x+.048*sin(yaw)-px-.049*sin(b))*side
   const dz=z+.048*cos(yaw)-pz-.049*cos(b)
   if(abs(dz)<.394&&dx<.273){
     const r=clearance(yaw*side,b*side,dz,pitch)
     const pad=.5*(r-dx+hypot(r-dx,.011))
     x+=side*(step?1:free)*min(.131,pad)*S(.368,.248,abs(dz))
   }
 }
 // A planted knee may rotate inwards on a tight turn. The hip then
 // passes briefly outside the line of the arch. Keep that contact
 // unless the step would exceed the working length of the leg.
 if(!reset&&weight>.35&&!step){
   const a=(q.x-X)/size,b=(q.d-D)/size
   const px=a*cy+b*sy,pz=a*sy-b*cy
   const dx=x+sin(yaw)*rz-px,dz=z+cos(yaw)*rz-pz
   const dist=hypot(dx,dz)
   const yieldRate=.122+.016*abs(path.rotation)
   const radius=yieldRate*dt/size
   const hold=S(.49,.973,weight)*(1-S(pose.spec.kid?.464:.338,pose.spec.kid?.584:.478,hypot(px-.058*side,pz)))*S(-.194,-.073,side*px)
   const k=hold*(1-radius/Math.sqrt(radius*radius+dist*dist))
   x-=dx*k;z-=dz*k
 }
 const ax=sin(yaw)*rz+x,az=cos(yaw)*rz+z
 part.lock={x:X+size*(ax*cy+az*sy),d:D+size*(ax*sy-az*cy),angle:face+yaw}
 return [x,z,yaw]
}

const directions=Array.from({length:17},(_,i)=>(i-8)*Math.PI/17)
function clearance(a,b,dz,angle){
 let low=1
 const lift=.131*cos(angle)
 for(const d of directions){
   const x=sin(d+a),y=sin(d+b)
   const d0=Math.sqrt(.064**2+(lift*lift-.064**2)*x*x)
   const d1=Math.sqrt(.064**2+(.131**2-.064**2)*y*y)
   low=min(low,(d0+d1+.019-dz*sin(d))/cos(d))
 }
 return low
}
