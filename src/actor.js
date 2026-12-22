import {rinseGrip} from './riverside.js'
import {headBase} from './nape.js'
import {T,v,mesh,group,Shapes,K,TAU,PI,cos,sin,clamp,G,S,lerp,sat,max,min,sqrt,abs,rand,organic,paint,textile,exp} from './kit.js'
import {makeHead,palm} from './skin.js'
import {arch,treadCenter} from './bridge.js'
import {roles} from './roles.js'
import {torso,sleeve,boot,leg,skirt} from './cloth.js'
import {basket,bundle,tea,scroll,timber,mattock,walkingStick,branch,peachSpray} from './objects.js'
import cycles from './cycle.json'
import hull from './handHull.json'
import {gait,movement,groundLock,landing} from './stride.js'
import {speaking} from './speaking.js'
import {dialoguePose} from './dialogue.js'
const {atan2,hypot}=Math
const clearOf=(a,b,k=.031)=>.5*(a+b+sqrt((a-b)*(a-b)+k*k))
const lower=v(0,-1,0),lateral=v(1,0,0),front=v(0,0,1),sq=x=>x*x,turnDiff=(a,b)=>atan2(sin(a-b),cos(a-b))
function lineBone(bone,p,q){
 bone.position.copy(p)
 let dir=q.clone().sub(p).normalize()
 bone.quaternion.setFromUnitVectors(lower,dir)
}
function twoBone(root,end,pole,l1,l2){
 const f=end.clone().sub(root),d=clamp(.035,l1+l2-.00001,f.length())
 f.normalize()
 let a=(d*d+l1*l1-l2*l2)/(2*d),h=sqrt(max(.0,l1*l1-a*a))
 pole.addScaledVector(f,-pole.dot(f)).normalize()
 return root.clone().addScaledVector(f,a).addScaledVector(pole,h)
}
function capturePhase(clip,u,blend){
 let sample={},f=((u+8)%1)*64,i=Math.floor(f),j=(i+1)&63,a=f-i
 const cubic=q=>{
   const p=q[(i+63)&63],b=q[i],c=q[j],d=q[(i+2)&63]
   return b+.5*a*(c-p+a*(2*p-5*b+4*c-d+a*(-p+3*b-3*c+d)))
 }
 for(let name in clip){
  const alt=cycles[clip===cycles[0]?1:0][name],base=clip[name]
  sample[name]=lerp(cubic(base),cubic(alt),blend)
 }
 return sample
}
function shadowTexture(){
 const n=64,a=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){let x=i%n/32-1,z=(i>>6)/32-1;a[i*4+3]=Math.round(255*Math.pow(max(0,1-x*x-z*z),2.65))}
 let tex=new T.DataTexture(a,n,n)
 tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
const shade=shadowTexture(),patch=new T.PlaneGeometry(1,1).rotateX(-PI*.5)
function shadow(parent,w,d){
 let m=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide})
 let o=mesh(parent,patch,m)
 o.scale.set(w,1,d);return o
}
// Match the full lower edge of the boot. A single height sample at the
// ankle can sink the forward part of a shoe through the next stair.
const outsole=Array.from({length:34},(_,i)=>{
 const a=TAU*i/34,c=cos(a)
 return [.063*sin(a)*(1+.16*c),-.076+.024*G(c-1,.23),.132*c+.052]
})
function animateFeet(ctx,pose,legs,hip,frame,m){
 const {walk,u,span,sit,size,face,displaced,hips,spec}=pose
 const {X,D,Y,floor,dt,time}=frame
 let cy=cos(face),sy=sin(face),ceiling=10,bridge=abs(X)<1.7&&D>33.93&&D<52.07
 const stoop=spec.id===6&&abs(X+13)<1.71&&D>85.77&&D<87.863?91:spec.id===0&&abs(X)<1.64&&D>59.712&&D<61.98?65:0
 function ground(dx,dz,lead=0){
  let x=X+size*(cy*dx+sy*dz),d=D+size*(sy*dx-cy*dz)
  let y=floor(x,d,true)
  if(bridge&&abs(x)<1.65){
    const center=treadCenter(d)
    if(d>=34.4&&d<51.6)y=arch(center)
    if(lead>.001&&abs(d-43)<9.07){
      const side=center<43?1:-1
      const edge=.2-(d-center)*side
      const higher=arch(center+.4*side)
      y+=max(0,higher-y)*S(lead,0,edge)
    }
  }
  if(stoop&&lead>.001&&d-stoop< -3.97){
    // Change elevation ahead of the stair edge during a step up only.
    const ahead=floor(x,d+lead,true)
    if(ahead>y+.034){
      const z=d-stoop,edge=z< -4.625?-4.625:z< -4.305?-4.305:-3.985
      y+=max(0,ahead-y)*S(lead,0,edge-z)
    }
  }
  return clamp(-.31,.31,(y-Y)/size)
 }
 for(let legPart of legs){
  let {side,hip:base,ankle,foot,shadow}=legPart
  const j=side>0?'l':'r',f=(u+(side>0?0:.5))%1,roll=m[j+'foot']
  // One cycle contains a heel strike, a weight transfer onto the ball of the
  // foot, and the unloaded swing. Keep the strike in world space until toe off.
  const restOffset=side*(.057+.028*sin(spec.id))-.009
  let axis=side*(.098+.012*cos(spec.id)),lateral=side*.075+m[j+'step']*.41
  let dx=lerp(axis,lateral,walk)
  const descent=bridge?S(1.18,5.93,(43-D)*cy):0
  const ascent=bridge?S(1.18,5.93,(D-43)*cy):0
  const flight=f+descent*.074*sin(PI*sat((f-.49)/.51))
  const swing=S(.49,.993,flight)
  // Faster strides have to collect the trailing foot sooner. Keep the
  // slower stair cycle coincident with the horizontal tread spacing.
  const quick=spec.kid?S(.76,1.82,frame.velocity/size):.23
  const pathSwing=spec.id===17?Math.pow(sat((flight-.505)/.48),1.28):
    Math.pow(sat((flight-.495)/(.471-.022*quick)),1.118-.141*quick)
  const arch=span*(.247-f+S(0,1,pathSwing))
  let reach=lerp(arch,m[j+'reach']*span/pose.source,S(.525,.721,f)*(1-S(.819,.983,f))*(spec.id===17?.564-.475*descent:.427-.221*quick))
  const tread=(u,w)=>{
   if(!bridge||abs(cy)<.36)return 0
   // Centre the sole within the tread where the bridge climbs steeply.
   const bd=D+size*(sy*u-cy*(w+.051)),nearest=treadCenter(bd)
   const diff=nearest-bd,offset=diff-clamp(-.043,.043,diff)
   return -offset*cy/size*S(.12,1.41,abs(bd-43))
  }
  if(bridge){
   const a=tread(side*.075,span*(1.247-f))
   const b=tread(side*.075,span*(.247-f))
   reach+=lerp(b,a,swing)*(1-S(8.041,8.997,abs(43-D)))
  }
  let dz=lerp(restOffset,reach,walk)
  let az=side*(.067+.075*(1-walk)+.027*sin(spec.id*2))
  if(!bridge&&spec.id!==17)[dx,dz,az]=landing(legPart,pose,frame,f,dx,dz,az)
  const toeOff=spec.id===18?.272+.109*S(.39,.62,span):(.382+(spec.kid?.323:.418)*S(.37,1.265,span))
  let pitch=walk*roll*(bridge?.535-.147*ascent-.122*descent:stoop?.416:toeOff*pose.character.lift)
  if(!bridge&&spec.id!==17){
    const heel=G(f-(f>.5?.988:-.012),.072)
    const landingAngle=.099+.098*S(.33,1.272,span)
    pitch=walk*max(0,roll)*(stoop?.396:toeOff*pose.character.lift)-walk*heel*landingAngle
    if(spec.kid&&legPart.lock&&walk>.22){
      // When a quick turn leaves the heel behind the hip, roll onto
      // the ball of the foot instead of dragging the arch forwards.
      const lock=legPart.lock
      const rear=((lock.d-D)*cy-(lock.x-X)*sy)/size
      pitch+=.318*S(.178,.406,rear)*walk*S(.18,.38,f)*(1-S(.491,.712,f))
    }
  }
  const stance=f<.558&&walk>.39&&sit<.03
  const world=(nx,nz)=>({x:X+size*(cy*nx+sy*nz),d:D+size*(sy*nx-cy*nz),face})
  const local=q=>{const rx=(q.x-X)/size,rd=(q.d-D)/size;return [rx*cy+rd*sy,rx*sy-rd*cy]}
  if(displaced||sit>=.03){
   legPart.anchor=null;legPart.adjust=null;legPart.stop=null;legPart.last=null
   ctx.adjusting=0
  }
  if(stance&&!legPart.anchor&&f<.523){
    const landing=f<.098||legPart.stop&&f>.353
    legPart.anchor=landing?world(dx,dz):legPart.stop||legPart.last||world(dx,dz)
  }
  if(f>.573||walk<.29)legPart.anchor=null
  let settle=0
  if(legPart.anchor&&(bridge||spec.id===17)){
   const q=legPart.anchor,[cx,cz]=local(q)
   const diff=turnDiff(face,q.face)
   let w=(1-S(.495,.604,f))*S(.146,.522,walk)*(1-S(.236,.757,abs(diff)))
   dx+=clamp(-.126,.126,cx-dx)*w
   dz+=clamp(-.197,.197,cz-dz)*w
   az-=clamp(-.29,.29,diff)*w
  }
  // Pivot about the planted heel and forefoot. The ankle rises with the shoe.
  if(spec.id===0)pitch*=.865
  if(pitch<0){
   pitch*=1-S(.082,.157,f)*(1-S(.835,.94,f))
   dz+=(.08*cos(pitch)+.076*sin(pitch)-.08)*(1-S(.08,.2,f)+S(.86,.951,f))
  }else{
   pitch*=S(.392,.535,f)*(1-S(.82,.946,f))
   dz+=(.164*(1-cos(pitch))+.057*sin(pitch))*(1-S(.561,.738,f))
  }
  // A changing heading requires a small adjustment step. Do these one foot
  // at a time, leaving the other at its previous contact while greeting someone.
  // Finish an adjustment before handing support to the other shoe.
  // Otherwise a sudden re-acceleration can lift both heels at once.
  const braking=pose.brake&&walk<.858||walk<.458||legPart.adjust&&!displaced
  if(braking&&sit<.015){
   if(!legPart.stop){
    const inAir=f>.55&&f<.955
    legPart.stop=inAir&&walk>.45?world(dx,dz):legPart.last||world(axis,restOffset+tread(axis,restOffset))
    legPart.pause=time
   }
   let footAt=legPart.stop,step=legPart.adjust
   let [u0,w0]=local(footAt)
   let wantZ=restOffset+tread(axis,restOffset)
   let offset=hypot(axis-u0,wantZ-w0),turn=turnDiff(face,footAt.face)
   if(!step&&(walk<.024&&pose.path.speed<.072||pose.brake&&walk<.448&&pose.path.speed<.139)&&(!ctx.adjusting||ctx.adjusting===side)&&(offset>(bridge?.076:.119)||abs(turn)>.362)&&time-legPart.pause>.011){
     // The new footprint anticipates where the hips will be when the
     // step finishes, especially when turning to lead the guest indoors.
     const swivel=clamp(-.831,.831,pose.angular*.283)
     const to=world(axis*cos(swivel)+wantZ*sin(swivel),wantZ*cos(swivel)-axis*sin(swivel))
     to.face+=swivel
     step=legPart.adjust={clock:time,from:legPart.last||footAt,to,length:.206+min(.103,.318*offset)}
     ctx.adjusting=side
   }
   if(step){
    let {clock,from,to,length}=step,g=sat((time-clock)/length),s=S(0,1,g)
    footAt=legPart.stop={x:lerp(from.x,to.x,s),d:lerp(from.d,to.d,s),face:from.face+turnDiff(to.face,from.face)*s}
    settle=.041*sin(PI*g)**1.32
    if(g>=1){ctx.adjusting=0;legPart.adjust=null}
   }
   let [u1,w1]=local(footAt)
   const takeoff=!pose.brake&&walk>.012
   const hold=takeoff?(f>.516?1-S(.069,.696,walk):1):1
   dx+=hold*clamp(-.112,.112,u1-dx)
   dz+=hold*clamp(-.294,.294,w1-dz)
   az+=hold*clamp(-.432,.432,turnDiff(footAt.face,face))
  }else{
   if(ctx.adjusting===side)ctx.adjusting=0
   if(legPart.stop&&sit<.01&&walk<.697&&f>.516){
     let [u1,w1]=local(legPart.stop),r=1-S(.069,.696,walk)
     dx+=r*clamp(-.112,.112,u1-dx)
     dz+=r*clamp(-.294,.294,w1-dz)
     az+=r*clamp(-.432,.432,turnDiff(legPart.stop.face,face))
   }else legPart.stop=legPart.adjust=null
  }
  dz=lerp(dz,.344+.034*side,sit);dx=lerp(dx,side*.132,sit)
  // Keep the inner edge of each shoe on its own side in a pivot.
  const sA=sin(az)
  const width=sqrt(.065**2+(.132**2-.065**2)*sA*sA)
  const gap=width+.0045-side*sA*(.052*cos(pitch)-.076*sin(pitch))
  dx=side*clearOf(side*dx,gap,.011)
  // Preserve the support in world space if an interrupted turn or the end
  // of a greeting falls in the middle of a footfall. Blend into the next
  // swing instead of resetting to the nominal footprint in one frame.
  if(legPart.last&&sit<.004&&!displaced&&dt>.00001&&dt<.113){
     const [lastX,lastZ]=local(legPart.last)
     const drift=hypot(dx-lastX,dz-lastZ)
     const sliding=spec.id===17?3.87*min(1.514,span)*S(.361,.622,f)*(1-S(.91,.999,f)):
       max(2.88*span,3.739*frame.velocity/size)*S(.414,.659,f)*(1-S(.909,1.024,f))
     const limit=dt*(.443+sliding+.482*walk+1.215*S(.0,.034,settle))
     if(drift>limit){
       const pull=limit/drift
       dx=side*clearOf(lerp(lastX,dx,pull)*side,gap,.003)
       dz=lerp(lastZ,dz,pull)
       if(legPart.anchor&&f<.535)legPart.anchor=world(dx,dz)
     }
  }
  // On the bank a foot keeps turning around the ball until the leg is
  // unloaded. Switch to the tread constraints then, one shoe at a time.
  const carry=bridge&&legPart.lock&&!displaced&&abs(D-43)>8.38&&f<.826
  if(!bridge||carry){
    const locked=groundLock(legPart,pose,frame,f,dx,dz,az,pitch,settle,legs[side===1?0:1])
    if(carry){
      const release=S(.562,.818,f)
      dx=lerp(locked[0],dx,release)
      dz=lerp(locked[1],dz,release)
      az=lerp(locked[2],az,release)
    }else [dx,dz,az]=locked
  }else legPart.lock=null
  if(ctx.chair){
   const {feet,first,angle,time:start}=ctx.chair,p=feet[side>0?1:0]
   const elapsed=time-start,turn=turnDiff(angle,face)
   const {x,z,y}=p.ankle,a=cos(turn),b=sin(turn)
   const step=side===first?S(0,.461,elapsed):S(.384,.847,elapsed)
   dx=lerp(a*x+b*z,side*.132,step)
   dz=lerp(a*z-b*x,.344+.034*side,step)
   az=lerp(turn+p.yaw,side*.112,step)
   pitch=lerp(p.pitch,0,S(0,.244,elapsed))
   settle=.048*sin(PI*step)+clamp(0,.075,y-.076)*(1-S(0,.21,elapsed))
  }
  if(spec.id===17&&legPart.last&&!displaced&&f>.496&&f<.936&&walk>.321){
    const [px,pz]=local(legPart.last)
    const damp=S(7.63,8.63,abs(43-D))*S(.498,.566,f)*(1-S(.656,.772,f))*exp(-15.2*dt)
    dx+=damp*(px-dx);dz+=damp*(pz-dz)
  }
  legPart.last=world(dx,dz)
  const y0=ground(dx,dz+.035)
  let heel=ground(dx,dz-.062*cos(pitch)-.074*sin(pitch))
  let toe=ground(dx,dz+.142*cos(pitch)-.061*sin(pitch))
  let grade=bridge||stoop?0:clamp(-.262,.262,atan2(heel-toe,.212))
  pitch+=grade*.81
  const rise=(ctx.adjusting&&ctx.adjusting!==side?0:1)*walk*(bridge?.58:.923)*S(.22,.716,walk)*max(.0,m[j+'alt']-.006)*(.48+.395*S(.05,1.16,span))*S(.472,.61,f)*(1-S(.922,1,f))
  let air=rise+settle
  if(bridge&&walk>.001&&f>.49){
   const from=span*(.247-f),to=from+span
   const lo=ground(dx,from+tread(dx,from)+.043),hi=ground(dx,to+tread(dx,to)+.043)
   const weight=sin(PI*sat((f-.49)/.51))
   const floor=lerp(lo,hi,S(.481,.966,f))
   air+=walk*((floor-y0)*S(0,.41,weight)+min(.072,abs(hi-lo)*.498)*weight)
   // On a flight of stairs one swing crosses two nosings. Lift the
   // toes before the first riser. Descending, reach the next tread
   // early, leaving time for the heel to come down under control.
   const lift=sin(PI*sat((f-.481)/.519))
   const uphill=lerp(lo,hi,S(.487,.866,f))+.085*lift*(1-.429*S(.68,.859,f))
   const downhill=lerp(lo,hi,.5*(S(.568,.767,f)+S(.813,.995,f)))+.051*lift
   const ease=walk*S(.49,.535,f)*(1-S(.953,1.,f))
   air=lerp(air,uphill-y0,ease*ascent)
   air=lerp(air,downhill-y0,ease*descent)

  }
  const cosp=cos(pitch),sinp=sin(pitch),cosz=cos(az),sinz=sin(az)
  let groundY=max(y0+.075,heel+.075*cosp-.079*sinp,toe+.058*cosp+.162*sinp)
  {
   groundY=-1
   // Anticipate a rising edge during the flight of the foot. Taking the
   // pointwise maximum alone can pop the ankle up a whole riser in one frame.
   const lead=bridge?(.164-.057*descent)*walk*S(.47,.595,f)*(1-S(.827,.976,f))+.142*S(.0,.041,settle):stoop&&cy<0?.183*walk*S(.424,.578,f)*(1-S(.854,1,f)):0
   for(let k=0;k<outsole.length;k++){
     const [rx,ry,rz]=outsole[k]
     const py=ry*cosp-rz*sinp,pz=ry*sinp+rz*cosp
     const px=dx+cosz*rx+sinz*pz,along=dz-sinz*rx+cosz*pz
     const level=ground(px,along,lead)
     groundY=max(groundY,level-py-.00064)
   }
  }
  const liftFloor=bridge||spec.id===17?0:walk*S(.263,.603,walk)*(ctx.adjusting&&ctx.adjusting!==side?0:1)*S(.531,.732,f)*(1-S(.82,.989,f))*(.0152+.0141*pose.path.curve)*pose.character.lift
  // Sample both sides of the stair nose while the foot is in flight.
  // The sole test remains the lower bound; the arch target should never
  // jump by the full height of a riser as its centre crosses an edge.
  let targetFloor=y0
  if(stoop&&f>.502){
    const w=walk*S(.51,.601,f)*(1-S(.891,.993,f))
    const r=.179+.103*sin(PI*sat((f-.5)*2))
    const s0=ground(dx,dz+.035-r),s1=ground(dx,dz+.035+r)
    const s2=ground(dx,dz+.035-r*.46),s3=ground(dx,dz+.035+r*.46)
    targetFloor+=w*((s0+s1+s2+s3-4*y0)*.2+.083*abs(s0-s1))
  }
  let height=max(groundY+settle+liftFloor,targetFloor+.074+air)
  if(spec.id===0&&walk>0&&!ctx.chair){
   const clear=S(.55,.794,f)*(1-S(.852,.975,f))
   height+=clear*walk*.015
  }
  if(!displaced&&dt>.00001&&dt<.125&&legPart.alt!=null&&f>.493&&(bridge||stoop)){
    height=max(height,(legPart.alt-Y)/size-dt*(1.421+.7*S(.876,.99,f)))
  }
  legPart.alt=Y+size*height
  ankle.set(dx,height,dz)
  foot.position.copy(ankle);foot.rotation.set(pitch,az,0,'YXZ')
  let upfoot=height-groundY
  if(spec.id===0)legPart.clearance=upfoot
  shadow.position.set(dx,y0+.004,dz+.033);shadow.rotation.set(grade,az,0,'YXZ')
  shadow.material.opacity=.52*(1-S(0,.125,upfoot))
  base.set(side*.087*spec.build,side*hips.roll*.082,-side*hips.yaw*.09).add(hip)
  let avail=.822**2-sq(base.x-ankle.x)-sq(base.z-ankle.z)
  let safe=ankle.y+sqrt(max(.2,avail))-(base.y-hip.y)
  ceiling=min(ceiling,safe)
 }
 let margin=ceiling-hip.y
 let correction=.5*(margin-sqrt(margin*margin+.000066))
 if(displaced||ctx.bend==null)ctx.bend=correction
 else ctx.bend=lerp(ctx.bend,correction,1-exp(-(bridge?10.92:17.4)*dt))
 correction=min(ctx.bend,margin+.009)
 hip.y+=correction
 for(let l of legs){
  let {side,hip:base,knee,ankle,upper,calf}=l
  base.y+=correction
  let reach=max(1,base.distanceTo(ankle)/.81)
  knee.copy(twoBone(base,ankle,v(side*(bridge?.115:.164),0,1),.417*reach,.396*reach))
  upper.scale.y=calf.scale.y=reach
  lineBone(upper,base,knee)
  lineBone(calf,knee,ankle)
 }
}
// A hand brushes past a moving fold instead of disappearing inside it.
// Compare a sparse sample of the posed finger pads to the actual garment,
// in horizontal slices. The correction remains in the arm's reach envelope.
const pad=v(),basePalm=v(),dirPalm=v(),palmQ=new T.Quaternion()
const limitX=new Float32Array(28),limitZ=new Float32Array(28),limitMid=new Float32Array(28)
function handSlide(record,arm,pose,data){
 const {wrist,elbow,upper,pivot,hand,side}=arm
 const {hip,skirt,chest}=record
 if(pose.sit>.01||wrist.y>.209||!skirt||data.dist>9.5)return
 const adjust=1-S(6.5,9.5,data.dist)
 palmQ.multiplyQuaternions(chest.quaternion,pivot.quaternion)
 basePalm.copy(wrist).applyQuaternion(chest.quaternion)
 dirPalm.set(-.016*side,-.099,.007).applyQuaternion(palmQ).add(basePalm)
 if(dirPalm.y>.114||Math.abs(dirPalm.x)>.376)return
 // A tangential plane on either side of the nominal normal prevents
 // adjacent pleats from pushing a hand too far away as it arcs forward.
 const a=Math.atan2(dirPalm.z*1.236,Math.abs(dirPalm.x)+.004)
 const x=side*cos(a),z=sin(a),x0=side*cos(a-.479),z0=sin(a-.479),x1=side*cos(a+.479),z1=sin(a+.479)
 let lo=26,hi=0
 limitX.fill(2);limitZ.fill(2);limitMid.fill(2)
 for(let i=0;i<hull.length;i++){
   hand.getVertexPosition(hull[i],pad)
   pad.multiply(hand.scale).applyQuaternion(palmQ).add(basePalm)
   const k=Math.floor((pad.y+.39)*53)
   if(k<1||k>26)continue
   const r=x*pad.x+z*pad.z,r0=x0*pad.x+z0*pad.z,r1=x1*pad.x+z1*pad.z
   lo=min(lo,k-1);hi=max(hi,k+1)
   for(let u=k-1;u<=k+1;u++){
     limitMid[u]=min(limitMid[u],r)
     limitX[u]=min(limitX[u],r0)
     limitZ[u]=min(limitZ[u],r1)
   }
 }
 let d=-.18,d0=-.18,d1=-.18
 for(let i=0;i<skirt.length;i+=3){
   const k=Math.floor((skirt[i+1]-hip.y+.39)*53)
   if(k<lo||k>hi)continue
   const dx=skirt[i]-hip.x,dz=skirt[i+2]-hip.z
   d=max(d,x*dx+z*dz-limitMid[k])
   d0=max(d0,x0*dx+z0*dz-limitX[k])
   d1=max(d1,x1*dx+z1*dz-limitZ[k])
 }
 const clearance=min(d,d0,d1)+(pose.spec.kid?.0096:.0047)
 if(clearance<-.004)return
 const rise=clearance<.004?sq(clearance+.004)/.016:clearance
 const amount=min(.074,rise)*adjust*(1-S(.075,.114,dirPalm.y))
 pad.set(x*amount,0,z*amount).applyQuaternion(palmQ.copy(chest.quaternion).invert())
 const pole=elbow.clone().sub(upper).addScaledVector(pad,.41)
 wrist.add(pad)
 const reach=upper.distanceTo(wrist)
 if(reach>.538){
   const dx=wrist.x-upper.x,dz=wrist.z-upper.z
   wrist.y=upper.y-sqrt(max(.002,.538*.538-dx*dx-dz*dz))
 }
 elbow.copy(twoBone(upper,wrist,pole,.292,.248))
 pivot.position.copy(wrist)
}
function placeArms(record,pose,data,m){
 let {arms,spec,carry,bowl,book,cane,sprig,floret}=record
 if(bowl){
   bowl.visible=!data.rinse
   if(data.rinse)bowl=null
 }
 let {walk,sit,u,acting}=pose
 let {time:t,speaks,bow,dist,attention,gesture}=data
 let weight=spec.build,phase=spec.id*4.93,id=spec.id
 const {character}=pose
 const beat=u*TAU,drive=character.hand*pose.reach
 const mobile=1-(acting?.weight||0)*.869
 const active=walk*drive*mobile
 const bookLift=.219+.036*(data.reply||0)+.026*cos(.89*t+phase)+.035*speaks
 const offer=Math.max(data.reply||0,id===3&&data.scene===12?.72*S(.261,1.604,data.age)*(1-S(2.413,4.106,data.age)):0),teaReach=.359+.081*offer
 const work=data.work||0
 const facePoint=(x,y,z)=>{
   const {skull,head}=record.head
   return v(x,y,z).applyQuaternion(skull.quaternion).add(skull.position).multiplyScalar(head.scale.x).add(head.position)
 }
 const demonstrate=data.action?.show
 const preparing=demonstrate?.prepare||0,extend=demonstrate?.stretch||0
 const teaLift=.218+.07*offer+.015*sin(1.42*t)+.052*S(.47,.99,sin(.88*t+phase))
 const clasp=id===1?1:id===0&&sit>.04?sit:0
 if(bowl){
   bowl.position.set(.0,teaLift,teaReach)
   bowl.rotation.set(-record.chest.rotation.x*.94,.007*sin(t),-record.chest.rotation.z*.9)
 }
 if(book){
   book.position.set(.002,bookLift,.311)
   book.rotation.set(-.188+.032*cos(t*1.28+id),.103*sin(t*.75+id),.041*sin(.84*t+phase))
 }
 const rot=new T.Quaternion(),e=new T.Euler()
 for(let a of arms){
  let {side,upper,elbow,wrist,hand,pivot,fit}=a
  let j=side>0?'l':'r'
  let delay=phase+side*1.74,rest=1-walk
  const lead=id===2||id===4||id===9||id===12||id===5? -1:1
  let listen=gesture*(side===lead?1:0)
  if((floret&&side>0)||(carry||cane)&&side===-1||bowl||book||sprig&&side===1)listen=0
  const swing=side*cos(beat-.134)
  const lag=side*cos(beat-.553),wave=side*sin(beat-.491)
  const sway=sin(1.158*t+side*1.76+phase)
  
  let carrying=carry&&side===-1
  let relax=.48+.46*cos(.58*t+delay)
  // Clavicles glide around the ribcage, loaded shoulder lower than the free one.
  const reachLift=(side>0&&work>0&&[14,15,16].includes(id)?.025*work:listen*.011+bow*.012+sit*.005+clasp*.004+(acting?.weight||0)*.005)
        +preparing*(id===11?.019:id===12&&side>0?.021:id===13&&side<0?.014:.009)
  // The weight in one hand compresses that shoulder and the opposite
  // collar rises slightly. The rib cage still counter-rotates beneath it.
  const load=carrying?(id===14?.024:id===15?.011:.017)-.0033*sin(2*t+phase)+.0031*walk*sin(TAU*u-.25):carry?-.0027:0
  const transfer=(.0044*side*sin(t*.83+phase)+.0019*cos(t*1.92+side+phase))*(1-walk)
  const protract=side*(data.reply||0)*.004*(id===0?.24:1)
  const breath=.0044*sin(1.41*t+phase+.411*side)
  const shrug=breath+transfer+.0059*side*cos(phase+1.91)+walk*character.shoulder*(.0078*wave+.0031*cos(2*beat+.424))
  const forward=(id===0?bow*.023:0)+listen*.019+clasp*.009+protract+(.0076*sway*(1-walk)+walk*character.shoulder*((carrying?-.0093:-.0236)*swing+.004*side*sin(beat-.23)))
  upper.set(side*(.158*weight+spec.span-.026*reachLift-.129*forward),.398+.0032*sin(2.1*t+phase+.37*side)+walk*(.0021*swing-.0037*side*sin(TAU*u+.59))+reachLift-load+.0037*sway+shrug,-.014+forward+reachLift*.87)
  // Upper arm starts the stroke, the elbow unfolds, the wrist
  // arrives later. Do not feed a full pendulum into a laden hand.
  const easy=-.153+.09*relax+.032*sway
  const lift=.274+.152*relax+.047*sin(1.16*t+delay-.56)
  let ua=lerp(easy,(-.054+drive*(m[j+'upper']*.652-.151*swing)+.022*wave),walk)
  let fa=lerp(lift,.205+drive*(.535*(m[j+'fore']-.193)-.103*lag),walk)
  let ox=side*(.039+.008*sin(delay)+.007*cos(t+delay))+walk*.593*m[j+'armX']
  if(carrying){
   ua=-.129+.023*sway+walk*(.128*m[j+'upper']-.051*lag)
   fa=.202+.024*sin(t*.751+delay)+walk*(.114*m[j+'fore']-.072*cos(beat-.287))
   ox=side*(.05+.0047*sin(t+phase)+.005*walk*cos(beat+1.21))
  }
  else {
   if(carry){
    ua+=.047*walk
    fa+=.043*walk+.036*sin(t*1.29+phase)+.061*(1-walk)
   }
   if(spec.kid){ua+=.034*walk*swing;fa+=.215*walk+.052*sin(t*3+side)}
   if(id===18){ua+=.062;fa+=.188}
   const inward=.026*drive*walk*max(0,-lag)
   ox+=side*(.005*wave*active-inward*.407)
   fa=clearOf(fa,ua+.19,.069)
  }
  let upperLen=.292,lowerLen=.248
  let h=sqrt(upperLen**2-ox**2)
  elbow.copy(upper).add(v(ox,-h*cos(ua),h*sin(ua)))
  let sx=side*(.027+.015*cos(phase)+.011*sin(t*1.32+delay)-active*(.013*wave+.018*max(0,-lag)))+m[j+'handX']*walk*.52
  if(carrying)sx=side*(id===15?.093:.099+.009*sin(.82*t+phase)+.005*walk*sin(TAU*u))
  let hh=sqrt(max(.03,lowerLen**2-sx*sx))
  wrist.copy(elbow).add(v(sx,-hh*cos(fa),hh*sin(fa)))
  if(!carrying){
    const minimum=(.246+(spec.uniform?.011:0))*weight-.089*S(.052,.25,wrist.z)
    wrist.x=side*clearOf(wrist.x*side,minimum,.042)
  }
  // A short delay down the arm keeps the free hand from moving as if
  // welded to the shoulder. Preserve the individual captured asymmetries.
  if(pose.displaced||!a.filtered){
    a.filtered={elbow:elbow.clone(),wrist:wrist.clone()}
  }else if(data.dt>0){
    a.filtered.elbow.lerp(elbow,1-exp(-data.dt*34))
    a.filtered.wrist.lerp(wrist,1-exp(-data.dt*(carrying?18.4:25.46)))
    const amt=walk*.946
    elbow.lerp(a.filtered.elbow,amt)
    wrist.lerp(a.filtered.wrist,amt)
  }
  let response=(acting?.weight||0)*(1-.61*bow)*(1-.66*offer)
  if(id===4&&side>0)response*=.648
  if(id===2&&side<0)response*=1-.74*listen
  let line=null
  if(response>.001){
   const [up,low,palmDir]=acting.arm(side)
   line=palmDir
   const len=elbow.clone().sub(upper).normalize().lerp(up,response).normalize()
   const below=wrist.clone().sub(elbow).normalize().lerp(low,response).normalize()
   len.x=side*max(.102,len.x*side)
   elbow.copy(upper).addScaledVector(len.normalize(),upperLen)
   wrist.copy(elbow).addScaledVector(below,lowerLen)
   // Keep the relaxed hand on the outside of the pleated skirt.
   const margin=.238-.123*S(.006,.286,wrist.z)
   const blend=response*(1-S(.119,.242,wrist.y))*(1-S(.186,.258,wrist.z))
   wrist.x=lerp(wrist.x,side*clearOf(wrist.x*side,margin,.046),blend)
  }
  // Timed activities, expressed as wrist targets and local palm orientation.
  let plans=[]
  function aim(amount,position,x,y,z,curl,lap=false){
   if(amount<.0001)return
   // Raising a relaxed hand describes an arc outside the clothes. Its
   // knuckles pass the pleats before the wrist sweeps across the chest.
   const lift=(position.y-wrist.y),sideways=sin(PI*amount)*(1-S(-.04,.16,wrist.y))*S(.027,.246,lift)
   wrist.lerp(position,amount)
   wrist.x+=side*.055*sideways
   wrist.z+=.061*sideways
   plans.push({amount,x,y,z,curl,lap})
  }
  let lapRest=0
  const kneeTouch=sit>.001&&[0,4,5].includes(id)
  if(kneeTouch){
    // Seat coordinates are tied to the lap. The upper body can turn
    // and breathe while the palms keep their contacts on folded fabric.
    const inv=record.chest.quaternion.clone().invert()
    if(response>.001){
      let track=wrist.clone().applyQuaternion(record.chest.quaternion)
      const above=.236+.021*S(.149,.317,track.z)
      track.y=clearOf(track.y,above,.038)
      track.z=clearOf(track.z,.216,.058)
      track.x=side*max(.052,track.x*side)
      wrist.lerp(track.applyQuaternion(inv),sit)
    }
    if(id===4||id===5){
      const right=side<0
      let X=id===4?right?.1596:.165:id===5&&right?.1864:.164
      let Y=id===4?right?.1199:.122:right?.0971:.0907
      let Z=id===4?right?.3195:.296:right?.3582:.313
      let turn=right?id===4?.3473:.3027:id===4?.28:.36
      let rotate=right?id===4?1.4745:1.4463:id===4?1.35:1.29
      const lift=sin(PI*sat(response))
      lapRest=sit*(1-response)
      const handPos=v(side*X,Y+.063*lift,Z-.008*lift).applyQuaternion(inv)
      aim(lapRest,handPos,right?-1.492:-1.54,-side*turn,-side*rotate,right?.095:.117,true)
    }
  }
  if(data.rinse){
    // Solve both wrists in the seated frame, before the shared elbow
    // constraint and palm limits. The cloth itself follows the finger pads.
    const {lift,rub,beat}=data.rinse
    aim(1,rinseGrip(side,record,data.rinse),-1.213-.279*lift+.051*rub,
      -side*.226+.093*beat,-side*(.54+.136*lift),.82,true)
  }
  if(bowl){
    const hold=v(side*.0854,-.0179,-.0767).applyQuaternion(bowl.quaternion).add(bowl.position)
    aim(1,hold,-1.606,side*.0478,side*.251,.43)
  }
  if(book){
    // The thumb and three finger pads support the same moving cylinder.
    let hold=v(side*.10183,-.0584,-.11579).applyQuaternion(book.quaternion).add(book.position)
    aim(1,hold,-1.411,-side*.13722,side*1.7205,.91)
  }
  if(clasp>0&&!bowl&&!book){
   const upperPalm=side<0,forHost=id===0
   let together=clasp*(1-response)
   const adjust=forHost?0:.016*sin(.978*t+phase)+.008*sin(.409*t+phase)
   const height=.162+.005*sin(t*1.44)+(forHost?.006:.032*(data.action?.carry||0))+.51*adjust
   const spacing=(forHost?.03814:.03634)*(1+.14*sin(PI*together))
   const release=sin(PI*together)
   aim(together,v(side*(forHost?.091:.09221)+.009+adjust,height-side*spacing,.218-(forHost?.00854:.00801)*side+.014*release),
     upperPalm?-1.466:-1.453,-side*(upperPalm?1.097:1.06),upperPalm?1.17:.278,upperPalm?.387:.46)
   if(forHost&&response>0){
     // Separate the palms as the fingers open, before the wrists come up
     // to emphasise the story. Preserve the overlapping rest when silent.
     const release=S(.005,.522,response)*clasp
     wrist.x+=side*.058*release
     wrist.y-=side*(.013*release+.004*S(0,.13,response))
     wrist.z-=side*.0107*clasp*S(.002,.129,response)
   }
  }
  // Conversation rises from the same resting pose on the leading side, with an open palm.
  if(cane&&side<0){
   const beat=TAU*u
   let forward=.28+.088*cos(beat+.38)*walk
   let raise=.041*walk*sin(PI*S(.55,.994,(u+.137)%1))
   aim(1,v(-.228,.043+raise,forward),-.94,.055,.18,.989)
  }
  if(sprig&&side>0){
   // The blossom is the end of the actual twig in the fist. Bring it
   // near for a first look, then extend it towards the listener.
   const q=preparing,k=q*extend
   aim(1,v(.176-.028*q-.03*k,.17+(.03-.023*q)*sin(2.51*t)+.111*q+.107*k,
        .219+.036*walk*swing+.038*q+.177*k),-1.564-.094*sin(t*1.9)+.476*k,-.215+.164*q,.167-.038*k,.987)
  }
  if((id===2||id===6||id===10)&&side>0||id===7&&side<0){
    const restArm=(.965+.035*cos(.6*t+phase))*(1-(id===6?S(2.315,3.33,data.age):walk))*(1-sit)*(id===2&&data.scene===10?1-.69*response:1)
    aim(restArm,v(side*.143,id===7?.095:.157,.194),-1.315,-side*.844,-side*.674,.356)
  }
  if(id===9&&side>0&&walk>.01){
    aim(.27*walk*S(.01,.43,walk),v(.12,.097,.192),-1.19,-.66,-.23,.42)
  }
  // At the end of a short walk there is a reason for the pause. The
  // non-loaded hand is free to adjust a hat, wipe a brow, or rest on the sash.
  if(work>0&&side>0&&!sprig){
   if(id===15){
      const a=.878,tilt=record.head.up-.0518
      const rim=facePoint(.235*sin(a)+.038,tilt-.075,-.02+.235*cos(a)+.046)
      rim.add(v(.065*sin(PI*work),.002*sin(2.18*t),.042*sin(PI*work)))
      aim(work,rim,-2.605,-.977,-.287,.275)
   }
   if(id===14){
     const path=.5+.5*sin(2.639*(data.workTime||0)-1.18)
     const brow=facePoint(.108+.058*path,-.013+.002*sin(t*2),.109)
     brow.add(v(.054*sin(PI*work),.0,.113*sin(PI*work)))
     aim(work,brow,-2.056,-1.464,-.177,.184)
   }
   if(id===18)aim(work,v(.14,.125,.176),-1.22,-.88,-.419,.398)

   if(id===13)aim(work,v(.115,.167,.203),-1.465,-.46,-.296,.367)
  }
  if(floret&&side>0){
    const greet=max(gesture,.985*preparing)*(1-work)
    const lift=work+.624*greet
    const loose=v(.193-.042*greet,.113+.058*walk*swing,.204+.032*sin(t*2.247+id))
    const nose=facePoint(.003,-.047,.136)
    // Lift in an arc, hold the blossom by the nose, then let it fall back
    // towards the sash. A greeting makes the same hand offer it outwards.
    const height=nose.add(v(.136,-.098,.093))
    let point=loose.lerp(height,lift)
    point.add(v(.036*sin(PI*lift),.003*sin(t*1.89),.104*sin(PI*lift)+.05*greet))
    aim(1,point,lerp(-1.364,-2.447,lift),lerp(-.456,-.711,lift),lerp(-.18,-1.016,lift),.529)
  }
  if(work>0&&sprig&&side<0)aim(work,v(-.047,.225,.285),-1.677,.426,.848,.348)
  if(listen>0){
   let y=.22+.053*sin(2*t+phase)+.024*sin(3*t)
   let wave=spec.kid||id===16
   if(wave)aim(listen,v(side*(.327+.036*sin(3.6*t)),.487+.029*sin(t*5),.217),-2.81,.1,side*(-1.254+.27*sin(t*5.6)),.094)
   else if(id===17)aim(listen,v(side*.239,.321+.036*sin(t*3),.265),-2.18,-.352,side*(-.742+.126*sin(t*4.1)),.232)
   else if(id===2){
      const point=data.scene===11
      aim(listen,v(point?-.385:-.32,.221+.04*sin(t*2.1+id),point?.309:.351),-1.858,.056,-1.287,.184)
   }
   else if(id===9){
     const look=facePoint(-.126,.041,.117)
     look.z+=.088*sin(listen*PI)
     aim(listen,look,-1.788,1.21,1.503,.14)
   }
   else aim(listen,v(side*(.226+.055*sin(t*1.91)),y+.04*sit,.347+.037*cos(t*2.5+phase)), -1.728-.18*sin(.85*t),-side*(.231+.32*sin(t*.74)),side*1.26,.17)
  }
  if(preparing>.0006&&id===11){
    // Roll each wrist in independently. As he says 多大, the two
    // facing palms describe one length instead of a pair of waves.
    const d=extend*(side<0?1.:.963)
    const start=preparing*(side>0?.944+.056*preparing:1.)
    const span=.138+.277*d+.012*side*cos(2.4*t+.3)
    aim(start,v(side*span,.285+.049*d+side*.018+.007*sin(t*3.7+side),
             .357-.064*d+side*.016+.013*sin(t*3.1)), -1.665-.151*d,-side*(.017+.149*d),side*(.183-.12*d),.154)
  }
  if(preparing>.0006&&id===12&&side<0){
    aim(preparing,v(-.111-.009*extend,.212+.057*extend,.281+.087*extend),
        -1.437,.071,-1.288,.347)
  }
  if(preparing>.0006&&id===13){
    if(carrying)aim(preparing,v(-.246,.339+.009*sin(t*4.18),.388),-1.443,-.13,1.483,.989)
    else aim(preparing,v(.031,.185,.355),-1.387,-.748,.031,.209)
  }
  if(bow>.001&&id===0){
   // A rounded fist inside the open palm, lifted above the sash.
   let fist=side<0
   const lift=.006*sin(2.33*t)
   const close=.86*bow+.14*S(fist?.0:.055,fist?.96:.983,bow)
   // The open hand arrives beyond the knuckles of the fist and rolls
   // onto them in the last few centimetres of the salute.
   const around=S(.999,.941,close)
   aim(close,v(side*((fist?.08546:.09264)+.026*sin(PI*close)),lift+(fist?.20837:.24912)+side*.0038*around,(fist?.24193:.29201)+side*.014*around),fist?-1.639:-1.453,-side*(fist?1.103:1.3145),fist?-.092:-.3254,fist?.989:.764)
  }
  if(id===0&&sit<.01&&bow<.01&&response>.34){
    wrist.x+=side*.014*S(.34,.72,response)
  }
  if(plans.length){
   let blend=plans.reduce((p,r)=>max(p,r.amount),0)
   let wide=bow+clasp*.71
   const pole=v(((bowl?.116:book?.244:.432)+wide*.73)*side,-1,-.441)
   // Changing from brow wipe to greeting must turn the elbow at the
   // same rate as the hand. A new cue can start at 0.01% influence.
   // Pass its *weighted* palm direction to the two-bone solver.
   let axis=null
   for(const goal of plans){
     const next=lower.clone().applyEuler(e.set(goal.x,goal.y,0,'YXZ'))
     if(goal.lap)next.applyQuaternion(record.chest.quaternion.clone().invert())
     if(axis)axis.lerp(next,goal.amount)
     else axis=next
   }
   pole.addScaledVector(axis,-min(1,blend)*.69)
   let solved=twoBone(upper,wrist,pole,upperLen,lowerLen)
   // Blend in shoulder/elbow rotation before straightening the forearm.
   elbow.lerp(solved,S(0,.48,blend))
  }
  // Keep upper arm and forearm lengths fixed even during an interrupted gesture.
  // The sampled elbow only sets the side of the bend. Limit the reach very
  // slightly before full extension so a wrist never pulls a shoulder straight.
  const reach=wrist.clone().sub(upper),span=reach.length()
  if(span>.525){
    const length=.525+.01358*Math.tanh((span-.525)/.01358)
    wrist.copy(upper).addScaledVector(reach,length/span)
  }
  if(!plans.length||plans[plans.length-1].amount<.64||span>.525){
    let pole=elbow.clone().sub(upper).addScaledVector(reach,-.54)
    let bend=pole.clone().cross(reach).length()/max(.001,span)
    if(bend<.033){
      // Choose the outward half of the elbow cone when the arm is
      // nearly straight. Otherwise tiny changes in reach can flip it.
      const influence=.043*(1-S(.004,.033,bend))
      pole.x+=side*influence*.467;pole.z-=influence
    }
    elbow.copy(twoBone(upper,wrist,pole,upperLen,lowerLen))
  }
  const dir=wrist.clone().sub(elbow).normalize()
  // When lifting above eye level, a down-to-forearm shortest rotation can
  // flip the roll by half a turn. Transport from the relaxed elbow instead,
  // then bring the palm onto the solved forearm with the limits below.
  const raiseHand=spec.kid&&listen>0?S(0,.395,listen):0
  const startDir=raiseHand?dir.clone().lerp(v(side*.098,-.917,.39),raiseHand).normalize():dir
  pivot.position.copy(wrist);pivot.quaternion.setFromUnitVectors(lower,startDir)
  if(line){
   rot.setFromUnitVectors(lower,line.lerp(dir,.55).normalize())
   pivot.quaternion.slerp(rot,response)
  }
  const gestural=clamp(0,1,(wrist.y+.026)*3.8)
  pivot.rotateY(side*(.089+.081*cos(1.33*t+phase)+.148*active*lag+(.024+.608*gestural)*response))
  pivot.rotateX(.145-.158*active*lag+.065*active*wave+.044*rest*sin(1.32*t+delay))
  pivot.rotateZ(side*(.031+.034*rest+.032*sin(1.63*t+delay)+.053*active*wave))
  let curl=.571+.073*sin(.92*t+phase+side)+active*(.086*lag+.026*wave)-(.03+.3*gestural)*response
  if(carrying)curl=.993
  for(const act of plans){
   let {x,y,z,amount}=act
   rot.setFromEuler(e.set(x,y,0,'YXZ')).multiply(new T.Quaternion().setFromAxisAngle(v(0,1,0),z))
   if(bowl||book)rot.premultiply((bowl||book).quaternion)
   if(act.lap)rot.premultiply(record.chest.quaternion.clone().invert())
   if(work>0&&side>0&&[14,15].includes(id)&&act.amount===work)rot.premultiply(record.head.skull.quaternion)
   if(id===9&&side<0&&listen>0){
     // Shading the eyes. The forearm sweeps past vertical here. Interpolate
     // axial rotation in a forward-facing frame to maintain the same palm
     // side on both the way up and down, even as the head searches around.
     const base=q=>new T.Quaternion().setFromUnitVectors(front,q)
          .multiply(new T.Quaternion().setFromAxisAngle(lateral,-PI*.5))
     const target=lower.clone().applyQuaternion(rot)
     const twist=base(target).invert().multiply(rot).normalize()
     const slide=base(dir.clone().lerp(target,amount).normalize())
     slide.multiply(new T.Quaternion().slerp(twist,amount))
     pivot.quaternion.slerp(slide,S(0,.312,amount))
   }else pivot.quaternion.slerp(rot,amount)
   curl=lerp(curl,act.curl,amount)
  }
  // Constrain the two wrist axes separately, without touching pronation.
  // Rotate about the shortest arc rather than clamping Euler angles.
  if(!bowl&&!book&&(plans.length||response>.07)){
   const p=pivot.quaternion
   const f=dir.clone().applyQuaternion(p.clone().invert())
   const rx=(bowl?.627:book?.536:bow>.05?.502:.454),rz=(book||bowl?.38:.313)
   const q=Math.hypot(f.x/rx,f.z/rz)
   if(q>.69||f.y>0){
    const w=f.y>0?.35:.69+.31*Math.tanh((q-.69)/.31)
    const sx=f.x*w/max(.001,q),sz=f.z*w/max(.001,q)
    const wanted=v(sx,-sqrt(max(.04,1-sx*sx-sz*sz)),sz)
    rot.setFromUnitVectors(wanted,f)
    p.multiply(rot).normalize()
   }
  }
  const base=dir.clone().negate().applyQuaternion(pivot.quaternion.clone().invert())
  base.x*=side
  rot.setFromUnitVectors(v(0,1,0),base)
  hand.material.userData.roll.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(rot))
  const salute=side<0&&id===0?S(0,.955,bow):0,cup=bowl?1:0
  const tool=carrying||cane&&side<0||sprig&&side>0||data.rinse?1:0
  const pinch=floret&&side>0?1:0
  const life=1.0-cup-salute-tool-pinch
  // Index and thumb can uncurl before the rest of the fingers settle.
  const pointing=(.339*listen+.22*response)*(.65+.35*cos(4.64*t+side+.21*id))
  const ripple=life*(1-lapRest)*(1-walk*.632)*(.122+.095*sin(2.84*t+phase+side)+pointing)*(1-S(.55,.92,curl))*(1-bow)*(1-clasp)*(book?0:1)
  const poseMix=hand.morphTargetInfluences
  poseMix[0]=(life-ripple)*(1-abs(sat(curl)*2-1))
  poseMix[1]=(life-ripple)*sat(2*curl-1)
  poseMix[2]=salute
  poseMix[3]=ripple
  poseMix[4]=cup
  poseMix[5]=tool
  poseMix[6]=pinch
  if(!bowl&&!book&&!(cane&&side<0)&&!(sprig&&side>0)&&!pinch){
    handSlide(record,a,pose,data)
    dir.copy(wrist).sub(elbow).normalize()
    if(!carrying){
      const base=dir.clone().negate().applyQuaternion(pivot.quaternion.clone().invert())
      base.x*=side
      rot.setFromUnitVectors(v(0,1,0),base)
      hand.material.userData.roll.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(rot))
    }
  }
  // Grip coordinates are measured on the digit rig. Orient the handle to
  // the palm; compensate the small slant of the line from pinky to index.
  const palmCenter=tool?v(-side*.0322,-.094,0).multiplyScalar(hand.scale.y).applyQuaternion(pivot.quaternion).add(wrist):null
  const shaft=tool?v(-side*.042,-.119,1).applyQuaternion(pivot.quaternion).normalize():null
  fit(upper,elbow,wrist,walk*swing,t)
  if(cane&&side<0){
   const pos=palmCenter
   pos.applyQuaternion(record.chest.quaternion).add(record.chest.position)
   const axis=shaft.applyQuaternion(record.chest.quaternion)
   cane.grip.position.copy(pos)
   cane.grip.quaternion.setFromUnitVectors(front,axis)
   const joint=pos.clone().addScaledVector(axis,-.061)
   const f=(u+.137)%1,sy=sin(pose.face),cy=cos(pose.face),size=pose.size
   let dx=-.286,dz=.245+walk*pose.span*(.326-f+S(.596,.986,f))
   const anchored=f<.626&&walk>.269
   if(!anchored||pose.displaced)record.tipAnchor=null
   if(anchored&&!record.tipAnchor)record.tipAnchor={
     x:data.X+size*(cy*dx+sy*dz),d:data.D+size*(sy*dx-cy*dz)
   }
   if(record.tipAnchor){
    const a=(record.tipAnchor.x-data.X)/size,b=(record.tipAnchor.d-data.D)/size
    const weight=(1-S(.552,.627,f))*S(.18,.6,walk)
    dx+=clamp(-.111,.111,a*cy+b*sy-dx)*weight
    dz+=clamp(-.132,.132,a*sy-b*cy-dz)*weight
   }
   let y=data.floor(data.X+size*(dx*cy+dz*sy),data.D+size*(dx*sy-dz*cy))
   let tip=v(dx,(y-data.Y)/size+.01+.068*walk*sin(PI*S(.597,.997,f)),dz)
   cane.stem.scale.y=joint.distanceTo(tip)
   lineBone(cane.stem,joint,tip)
  }
  if(sprig&&side>0){
   sprig.position.copy(palmCenter)
   sprig.quaternion.copy(pivot.quaternion)
   sprig.quaternion.premultiply(rot.setFromUnitVectors(front.clone().applyQuaternion(pivot.quaternion),shaft))
  }
  if(carrying){
   carry.position.copy(palmCenter)
   carry.quaternion.copy(record.chest.quaternion).invert()
   // The mulberry basket turns about gravity when she offers it.
   // Align the actual handle with the grip before sharing the tilt.
   let spin=-.18+.069*sin(t*1.18)
   if(id===13&&preparing>.0001){
     const local=shaft.clone().applyQuaternion(record.chest.quaternion)
     spin+=S(.0,.916,preparing)*turnDiff(atan2(local.x,local.z),spin)
   }
   carry.rotateY(spin)

   const dt=min(.088,data.dt)
   const local=carry.position.clone().applyQuaternion(record.chest.quaternion).add(record.chest.position)
   const lever=record.swing
   // A short damped pendulum below the handle. The bag settles after a stop
   // and takes a moment to catch up when the carrier changes direction.
   if(!lever||pose.displaced){
    record.swing={value:0,velocity:0,roll:0,sideV:0,prev:local}
   }else if(dt>.0001){
    const reach=local.z-lever.prev.z,sideway=local.x-lever.prev.x
    const load=id===14?.63:id===15?.48:1
    const samples=Math.ceil(dt/.016),h=dt/samples
    for(let j=0;j<samples;j++){
     lever.velocity+=h*(-31*lever.value-5.79*lever.velocity+5.3*load*clamp(-1,1,reach/dt))
     lever.sideV+=h*(-36*lever.roll-7.5*lever.sideV-3.1*load*clamp(-1,1,sideway/dt))
     lever.value+=lever.velocity*h;lever.roll+=lever.sideV*h
    }
    lever.prev=local
   }
   const {value,roll}=record.swing
   carry.rotateX((id===15?.203:0)-.061*walk*sin(TAU*u-.5)+clamp(-.157,.157,value))
   carry.rotateZ(-.039+.021*walk*sin(TAU*u+.38)+clamp(-.055,.055,roll))
   // Rotate the hand and the hanging load a little towards one another.
   // The grip remains closed on the actual handle when the arm swings.
   const axis=front.clone().applyQuaternion(carry.quaternion)
   const align=rot.setFromUnitVectors(axis,shaft)
   const contact=new T.Quaternion().slerp(align,id===15?.47:id===13?.384+.281*preparing:.384)
   carry.quaternion.premultiply(contact)
   pivot.quaternion.premultiply(contact.multiply(align.invert()))
   const line=dir.clone().negate().applyQuaternion(pivot.quaternion.clone().invert());line.x*=side
   hand.material.userData.roll.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(rot.setFromUnitVectors(v(0,1,0),line)))
   carry.position.copy(v(-side*.0322,-.094,0).multiplyScalar(hand.scale.y).applyQuaternion(pivot.quaternion)).add(wrist)
   carry.position.add(v(0,(id===15?.0328:id===14?.011:.012)*carry.scale.y,0).applyQuaternion(carry.quaternion))
  }
 }
}
export function character(parent,id,size,cut){
 const steps=tailor(parent,id,size,cut)
 let q=steps.next()
 while(!q.done)q=steps.next()
 return q.value
}
export function* tailor(parent,id,size,cut,motionOnly=false){
 let spec=roles[id]
 let rig=new T.Group();rig.scale.setScalar(size)
 let chest=group(rig)
 let hip=v()
 let backShade=shadow(rig,.86,.61)
 const head=motionOnly?null:makeHead(chest,spec,cut?.head)
 yield
 const faceRatio=spec.kid?(id===12?1.435:1.35):1
 if(!motionOnly){
  head.head.scale.setScalar(faceRatio)
  head.head.position.set(0,headBase(id),.014)
 }
 const {knot,seam,moveArmhole}=motionOnly?{}:torso(chest,spec,cut?.coat),ties=motionOnly?null:bundle(chest,spec,knot)
 yield
 const lowerRobe=motionOnly?null:skirt(rig,spec)
 yield
 let legs=[],arms=[]
 for(let side of [-1,1]){
  let upper=group(rig),calf=group(rig),foot=group(rig)
  if(!motionOnly){boot(foot,spec,side);leg(upper,calf,spec,side)}
  legs.push({side,hip:v(),knee:v(),ankle:v(),foot,upper,calf,anchor:null,shadow:shadow(rig,.22,.406)})
  if(motionOnly)continue
  let pivot=group(chest),hand=palm(pivot,spec,side)
  arms.push({side,upper:v(),elbow:v(),wrist:v(),hand,pivot,fit:sleeve(chest,spec,side,seam[side>0?1:0],moveArmhole)})
  yield
 }
 let carry=[17,13,16].includes(id)?basket(chest,spec):id===14?timber(chest,spec):id===15?mattock(chest):null
 if(carry&&spec.female)carry.scale.set(.84,.84,.84)
 let bowl=id===3?tea(chest):null,book=id===8?scroll(chest):null
 let cane=id===18?walkingStick(rig):null,sprig=id===12?branch(chest):null
 let floret=id===16?peachSpray(arms[1].pivot,arms[1].hand.scale.y):null
 let character=gait(spec),phrasing=speaking(spec)
 let state={rig,chest,head,arms,legs,hip,spec,carry,book,bowl,cane,sprig,floret}
 let phase=(id*.618+.07)%1,pace=0,brake=false,sit=0,headPan=0,wasSeated=false
 let lastDirection=0,angular=0,surge=0,oldPace=0
 let clip=carry?2:(spec.female||id===0||id===18)?0:1
 function update(frame){
  let {time:t,dt,angle,dist,velocity,attention,tilt,bow,speaks,seated,reset}=frame
  const action=frame.action||{smile:0,lean:0,turn:0,brows:0,roll:0}
  let old=spec.grey||id===4,seed=id*5.248
  let breath=sin(t*(2.06+.22*sin(seed))+seed)
  const focusTask=frame.work||0,elapsed=frame.workTime||0
  const smell=id===16?focusTask*S(.621,1.137,elapsed)*(1-S(1.63,2.046,elapsed)):0
  if(smell)breath+=smell*(1.067-breath)
  let speed=velocity/size
  pace=reset?speed:lerp(pace,speed,1-exp(-12.6*dt))
  if(reset||!seated)state.chair=null
  else if(id===0&&!wasSeated){
   // Finish a turn at the stool with one short step, let the other
   // heel come up to it, then let the pelvis settle onto the seat.
   const feet=legs.map(l=>({side:l.side,ankle:l.ankle.clone(),yaw:l.foot.rotation.y,pitch:l.foot.rotation.x}))
   const first=feet[1].ankle.y-feet[0].ankle.y>.009?1:feet[0].ankle.y-feet[1].ankle.y>.009?-1:feet[0].ankle.z<feet[1].ankle.z?-1:1
   const setback=motionOnly?(frame.seatApproach||0):0
   for(const f of feet)f.ankle.z+=setback
   state.chair={time:t,angle:lastDirection,feet,first,setback}
  }
  wasSeated=seated
  sit=state.chair?S(.081,.943,t-state.chair.time):reset?+seated:lerp(sit,+seated,1-exp(-5.2*dt))
  const rise=id===8&&frame.scene===19
  if(rise)sit=1-S(2.425,3.303,frame.age)
  const leanToStand=rise?S(1.944,2.646,frame.age)*(1-S(2.79,3.454,frame.age)):0
  const settling=id===0&&sit>0&&sit<.9999?sin(PI*sit):0
  if(!reset&&oldPace<.102&&pace>=.102&&id!==17&&sit<.03){
    // Let the rear shoe be the first to leave when starting from rest.
    // Its partner bears the weight until the lead foot has swung clear.
    let [r,l]=legs
    phase=(l.adjust?.clock!=null?.5:r.adjust?.clock!=null?.0:r.ankle.z<l.ankle.z?.0:.5)+.03
  }
  const accel=reset||dt<=.0001?0:(pace-oldPace)/dt
  oldPace=pace
  const spin=reset||dt<=.0001?0:turnDiff(angle,lastDirection)/dt
  lastDirection=angle
  angular=reset?0:lerp(angular,clamp(-2.91,2.91,spin),1-exp(-8*dt))
  surge=reset?0:lerp(surge,clamp(-1.5,1.5,accel),1-exp(-6.05*dt))
  let walk=S(.024,old?.527:.716,pace)*(1-sit)
  if(reset||speed>.658||pace+.039<speed||pace<.033)brake=false
  if(speed<.58&&speed<.798*pace&&walk>.386)brake=true
  const path=movement(state,frame,size,walk,angular)
  let span=clamp(.401,spec.kid?1.212:1.358,(pace+.051)/(.767+.178*pace+.044*cos(seed))*character.length)
  if(motionOnly)span*=.917
  // A sharp corner is covered in short steps. The outside shoe traces
  // the longer arc, so use angular travel as well as forward speed.
  const base=speed/span
  const spinStep=abs(path.rotation)*.334*S(.065,.388,speed)
  const cadence=min(spec.kid?1.827:1.489,hypot(base,spinStep))
  if(cadence>.001)span*=clamp(.673,1.,base/cadence)
  phase=(phase+(id===17?min(1.51,speed/.8):cadence)*dt)%1
  if(id===17){
    // A loaded walker takes the bridge one tread at a time. Each half
    // cycle covers a 40 cm plank. Synchronize the swing to the landing
    // rather than shortening the trailing leg to reach the next tread.
    const along=cos(angle)
    if(abs(along)>.74&&speed>.018&&abs(frame.D-43)<9.063){
      const step=(((43-frame.D)*Math.sign(along)+.246)/.8+40)%1
      let offset=step-phase
      offset-=.5*Math.round(2*offset)
      if(reset)phase=step
      else {
       const rate=speed/.8,blend=S(9.06,8.212,abs(frame.D-43))
       // Keep the toes moving forward when the first stair comes into view.
       phase=(phase+clamp(-.503*dt*rate,.475*dt*rate,offset*(1-exp(-dt*9.87)))*blend+1)%1
      }
    }
    span=.8
  }
  let m=capturePhase(cycles[clip],phase,clip===2?.429+.14*sin(seed):.06+.142*(1+sin(seed)))
  let acting=dialoguePose(id,frame,walk,sit)
  // Escorted walking can begin half-way through a bow or a question.
  // Carry its last sampled arms, expression and weight into the turn.
  if(reset)state.fade=null
  if(!reset&&frame.scene===11&&state.lastPose?.scene===10)state.fade={...state.lastPose,time:t}
  if(state.fade){
    const before=state.fade
    const ease=S(0,.731,t-before.time)
    const prev=before.acting,now=acting
    if(prev){
      const fade=1-ease
      const stop={weight:lerp(prev.weight,now?.weight||0,ease)}
      stop.arm=side=>{
        const basis=prev.arm(side)
        if(!now)return basis
        const second=now.arm(side)
        return basis.map((x,k)=>x.lerp(second[k],ease).normalize())
      }
      for(const key of ['eye','shift','turn','roll','pitch','nod'])stop[key]=lerp(prev[key],now?.[key]||0,ease)
      acting=stop
    }
    bow=frame.bow=lerp(before.bow,bow,ease)
    speaks=frame.speaks=lerp(before.speaks,speaks,ease)
    frame.gesture=lerp(before.wave,frame.gesture,ease)
    for(const key of ['turn','smile','brows','roll','lean','carry'])action[key]=lerp(before.action[key]||0,action[key]||0,ease)
    if(ease>=1)state.fade=null
  }
  state.lastPose={scene:frame.scene,bow,speaks,acting,wave:frame.gesture,action}
  if(acting)attention+=acting.eye*.52
  // Transfer the centre of mass over the supporting foot a little
  // before the knee extends. An occupied arm only partly counters the hips.
  const weightShift=sin(TAU*phase+.222),push=sin(2*TAU*(phase-.124))
  const spring=character.weight,reach=.681+.319*S(.389,1.19,span)
  const burden=carry?(id===14?1.16:id===15?.773:1.):0
  const strain=clamp(-1.5,1.5,angular*pace*.868)
  const carrySide=burden*(1-.82*focusTask)*(1-.429*(frame.reply||0))
  let shift=(.014*cos(seed)+.018*sin(.62*t+seed)+.013*cos(.19*t+seed))*(1-walk)+walk*(m.sway*1.14+.0149*weightShift)*spring
  shift+=.0092*strain*walk+.0061*carrySide
  let hips={roll:(m.roll*.669-.013*weightShift)*walk*spring,yaw:m.pelvis*walk*reach}
  shift+=(acting?.shift||0)
  hip.set(shift,lerp(.875-(id===17?.0007:.0087)*walk+(m.bob*.819+.0044*push)*walk*reach+.0023*breath,.542/size,sit),m.advance*walk*.5-.015*sit+.056*leanToStand+.035*settling)
  if(id===17){
    // The loaded hip yields before the next heel touches a lower tread.
    const q=abs(frame.D-43),down=(43-frame.D)*cos(angle)>0
    const dip=down?.047+.026*cos(2*TAU*(phase+.036)):.02+.012*cos(2*TAU*(phase-.026))
    hip.y-=walk*dip*(1-S(8.112,8.99,q))*S(.94,6.82,q)
  }else if(id===6&&frame.scene===17){
    hip.y-=walk*(.059*S(85.968,86.663,frame.D)*(1-S(87.121,87.571,frame.D))+.046*G(frame.D-86.806,.238))
  }else if(id===0){
    hip.y-=.022*walk*S(59.86,60.47,frame.D)*(1-S(61.127,61.649,frame.D))
  }else if(spec.kid){
    hip.y-=.022*walk*S(.76,1.39,span)*(.62+.38*cos(2*TAU*(phase+.067)))
  }
  if(state.chair?.setback)hip.z+=state.chair.setback*(1-sit)
  const pose={walk,acting,brake,angular,character,path,reach,carrySide,u:phase,span,sit,size,face:angle,displaced:reset,hips,spec,source:clip===2?1.27:clip?1.5:1.3}
  animateFeet(state,pose,legs,hip,frame,m)
  let lean=.018+.016*cos(seed)+.031*walk+.033*surge+.018*carrySide+(id===18?.168:old?.079:0)+.213*bow+.006*breath+.036*sit+.329*leanToStand+.182*settling
  const incline=id===17?clamp(-.23,.23,(frame.floor(frame.X,frame.D-.52*cos(angle))-frame.floor(frame.X,frame.D+.52*cos(angle)))):0
  lean+=walk*incline*(incline>0?.45:.146)
  if(frame.work)lean+=frame.work*(id===16?.109:id===13?.121:id===18?.076:id===14?.039:.024)
  let tiltX=lean+action.lean+walk*m.lean*(carry?.301:.761)+speaks*.019*sin(2.73*t)+(acting?.pitch||0)
  const recoil=cos(TAU*phase-.231)
  const counter=(m.twist*.881-(carry?.514:.387)*m.pelvis+.0391*recoil)*reach*character.shoulder
  let turn=action.turn+counter*walk+.048*angular+.042*(1-walk)*sin(t*.84+seed)+attention*.124+(acting?.turn||0)
  turn-=.013*carrySide*(.61+.39*sin(t*.796))
  chest.position.copy(hip)
  const support=walk*(m.rock*.746-.0121*weightShift+.0073*cos(TAU*phase+.137))*character.shoulder
  const bank=(-.014*angular-.023*strain)*walk
  const loadTilt=carrySide*(.014-.017*walk+.007*breath)
  chest.rotation.set(tiltX,turn,support-.453*shift+bank+loadTilt+(acting?.roll||0),'YXZ')
  // Weight moves first. After the eyes notice a visitor, the head
  // settles, then tilts slightly towards their voice.
  const listen=frame.closeAge>=0?S(.29,1.119,frame.closeAge)*(1-S(1.84,3.28,frame.closeAge))*(1-bow)*(1-focusTask):0
  const inclination=(.044+.012*cos(seed*3.43))*(id%2?1:-1)*listen
  let glance=.072*sin(.64*t+seed)+.023*sin(2.08*t+.9*seed)+inclination
  let faceAim=clamp(-.56,.56,attention-turn+glance+.128*angular)
  headPan=reset?faceAim:lerp(headPan,faceAim,1-exp(-6*dt))
  let gaze=clamp(-.19,.19,attention-turn-headPan+.015*sin(2.01*t))
  let pitch=tilt-smell*.043+(acting?.nod||0)-.68*tiltX+.113*leanToStand-.45*walk*m.nod+.013*breath+.012*sin(.88*t+seed)+.157*bow
  const cues=phrasing(t,dt,speaks,reset)
  const ph=cues.phoneme=frame.phoneme
  if(ph){
    // The audio clock supplies the closure, rounding and jaw trajectory.
    // Expression, gesture and gaze stay on the scene clock.
    cues.opening=clamp(0,1.43,(ph.jaw*8.82+ph.part*.47)*(1-.982*ph.press))
    cues.round=.823*ph.round
    cues.accent=.69*ph.amp+.28*ph.lift
    cues.nod=ph.amp*(.0073+.0142*sin(ph.sec*6.13+seed))-.021*ph.jaw
    cues.air=.247*(1-ph.amp)
  }
  const speech=cues.opening
  pitch+=cues.nod*(1-.74*bow)-.008*cues.air+.018*listen-.014*listen*cues.accent
  if(motionOnly){
   // The fitted glTF shares the walk cycle, support-foot solver and route
   // with the other residents, without creating their meshes or fake speech.
   state.phase=phase;state.walk=walk;state.span=span;state.seated=sit
   backShade.position.set(0,.013,0)
   state.motion={m,hips,angular,headPan,pitch,gaze,acting,breath,settling,listen,bank}
   return
  }
  let watch=null
  if(frame.viewer&&frame.eyeLock>.001){
    const vx=frame.viewer.x-frame.X,vz=frame.viewer.z+frame.D
    watch=v(vx*cos(angle)-vz*sin(angle),frame.viewer.y-frame.Y,vx*sin(angle)+vz*cos(angle))
     .multiplyScalar(1/size).sub(chest.position).applyQuaternion(chest.quaternion.clone().invert())
     .sub(head.head.position).multiplyScalar(1/faceRatio)
  }
  head.pose(t,dt,headPan,pitch,-.58*chest.rotation.z+.018*sin(.67*t+seed)+action.roll-.57*inclination,gaze,.098*listen+action.smile+spec.smile*(.94+.28*breath)+.092*speech+.118*frame.gesture+.094*bow+.086*(frame.reply||0)+.235*smell,speech,(.519*speaks+.433*cues.accent-.148*cues.air)+.192*sin(.74*t+seed)+3.052*action.brows,dist,focusTask,smell,watch,frame.eyeLock,frame.thought,sit,{reset,walk,closeAge:frame.closeAge,age:frame.age,scene:frame.scene,action,reply:frame.reply,bow,escort:frame.escort,cues})
  state.skirt=lowerRobe(chest,hip,legs,sit,walk,phase*TAU,t,!!frame.rinse)
  if(ties)ties.rotation.set(-.022-.064*walk+.093*walk*sin(TAU*phase-.44)-.94*sit,.02,.1*sin(phase*TAU)*walk)
  backShade.position.set(0,.013,0)
  placeArms(state,pose,frame,m)
  state.phase=phase;state.walk=walk;state.span=span;state.seated=sit
 }
 state.update=update
 parent.add(rig)
 return state
}
